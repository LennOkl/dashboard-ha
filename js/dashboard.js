/**
 * @file dashboard.js
 * Kärna (helt frikopplad från HA)
 */

import { 
    loadConfigFromHtml, 
    loadPageConfig,
    loadCoreConfig
} from "./utils/configLoader.js";
import { 
    initPanelLock, 
    unlockPanel,
    isPanelUnlocked
} from "./utils/panelLock.js";
import {
    renderHeader,
    setupHeaderScroll,
    setupHeaderUnlock
} from "./lib/headers/dashboardHeader.js";
import {} from "./utils/utils.js"; // Ladda globala log-funktioner
import { buildPath, PATHS } from "./utils/path.js";
import { initHistory } from "./utils/history.js";

const CONFIG_PATH = "./config/";

let dashboardConfig = null;
let currentPageModule = null;
let currentPageConfig = null;
let currentPageFile = null;

let destroyHandlers = [];

let pauseHandlers = [];

const lastSeenStates = {}; // event dedupe cache

/**
 * Initierar låsfunktion
 *
 * använder panelLock.js
 */
initPanelLock({
    duration: 10000
});

document.addEventListener("input", () => {
    if (isPanelUnlocked()) {
        unlockPanel(); // reset timer
    }
});

/**
 * Sidor registrerar pause här
 * går till bakgrunden → stäng WebSocket
 * kommer tillbaka → starta ny WebSocket
 * detta sparar batteri bl a
 */
function registerPauseHandler(callback) {
    pauseHandlers.push(callback);
}

/**
 * Sidor registrerar cleanup här
 */
function registerDestroyHandler(callback) {
    destroyHandlers.push(callback);
}

/**
 * Raderar alla Page-Handlers
 * Körs innan ny sida laddas
 *
 */
async function destroyCurrentPage() {
    for (const cb of destroyHandlers) {
        try {
            await cb();
        } catch (err) {
            console.error("Destroy handler error", err);
        }
    }
    destroyHandlers = [];
    pauseHandlers = [];
    resumeHandlers = [];
}

/**
 * Hämtar JSON-data
 */
async function fetchJSON(file) {

    let url = buildPath(`config/${file.toLowerCase()}`);
    let response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Kunde inte ladda sidan ${file}`);
    }

    let data = await response.json();

    // 🔥 core-stöd även här
    if (data.core) {
        const coreFile = data.core.toLowerCase();

        log1("Page redirect till core:", coreFile);

        url = buildPath(`config/${coreFile}`);
        response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Core-fil saknas ${coreFile}`);
        }

        data = await response.json();
    }

    return data;
}

/**
 * Hämtar query-param
 */
function getQueryParam(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
}

/**
 * Renderar sida
 */
async function renderPage(pageConfig, pageFile) {
    
    await destroyCurrentPage();

    const container = document.getElementById("dashboard");
//    container.innerHTML = "";

    // Header
    if (pageConfig.ui?.showHeader !== false) {
    log1("renderHeader()", dashboardConfig, pageFile);
        renderHeader(dashboardConfig, pageFile);
    }

    try {
        //const moduleName = pageFile.replace(".json", ".js").toLowerCase();
        log1("Loading module:", pageFile);
        //const module = await import(`./pages/${moduleName}`);
        const moduleFile = pageFile.replace(".json", ".js");
        //const module = await import(`./pages/${moduleFile}`);
        
const url = `./pages/${moduleFile}`;
log1("IMPORT URL:", url);

const module = await import(url);
        
        log1("Module:", module);

        if (typeof module.render !== "function") {
            throw new Error("render() saknas i modul");
        }

        currentPageModule = module;
        currentPageConfig = pageConfig;
        currentPageFile = pageFile;

        module.render(pageConfig, {
            onAppResume: (cb) => registerResumeHandler(cb),
            onAppPause: (cb) => registerPauseHandler(cb),
            onDestroy: (cb) => registerDestroyHandler(cb)
        });

    } catch (err) {
        container.textContent = "Sidan saknas eller kunde inte laddas";
        console.error(err);
    }
}

let resumeHandlers = [];

/**
 * Sidor registrerar sin resume-logik här
 */
function registerResumeHandler(callback) {
    resumeHandlers.push(callback);
}

/**
 * Hanterar app resume (helt generisk)
 */
function setupAppResume() {

    async function triggerResume() {
        log1("🔄 App resumed");

        for (const cb of resumeHandlers) {
            try {
                await cb();
            } catch (err) {
                console.error("Resume handler error", err);
            }
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            triggerResume();
        }
    });

    window.addEventListener("focus", triggerResume);
}

function setupAppLifecycle() {

    async function triggerResume() {
        log1("▶️ App resumed");

        for (const cb of resumeHandlers) {
            await cb();
        }
    }

    async function triggerPause() {
        log1("⏸️ App paused");

        for (const cb of pauseHandlers) {
            await cb();
        }
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            triggerResume();
        } else {
            triggerPause();
        }
    });

    window.addEventListener("focus", triggerResume);
    window.addEventListener("blur", triggerPause);
}

/**
 * Init
 */
async function init() {
    try {
        // 🔥 1. Ladda root-config (från HTML)
        dashboardConfig = await loadConfigFromHtml();

        initHistory();

        log1("init() dashboardConfig:", dashboardConfig);

        // 🔥 2. Bestäm vilken sida som skall laddas
        const pageFile = (
            getQueryParam("config") || dashboardConfig.pages[0].file
        ).toLowerCase();

        log1("pageFile:", pageFile);

        // 🔥 3. Ladda page-config
        let pageConfig = await loadPageConfig(pageFile);

        log1("pageConfig (raw):", pageConfig);

        // 🔥 4. Ladda core om den finns
        let finalConfig = pageConfig;

        if (pageConfig.core) {
            const coreFile = pageConfig.core.toLowerCase();

            log1("coreFile:", coreFile);

            const coreConfig = await loadCoreConfig(coreFile);

            log1("coreConfig:", coreConfig);

            // 🔥 5. Deep merge (core → page)
            // finalConfig = deepMerge(coreConfig, pageConfig);
            finalConfig = await resolveConfigChain(pageFile);
        }

        log1("finalConfig (merged):", finalConfig);

        // 🔥 6. Rendera sidan
        await renderPage(finalConfig, pageFile);

    } catch (error) {
        console.error("Init error:", error);
    }

    // 🔥 7. Header-funktioner (endast om header finns)
    const header = document.getElementById("header");

    if (header && header.children.length > 0) {
        setupHeaderScroll();
        setupHeaderUnlock();
    }

    // 🔥 8. App lifecycle
    setupAppLifecycle();
}

/**
 * Laddar page + alla cores rekursivt och slår ihop dem
 * @param {string} pageFile
 * @returns {Object} merged config
 */
export async function resolveConfigChain(pageFile) {

    const visited = new Set();

    // 🔥 Ladda page först
    let config = await loadPageConfig(pageFile);

    visited.add(pageFile.toLowerCase());

    // 🔁 Traversera core-kedjan
    async function resolveCore(currentConfig) {

        if (!currentConfig.core) return currentConfig;

        const coreFile = currentConfig.core.toLowerCase();

        // 🚫 Loop-skydd
        if (visited.has(coreFile)) {
            console.warn("Core-loop upptäckt:", coreFile);
            return currentConfig;
        }

        visited.add(coreFile);

        const coreConfig = await loadCoreConfig(coreFile);

        // 🔁 Rekursivt gå djupare först
        const resolvedCore = await resolveCore(coreConfig);

        // 🔥 Merge: core → current
        return deepMerge(resolvedCore, currentConfig);
    }
    log1("Core chain:", [...visited]);
    return await resolveCore(config);
}

window.addEventListener("DOMContentLoaded", init);
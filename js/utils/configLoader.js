/**
 * @file configLoader.js
 * 
 */

import { PATHS } from "./path.js";

// wrapper-funktioner
export const loadPageConfig = (file) => fetchConfig(file, "page");
export const loadCoreConfig = (file) => fetchConfig(file, "core");

/**
 * Deep merge av objekt
 */
function mergeDeep(target, source) {
    const output = { ...target };

    for (const key in source) {
        if (
            source[key] &&
            typeof source[key] === "object" &&
            !Array.isArray(source[key])
        ) {
            output[key] = mergeDeep(target[key] || {}, source[key]);
        } else {
            output[key] = source[key];
        }
    }

    return output;
}

/**
 * Hämtar JSON-fil
 */
async function fetchConfig(file, type = "page") {

    let url;

    if (type === "core") {
        url = PATHS.configCore(file);
    } else {
        url = PATHS.configPage(file);
    }

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`Kunde inte ladda ${type}-config: ${file}`);
    }

    return await response.json();
}

/**
 * Laddar config + hanterar core + merge
 */
export async function loadConfigREMOWE(file) {

    let config = await fetchConfig(file, "page");

    // 🔥 Hantera core
    if (config.core) {

        const coreFile = config.core.toLowerCase();

        if (coreFile === file.toLowerCase()) {
            console.warn("Core pekar på sig själv:", coreFile);
            return config;
        }

        const coreConfig = await fetchConfig(coreFile);

        // 🔥 merge istället för replace
        config = mergeDeep(coreConfig, config);
    }

    return config;
}

/**
 * Laddar config baserat på HTML-fil
 */
export async function loadConfigFromHtml() {
log1("loadConfigFromHtml()")
    const htmlFile = window.location.pathname.split("/").pop();

    if (!htmlFile) {
        throw new Error("Kunde inte avgöra HTML-fil");
    }

    const jsonFile = htmlFile.replace(/\.html$/i, ".json");

    //return await loadConfig(jsonFile);
    return await fetchConfig(jsonFile, "core");
}
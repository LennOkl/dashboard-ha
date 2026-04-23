/**
 * @file dashboardPage.js
 *
 * Generisk dashboard-sida
 * Tar json-file som input för att skapa sida
 * ex Hem.json -> dashboard.html?config=Hem.json
 *
 */
import { fetchStates, connectWebSocket } from "../ha/ha-client.js";

export function createDashboardPage({ renderMap, updateMap, actions }) {

    // 🔥 ADD THIS
    let lastSeenStates = {};
    let localStates = {};
    let currentConfig = null;

    let disconnectWS = null;
    let isWSActive = false;

    async function loadStates() {
        const statesArray = await fetchStates();

        localStates = {};
        statesArray.forEach(s => localStates[s.entity_id] = s);
    }
    
    // Lägg en micro-[[debounce]]
    let updateScheduled = false;
    function scheduleUpdate() {
        if (updateScheduled) return;

        updateScheduled = true;

        requestAnimationFrame(() => {
            updateScheduled = false;

            // välj EN av dessa beroende på din strategi:
            refreshAll(); 
            // eller renderUI();
        });
    }
    
    function renderUI() {
        const container = document.getElementById("dashboard");
//        container.innerHTML = "";

        Object.entries(currentConfig.sections).forEach(([sectionName, items]) => {
            const section = document.createElement("div");
            section.className = "section";

            const title = document.createElement("h2");
            title.textContent = sectionName;
            section.appendChild(title);

            let currentType = null;
            let grid = null;

            items.forEach(item => {
            
                log1("ITEM TYPE:", item?.type);
                log1("RENDERER:", renderMap[item?.type]);
                
                if (!item || !item.type) return;
                //const entityId = item.entities?.[0] || null;
                const entityId = Array.isArray(item.entities)
                    ? item.entities[0]
                    : item.entity || null;
                
                const state = localStates[entityId];

                if (item.type !== currentType) {
                    currentType = item.type;
                    grid = document.createElement("div");
                    grid.className = "deviceGrid";
                    section.appendChild(grid);
                }

                const ctx = {
                    item,
                    state,
                    states: localStates,
                    actions,
                    config: currentConfig
                };

                const renderer = renderMap[item.type];
                if (!renderer) return;

                const element = renderer(ctx);
                if (!element) return;

                if (entityId) {
                    element.dataset.entity = entityId;
                }

                if (Array.isArray(element)) {
                    element.forEach(el => grid.appendChild(el));
                } else {
                    grid.appendChild(element);
                }
                
            });

            container.appendChild(section);
        });
    }

    function refreshAll() {
        document.querySelectorAll("[data-entity]").forEach(el => {
            const entityId = el.dataset.entity;
            const state = localStates[entityId];
            if (!state) return;

            const domain = entityId.split(".")[0];
            const updater = updateMap[domain];
            if (!updater) return;

            updater(el, state);
        });
    }
    
    // websocket handler
    function startWebSocket() {

        if (isWSActive) return;

        connectWebSocket((entityId, newState) => {
        
            // id="w2k9pd"
            //if (!newState) delete localStates[entityId];
            //else localStates[entityId] = newState;
            
            // 🔥 SKYDD: ignorera trasiga / ofullständiga events
            if (!newState || !newState.state) return;
            
            const prev = lastSeenStates[entityId];

            const isSame =
                prev &&
                prev.state === newState?.state &&
                prev.attributes?.media_title === newState?.attributes?.media_title &&
                prev.attributes?.volume_level === newState?.attributes?.volume_level;

            if (isSame) return; // 🔥 ignorera spam

            lastSeenStates[entityId] = newState;

            if (!newState) {
                delete localStates[entityId];
                return;
            }

            localStates[entityId] = newState;


            // 🔹 normal komponent
            const el = document.querySelector(`[data-entity="${entityId}"]`);
            if (el) {
                const domain = entityId.split(".")[0];
                const updater = updateMap[domain];
                if (updater) updater(el, newState);
            }
            
            scheduleUpdate();
            
            // 🔥 MEDIA (det som saknas)
            if (entityId.startsWith("media_player")) {
                const updater = updateMap["media_player"];
                if (updater) {
                    const el = document.querySelector(".media-group");
                    if (el) updater(el, localStates, actions);
                }
            }

        });

        isWSActive = true;
    }

    function stopWebSocket() {
        isWSActive = false;
    }

    async function render(config, app) {

        currentConfig = config;

        await loadStates();
        renderUI();

        startWebSocket();

        app.onAppResume(async () => {
            await loadStates();
            refreshAll();
            startWebSocket();
        });

        app.onAppPause(() => stopWebSocket());
        app.onDestroy(() => stopWebSocket());
    }
    
    return { render };
}


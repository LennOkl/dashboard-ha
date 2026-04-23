/**
 * @file switch.js
 * fixad till DOM-baserad update (el) 260407
 */
 
/**
 * Renderar en switch-enhet (brytare) med Toggle-knapp.
 *
 * Bygger DOM enligt v2 (flex + controls) så att layouten blir:
 * Namn till vänster, knapp till höger.
 *
 * @param {Object} item - Dashboard-konfiguration
 * @param {Object} state - State från Home Assistant
 * @param {Object} actions - Funktionsreferenser
 * @param {function(string):void} actions.toggle - Funktion för att toggla enheten
 * @returns {HTMLElement} DOM-element
 *
 * @see toggleLight
 */
export function renderSwitch(item, state, actions) {
    const entity = item.entities[0];
    
    const isUnavailable = !state || state.state === "unavailable";

    const container = document.createElement("div");
    container.className = "device switch";

    // Sätt ID (viktigt för update senare)
    container.id = `device_${entity.replace(/\./g, "_")}`;

    const name = document.createElement("div");
    name.className = "deviceName";
    name.textContent = item.name;

    const controls = document.createElement("div");
    controls.className = "controls";

    const button = document.createElement("button");
    button.classList.add("control");
    button.textContent = "Toggle";

    // State
    const on = state?.state === "on";

    if (on) {
        container.classList.add("on");
    } else {
        container.classList.add("off");
    }

    // Event
    button.addEventListener("click", () => {
        actions.toggle(entity);
    });

    controls.appendChild(button);

    container.appendChild(name);
    container.appendChild(controls);

    return container;
}

/**
 * Uppdaterar en switch i UI vid state-förändring
 *
 * @param {string} entity - entity_id
 * @param {Object} newState - nytt state
 */
export function updateSwitch(el, newState) {
    if (!el || !newState) return;

    const on = newState.state === "on";

    el.classList.toggle("on", on);
    el.classList.toggle("off", !on);

    log1("Updating switch:", el.dataset.entity, newState.state);
}
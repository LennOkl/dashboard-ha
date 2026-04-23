/**
 * @file sensor-group1.js
 * Renderar sensorer med temperatur, luftfuktighet och batteri
 */

import { openHistorySensor } from "../utils/history.js";

/**
 * Formaterar antal decimaler på siffror 
 * 
*/
function formatSensorValue(entityId, state) {
    if (!state) return "--";
    let num = 0
    let val = 0
    const unit = state.attributes?.unit_of_measurement || "";
    const raw = state.state;

    // temperatur → 1 decimal
    if (entityId.includes("temperatur")) {
        num = parseFloat(raw);
        val = isNaN(num) ? raw : num.toFixed(1);
        return `🌡 ${val}${unit}`;
    }

    // luftfuktighet
    if (entityId.includes("luftfuktighet")) {
        num = parseFloat(raw);
        val = isNaN(num) ? raw : num.toFixed(0);
        return `🌡 ${val}${unit}`;
    }

    // batteri
    if (entityId.includes("batteri")) {
        num = parseFloat(raw);
        val = isNaN(num) ? raw : num.toFixed(0);
        return `🌡 ${val}${unit}`;
    }
    
    // fallback
    return `${raw}${unit}`;
}

/**
 * Renderar en grupp sensorer
 * 
 * Visar temperatur, luftfuktighet och batterinivå.
 * Namn på vänster, värden på höger sida
 *
 * @param {Object} item
 * @param {Object} states
 * @returns {HTMLElement}
 */
export function renderSensorGroup1(item, states, actions) {
    
    const container = document.createElement("div");
    container.className = "device sensor";

    // Namn
    const name = document.createElement("div");
    name.className = "deviceName";
    name.textContent = item.name;
    container.appendChild(name);

    // Värden
    const controls = document.createElement("div");
    controls.className = "controls";

    item.entities.forEach(entityId => {
        const value = document.createElement("span");
        value.dataset.entity = entityId;

        const s = states[entityId];

        value.textContent = formatSensorValue(entityId, s);

        controls.appendChild(value);
    });
/*
    // 👇 history
    // const entity = item.entities[0];
    name.style.background = "red";
    name.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.openHistory(item.entities[0]);
        //actions.openHistory(entity, "sensor");
        log1("SENSOR CLICK:", item.entities);
    }); 
*/ 
    name.addEventListener("click", (e) => {
        const entity =
            item.entities.find(e => e.includes("temperatur")) ||
            item.entities[0];

        log1("SELECTED SENSOR:", entity);
        actions.openHistorySensor(entity);
    });


container.appendChild(controls);
    return container; 
    
} 


/**
 * Uppdaterar en sensor vid WS-event
 *
 * @param {HTMLElement} container - hela device-elementet
 * @param {Object} state - nytt state
 */
export function updateSensorGroup1(container, state) {
    if (!container || !state) return;

    const entityId = state.entity_id;
    
    const span = container.querySelector(`span[data-entity="${entityId}"]`);
    if (!span) return;

    span.textContent = formatSensorValue(entityId, state);
}


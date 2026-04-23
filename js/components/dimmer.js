/**
 * @file dimmer.js
 * fixad till DOM-baserad update (el) 260407
 */

import { guardInteraction } from "../utils/panelLock.js";
import { applyUnavailableState } from "../utils/deviceState.js";

import { openHistory } from "../utils/history.js";

/**
 * Renderar en dimmer-komponent
 * @param {Object} item
 * @param {Object} state
 * @param {Object} actions
 * @returns {HTMLElement}
 */
 export function renderDimmer(item, state, actions) {
 
    const isUnavailable = !state || state.state === "unavailable";
    
    const entity = item.entities[0];
    const isOn = state?.state === "on";
    
    const container = document.createElement("div");
    container.className = `device light ${isOn ? "on" : "off"}`;
    
    // ✅ NYCKELN (för updateUI)
    container.dataset.entity = entity;
    
    const safeId = entity.replace(/\./g, "_");
    container.id = `device_${safeId}`;

    const name = document.createElement("div");
    name.className = "deviceName";
    name.textContent = item.name;    

    const controls = document.createElement("div");
    controls.className = "controls";

    const sliderGroup = document.createElement("div");
    sliderGroup.className = "sliderGroup";

    const slider = document.createElement("input");
    slider.classList.add("control");
    slider.type = "range";
    slider.min = 0;
    slider.max = 100;

    const percent = document.createElement("span");
    percent.className = "percent";

    const brightness = state?.attributes?.brightness || 0;
    const pct = Math.round(brightness / 255 * 100);

    slider.value = pct;
    percent.textContent = pct + "%";

    slider.addEventListener("input", () => {
        percent.textContent = slider.value + "%";
    });

    slider.addEventListener("change", guardInteraction(() => {
        actions.setBrightness(entity, Number(slider.value));
    }));
    
    const button = document.createElement("button");
    button.classList.add("control");
    button.textContent = "Toggle";
    button.addEventListener("click", guardInteraction(() => {
        actions.toggle(entity);
    }));

    sliderGroup.appendChild(slider);
    sliderGroup.appendChild(percent);

    controls.appendChild(sliderGroup);
    controls.appendChild(button);

    container.appendChild(name);
    container.appendChild(controls);

    // 👇 HÄR history
    // const entity = item.entities[0];
    name.addEventListener("click", (e) => {
        e.stopPropagation();
        actions.openHistory(item.entities[0]);
        //actions.openHistory(item.entities[0], "dimmer");
        //actions.openHistory(entity, "dimmer");
    });

    return container;
}

/**
 * Uppdaterar en befintlig dimmer
 * @param {string} entity
 * @param {Object} state
 */
export function updateDimmer(el, state) {
    
    applyUnavailableState(el, state);
    
    if (!el || !state) return;

    const slider = el.querySelector("input[type=range]");
    const percent = el.querySelector(".percent");

    const isOnNow = state.state === "on";

    if (isOnNow) {
        const brightness = state.attributes?.brightness || 0;
        const pct = Math.round(brightness / 255 * 100);
        slider.value = pct;
        percent.textContent = pct + "%";
    }

    // Klass on/off
    if (isOnNow) {
        el.classList.add("on");
        el.classList.remove("off");
    } else {
        el.classList.add("off");
        el.classList.remove("on");
    }

    log1("Updating dimmer:", el.dataset.entity, state);
}
/*
ON → ON	slider uppdateras
OFF → ON	slider uppdateras
ON → OFF	❌ slider fryses
OFF → OFF	inget händer
*/
/**
 * @file cover.js
 */

import { applyUnavailableState } from "../utils/deviceState.js";

/**
 * Renderar ett cover (t.ex. rullgardin)
 *
 * @param {Object} item
 * @param {Object} state
 * @param {Object} actions
 * @returns {HTMLElement}
 */
export function renderCover(item, state, actions) {
    const entity = item.entities[0];
    
    const isUnavailable = !state || state.state === "unavailable";

    const container = document.createElement("div");
    container.className = "device cover";

    // 🔥 viktigt för update
    container.dataset.entity = entity;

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

    // 🔥 initial state
    const pos = state?.attributes?.current_position ?? 0;
    slider.value = pos;
    percent.textContent = pos + "%";

    slider.addEventListener("input", () => {
        percent.textContent = slider.value + "%";
    });

    slider.addEventListener("change", () => {
        actions.setCoverPosition(entity, Number(slider.value));
    });

    sliderGroup.appendChild(slider);
    sliderGroup.appendChild(percent);
    controls.appendChild(sliderGroup);

    // 🔥 buttons
    const buttonGroup = document.createElement("div");
    buttonGroup.className = "buttonGroup";

    const openBtn = document.createElement("button");
    const closeBtn = document.createElement("button");
    buttonGroup.classList.add("control");
    buttonGroup.appendChild(openBtn);
    buttonGroup.appendChild(closeBtn);

    container.appendChild(name);
    container.appendChild(controls);
    container.appendChild(buttonGroup);

    // 🔥 sätt initial UI
    updateCover(container, state);

    // 🔥 events
    openBtn.addEventListener("click", () => {
        const isOpening = openBtn.classList.contains("stop");

        if (isOpening) {
            actions.stopCover(entity);
        } else {
            actions.openCover(entity);
        }
    });

    closeBtn.addEventListener("click", () => {
        const isClosing = closeBtn.classList.contains("stop");

        if (isClosing) {
            actions.stopCover(entity);
        } else {
            actions.closeCover(entity);
        }
    });

    return container;
}

/**
 * Uppdaterar cover i UI vid state-förändring
 *
 * @param {HTMLElement} el
 * @param {Object} state
 */
export function updateCover(el, state) {
    
    applyUnavailableState(el, state);
    
    if (!el || !state) return;

    const slider = el.querySelector("input[type=range]");
    const percent = el.querySelector(".percent");
    const openBtn = el.querySelector(".buttonGroup button:first-child");
    const closeBtn = el.querySelector(".buttonGroup button:last-child");

    if (!slider || !percent || !openBtn || !closeBtn) return;

    const pos = state.attributes?.current_position ?? 0;

    // 🔥 uppdatera slider
    slider.value = pos;
    percent.textContent = pos + "%";

    const opening = state.state === "opening";
    const closing = state.state === "closing";

    const atMin = pos <= 0;
    const atMax = pos >= 100;

    // 🔥 text
    openBtn.textContent = opening ? "STOP" : "Öppna";
    closeBtn.textContent = closing ? "STOP" : "Stäng";

    // 🔥 state-klasser
    openBtn.classList.toggle("stop", opening);
    closeBtn.classList.toggle("stop", closing);

    openBtn.classList.toggle("dimmed", atMax && !opening);
    closeBtn.classList.toggle("dimmed", atMin && !closing);
}
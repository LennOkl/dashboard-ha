/**
 * @file deviceState.js
 *
 * Visa när en device är offline
 */

/**
 * Hanterar unavailable-state för en device
 *
 * @param {HTMLElement} el
 * @param {Object} state
 */
export function applyUnavailableState(el, state) {
    if (!el) return;

    const isUnavailable = !state || state.state === "unavailable";

    el.classList.toggle("unavailable", isUnavailable);

    const name = el.querySelector(".deviceName");
    if (!name) return;

    // ta bort gammal ikon
    const oldIcon = name.querySelector(".offlineIcon");
    if (oldIcon) oldIcon.remove();

    // lägg till ny ikon
    if (isUnavailable) {
        const icon = document.createElement("span");
        icon.textContent = " ⛔";
        icon.className = "offlineIcon";
        name.appendChild(icon);
    }
}
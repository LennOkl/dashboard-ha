/**
 * Skapar standard-container för en device
 *
 * @param {string} name - Visningsnamn
 * @param {string} classes - Extra CSS-klasser
 * @param {string} [id] - Optional ID
 * @returns {HTMLElement}
 */
export function createDeviceContainer(name, classes, id = "") {
    const container = document.createElement("div");
    container.className = `device ${classes}`;

    if (id) container.id = id;

    const title = document.createElement("div");
    title.className = "deviceName";
    title.textContent = name;

    container.appendChild(title);

    return container;
}


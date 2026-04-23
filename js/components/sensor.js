/**
 * @file sensor.js Används denna överhuvudtaget, se sensor-group1.js
 */
 
 export function renderSwitch(item, state, actions) {
    const entity = item.entities[0];
    const safeId = entity.replace(/\./g, "_");

    const on = state?.state === "on";
    
    const isUnavailable = !state || state.state === "unavailable";

    const container = document.createElement("div");
    container.className = `device switch ${on ? "on" : "off"}`;
    container.id = `device_${safeId}`;

    const name = document.createElement("div");
    name.className = "deviceName";
    name.textContent = item.name;

    const right = document.createElement("div");
    right.className = "deviceRight";

    const button = document.createElement("button");
    button.textContent = "Toggle";
    button.onclick = () => actions.toggle(entity);

    right.appendChild(button);
    container.append(name, right);

    return container;
}
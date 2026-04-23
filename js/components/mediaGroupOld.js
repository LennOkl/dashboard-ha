/**
 * @file mediaGroup.js
 * 
 */

/**
 * Grupperar mediaspelare som spelar samma sak
 * 
 *
 */
export function renderMediaGroup(ctx) {

    const container = document.createElement("div");
    container.className = "media-group";

    updateMediaGroup(container, ctx.states, ctx.actions);

    return container;
}


export function updateMediaGroup(container, states, actions) {
    if (!container) return;
    container._hasRenderedOnce = true;

    // 🔥 blockera update under drag
    if (container._isDraggingGlobal) return;

    const players = Object.values(states || {})
        .filter(e => e?.entity_id?.startsWith("media_player"))
        .filter(e => ["playing", "paused", "idle", "buffering"].includes(e.state));

    if (!players.length) {
        // 🔥 gör inget om vi redan renderat något tidigare
        if (container._hasRenderedOnce) return;

        container.innerHTML = "Inga aktiva spelare";
        return;
    }

    const groups = groupPlayers(players);

    const activeIds = [];

    groups.forEach(group => {

        const leader =
            group.players.find(p => p.attributes?.group_leader === p.entity_id)
            || group.players[0];

        const id = leader.entity_id;
        activeIds.push(id);

        // 🔥 hitta befintlig rad
        let row = container.querySelector(`[data-entity="${id}"]`);

        // =========================
        // 🟢 CREATE (EN GÅNG)
        // =========================
        row = container.querySelector(`[data-entity="${id}"]`);

        let isNew = false;

        // 🔥 skapa rad om saknas
        if (!row) {
            row = document.createElement("div");
            row.className = "media-player";
            row.dataset.entity = id;
            container.appendChild(row);
            isNew = true;
        }

        // 🔥 hämta / skapa struktur
        let titleEl = row.querySelector(".media-title");
        let devicesEl = row.querySelector(".media-devices");
        let controls = row.querySelector(".media-controls");

        // 🔥 om gammal DOM → bygg om
        if (!titleEl || !devicesEl || !controls) {
            row.innerHTML = "";

            titleEl = document.createElement("div");
            titleEl.className = "media-title";

            devicesEl = document.createElement("div");
            devicesEl.className = "media-devices";

            controls = document.createElement("div");
            controls.className = "media-controls";

            row.appendChild(titleEl);
            row.appendChild(devicesEl);
            row.appendChild(controls);

            isNew = true; // 🔥 viktigt!
        }

        // =========================
        // 🎛 CREATE CONTROLS (EN GÅNG)
        // =========================
        if (isNew) {

            const features = leader.attributes?.supported_features ?? 0;

            if (features & 16) {
                const prev = document.createElement("button");
                prev.textContent = "⏮";
                prev.onclick = () => actions?.prev?.(id);
                controls.appendChild(prev);
            }

            if (features & (1 | 16384)) {
                const play = document.createElement("button");
                play.textContent = "⏯";
                play.onclick = () => actions?.playPause?.(id);
                controls.appendChild(play);
            }

            if (features & 32) {
                const next = document.createElement("button");
                next.textContent = "⏭";
                next.onclick = () => actions?.next?.(id);
                controls.appendChild(next);
            }

            if (features & 4096) {
                const stop = document.createElement("button");
                stop.textContent = "⏹";
                stop.onclick = () => actions?.stop?.(id);
                controls.appendChild(stop);
            }

            // 🔊 volume
            if (features & 4) {
                const volume = document.createElement("input");
                volume.type = "range";
                volume.min = 0;
                volume.max = 1;
                volume.step = 0.01;

                let isDragging = false;

                volume.addEventListener("pointerdown", () => {
                    isDragging = true;
                    container._isDraggingGlobal = true;
                });

                volume.addEventListener("pointerup", () => {
                    isDragging = false;
                    container._isDraggingGlobal = false;

                    const value = parseFloat(volume.value);
                    //actions?.setVolume?.(id, value);
                    
                    const ids = group.players.map(p => p.entity_id);

                    const newValue = parseFloat(volume.value);
                    const oldValue = leader.attributes?.volume_level ?? 0;
                    const delta = newValue - oldValue;

                    const values = group.players.map(p => {
                        const current = p.attributes?.volume_level ?? 0;
                        let next = current + delta;
                        return Math.max(0, Math.min(1, next));
                    });
                    
                    actions?.setVolume?.(ids, values);
                    
                });

                volume.addEventListener("pointerleave", () => {
                    isDragging = false;
                    container._isDraggingGlobal = false;
                });

                row._volumeEl = volume;
                row._isDraggingVolume = () => isDragging;

                controls.appendChild(volume);
            }
        }

        // =========================
        // 🔵 UPDATE (VARJE GÅNG)
        // =========================

        titleEl = row.querySelector(".media-title");
        devicesEl = row.querySelector(".media-devices");

        // 🔥 fallback om gammal DOM finns
        if (!titleEl || !devicesEl) {
           // row.innerHTML = "";

            titleEl = document.createElement("div");
            titleEl.className = "media-title";

            devicesEl = document.createElement("div");
            devicesEl.className = "media-devices";

            const controls = document.createElement("div");
            controls.className = "media-controls";

            row.appendChild(titleEl);
            row.appendChild(devicesEl);
            row.appendChild(controls);
        }
        
        titleEl.textContent = group.title || "Okänd media";

        // 🔥 device names
        let deviceNames = group.players
            .map(p => p.attributes?.friendly_name)
            .filter(Boolean);

        deviceNames = [...new Set(deviceNames)];

        if (leader.attributes?.group_members) {
            deviceNames = deviceNames.filter(
                name => name !== leader.attributes?.friendly_name
            );
        }

        if (!deviceNames.length) {
            deviceNames = [leader.attributes?.friendly_name];
        }

        devicesEl.textContent = deviceNames.join(" • ");

        // 🔊 uppdatera volym (endast om man inte drar)
        if (row._volumeEl && !row._isDraggingVolume()) {
            row._volumeEl.value = leader.attributes?.volume_level ?? 0;
        }
    });

    // =========================
    // 🧹 TA BORT GAMLA
    // =========================
    container.querySelectorAll(".media-player").forEach(row => {
        if (!activeIds.includes(row.dataset.entity)) {
            row.remove();
        }
    });
}

/**
 * Grupperar spelare baserat på media
 */
function groupPlayers(players) {
    const groups = {};

    players.forEach(p => {

        const members = p.attributes?.group_members;

        let key;

        // 🔥 1. Riktig grupp (om flera medlemmar)
        if (Array.isArray(members) && members.length > 1) {
            key = [...members].sort().join("|");
        } 
        else {
            // 🔥 2. fallback: gruppera på innehåll
            key =
                (p.attributes?.media_content_id || "") +
                "|" +
                (p.attributes?.media_title || "");
        }

        if (!groups[key]) {
            groups[key] = {
                players: [],
                title: p.attributes?.media_title || "Okänd media"
            };
        }

        groups[key].players.push(p);
    });

    return Object.values(groups);
}

function renderGroup(group, actions) {

    const container = document.createElement("div");
    container.className = "media-group-item";

    const leader =
        group.players.find(p => p.attributes?.group_leader === p.entity_id)
        || group.players[0];
    
    // 🎵 Titel
    const title = document.createElement("div");
    title.className = "media-title";
    title.textContent = group.title || "Okänd media";

    // 🔊 Enheter
    const devices = document.createElement("div");
    devices.className = "media-devices";
    devices.textContent = group.players
        .map(p => p.attributes?.friendly_name)
        .join(" • ");

    // 🎛 Controls
    const controls = document.createElement("div");
    controls.className = "media-controls";

    const id = group.players?.[0]?.entity_id;
    if (!id) return container;

    const btn = document.createElement("button");
    btn.textContent = "⏯";
    btn.onclick = () => actions?.playPause?.(id);
    //btn.onclick = () => actions.playPause(id);
    
    controls.appendChild(btn);

    container.appendChild(title);
    container.appendChild(devices);
    container.appendChild(controls);

    return container;
} 

function renderSinglePlayer(player, actions) {

    const container = document.createElement("div");
    container.className = "media-player";

    const title = document.createElement("div");
    title.textContent = player.attributes?.media_title || "Ingen media";

    const name = document.createElement("div");
    name.textContent = player.attributes?.friendly_name;

    const controls = document.createElement("div");

    const id = player.entity_id;

    const btn = document.createElement("button");
    btn.textContent = "⏯";
    btn.onclick = () => actions?.playPause?.(id);

    controls.appendChild(btn);

    container.appendChild(title);
    container.appendChild(name);
    container.appendChild(controls);

    return container;
}
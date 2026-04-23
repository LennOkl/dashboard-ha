/**
 * @file mediaGroup.js
 * 
 */

import { mediaJoin, mediaUnjoin } from "../ha/ha-client.js";

import {
    getAllSpeakers,
    setAllSpeakers,
    findNewSpeakers,
    handleSpeakerSelection
} from "../components/data/speakers.js";

import { 
    groupPlayers,
    getAverageVolume,
    updateSliderFromSelection,
    openSpeakerSelector ,
    applySpeakerSelection
} from "../utils/mediaTools.js";

/**
 * Renderar spelare
 */
export function renderMediaGroup(ctx) {

    const container = document.createElement("div");
    container.className = "media-group";
    
    updateMediaGroup(container, ctx.states, ctx.actions);

    return container;
}

/**
 * Updaterar spelare
 */
export function updateMediaGroup(container, states, actions) {
    if (!container) return;
    container._hasRenderedOnce = true;

    const players = Object.values(states || {})
        .filter(e => e?.entity_id?.startsWith("media_player"))
        .filter(e => {
            const a = e.attributes || {};
            
            log2("FILTER CHECK:", e.entity_id, e.state, e.attributes);
            
            return (
                e.state === "playing" ||
                e.state === "paused" ||
                e.state === "buffering" ||

                // 🔥 fallback: har faktisk media
                a.media_title ||
                a.app_name ||
                a.media_content_id
                
            );
        });

    if (!players.length) {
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

        // =========================
        // 🟢 CREATE / GET ROW
        // =========================
        let row = container.querySelector(`[data-entity="${id}"]`);
        let isNew = false;

        if (!row) {
            row = document.createElement("div");
            row.className = "media-player";
            row.dataset.entity = id;
            container.appendChild(row);
            isNew = true;
        }
        
        // 🔥 GUARANTEE: alltid finns
        if (!row._selected) {
            row._selected = new Set(group.players.map(p => p.entity_id));
        }

        // 🔄 SYNKA selection (lägg till/ta bort spelare)
        const currentIds = new Set(group.players.map(p => p.entity_id));

        for (const selId of [...row._selected]) {
            if (!currentIds.has(selId)) {
                row._selected.delete(selId);
            }
        }
        
        // =========================
        // 🧱 STRUCTURE
        // =========================
        let titleEl = row.querySelector(".media-title");
        let devicesEl = row.querySelector(".media-devices");
        let controls = row.querySelector(".media-controls");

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

            isNew = true;
        }

        // =========================
        // 🎛 CONTROLS (EN GÅNG)
        // =========================
        if (isNew) {
            const features = leader.attributes?.supported_features ?? 0;
            
            if (features & 16) {
                const btn = document.createElement("button");
                btn.textContent = "⏮";
                btn.onclick = () => actions?.prev?.(id);
                controls.appendChild(btn);
            }

            if (features & (1 | 16384)) {
                const btn = document.createElement("button");
                btn.textContent = "⏯";
                btn.onclick = () => actions?.playPause?.(id);
                controls.appendChild(btn);
            }

            if (features & 32) {
                const btn = document.createElement("button");
                btn.textContent = "⏭";
                btn.onclick = () => actions?.next?.(id);
                controls.appendChild(btn);
            }

            if (features & 4096) {
                const btn = document.createElement("button");
                btn.textContent = "⏹";
                btn.onclick = () => actions?.stop?.(id);
                controls.appendChild(btn);
            }

            // 🔊 VOLUME
            if (features & 4) {
                const volume = document.createElement("input");
                volume.type = "range";
                volume.min = 0;
                volume.max = 1;
                volume.step = 0.01;

                let isDragging = false;

                volume.addEventListener("pointerdown", () => {
                    isDragging = true;
                });

                volume.addEventListener("pointerup", () => {
                    isDragging = false;

                    const newValue = parseFloat(volume.value);
                    const oldAvg = getAverageVolume(group, row._selected);
                    const delta = newValue - oldAvg;

                    // 🔥 använd selection + hoppa över inaktiva
                    row._selected.forEach(id => {

                        const p = group.players.find(p => p.entity_id === id);

                        if (!p) return; // 🔥 ej aktiv → hoppa över

                        let next = (p.attributes?.volume_level ?? 0) + delta;
                        next = Math.max(0, Math.min(1, next));

                        actions?.setVolume?.(id, next);
                    });
                });

                row._volumeEl = volume;
                row._isDraggingVolume = () => isDragging;

                controls.appendChild(volume);
                
                // Lägg knapp efter slider
                const btn = document.createElement("button");
                btn.textContent = "🔊";

                btn.onclick = () => {
                    
                    let allSpeakers = getAllSpeakers();

                    const activeSpeakers = group.players.map(p => ({
                        id: p.entity_id,
                        name: p.attributes?.friendly_name
                    }));

                    const newSpeakers = findNewSpeakers(activeSpeakers, allSpeakers)
                        .map(s => ({
                            id: s.id,
                            name: s.name || s.id
                        }));

                    openSpeakerSelector({
                        allSpeakers,
                        newSpeakers,
                        selected: row._selected,
                        leaderId: leader.entity_id,
                        /*
                        onAddNew: (added) => {
                            allSpeakers = [...allSpeakers, ...added]; // 🔥 uppdatera lokal kopia
                            setAllSpeakers(allSpeakers);              // 🔥 spara
                        }, välj en av dessa*/
                        
                        onAddNew: (added) => { // sparar ej dubletter
                            const existingIds = new Set(allSpeakers.map(s => s.id));

                            const filtered = added.filter(s => !existingIds.has(s.id));

                            allSpeakers = [...allSpeakers, ...filtered];

                            setAllSpeakers(allSpeakers);
                        },

                        onConfirm: (newSelection) => {

                            // 🔥 APPLY till HA / MA
                            applySpeakerSelection(group, newSelection, actions);

                            // 🔄 uppdatera lokal state
                            row._selected = newSelection;

                            // 🔄 UI
                            updateSliderFromSelection(row, group);

                            devicesEl.querySelectorAll("span").forEach(span => {
                                const id = span.dataset.entity;
                                span.classList.toggle("active", row._selected.has(id));
                            });
                        }
                        
                    });
                };

                controls.appendChild(btn);
                
            }
        }

        // =========================
        // 🔵 UPDATE
        // =========================

        const title =
            leader.attributes?.media_title ||
            leader.attributes?.app_name ||
            leader.attributes?.friendly_name ||
            "Ingen media";

        const subtitle =
            leader.attributes?.media_artist || "";

        titleEl.textContent = subtitle
            ? `${title} – ${subtitle}`
            : title;
            
        log2("ATTR:", leader.attributes);

        // 🔊 DEVICES (ALLA visas!)
        devicesEl.innerHTML = "";

        group.players
            .filter(p =>
                !Array.isArray(p.attributes?.group_members) ||
                p.attributes.group_members.length <= 1
            )
            .forEach(p => {
                
                // Spelarens innehåll (text, iconer, etc)
                const name = p.attributes?.friendly_name;
                if (!name) return;

                const el = document.createElement("span");
                el.textContent = name;
                
                // 🔥 bättre koppling (slipper find())
                el.dataset.entity = p.entity_id;

                el.className = "media-device";
                
                // 🎨 initial färg
                const isSelected = row._selected.has(p.entity_id);
                //el.style.color = isSelected ? "white" : "#888";
                el.classList.toggle("active", isSelected);

                // =========================
                // 🧠 CLICK HANDLER
                // =========================
                el.onclick = () => {

                    handleSpeakerSelection(
                        row._selected,
                        group.players,
                        p.entity_id
                    );

                    // 🔊 uppdatera slider direkt
                    updateSliderFromSelection(row, group);

                    // 🔄 uppdatera färger
                    devicesEl.querySelectorAll("span").forEach(span => {
                        const id = span.dataset.entity;
                        span.classList.toggle("active", row._selected.has(id));
                    });
                };

                devicesEl.appendChild(el);
            });

        // 🔊 SLIDER UPDATE
        if (row._volumeEl && !row._isDraggingVolume()) {
            updateSliderFromSelection(row, group);
        }

    });

    // =========================
    // 🧹 CLEANUP
    // =========================
    container.querySelectorAll(".media-player").forEach(row => {
        if (!activeIds.includes(row.dataset.entity)) {
            row.remove();
        }
    });
}


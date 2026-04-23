/**
 * @file mediaTools.js
 * 
 */

/**
 * Grupperar spelare 
 */
export function groupPlayers(players) {
    const groups = {};

    players.forEach(p => {

        const key =
            (p.attributes?.media_content_id || "") +
            "|" +
            (p.attributes?.media_title || "") +
            "|" +
            (p.attributes?.app_name || "");

        if (!groups[key]) {
            groups[key] = {
                players: [],
                title: p.attributes?.media_title || "Ingen media"
            };
        }
        log2("groupPlayers():", 
            "media_content_id:", p.attributes?.media_content_id,
            ", media_title;", p.attributes?.media_title, 
            ", app_name:", p.attributes?.app_name
        );
        
        groups[key].players.push(p);
    });

    return Object.values(groups);
}

/**
 * Beräknar medelvärdet av volymen för alla azktiva högtalare
 */
export function getAverageVolume(group, selectedSet) {
    const selected = group.players.filter(p =>
        selectedSet.has(p.entity_id)
    );

    if (!selected.length) return 0;

    const sum = selected.reduce((acc, p) => {
        return acc + (p.attributes?.volume_level ?? 0);
    }, 0);

    return sum / selected.length;
}

/**
 * Uppdaterar slidern med medelvärdet av
 * alla volymer av selecterade högtalare
 */
export function updateSliderFromSelection(row, group) {
    if (!row._volumeEl) return;

    const avg = getAverageVolume(group, row._selected);
    row._volumeEl.value = avg;
}

/**
 * Hanterar selection av högtalare i en grupp
 *
 * Regler:
 * 1. Alla valda → klick = solo
 * 2. En vald:
 *    - klick på samma → alla
 *    - klick på annan → lägg till
 * 3. Annars → normal toggle
 *
 * @param {Set<string>} selected - Nuvarande selection (row._selected)
 * @param {Array} players - Lista med spelare (group.players)
 * @param {string} clickedId - entity_id för klickad spelare
 */
export function handleSpeakerSelection(selected, players, clickedId) {

    const total = players.length;
    const count = selected.size;

    // 🟢 Alla valda → solo
    if (count === total) {
        selected.clear();
        selected.add(clickedId);
        return;
    }

    // 🟡 En vald
    if (count === 1) {

        if (selected.has(clickedId)) {
            // klick på samma → välj alla
            players.forEach(p => selected.add(p.entity_id));
        } else {
            // klick på annan → lägg till
            selected.add(clickedId);
        }

        return;
    }

    // 🔵 Normal toggle
    if (selected.has(clickedId)) {
        selected.delete(clickedId);
    } else {
        selected.add(clickedId);
    }
}

// openSpeakerSelector.js
export function openSpeakerSelector({
    allSpeakers,
    newSpeakers = [],
    selected,
    leaderId,        // 🔥 NY
    onConfirm,
    onAddNew,
    onJoin,          // 🔥 NY
    onUnjoin         // 🔥 NY
}) {

    const tempSelected = new Set(selected);

    const modal = document.createElement("div");
    modal.className = "speaker-modal";

    const box = document.createElement("div");
    box.className = "speaker-box";

    const list = document.createElement("div");

    const combined = [
        ...allSpeakers.map(s => ({ ...s, isNew: false })),
        ...newSpeakers.map(s => ({ ...s, isNew: true }))
    ];

    combined.forEach(s => {

        const row = document.createElement("div");
        row.className = "speaker-row";
        if (s.isNew) row.classList.add("new");

        row.dataset.entity = s.id;

        const label = document.createElement("label");

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = tempSelected.has(s.id);

        cb.onchange = () => {

            if (cb.checked) {
                tempSelected.add(s.id);

                // 🔥 JOIN direkt i HA
                if (onJoin && leaderId && s.id !== leaderId) {
                    onJoin(leaderId, s.id);
                }

            } else {
                tempSelected.delete(s.id);

                // 🔥 UNJOIN direkt i HA
                if (onUnjoin) {
                    onUnjoin(s.id);
                }
            }
        };

        label.appendChild(cb);
        label.append(" " + (s.name || s.id));

        row.appendChild(label);

        // ➕ NY SPEAKER
        if (s.isNew) {
            const btn = document.createElement("button");
            btn.textContent = "Lägg till";

            btn.onclick = () => {

                onAddNew?.([s]);

                tempSelected.add(s.id);

                // 🔥 JOIN direkt
                if (onJoin && leaderId) {
                    onJoin(leaderId, s.id);
                }

                cb.checked = true;

                btn.remove();
                row.classList.remove("new");
                row.classList.add("saved");
            };

            row.appendChild(btn);
        }

        list.appendChild(row);
    });

    box.appendChild(list);

    // =========================
    // OK / CANCEL
    // =========================

    const actions = document.createElement("div");
    actions.className = "speaker-actions";

    const ok = document.createElement("button");
    ok.textContent = "OK";

    ok.onclick = () => {
        onConfirm?.(tempSelected);
        modal.remove();
    };

    const cancel = document.createElement("button");
    cancel.textContent = "Cancel";
    cancel.onclick = () => modal.remove();

    actions.appendChild(ok);
    actions.appendChild(cancel);

    box.appendChild(actions);

    modal.appendChild(box);
    document.body.appendChild(modal);
}

/**
 * Sätter högtalargrupp korrekt (MA / HA kompatibelt)
 * 
 * @param {Object} group - grupp från groupPlayers
 * @param {Set<string>} selection - valda entity_id
 * @param {Object} actions - actions från media.js
 */
export function applySpeakerSelection(group, newSelection, actions) {

    if (!group?.players?.length) return;

    const leader =
        group.players.find(p => p.attributes?.group_leader === p.entity_id)
        || group.players[0];

    const leaderId = leader.entity_id;

    const currentIds = new Set(group.players.map(p => p.entity_id));

    const members = [...newSelection].filter(id => id !== leaderId);

    const toJoin = members.filter(id => !currentIds.has(id));
    const toRemove = [...currentIds].filter(id => !newSelection.has(id));

    log2("LEADER:", leader.entity_id);
    log2("TO JOIN:", toJoin);
    log2("TO REMOVE:", toRemove);

    if (toJoin.length) {
        actions?.join?.(leaderId, toJoin);
    }

    toRemove.forEach(id => {
        actions?.unjoin?.(id);
    });
}


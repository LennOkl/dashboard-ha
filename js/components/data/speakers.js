/**
 * @file: speakers.js
 */

let allSpeakers = [];

/**
 * Init (valfri: ladda från localStorage)
 */
export function loadSpeakers() {
    const saved = localStorage.getItem("speakers");
    if (saved) {
        allSpeakers = JSON.parse(saved);
    }
}

/**
 * Hämta alla sparade speakers (JSON)
 */
export function getAllSpeakers() {
    return allSpeakers;
}

/**
 * Sätt + spara
 */
export function setAllSpeakers(list) {
    allSpeakers = list;
    localStorage.setItem("speakers", JSON.stringify(allSpeakers));
}

/**
 * Hitta nya speakers (finns i spelare men ej i JSON)
 */
export function findNewSpeakers(activeSpeakers, allSpeakers) {

    const knownIds = new Set(
        allSpeakers.map(s => s.id)
    );

    return activeSpeakers
        .filter(s => s.id && !knownIds.has(s.id))
        .map(s => ({
            id: s.id,
            name: s.name || s.id
        }));
}

/**
 * Hanterar selection av högtalare enligt avancerad toggle-logik
 *
 * @param {Set<string>} selected - nuvarande valda entity_ids
 * @param {Array} players - lista av aktiva players
 * @param {string} clickedId - entity_id som klickades
 */
export function handleSpeakerSelection(selected, players, clickedId) {

    const allIds = players.map(p => p.entity_id);
    const total = allIds.length;
    const selectedCount = selected.size;

    const isSelected = selected.has(clickedId);

    // =========================
    // 🧠 SPECIALFALL
    // =========================

    // 🔹 Alla valda → isolera klickad
    if (selectedCount === total && isSelected) {
        selected.clear();
        selected.add(clickedId);
        return;
    }

    // 🔹 Endast en vald → klick på den → välj alla
    if (selectedCount === 1 && isSelected) {
        allIds.forEach(id => selected.add(id));
        return;
    }

    // =========================
    // 🔁 STANDARD TOGGLE
    // =========================

    if (isSelected) {
        selected.delete(clickedId);
    } else {
        selected.add(clickedId);
    }
}
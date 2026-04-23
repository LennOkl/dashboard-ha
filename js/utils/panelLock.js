/**
 * @file panelLock.js
 * Hanterar låsning/upplåsning av dashboard-interaktioner
 */

let isUnlocked = false;
let unlockTimer = null;
let unlockDuration = 10000; // ms

/**
 * Initiera panel lock
 *
 * @param {Object} options
 * @param {number} [options.duration=10000] - upplåsningstid i ms
 */
export function initPanelLock({ duration = 10000 } = {}) {
    unlockDuration = duration;
    applyLockState();
}

/**
 * Låser upp panelen
 */
export function unlockPanel() {
    log5("unlockPanel");

    isUnlocked = true;
    applyLockState();
    resetUnlockTimer();
}

/**
 * Låser panelen
 */
export function lockPanel() {
    log5("lockPanel");

    isUnlocked = false;
    applyLockState();
}

/**
 * Returnerar om panelen är upplåst
 *
 * @returns {boolean}
 */
export function isPanelUnlocked() {
    return isUnlocked;
}

/**
 * Wrapper för att skydda interaktioner
 *
 * @param {Function} fn
 * @returns {Function}
 */
export function guardInteraction(fn) {
    return function (...args) {

        if (!isUnlocked) {
            log5("BLOCKED (locked)");
            return;
        }

        resetUnlockTimer();
        return fn.apply(this, args);
    };
}

/**
 * Resetar unlock-timer
 */
function resetUnlockTimer() {
    if (unlockTimer) clearTimeout(unlockTimer);

    unlockTimer = setTimeout(() => {
        lockPanel();
    }, unlockDuration);
}

/**
 * Applicerar UI-state (låst/upplåst)
 */
function applyLockState() {
    const sections = document.querySelectorAll(".section");

    sections.forEach(sec => {
        sec.classList.toggle("unlocked", isUnlocked);
    });

    document.body.classList.toggle("locked", !isUnlocked);
}
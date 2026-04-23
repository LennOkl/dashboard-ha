/**
 * @file utils.js
 */

/**
 * Global debug-flagga
 * @type {boolean}
 */
window.DEBUG1 = false;
window.DEBUG2 = true; //webSocket, media
window.DEBUG3 = false;
window.DEBUG4 = false;
window.DEBUG5 = false;
 
/**
 * Skriver debug-information till konsolen.
 *
 * Använd: 'import {} from "./utils/utils.js";'
 *
 * Loggar med prefix
 * @param {...any} args
 * @returns {void}
 */
export function log1(...args){
    if (!window.DEBUG1) return;
    console.log("    ", ...args);
}
export function log2(...args){
    if (!window.DEBUG2) return;
    console.log("[log2:]", ...args);
}
export function log3(...args){
    if (!window.DEBUG3) return;
    console.log("[log3:]", ...args);
}
export function log4(...args){
    if (!window.DEBUG4) return;
    console.log("[log4:]", ...args);
}
export function log5(...args){
    if (!window.DEBUG5) return;
    console.log("[log5:]", ...args);
}

// Gör även global gör så ingen "import" behövs
window.log1 = log1;
window.log2 = log2;
window.log3 = log3;
window.log4 = log4;
window.log5 = log5;
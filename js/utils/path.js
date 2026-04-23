/**
 * @file path.js
 *
 */

/**
 * Förenklar användning av sökvägar
 * Använd:
 * fetch(PATHS.headers(jsonFile));
 * fetch(PATHS.config(file));
 */
export const PATHS = {
    config: (file) => buildPath(`config/${file}`),

    configPage: (file) => buildPath(`config/page/${file.toLowerCase()}`),

    configCore: (file) => buildPath(`config/core/${file.toLowerCase()}`),

    headers: (file) => buildPath(`js/lib/headers/${file}`)
};

/**
 * Returnerar base path (mappen där HTML-filen ligger)
 * Ex:
 * /site1/dashboard2/v3/dashboard.html
 * → /site1/dashboard2/v3/
 */
export function getBasePath() {
    return window.location.pathname.replace(/\/[^/]*$/, "/");
}

/**
 * Bygger en absolut URL inom appen
 */
export function buildPath(relativePath) {
    return getBasePath() + relativePath;
}
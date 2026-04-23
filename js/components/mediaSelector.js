/**
 * @file mediaSelector.js
 * 
 */

/**
    * 
 * 
 *
 */
export function renderMediaSelector(ctx) {

    const { config } = ctx;
    const mediaConfig = config.media || { sources: [], outputs: [] };

    const container = document.createElement("div");
    container.className = "media-selector";

    // --- SOURCES ---
    mediaConfig.sources.forEach(src => {

        const btn = document.createElement("button");
        btn.textContent = src.name;

        btn.onclick = () => {
            log1("Vald source:", src);
        };

        container.appendChild(btn);
    });

    // --- OUTPUTS ---
    mediaConfig.outputs.forEach(out => {

        const btn = document.createElement("button");
        btn.textContent = out.name;

        btn.onclick = () => {
            log1("Vald output:", out);
        };

        container.appendChild(btn);
    });

    return container;
}
/**
 * @file media.js
 * Renderar Media-sidan med aktiva spelare och kontroller
 */
// import { connectWebSocket } from "../ha/ha-client.js";
log1("🔥 NEW MEDIA.JS LOADED 🔥");
import { safeCallService } from "../ha/ha-client.js";

let socketInitialized = false;

export function render(config, ctx) {
    const entityMap = ctx.entityMap;
    return renderMediaPage(config, entityMap);
}
/**
 * Renderar hela mediasidan
 */
export function renderMediaPage(config, entityMap) {
    log5("renderMediaPage");

    const dashboard = document.getElementById("dashboard");

    Object.entries(config.sections).forEach(([title, items]) => {

        const section = document.createElement("div");
        section.className = "section";

        const h2 = document.createElement("h2");
        h2.textContent = title;
        section.appendChild(h2);

        items.forEach(item => {

            switch (item.type) {

                case "media_players": {
                    const container = document.createElement("div");
                    container.id = "mediaPlayersContainer";
                    container.appendChild(renderActivePlayers(entityMap));
                    section.appendChild(container);
                    break;
                }

                case "media_selector":
                    section.appendChild(renderMediaStart(config.media));
                    break;

                default:
                    console.warn("Okänd section:", item.type);
            }
        });

        dashboard.appendChild(section);
    });
}

/**
 * Renderar startpanelen
 */
function renderMediaStart(mediaConfig) {
    const section = document.createElement("div");
    section.className = "media-start";

    section.appendChild(renderMediaSources(mediaConfig.sources));
    section.appendChild(renderMediaOutputs(mediaConfig));

    const ok = document.createElement("button");
    ok.textContent = "OK";
    ok.onclick = () => startMedia(mediaConfig);

    section.appendChild(ok);
    return section;
}

/**
 * Renderar aktiva spelare
 */
export function renderActivePlayers(entityMap) {
    
    const section = document.createElement("div");
    section.id = "activePlayersContainer";
    section.className = "active-players";

    // ✅ loading korrekt placerad
    if (!entityMap || Object.keys(entityMap).length === 0) {
        const loading = document.createElement("div");
        loading.textContent = "Laddar...";
        section.appendChild(loading);
        return section;
    } 
   
    const players = Object.values(entityMap || {})
        .filter(e => e.entity_id.startsWith("media_player"))
        .filter(e => e.state === "playing" || e.state === "paused");

    if (!players.length) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "Inga aktiva spelare";
        section.appendChild(empty);
        return section;
    }

    const groups = groupPlayers(players);

    groups.forEach(group => {
        const leader = group.players[0];
        const row = document.createElement("div");
        row.className = "media-player";

        const mediaRow = document.createElement("div");
        mediaRow.className = "media-row";

        if (group.artwork) {
            const img = document.createElement("img");
            img.src = group.artwork;
            img.className = "media-art";
            mediaRow.appendChild(img);
        }

        const info = document.createElement("div");
        info.className = "media-info";
        const title = document.createElement("div");
        title.textContent = group.title;
        const names = document.createElement("div");
        names.textContent = group.players.map(p => p.attributes.friendly_name).join(" • ");
        info.appendChild(title);
        info.appendChild(names);

        mediaRow.appendChild(info);

        const controls = document.createElement("div");
        controls.className = "media-controls";

        const entityId = leader.entity_id;

        ["⏮", "⏯", "⏭", "⏹"].forEach((symbol, i) => {
            const btn = document.createElement("button");
            btn.textContent = symbol;
            if (i === 0) btn.onclick = () => mediaPrev(entityId);
            if (i === 1) btn.onclick = () => mediaPlayPause(entityId);
            if (i === 2) btn.onclick = () => mediaNext(entityId);
            if (i === 3) btn.onclick = () => mediaStop(entityId);
            controls.appendChild(btn);
        });

        mediaRow.appendChild(controls);
        row.appendChild(mediaRow);

        const volume = document.createElement("input");
        volume.type = "range";
        volume.min = 0;
        volume.max = 1;
        volume.step = 0.01;
        volume.value = leader.attributes.volume_level ?? 0;
        volume.onchange = e => {
            const value = e.target.value;
            mediaSetVolume(entityId, value);
        };
        row.appendChild(volume);
        section.appendChild(row);
    });

    return section;
}

function renderMediaOutputs(mediaConfig) {

    const container = document.createElement("div");
    container.className = "media-outputs";

    const title = document.createElement("h3");
    title.textContent = "Play on";
    container.appendChild(title);

    mediaConfig.outputs.forEach(out => {

        const label = document.createElement("label");

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.value = out.entity;

        label.appendChild(cb);
        label.appendChild(document.createTextNode(" " + out.name));

        container.appendChild(label);
        container.appendChild(document.createElement("br"));
    });

    return container;
}

/**
 * Grupperar spelare på media_title + media_content_id
 */
function groupPlayers(players) {
    const groups = {};
    players.forEach(p => {
        const key = (p.attributes.media_content_id || "") + "|" + (p.attributes.media_title || "");
        if (!groups[key]) groups[key] = { players: [], title: p.attributes.media_title || "", artwork: p.attributes.entity_picture || "" };
        groups[key].players.push(p);
    });
    return Object.values(groups);
}

function renderMediaSources(sources) {

    const container = document.createElement("div");
    container.className = "media-sources";

    const title = document.createElement("h3");
    title.textContent = "Media";
    container.appendChild(title);

    sources.forEach(src => {

        const label = document.createElement("label");

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "media-source";
        radio.value = src.id;

        label.appendChild(radio);
        label.appendChild(document.createTextNode(" " + src.name));

        container.appendChild(label);
        container.appendChild(document.createElement("br"));
    });

    return container;
}

// ----- Media-kontroller -----
function mediaPlayPause(entityId) {
    safeCallService("media_player", "media_play_pause", {
        entity_id: entityId
    });
    // ta bort?
    function mediaPlayPause(entityId, entityMap) {
        entityMap[entityId].state =
            entityMap[entityId].state === "playing" ? "paused" : "playing";
    }
}
function mediaNext(entityId) { safeCallService("media_player", "media_next_track", { entity_id: entityId }); }
function mediaPrev(entityId) { safeCallService("media_player", "media_previous_track", { entity_id: entityId }); }
function mediaStop(entityId) { safeCallService("media_player", "media_stop", { entity_id: entityId }); }
function mediaSetVolume(entityId, value) { safeCallService("media_player", "volume_set", { entity_id: entityId, volume_level: parseFloat(value) }); }
function startMedia(mediaConfig) {
    const sourceId = document.querySelector("input[name=media-source]:checked")?.value;
    if (!sourceId) return alert("Välj media");

    const source = mediaConfig.sources.find(s => s.id === sourceId);
    const outputs = [...document.querySelectorAll(".media_output:checked")].map(cb => cb.value);
    cb.className = "media_output";

    if (!outputs.length) return alert("Välj minst en högtalare");

    outputs.forEach(entity => {
        safeCallService("media_player", "play_media", {
            entity_id: entity,
            media_content_id: source.url,
            media_content_type: "music"
        });
    });
}
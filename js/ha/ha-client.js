/**
 * @file ha-client.js
 * 
 * clienter till HomeAssistant
 */

// gör socket global

let socket = null;
let isConnected = false;

let haConfig = null;

// för connectWebSocket, spara callback globalt
let getStatesId = null;
let msgId = 1;
let reconnectTimer = null;
let updateCallback = null; // 🔥 SPARA callback globalt
export let reconnectDelay = 1000; // 🔥 reconnect delay

// OBS: msgId ska vara global
function nextId() {
    return msgId++;
}

function scheduleReconnect() {
    if (reconnectTimer) return;

    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;

        log1("Reconnecting WS...");

        socket = null;
        isConnected = false;

        connectWebSocket(updateCallback);

        reconnectDelay = Math.min(reconnectDelay * 2, 30000);
    }, reconnectDelay);
}

document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
        log1("Tab active → checking WS");

        if (!socket || socket.readyState !== WebSocket.OPEN) {
            socket = null;
            isConnected = false;

            if (updateCallback) {
                connectWebSocket(updateCallback);
            }
        }
    }
});

export async function loadHAConfig() {
    log5("loadHAConfig");
    if (haConfig) return haConfig;

    const res = await fetch("js/ha/ha-data.json");
    haConfig = await res.json();

    return haConfig;
}

export async function fetchStates() {
    log5("fetchStates");
    const { ha_url, token } = await loadHAConfig();

    const res = await fetch(`${ha_url}/api/states`, {
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    return await res.json();
}

/**
 * Sätter brightness
 */
export async function setBrightness(entity_id, brightness_pct) {
    log5("setBrightness", entity_id);
    const { ha_url, token } = await loadHAConfig();

    await fetch(`${ha_url}/api/services/light/turn_on`, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            entity_id,
            brightness_pct
        })
    });
}

/**
 * toggleLight()
 * 
 * använd toggleEntity() i stället
 */
export async function toggleLight(entity_id) {
    log5("toggleLight", entity_id);
    const { ha_url, token } = await loadHAConfig();

    await fetch(`${ha_url}/api/services/light/toggle`, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ entity_id })
    });
}

/**
 * Generisk toggle
 * Gör din nuvarande funktion till wrapper
 */
export async function toggleEntity(entity_id) {
    log5("toggleEntity", entity_id);

    const domain = entity_id.split(".")[0];

    return callService(domain, "toggle", { entity_id });
}

/**
 * Generisk service-anropare till Home Assistant
 *
 * @param {string} domain
 * @param {string} service
 * @param {Object} data
 */
export async function callService(domain, service, data = {}) {
    const { ha_url, token } = await loadHAConfig();

    return fetch(`${ha_url}/api/services/${domain}/${service}`, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
}

export const openCover  = (e) => callService("cover", "open_cover", { entity_id: e });
export const closeCover = (e) => callService("cover", "close_cover", { entity_id: e });
export const stopCover  = (e) => callService("cover", "stop_cover", { entity_id: e });

export const setCoverPosition = (e, position) =>
    callService("cover", "set_cover_position", {
        entity_id: e,
        position
    });

/**
 * Startar en WebSocket-anslutning mot Home Assistant
 * (per sida, med cleanup)
 *
 * @param {function(string, Object): void} onUpdate
 * @returns {Function} disconnect
 */
export async function connectWebSocket(onUpdate) {
    log2("connectWebSocket()");

    const { ha_url, token } = await loadHAConfig();
    const wsUrl = ha_url.replace("http", "ws") + "/api/websocket";

    let getStatesId = null;
    let reconnectDelay = 1000;
    let reconnectTimer = null;
    let isDestroyed = false;

    if (typeof onUpdate !== "function") {
        console.error("❌ onUpdate is not a function", onUpdate);
        return;
    }

    updateCallback = onUpdate;

    function safeSend(data) {
        if (socket?.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify(data));
        }
    }
    
    function createSocket() {
        
        socket = new WebSocket(wsUrl);

        socket.addEventListener("open", () => {
            log5("WS connected");
            log1("WS READY");
            reconnectDelay = 1000;
        });

        socket.addEventListener("close", () => {
            if (isDestroyed) return;
            console.warn("WS closed → reconnecting...");
            socket = null;
            isConnected = false;
            scheduleReconnect();
        });

        socket.addEventListener("error", () => {
            console.warn("WS error");
            socket?.close();
        });

        socket.addEventListener("message", (event) => {
            if (isDestroyed) return;

            const msg = JSON.parse(event.data);

            if (msg.type === "auth_required") {
                safeSend({
                    type: "auth",
                    access_token: token
                });
            }

            if (msg.type === "auth_ok") {
                isConnected = true;
                log1("✅ WS AUTH OK");
                
                getStatesId = msgId;

                safeSend({
                    id: nextId(),
                    type: "get_states"
                });

                safeSend({
                    id: nextId(),
                    type: "subscribe_events",
                    event_type: "state_changed"
                });
            }

            // 🔥 initial states
            if (Array.isArray(msg.result)) {
                msg.result.forEach(state => {

                    if (state.entity_id?.startsWith("media_player")) {
                        log1("HA INIT", {
                            entity: state.entity_id,
                            state: state.state,
                            title: state.attributes?.media_title,
                            group: state.attributes?.group_members
                        });
                    }

                    updateCallback?.(state.entity_id, state);
                });
            }

            if (msg.type === "result" && !msg.success) {
                console.error("WS ERROR:", msg.error);
            }

            // 🔥 events
            if (msg.type === "event") {

                const entity = msg.event.data.entity_id;
                const newState = msg.event.data.new_state;
                
                if (!entity || !newState || !newState.state) return;

                // 🔍 DEBUG LOGG
                if (entity?.startsWith("media_player")) {
                    log2("HA EVENT", {
                        entity,
                        state: newState?.state,
                        title: newState?.attributes?.media_title,
                        group: newState?.attributes?.group_members
                    });
                }

                updateCallback?.(entity, newState);
            }
        });
    }

    // starta första gången
    createSocket();
    
    /**
     * 🔥 cleanup
     */
    return function disconnect() {
        log1("🧹 WS disconnect");

        isDestroyed = true;

        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }

        if (socket) {
            socket.close();
            socket = null;
        }
    };
}

/**
 * Skickar ett service-anrop till Home Assistant via WebSocket
 *
 * @param {string} domain
 * @param {string} service
 * @param {Object} data
 */
export function safeCallService(domain, service, data) {

    if (!socket || socket.readyState !== WebSocket.OPEN || !isConnected) {
        console.warn("WS not ready");
        return;
    }

    socket.send(JSON.stringify({
        id: nextId(), // 🔥 SAME SYSTEM AS EVERYTHING ELSE
        type: "call_service",
        domain,
        service,
        service_data: data
    }));
}

/**
 * Play / Pause
 */
export function mediaPlayPause(entity_id) {
    return safeCallService("media_player", "media_play_pause", {
        entity_id
    });
}

/**
 * Next track
 */
export function mediaNext(entity_id) {
    return safeCallService("media_player", "media_next_track", {
        entity_id
    });
}

/**
 * Previous track
 */
export function mediaPrev(entity_id) {
    return safeCallService("media_player", "media_previous_track", {
        entity_id
    });
}

/**
 * Stop
 */
export function mediaStop(entity_id) {
    return safeCallService("media_player", "media_stop", {
        entity_id
    });
}

/**
 * Set volume (0–1)
 */
export function mediaSetVolume(entity_id, volume) {

    // 🔥 om array → loopa
    if (Array.isArray(entity_id)) {
        entity_id.forEach((id, i) => {
            safeCallService("media_player", "volume_set", {
                entity_id: id,
                volume_level: parseFloat(
                    Array.isArray(volume) ? volume[i] : volume
                )
            });
        });
        return;
    }

    // 🔥 default (som du redan hade)
    return safeCallService("media_player", "volume_set", {
        entity_id,
        volume_level: parseFloat(volume)
    });
    log1("SET VOLUME CALL", entity_id, volume);
}

export function mediaJoin(leader_id, entity_id) {
    return safeCallService("media_player", "join", {
        entity_id: leader_id,
        group_members: [entity_id]
    });
}

export function mediaUnjoin(entity_id) {
    return safeCallService("media_player", "unjoin", {
        entity_id
    });
}

/**
 * Sorterar listan med spelare så "leader" är först
 *
 */
function sortByLeader(players, leaderId) {
    const leader = players.find(p => p.entity_id === leaderId);

    return [
        leader,
        ...players.filter(p => p.entity_id !== leaderId)
    ].filter(Boolean);
}

export function handleSpeakerSelectionOLD(selectedSet, leaderId, entityId, actions) {

    const isSelected = selectedSet.has(entityId);

    // =========================
    // 🔥 CASE 1: remove
    // =========================
    if (isSelected) {

        // om sista → gör inget
        if (selectedSet.size <= 1) return;

        selectedSet.delete(entityId);

        actions?.unjoin?.(entityId);

        return;
    }

    // =========================
    // 🔥 CASE 2: add
    // =========================
    selectedSet.add(entityId);

    actions?.join?.(leaderId, entityId);
}
/**
 * @file hem.js
 * Renderar Hem-sidan + hanterar UI-uppdateringar
 */

import { createDashboardPage } from "../importPages/dashboardPage.js";

import { setBrightness, toggleEntity, connectWebSocket, loadHAConfig } from "../ha/ha-client.js";
import { renderDimmer, updateDimmer } from "../components/dimmer.js";
import { renderSwitch, updateSwitch } from "../components/switch.js";
import { renderSensorGroup1, updateSensorGroup1 } from "../components/sensor-group1.js";
import { openHistory, openHistorySensor } from "../utils/history.js";

const ha = await loadHAConfig();
log1("HA_CONFIG:", ha);

// 🔥 Mappar typer till render- och update-funktioner
const page = createDashboardPage({
    renderMap: {
        dimmer: (ctx) => renderDimmer(ctx.item, ctx.state, ctx.actions),
        switch: (ctx) => renderSwitch(ctx.item, ctx.state, ctx.actions),
        sensor_group1: (ctx) => renderSensorGroup1(ctx.item, ctx.states, ctx.actions)
    },

    updateMap: {
        light: updateDimmer,
        switch: updateSwitch,
        sensor: updateSensorGroup1
    },
            
    actions: {
        setBrightness,
        toggle: toggleEntity,

        openHistory: (entity) =>
            openHistory(entity, ha.ha_url, ha.token),

        openHistorySensor: (entity) =>
            openHistorySensor(entity, ha.ha_url, ha.token)
    }
    
});
log1("HA CONFIG:", ha);
log1("ACTION HA:", ha.ha_url);
export const render = page.render;


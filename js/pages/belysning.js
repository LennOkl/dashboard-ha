/**
 * @file belysning.js
 * 
 */

// 1. IMPORTER
import { createDashboardPage } from "../importPages/dashboardPage.js";

import { setBrightness, toggleEntity, connectWebSocket } from "../ha/ha-client.js";
import { renderDimmer, updateDimmer } from "../components/dimmer.js";
import { renderSwitch, updateSwitch } from "../components/switch.js";

// 🔥 Mappar typer till render- och update-funktioner
const page = createDashboardPage({
    
    renderMap: {
        dimmer: (ctx) => renderDimmer(ctx.item, ctx.state, ctx.actions),
        switch: (ctx) => renderSwitch(ctx.item, ctx.state, ctx.actions)
    },

    updateMap: {
        light: updateDimmer,
        switch: updateSwitch
    },

    actions: {
        setBrightness,
        toggle: toggleEntity
    }
});

export const render = page.render;
/**
 * @file teknik.js
 */

// 🔥 CORE
import { createDashboardPage } from "../importPages/dashboardPage.js";

// 🔥 ACTIONS (HA)
import {
    setBrightness,
    toggleEntity,
    openCover,
    closeCover,
    stopCover,
    setCoverPosition
} from "../ha/ha-client.js";

// 🔥 COMPONENTS (render + update)
import { renderDimmer, updateDimmer } from "../components/dimmer.js";
import { renderSwitch, updateSwitch } from "../components/switch.js";
import { renderSensorGroup1, updateSensorGroup1 } from "../components/sensor-group1.js";
import { renderCover, updateCover } from "../components/cover.js";

// 🔥 Skapa sidan via generisk motor
const page = createDashboardPage({

    renderMap: {
        dimmer: (ctx) => renderDimmer(ctx.item, ctx.state, ctx.actions),
        switch: (ctx) => renderSwitch(ctx.item, ctx.state, ctx.actions),
        sensor_group1: (ctx) => renderSensorGroup1(ctx.item, ctx.states),
        cover: (ctx) => renderCover(ctx.item, ctx.state, ctx.actions)
    },

    updateMap: {
        light: updateDimmer,
        switch: updateSwitch,
        sensor: updateSensorGroup1,
        cover: updateCover
    },
    
    actions: {
        setBrightness,
        toggle: toggleEntity,

        // 🔥 cover-actions
        openCover,
        closeCover,
        stopCover,
        setCoverPosition
    }
});

// 🔥 export enligt v3-krav
export const render = page.render;
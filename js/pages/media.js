/**
 * @file media.js
 */

import { loadSpeakers } from "../components/data/speakers.js";
import { createDashboardPage } from "../importPages/dashboardPage.js";
import { renderMediaGroup, updateMediaGroup } from "../components/mediaGroup.js";
import { renderMediaSelector } from "../components/mediaSelector.js";

import {
    mediaUnjoin,
    mediaJoin,
    mediaPlayPause,
    mediaNext,
    mediaPrev,
    mediaStop,
    mediaSetVolume,
    safeCallService
} from "../ha/ha-client.js";

await loadSpeakers(); // 🔥 innan render startar

const page = createDashboardPage({

    renderMap: {
        media_players: renderMediaGroup,
        media_selector: renderMediaSelector
    },

updateMap: {
        media_player: updateMediaGroup
    },

    actions: {
        playPause: mediaPlayPause,
        next: mediaNext,
        prev: mediaPrev,
        stop: mediaStop,
        setVolume: mediaSetVolume,

        join: (leader, members) => {
            safeCallService("media_player", "join", {
                entity_id: leader,
                group_members: members
            });
        },

        unjoin: (entity_id) => {
            safeCallService("media_player", "unjoin", {
                entity_id
            });
        },
    }
    
});

export const render = page.render;

mediaSetVolume


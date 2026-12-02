// Screenshot staging for Sunpatch Garden: ?shot=start|play|end presets the
// game into a photogenic state so its maker can capture it in a browser.
// These are only used when the page is opened with a ?shot= query.

import { newGame } from './state.js';
import { CROPS } from './crops.js';

function setPlot(state, col, row, cropId, stage, watered) {
  const plot = state.plots[row * 6 + col];
  plot.crop = cropId;
  plot.stage = stage;
  plot.watered = watered;
  plot.dryDays = 0;
  plot.withered = false;
}

export function applyShot(state, shot) {
  if (shot === 'start') {
    // Title screen over a fresh, empty garden.
    state.screen = 'title';
    return state;
  }
  if (shot === 'play') {
    // Mid-game: beds showing every growth stage, a watering can in hand,
    // a stocked seed inventory and a full basket, deep in Summer.
    state.screen = 'play';
    state.day = 8;
    state.weather = 'sunny';
    state.coins = 86;
    state.totalEarned = 132;
    state.seeds = { sunpetal: 5, cloudberry: 4, emberpepper: 3, moonmelon: 2, frostturnip: 1 };
    state.harvest = { sunpetal: 2, cloudberry: 1, emberpepper: 1, moonmelon: 0, frostturnip: 0 };
    state.selectedSeed = 'emberpepper';
    state.tool = 'can';
    state.message = 'Watering can in hand — click a bed to water it.';
    setPlot(state, 0, 0, 'sunpetal', 0, true);
    setPlot(state, 1, 0, 'sunpetal', 1, true);
    setPlot(state, 2, 0, 'cloudberry', 2, true);
    setPlot(state, 3, 0, 'emberpepper', 2, false);
    setPlot(state, 4, 0, 'moonmelon', 3, true);
    setPlot(state, 5, 0, 'sunpetal', 2, true);
    setPlot(state, 0, 1, 'cloudberry', 1, false);
    setPlot(state, 1, 1, 'emberpepper', 3, true);
    setPlot(state, 2, 1, 'moonmelon', 4, true);
    setPlot(state, 3, 1, 'sunpetal', 2, true);
    setPlot(state, 4, 1, 'frostturnip', 1, false);
    setPlot(state, 5, 1, 'cloudberry', 2, true);
    setPlot(state, 0, 2, 'moonmelon', 2, true);
    setPlot(state, 1, 2, 'sunpetal', 1, true);
    setPlot(state, 2, 2, 'emberpepper', 4, true);
    setPlot(state, 3, 2, 'cloudberry', 0, true);
    setPlot(state, 4, 2, 'frostturnip', 3, true);
    setPlot(state, 5, 2, 'moonmelon', 1, false);
    setPlot(state, 0, 3, 'sunpetal', 2, true);
    setPlot(state, 1, 3, 'cloudberry', 2, true);
    setPlot(state, 2, 3, 'emberpepper', 1, false);
    setPlot(state, 3, 3, 'moonmelon', 3, true);
    setPlot(state, 4, 3, 'frostturnip', 2, true);
    setPlot(state, 5, 3, 'sunpetal', 1, true);
    return state;
  }
  if (shot === 'end') {
    // Late Autumn garden, nearly at the goal, with a big harvest ready.
    state.screen = 'play';
    state.day = 18;
    state.weather = 'cloudy';
    state.coins = 141;
    state.totalEarned = 268;
    state.seeds = { sunpetal: 2, cloudberry: 1, emberpepper: 1, moonmelon: 1, frostturnip: 4 };
    state.harvest = { sunpetal: 3, cloudberry: 2, emberpepper: 2, moonmelon: 1, frostturnip: 0 };
    state.selectedSeed = 'frostturnip';
    state.tool = 'hand';
    state.message = 'Harvest hand ready — click a READY crop.';
    setPlot(state, 0, 0, 'moonmelon', 4, true);
    setPlot(state, 1, 0, 'emberpepper', 4, true);
    setPlot(state, 2, 0, 'sunpetal', 2, true);
    setPlot(state, 3, 0, 'frostturnip', 3, true);
    setPlot(state, 4, 0, 'cloudberry', 2, false);
    setPlot(state, 5, 0, 'moonmelon', 4, true);
    setPlot(state, 0, 1, 'frostturnip', 2, true);
    setPlot(state, 1, 1, 'sunpetal', 1, true);
    setPlot(state, 2, 1, 'moonmelon', 3, true);
    setPlot(state, 3, 1, 'emberpepper', 4, true);
    setPlot(state, 4, 1, 'cloudberry', 1, true);
    setPlot(state, 5, 1, 'frostturnip', 0, true);
    setPlot(state, 0, 2, 'emberpepper', 3, true);
    setPlot(state, 1, 2, 'cloudberry', 2, true);
    setPlot(state, 2, 2, 'frostturnip', 3, true);
    setPlot(state, 3, 2, 'sunpetal', 2, false);
    setPlot(state, 4, 2, 'moonmelon', 4, true);
    setPlot(state, 5, 2, 'emberpepper', 2, true);
    setPlot(state, 0, 3, 'sunpetal', 1, true);
    setPlot(state, 1, 3, 'frostturnip', 2, true);
    setPlot(state, 2, 3, 'cloudberry', 0, true);
    setPlot(state, 3, 3, 'moonmelon', 2, true);
    setPlot(state, 4, 3, 'emberpepper', 3, true);
    setPlot(state, 5, 3, 'frostturnip', 1, true);
    return state;
  }
  return state;
}

export function stateForShot(shot) {
  const state = newGame(() => 0.9); // deterministic: sunny weather
  if (shot) applyShot(state, shot);
  return state;
}

// Keep the import used so the module's intent is clear in the outline.
void CROPS;

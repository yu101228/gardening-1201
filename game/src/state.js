// Game state and rules for Sunpatch Garden: planting, watering, growth,
// harvest, seasons, weather and the win/lose goal.

import { CROPS, DAYS_PER_SEASON, GOAL_COINS, SEASONS, TOTAL_DAYS, cropById, seasonOfDay, sellPrice } from './crops.js';

export const COLS = 6;
export const ROWS = 4;

export const WEATHERS = {
  sunny: { name: 'Sunny', rain: false },
  cloudy: { name: 'Cloudy', rain: false },
  rainy: { name: 'Rainy', rain: true },
};

export function rollWeather(random) {
  const r = random();
  if (r < 0.18) return 'rainy';
  if (r < 0.42) return 'cloudy';
  return 'sunny';
}

export function newPlot() {
  return { crop: null, stage: 0, watered: false, dryDays: 0, withered: false };
}

export function newGame(random = Math.random) {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push(newPlot());
  return {
    screen: 'title', // title | play | won | lost
    day: 1,
    weather: rollWeather(random),
    coins: 20,
    seeds: { sunpetal: 4, cloudberry: 3, emberpepper: 1, moonmelon: 0, frostturnip: 2 },
    harvest: { sunpetal: 0, cloudberry: 0, emberpepper: 0, moonmelon: 0, frostturnip: 0 },
    plots,
    selectedSeed: 'sunpetal',
    tool: 'seed', // seed | can | hand
    totalEarned: 0,
    harvestedCount: 0,
    message: 'Welcome to Sunpatch Garden! Plant a seed to begin.',
    log: [],
    floaters: [],
    dayFlash: 0,
  };
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function isReady(plot) {
  return plot.crop !== null && !plot.withered && plot.stage >= cropById(plot.crop).growth;
}

export function plantSeed(state, plot) {
  if (state.screen !== 'play') return false;
  if (!plot || plot.crop !== null) return false;
  const seed = state.selectedSeed;
  if ((state.seeds[seed] ?? 0) <= 0) {
    state.message = `No ${cropById(seed).name} seeds left — buy more at the shop.`;
    return false;
  }
  state.seeds[seed] -= 1;
  plot.crop = seed;
  plot.stage = 0;
  plot.watered = false;
  plot.dryDays = 0;
  plot.withered = false;
  state.message = `Planted a ${cropById(seed).name} seed. Water it!`;
  return true;
}

export function waterPlot(state, plot) {
  if (state.screen !== 'play') return false;
  if (!plot || plot.crop === null || plot.withered) return false;
  if (plot.watered) {
    state.message = 'That bed is already damp.';
    return false;
  }
  plot.watered = true;
  plot.dryDays = 0;
  state.message = 'Splish! The soil is nicely damp.';
  return true;
}

export function harvestPlot(state, plot) {
  if (state.screen !== 'play') return false;
  if (!plot || !isReady(plot)) return false;
  state.harvest[plot.crop] += 1;
  state.harvestedCount += 1;
  state.message = `Harvested a ${cropById(plot.crop).name}! Sell it from your basket.`;
  plot.crop = null;
  plot.stage = 0;
  plot.watered = false;
  plot.dryDays = 0;
  return true;
}

export function clearPlot(state, plot) {
  if (state.screen !== 'play') return false;
  if (!plot || !plot.withered) return false;
  plot.crop = null;
  plot.stage = 0;
  plot.watered = false;
  plot.dryDays = 0;
  plot.withered = false;
  state.message = 'Cleared the withered plant. The bed is ready again.';
  return true;
}

export function buySeed(state, id) {
  if (state.screen !== 'play') return false;
  const crop = cropById(id);
  if (state.coins < crop.seedCost) {
    state.message = `Not enough coins for a ${crop.name} seed (${crop.seedCost}).`;
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[id] += 1;
  state.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
  return true;
}

export function sellHarvest(state) {
  if (state.screen !== 'play') return 0;
  const { season } = seasonOfDay(state.day);
  let gained = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n > 0) {
      gained += n * sellPrice(crop, season.name);
      count += n;
      state.harvest[crop.id] = 0;
    }
  }
  if (gained > 0) {
    state.coins += gained;
    state.totalEarned += gained;
    state.message = `Sold ${count} crop${count === 1 ? '' : 's'} for ${gained} coins!`;
  } else {
    state.message = 'Your basket is empty — harvest something first.';
  }
  return gained;
}

export function endDay(state, random = Math.random) {
  if (state.screen !== 'play') return;
  const { season } = seasonOfDay(state.day);
  for (const plot of state.plots) {
    if (plot.crop === null || plot.withered) continue;
    const crop = cropById(plot.crop);
    if (plot.watered) {
      plot.stage = Math.min(crop.growth, plot.stage + 1);
      plot.watered = false;
      plot.dryDays = 0;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        plot.stage = 0;
      }
    }
  }
  state.day += 1;
  state.dayFlash = 1;
  if (state.day > TOTAL_DAYS) {
    state.screen = state.totalEarned >= GOAL_COINS ? 'won' : 'lost';
    state.message =
      state.screen === 'won'
        ? `You earned ${state.totalEarned} coins — the garden thrives!`
        : `You earned ${state.totalEarned} of ${GOAL_COINS} coins. The seasons turn... try again!`;
    return;
  }
  state.weather = rollWeather(random);
  const next = seasonOfDay(state.day);
  if (next.season.name !== season.name) {
    state.message = `A new season begins: ${next.season.name}! ${next.season.name === 'Winter' ? 'Frost Turnips love it here.' : ''}`;
  } else if (state.weather === 'rainy') {
    for (const plot of state.plots) if (plot.crop !== null && !plot.withered) plot.watered = true;
    state.message = 'Rain overnight! Every bed is watered for free.';
  } else {
    state.message = `Day ${state.day} — ${WEATHERS[state.weather].name} in ${next.season.name}.`;
  }
}

export function goalProgress(state) {
  return Math.min(1, state.totalEarned / GOAL_COINS);
}

export function seasonCalendar() {
  // One entry per day of the year for the on-screen calendar strip.
  const days = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const { season, dayInSeason } = seasonOfDay(d);
    days.push({ day: d, season: season.name, color: season.color, dayInSeason });
  }
  return { days, seasons: SEASONS.map((s) => s.name) };
}

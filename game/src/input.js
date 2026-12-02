// Mouse and keyboard input for Sunpatch Garden, including hit-testing of
// the sidebar panels (tools, seed rows, buy buttons, sell and end-day).

import { CROPS, cropById } from './crops.js';
import { buySeed, clearPlot, endDay, harvestPlot, isReady, plantSeed, sellHarvest, waterPlot } from './state.js';
import { LAYOUT, plotAtPoint, plotRect } from './render.js';
import { sfx } from './audio.js';

export function makeUi() {
  return {
    mouse: null, // set on first mousemove/click, so no can floats at (0,0)
    hover: null,
    particles: [],
    floaters: [],
    time: 0,
  };
}

export function addWaterDrops(ui, x, y) {
  for (let i = 0; i < 14; i++) {
    ui.particles.push({
      x: x + (Math.random() - 0.5) * 60,
      y: y - 10 - Math.random() * 20,
      vx: (Math.random() - 0.5) * 20,
      vy: 60 + Math.random() * 60,
      r: 2 + Math.random() * 2.5,
      color: '#64b5f6',
      born: ui.time,
      life: 500 + Math.random() * 300,
    });
  }
}

export function addSparkles(ui, x, y) {
  for (let i = 0; i < 10; i++) {
    ui.particles.push({
      x: x + (Math.random() - 0.5) * 70,
      y: y + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 30,
      vy: -30 - Math.random() * 40,
      r: 2 + Math.random() * 2,
      color: '#ffd23f',
      born: ui.time,
      life: 600 + Math.random() * 300,
    });
  }
}

function seedRowRect(i) {
  // Must match render.js sidebar geometry: seed panel starts at y=116+120=236,
  // rows begin at y+50 with 32px pitch; buy button at x+340..x+396.
  const x = LAYOUT.sideX;
  const y = 236;
  return { x, y: y + 50 + i * 32 - 13, w: LAYOUT.sideW, h: 28 };
}

function handleSidebarClick(state, ui, px, py) {
  const x = LAYOUT.sideX;
  const w = LAYOUT.sideW;
  // Tools row: panel y 116..224, buttons y+34..y+92, three 122px wide at x+14+i*132.
  if (py >= 116 + 34 && py <= 116 + 92 && px >= x + 14 && px <= x + 14 + 3 * 132) {
    const i = Math.floor((px - (x + 14)) / 132);
    state.tool = ['seed', 'can', 'hand'][i];
    state.message = state.tool === 'can' ? 'Watering can in hand — click a bed to water it.' : state.tool === 'hand' ? 'Harvest hand ready — click a READY crop.' : 'Seed pouch ready — pick a seed, then click an empty bed.';
    return true;
  }
  // Seed rows: click row selects, click buy button buys.
  for (let i = 0; i < CROPS.length; i++) {
    const r = seedRowRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
      const crop = CROPS[i];
      if (px >= x + 340 && px <= x + 396) {
        if (buySeed(state, crop.id)) sfx.coin();
        else sfx.error();
      } else {
        state.selectedSeed = crop.id;
        state.tool = 'seed';
        state.message = `${crop.name} selected. ${crop.blurb}`;
      }
      return true;
    }
  }
  // Sell button: basket panel y 466..574, button y+62..y+96.
  if (py >= 466 + 62 && py <= 466 + 96 && px >= x + 14 && px <= x + w - 14) {
    const gained = sellHarvest(state);
    if (gained > 0) {
      sfx.coin();
      ui.floaters.push({ x: x + w / 2, y: 466 + 62, text: `+${gained} coins!`, born: ui.time });
    } else sfx.error();
    return true;
  }
  // End Day button: panel y 586..660, button y+14..y+54.
  if (py >= 586 + 14 && py <= 586 + 54 && px >= x + 14 && px <= x + w - 14) {
    endDay(state);
    sfx.day();
    return true;
  }
  return false;
}

export function handleClick(state, ui, px, py) {
  if (state.screen === 'title') {
    state.screen = 'play';
    state.message = 'Plant a seed to begin — pick one on the right!';
    return;
  }
  if (state.screen === 'won' || state.screen === 'lost') return;
  if (handleSidebarClick(state, ui, px, py)) return;
  const cell = plotAtPoint(state, px, py);
  if (!cell) return;
  const plot = state.plots[cell.row * 6 + cell.col];
  const r = plotRect(cell.col, cell.row);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  if (plot.withered) {
    if (clearPlot(state, plot)) sfx.plant();
    return;
  }
  if (state.tool === 'seed') {
    if (plantSeed(state, plot)) sfx.plant();
    else sfx.error();
  } else if (state.tool === 'can') {
    if (waterPlot(state, plot)) {
      sfx.water();
      addWaterDrops(ui, cx, cy);
    } else sfx.error();
  } else if (state.tool === 'hand') {
    if (isReady(plot)) {
      if (harvestPlot(state, plot)) {
        sfx.harvest();
        addSparkles(ui, cx, cy);
      }
    } else if (plot.crop !== null) {
      state.message = 'Not ready yet — keep it watered and it will grow.';
      sfx.error();
    } else {
      state.message = 'Nothing to harvest here.';
      sfx.error();
    }
  }
}

export function handleKey(state, ui, key) {
  const k = key.toLowerCase();
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) {
    state.screen = 'play';
    return true;
  }
  if ((state.screen === 'won' || state.screen === 'lost') && k === 'r') {
    return 'restart';
  }
  if (state.screen !== 'play') return false;
  if (k >= '1' && k <= '5') {
    const crop = CROPS[Number(k) - 1];
    if (crop) {
      state.selectedSeed = crop.id;
      state.tool = 'seed';
      state.message = `${crop.name} selected. ${crop.blurb}`;
    }
    return true;
  }
  if (k === 'c') {
    state.tool = 'can';
    state.message = 'Watering can in hand — click a bed to water it.';
    return true;
  }
  if (k === 'h') {
    state.tool = 'hand';
    state.message = 'Harvest hand ready — click a READY crop.';
    return true;
  }
  if (k === 's') {
    const gained = sellHarvest(state);
    if (gained > 0) sfx.coin();
    else sfx.error();
    return true;
  }
  if (k === ' ') {
    endDay(state);
    sfx.day();
    return true;
  }
  return false;
}

export function updateHover(state, ui, px, py) {
  ui.hover = plotAtPoint(state, px, py);
}

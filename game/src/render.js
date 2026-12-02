// All canvas drawing for Sunpatch Garden: the garden beds, crops at every
// growth stage, the watering can in hand, inventories and the season calendar.

import { COLS, ROWS, isReady, seasonCalendar } from './state.js';
import { CROPS, GOAL_COINS, SEASONS, cropById, seasonOfDay, sellPrice } from './crops.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Layout (logical pixels, canvas is scaled to fit the window).
export const LAYOUT = {
  gardenX: 24,
  gardenY: 116,
  plotW: 126,
  plotH: 138,
  plotGapX: 10,
  plotGapY: 12,
  sideX: 844,
  sideW: 412,
};

export function plotRect(col, row) {
  const { gardenX, gardenY, plotW, plotH, plotGapX, plotGapY } = LAYOUT;
  return {
    x: gardenX + col * (plotW + plotGapX),
    y: gardenY + row * (plotH + plotGapY),
    w: plotW,
    h: plotH,
  };
}

export function plotAtPoint(state, px, py) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = plotRect(col, row);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return { col, row };
    }
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Draw one crop at growth stage 0..growth inside a plot rect.
export function drawCrop(ctx, crop, stage, maxStage, cx, baseY, scale, time, withered) {
  if (withered) {
    ctx.strokeStyle = '#7a5c3e';
    ctx.lineWidth = 3 * scale;
    ctx.beginPath();
    ctx.moveTo(cx - 14 * scale, baseY);
    ctx.lineTo(cx - 4 * scale, baseY - 26 * scale);
    ctx.moveTo(cx + 12 * scale, baseY);
    ctx.lineTo(cx + 2 * scale, baseY - 22 * scale);
    ctx.stroke();
    ctx.fillStyle = '#8a6d4b';
    ctx.font = `bold ${Math.round(13 * scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('withered', cx, baseY + 16 * scale);
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-6, -2], [5, 1], [0, -6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * scale, baseY - 4 * scale + dy * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const sway = Math.sin(time / 700 + cx) * 2 * scale;
  const h = (18 + stage * 14) * scale;
  // Stem
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway, baseY - h);
  ctx.stroke();
  // Leaves
  const leafSize = (16 + stage * 5) * scale;
  drawLeaf(ctx, cx - 2 * scale, baseY - h * 0.45, leafSize, -0.9, crop.leaf);
  drawLeaf(ctx, cx + 3 * scale, baseY - h * 0.65, leafSize * 0.9, 0.9, crop.leaf);
  if (stage >= 2) drawLeaf(ctx, cx - 1 * scale, baseY - h * 0.85, leafSize * 0.8, -0.5, crop.leaf);
  // Buds / blooms / fruit
  const topX = cx + sway;
  const topY = baseY - h;
  if (stage === 2) {
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(topX, topY, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 3) {
    ctx.fillStyle = crop.bloom;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(topX + Math.cos(a) * 8 * scale, topY + Math.sin(a) * 8 * scale, 5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(topX, topY, 5 * scale, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ready: fruit, bigger and bright, with a sparkle.
    const fruitR = crop.id === 'moonmelon' ? 17 * scale : 11 * scale;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(topX - 6 * scale, topY - 4 * scale, fruitR, 0, Math.PI * 2);
    ctx.arc(topX + 8 * scale, topY - 2 * scale, fruitR * 0.85, 0, Math.PI * 2);
    ctx.fill();
    if (crop.id === 'moonmelon') {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.arc(topX - 6 * scale, topY - 4 * scale, fruitR * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#fffbe0';
    const tw = 0.6 + 0.4 * Math.sin(time / 240);
    ctx.globalAlpha = tw;
    ctx.beginPath();
    ctx.arc(topX + 18 * scale, topY - 18 * scale, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawWateringCan(ctx, x, y, scale, tilt = -0.25) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#3d8bfd';
  rr(ctx, -26, -16, 44, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#2f6fd0';
  rr(ctx, -26, 6, 44, 12, 6);
  ctx.fill();
  // Spout
  ctx.strokeStyle = '#2f6fd0';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.lineTo(38, -22);
  ctx.stroke();
  ctx.fillStyle = '#8ec5ff';
  ctx.beginPath();
  ctx.arc(40, -24, 6, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#2f6fd0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-28, 2, 12, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawPanel(ctx, x, y, w, h, fill = 'rgba(255,255,255,0.92)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,20,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawButton(ctx, x, y, w, h, label, enabled, hotkey) {
  ctx.fillStyle = enabled ? '#4caf50' : '#9aa5a0';
  rr(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (hotkey) {
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`[${hotkey}]`, x + w - 22, y + h / 2 + 1);
  }
}

export function drawGame(ctx, state, ui, time) {
  const { season } = seasonOfDay(state.day);
  // Sky + ground
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun / clouds
  ctx.fillStyle = state.weather === 'rainy' ? '#e8b64c' : '#ffd23f';
  ctx.beginPath();
  ctx.arc(1180, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const cloudX = (time / 60) % 1400 - 100;
  for (const [cx, cy, s] of [[cloudX, 40, 1], [cloudX + 420, 70, 0.7], [cloudX + 900, 30, 0.85]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy + 4, 16 * s, 0, Math.PI * 2);
    ctx.arc(cx - 22 * s, cy + 5, 15 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(90,140,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const rx = (i * 53 + (time / 12) % 53) % VIEW_W;
      const ry = (i * 97 + time / 6) % VIEW_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
  }
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 104, VIEW_W, VIEW_H - 104);

  drawTopBar(ctx, state, season, time);
  drawCalendar(ctx, state);
  drawGarden(ctx, state, ui, time);
  drawSidebar(ctx, state, ui, time);
  drawBottomBar(ctx, state);
  drawParticles(ctx, ui, time);
  drawCursorCan(ctx, state, ui);

  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'won' || state.screen === 'lost') drawEndScreen(ctx, state, time);
}

function drawTopBar(ctx, state, season, time) {
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunpatch Garden', 20, 33);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffe082';
  ctx.fillText(`🪙 ${state.coins} coins`, 300, 34);
  ctx.fillStyle = '#fff8e1';
  ctx.fillText(`Day ${state.day} of 20 · ${season.name} · ${state.weather === 'rainy' ? '🌧 Rainy' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny'}`, 480, 34);
  // Goal progress
  const gx = 900;
  const gw = 260;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, gx, 22, gw, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  rr(ctx, gx, 22, gw * Math.min(1, state.totalEarned / GOAL_COINS), 20, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Goal ${state.totalEarned}/${GOAL_COINS} coins`, gx + 4, 32);
}

function drawCalendar(ctx, state) {
  const { days } = seasonCalendar();
  const x0 = 24;
  const y = 72;
  const cw = (VIEW_W - 48) / 20;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    const x = x0 + i * cw;
    const isToday = d.day === state.day && state.screen !== 'title';
    const isPast = d.day < state.day;
    ctx.fillStyle = d.color;
    ctx.globalAlpha = isPast ? 0.45 : 1;
    rr(ctx, x + 1, y, cw - 2, 24, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = isToday ? '#ffffff' : 'rgba(40,40,20,0.75)';
    if (isToday) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      rr(ctx, x + 1, y, cw - 2, 24, 5);
      ctx.stroke();
    }
    ctx.fillText(String(d.day), x + cw / 2, y + 13);
  }
  // Season labels beneath the strip, one per 5-day block.
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = 'rgba(40,40,20,0.8)';
  ctx.textAlign = 'left';
  SEASONS.forEach((s, i) => {
    ctx.fillText(s.name, x0 + i * 5 * cw + 2, y + 34);
  });
}

function drawGarden(ctx, state, ui, time) {
  const { gardenX, gardenY, plotW, plotH, plotGapX, plotGapY } = LAYOUT;
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  rr(ctx, gardenX - 8, gardenY - 8, COLS * (plotW + plotGapX) + 8, ROWS * (plotH + plotGapY) + 8, 14);
  ctx.fill();
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const plot = state.plots[row * COLS + col];
      const r = plotRect(col, row);
      const hovered = ui.hover && ui.hover.col === col && ui.hover.row === row;
      // Soil
      ctx.fillStyle = plot.watered ? '#5d3a1a' : '#7a4a22';
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.fillStyle = plot.watered ? '#6d4520' : '#8a5527';
      rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9);
      ctx.fill();
      // Furrows
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 2; f++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, r.y + (r.h / 3) * f);
        ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 3) * f);
        ctx.stroke();
      }
      // Water sheen
      if (plot.watered) {
        ctx.fillStyle = 'rgba(120,180,255,0.25)';
        rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9);
        ctx.fill();
      }
      // Crop
      if (plot.crop !== null) {
        const crop = cropById(plot.crop);
        drawCrop(ctx, crop, plot.stage, crop.growth, r.x + r.w / 2, r.y + r.h - 26, 1.05, time, plot.withered);
        if (isReady(plot)) {
          ctx.fillStyle = '#2e7d32';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('READY!', r.x + r.w / 2, r.y + r.h - 14);
        } else if (!plot.withered) {
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.font = '11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${crop.name} · ${plot.stage}/${crop.growth}`, r.x + r.w / 2, r.y + 16);
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty bed', r.x + r.w / 2, r.y + r.h / 2);
      }
      // Hover highlight + selected-seed ghost
      if (hovered && state.screen === 'play') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        rr(ctx, r.x, r.y, r.w, r.h, 12);
        ctx.stroke();
        if (state.tool === 'seed' && plot.crop === null) {
          const crop = cropById(state.selectedSeed);
          ctx.globalAlpha = 0.55;
          drawCrop(ctx, crop, 1, crop.growth, r.x + r.w / 2, r.y + r.h - 26, 0.9, time, false);
          ctx.globalAlpha = 1;
        }
      }
    }
  }
}

function drawSidebar(ctx, state, ui, time) {
  const x = LAYOUT.sideX;
  const w = LAYOUT.sideW;
  let y = 116;

  // Tools panel
  drawPanel(ctx, x, y, w, 108);
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🛠 Tools — click or press a key', x + 14, y + 18);
  const tools = [
    { id: 'seed', label: 'Seeds', key: '1–5', icon: '🌱' },
    { id: 'can', label: 'Watering Can', key: 'C', icon: '💧' },
    { id: 'hand', label: 'Harvest Hand', key: 'H', icon: '✋' },
  ];
  tools.forEach((t, i) => {
    const bx = x + 14 + i * 132;
    const selected = state.tool === t.id;
    ctx.fillStyle = selected ? '#ffd23f' : '#efebe9';
    rr(ctx, bx, y + 34, 122, 58, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f57f17';
      ctx.lineWidth = 2.5;
      rr(ctx, bx, y + 34, 122, 58, 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#3e2723';
    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.icon, bx + 61, y + 55);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(t.label, bx + 61, y + 80);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#8d6e63';
    ctx.fillText(`[${t.key}]`, bx + 61, y + 66 + 18 - 18);
  });
  if (state.tool === 'can') {
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#1565c0';
    ctx.textAlign = 'left';
    ctx.fillText('💧 Watering can in hand — click a bed to water it', x + 14, y + 100);
  }
  y += 120;

  // Seed shop / inventory
  drawPanel(ctx, x, y, w, 218);
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Seed inventory — click a row to pick it', x + 14, y + 18);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8d6e63';
  ctx.fillText('Click + to buy a seed. ★ = in-season bonus price.', x + 14, y + 38);
  const { season } = seasonOfDay(state.day);
  CROPS.forEach((crop, i) => {
    const ry = y + 50 + i * 32;
    const selected = state.tool === 'seed' && state.selectedSeed === crop.id;
    if (selected) {
      ctx.fillStyle = '#fff8e1';
      rr(ctx, x + 8, ry - 13, w - 16, 28, 7);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 26, ry, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1} ${crop.name}`, x + 40, ry);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#6d4c41';
    const fav = crop.favourite === season.name ? ' ★' : '';
    ctx.fillText(`${crop.growth}d · sell ${sellPrice(crop, season.name)}${fav}`, x + 168, ry);
    ctx.fillStyle = '#3e2723';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`×${state.seeds[crop.id]}`, x + 300, ry);
    // Buy button
    const canBuy = state.coins >= crop.seedCost;
    ctx.fillStyle = canBuy ? '#66bb6a' : '#bdbdbd';
    rr(ctx, x + 340, ry - 12, 56, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+ ${crop.seedCost}🪙`, x + 368, ry + 1);
  });
  y += 230;

  // Harvest basket
  drawPanel(ctx, x, y, w, 108);
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest basket', x + 14, y + 18);
  const total = CROPS.reduce((s, c) => s + state.harvest[c.id], 0);
  if (total === 0) {
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#8d6e63';
    ctx.fillText('Nothing harvested yet — pick a READY crop with the hand.', x + 14, y + 44);
  } else {
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#3e2723';
    let line = '';
    for (const crop of CROPS) {
      if (state.harvest[crop.id] > 0) line += `${crop.name} ×${state.harvest[crop.id]}  `;
    }
    ctx.fillText(line, x + 14, y + 44);
  }
  const sellValue = CROPS.reduce((s, c) => s + state.harvest[c.id] * sellPrice(c, season.name), 0);
  drawButton(ctx, x + 14, y + 62, w - 28, 34, total > 0 ? `Sell harvest (+${sellValue} coins)` : 'Sell harvest', total > 0, 'S');
  y += 120;

  // Day controls
  drawPanel(ctx, x, y, w, 74);
  drawButton(ctx, x + 14, y + 14, w - 28, 40, '☀ End Day — let the garden grow', true, 'Space');
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#8d6e63';
  ctx.textAlign = 'left';
  ctx.fillText('Watered crops grow one stage overnight. Dry crops stall.', x + 14, y + 66);
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  ctx.fillRect(0, VIEW_H - 56, VIEW_W, 56);
  ctx.fillStyle = '#fff8e1';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`💬 ${state.message}`, 20, VIEW_H - 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe082';
  const ready = state.plots.filter(isReady).length;
  const planted = state.plots.filter((p) => p.crop !== null && !p.withered).length;
  ctx.fillText(`Planted: ${planted} · Ready: ${ready} · Harvested: ${state.harvestedCount}`, VIEW_W - 20, VIEW_H - 28);
}

function drawParticles(ctx, ui, time) {
  for (const p of ui.particles) {
    const age = (time - p.born) / p.life;
    if (age >= 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * age, p.y + p.vy * age, p.r * (1 - age * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of ui.floaters) {
    const age = (time - f.born) / 1200;
    if (age >= 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y - age * 40);
  }
  ctx.globalAlpha = 1;
}

function drawCursorCan(ctx, state, ui) {
  if (state.screen !== 'play' || state.tool !== 'can' || !ui.mouse) return;
  drawWateringCan(ctx, ui.mouse.x + 8, ui.mouse.y - 6, 0.85, -0.35 + Math.sin(ui.time / 300) * 0.05);
  ctx.fillStyle = 'rgba(21,101,192,0.9)';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('watering can', ui.mouse.x + 34, ui.mouse.y + 4);
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(20,40,16,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  const cy = 300;
  ctx.fillStyle = '#fffde7';
  rr(ctx, cx - 380, cy - 150, 760, 330, 20);
  ctx.fill();
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Sunpatch Garden', cx, cy - 92);
  ctx.fillStyle = '#5d4037';
  ctx.font = '18px sans-serif';
  ctx.fillText('Grow a garden through four seasons. Earn 300 coins before winter ends!', cx, cy - 52);
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '🌱  Pick a seed (keys 1–5), click an empty bed to plant it.',
    '💧  Press C for the watering can, click a bed to water it.',
    '✋  Press H, click a READY crop to harvest, then sell it (S).',
    '☀  Press Space to end the day — watered crops grow overnight.',
    '🌧  Rain waters for free. Dry beds for 2 days wither away.',
    '★  Crops sell for 50% more in their favourite season!',
  ];
  lines.forEach((l, i) => ctx.fillText(l, cx - 340, cy - 12 + i * 26));
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  const pulse = 0.7 + 0.3 * Math.sin(time / 350);
  ctx.globalAlpha = pulse;
  ctx.fillText('Click anywhere or press Enter to start', cx, cy + 152);
  ctx.globalAlpha = 1;
}

function drawEndScreen(ctx, state, time) {
  ctx.fillStyle = 'rgba(20,40,16,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const cx = VIEW_W / 2;
  const cy = 330;
  const won = state.screen === 'won';
  ctx.fillStyle = '#fffde7';
  rr(ctx, cx - 320, cy - 130, 640, 280, 20);
  ctx.fill();
  ctx.strokeStyle = won ? '#ffd23f' : '#8d6e63';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = won ? '#f57f17' : '#5d4037';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? '🎉 Harvest Festival!' : '❄ The Seasons Turn…', cx, cy - 70);
  ctx.fillStyle = '#5d4037';
  ctx.font = '19px sans-serif';
  ctx.fillText(
    won
      ? `You earned ${state.totalEarned} coins — goal reached!`
      : `You earned ${state.totalEarned} of ${GOAL_COINS} coins.`,
    cx,
    cy - 22,
  );
  ctx.font = '16px sans-serif';
  ctx.fillText(`Crops harvested: ${state.harvestedCount}  ·  Coins in pocket: ${state.coins}`, cx, cy + 14);
  ctx.fillText(won ? 'Your garden is the pride of Sunpatch Valley!' : 'Plant smarter next spring — water every day!', cx, cy + 44);
  const pulse = 0.7 + 0.3 * Math.sin(time / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('Press R to play again', cx, cy + 92);
  ctx.globalAlpha = 1;
}

// Sunpatch Garden — bootstrap and frame loop.
// Sets up the canvas, wires mouse/keyboard input, and drives the renderer.

import { VIEW_W, VIEW_H, drawGame } from './render.js';
import { handleClick, handleKey, makeUi, updateHover } from './input.js';
import { newGame } from './state.js';
import { stateForShot } from './shots.js';
import { setMuted, startMusic, sfx } from './audio.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let state = shot ? stateForShot(shot) : newGame();
let ui = makeUi();

function scaleCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('click', (event) => {
  const p = toLogical(event);
  ui.mouse = p;
  // First interaction unlocks audio (browsers require a gesture).
  if (state.screen === 'title') startMusic();
  handleClick(state, ui, p.x, p.y);
});

canvas.addEventListener('mousemove', (event) => {
  const p = toLogical(event);
  ui.mouse = p;
  updateHover(state, ui, p.x, p.y);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') {
    const nowMuted = document.body.classList.toggle('muted');
    setMuted(nowMuted);
    if (muteBtn) muteBtn.textContent = nowMuted ? '🔇 Sound: off' : '🔊 Sound: on';
    return;
  }
  if (state.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) startMusic();
  const result = handleKey(state, ui, event.key);
  if (result === 'restart') {
    state = newGame();
    state.screen = 'play';
    state.message = 'A fresh garden! Plant a seed to begin.';
    sfx.day();
  }
  if (event.key === ' ') event.preventDefault();
});

window.addEventListener('resize', scaleCanvas);
scaleCanvas();

// Mute button lives in the page chrome, outside the canvas.
const muteBtn = document.getElementById('mute');
if (muteBtn) {
  muteBtn.addEventListener('click', () => {
    const nowMuted = !document.body.classList.contains('muted');
    setMuted(nowMuted);
    document.body.classList.toggle('muted', nowMuted);
    muteBtn.textContent = nowMuted ? '🔇 Sound: off' : '🔊 Sound: on';
  });
}

// Debug/testing hook: lets an automated play-test read the live state.
// Harmless in normal play; the game never reads it back.
window.__sunpatch = {
  get state() {
    return state;
  },
  setState(next) {
    state = next;
  },
};

function frame(now) {
  ui.time = now;
  // Prune spent particles and floaters.
  ui.particles = ui.particles.filter((p) => now - p.born < p.life);
  ui.floaters = ui.floaters.filter((f) => now - f.born < 1200);
  if (state.dayFlash > 0) state.dayFlash = Math.max(0, state.dayFlash - 0.02);
  drawGame(ctx, state, ui, now);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

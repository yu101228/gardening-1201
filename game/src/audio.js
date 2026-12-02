// Sound effects and a gentle music loop for Sunpatch Garden.
// Everything is synthesized with the Web Audio API — no audio files.

let ctx = null;
let musicTimer = null;
let muted = false;
let musicOn = false;

function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = null) {
  if (muted) return;
  try {
    const ac = audioCtx();
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch {
    // Audio is best-effort; the game plays fine without it.
  }
}

function noiseBurst(dur, vol = 0.12, when = 0, lowpass = 1200) {
  if (muted) return;
  try {
    const ac = audioCtx();
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  } catch {
    // ignore
  }
}

export const sfx = {
  plant() {
    tone(220, 0.12, 'triangle', 0.18);
    noiseBurst(0.08, 0.08, 0, 800);
  },
  water() {
    noiseBurst(0.35, 0.14, 0, 2400);
    tone(660, 0.18, 'sine', 0.05, 0.05, 440);
  },
  harvest() {
    tone(523, 0.1, 'triangle', 0.16);
    tone(659, 0.1, 'triangle', 0.16, 0.08);
    tone(784, 0.16, 'triangle', 0.16, 0.16);
  },
  coin() {
    tone(988, 0.09, 'square', 0.07);
    tone(1319, 0.22, 'square', 0.07, 0.07);
  },
  error() {
    tone(160, 0.18, 'sawtooth', 0.08, 0, 110);
  },
  day() {
    tone(392, 0.14, 'triangle', 0.12);
    tone(523, 0.14, 'triangle', 0.12, 0.12);
    tone(659, 0.2, 'triangle', 0.12, 0.24);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.14, i * 0.13));
  },
};

// A slow, sunny arpeggio loop. One bar = 8 eighth-notes at 132 bpm.
const MELODY = [523, 659, 784, 659, 587, 659, 784, 880, 784, 659, 587, 523, 440, 523, 587, 659];
const BASS = [131, 131, 175, 175, 196, 196, 175, 175];

export function startMusic() {
  if (musicOn || muted) return;
  musicOn = true;
  let step = 0;
  const stepDur = 60 / 132 / 2;
  const tick = () => {
    if (!musicOn) return;
    if (!muted) {
      const note = MELODY[step % MELODY.length];
      tone(note, stepDur * 1.8, 'sine', 0.045);
      if (step % 2 === 0) tone(BASS[(step / 2) % BASS.length | 0], stepDur * 3.5, 'triangle', 0.05);
    }
    step += 1;
    musicTimer = window.setTimeout(tick, stepDur * 1000);
  };
  tick();
}

export function stopMusic() {
  musicOn = false;
  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
}

export function setMuted(value) {
  muted = value;
  if (muted) stopMusic();
}

export function isMuted() {
  return muted;
}

export function toggleMusic() {
  if (musicOn) stopMusic();
  else startMusic();
  return musicOn;
}

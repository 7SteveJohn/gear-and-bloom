// WebAudio synthesis only: brass clicks, gear ratchets, bloom chords and
// cracking glass, all from oscillators and filtered noise. Nothing loads.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.25, gain = 0.1, freq = 2400, q = 1, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// A card leaves the hand: paper snap + a soft brass tick.
export function playPlant() {
  noiseBurst({ dur: 0.09, gain: 0.08, freq: 3200, q: 0.8 });
  tone(880, { type: 'triangle', dur: 0.12, gain: 0.07 });
  tone(1318, { type: 'triangle', dur: 0.2, gain: 0.06, delay: 0.05 });
}

// Gears wind up, then the flower strikes.
export function playAttack(doubled = false) {
  for (let i = 0; i < 4; i++) {
    tone(300 + i * 160, { type: 'square', dur: 0.05, gain: 0.035, delay: i * 0.045 });
  }
  noiseBurst({ dur: 0.16, gain: 0.13, freq: 900, q: 0.7, delay: 0.19 });
  tone(doubled ? 196 : 262, { type: 'triangle', dur: 0.28, gain: 0.13, slide: -90, delay: 0.19 });
  if (doubled) tone(1568, { type: 'sine', dur: 0.34, gain: 0.08, delay: 0.2 });
}

// Glass cracks when a greenhouse takes a hit.
export function playGlass() {
  noiseBurst({ dur: 0.3, gain: 0.12, freq: 5200, q: 2.5 });
  noiseBurst({ dur: 0.18, gain: 0.08, freq: 7400, q: 3, delay: 0.05 });
  tone(2093, { type: 'sine', dur: 0.3, gain: 0.05, slide: -700 });
}

// A flower is shredded: descending ratchet + leaf rustle.
export function playDeath() {
  tone(660, { type: 'sawtooth', dur: 0.3, gain: 0.05, slide: -430 });
  noiseBurst({ dur: 0.32, gain: 0.09, freq: 1400, q: 0.6 });
}

// Bloom mending: a small major chord, like light through glass.
export function playBloom() {
  [523.25, 659.25, 783.99].forEach((f, i) =>
    tone(f, { type: 'sine', dur: 0.42, gain: 0.07, delay: i * 0.07 }));
}

// Frostbite: a cold shimmer that freezes in place.
export function playFrost() {
  tone(1568, { type: 'sine', dur: 0.4, gain: 0.06, slide: 500 });
  noiseBurst({ dur: 0.35, gain: 0.05, freq: 6800, q: 4 });
}

export function playTurn() {
  tone(587, { type: 'triangle', dur: 0.14, gain: 0.07 });
  tone(880, { type: 'triangle', dur: 0.2, gain: 0.07, delay: 0.09 });
}

export function playDraw() {
  noiseBurst({ dur: 0.07, gain: 0.05, freq: 2600, q: 0.8 });
}

export function playDenied() {
  tone(196, { type: 'square', dur: 0.12, gain: 0.045 });
  tone(185, { type: 'square', dur: 0.16, gain: 0.045, delay: 0.1 });
}

export function playVictory() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.55, gain: 0.1, delay: i * 0.13 }));
  [261.63, 329.63, 392].forEach((f) =>
    tone(f, { type: 'sine', dur: 1.1, gain: 0.06, delay: 0.52 }));
}

export function playDefeat() {
  [392, 370, 349.23, 311.13].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.6, gain: 0.09, delay: i * 0.2 }));
  noiseBurst({ dur: 0.7, gain: 0.06, freq: 6000, q: 3, delay: 0.1 });
}

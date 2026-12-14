// Lantern Tide — synthesized sound: no audio files, everything is WebAudio
// oscillators and filtered noise, started on the player's first gesture.

let ctx = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain = 0.1, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast: () => noiseBurst(0.45, 900, 0.07),
  splash: () => { noiseBurst(0.3, 1400, 0.12); tone(320, 0.18, 'sine', 0.05, 140); },
  nibble: () => tone(660, 0.09, 'sine', 0.05),
  bite: () => { tone(1180, 0.16, 'triangle', 0.16); tone(1560, 0.22, 'triangle', 0.14, null, 0.09); noiseBurst(0.25, 1800, 0.1); },
  hook: () => { tone(220, 0.14, 'square', 0.06, 420); noiseBurst(0.2, 1100, 0.09); },
  reelClick: () => tone(1900, 0.03, 'square', 0.018),
  surge: () => tone(180, 0.4, 'sawtooth', 0.05, 110),
  snap: () => { tone(1400, 0.08, 'square', 0.1, 300); noiseBurst(0.3, 2400, 0.12); },
  escape: () => tone(520, 0.4, 'sine', 0.09, 240),
  caught: (rarity = 1) => {
    const base = [523, 659, 784, 1046];
    base.forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, null, i * 0.09));
    if (rarity >= 4) [1318, 1568].forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, null, 0.38 + i * 0.12));
    noiseBurst(0.5, 1600, 0.08);
  },
  coin: () => { tone(1320, 0.1, 'square', 0.05); tone(1760, 0.18, 'square', 0.05, null, 0.07); },
  quest: () => [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, null, i * 0.08)),
  denied: () => tone(160, 0.2, 'square', 0.06, 120),
  dayEnd: () => [392, 523, 659].forEach((f, i) => tone(f, 0.55, 'sine', 0.1, null, i * 0.16)),
};

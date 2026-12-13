// Generated WebAudio sounds: no audio files, everything is oscillators
// and filtered noise shaped per event. Starts on first user gesture.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function noiseBurst(dur, gain, filterFreq) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  cast() { tone(300, 0.28, 'sine', 0.08, 900); noiseBurst(0.2, 0.03, 2400); },
  splash() { noiseBurst(0.35, 0.16, 900); },
  bite() { tone(880, 0.12, 'square', 0.06); setTimeout(() => tone(1174, 0.16, 'square', 0.06), 110); },
  hook() { tone(520, 0.15, 'triangle', 0.12, 780); },
  reelClick() { tone(1500 + Math.random() * 500, 0.03, 'square', 0.02); },
  snap() { noiseBurst(0.12, 0.2, 4000); tone(220, 0.3, 'sawtooth', 0.06, 70); },
  coin() { tone(1318, 0.1, 'sine', 0.08); setTimeout(() => tone(1760, 0.22, 'sine', 0.08), 80); },
  catchJingle(legend) {
    const notes = legend ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => setTimeout(() => tone(n, 0.24, 'triangle', 0.1), i * 95));
  },
  buy() { tone(784, 0.1, 'triangle', 0.09); setTimeout(() => tone(1046, 0.18, 'triangle', 0.09), 70); },
  denied() { tone(196, 0.2, 'square', 0.05, 147); },
  dayEnd() { [392, 523, 659, 784].forEach((n, i) => setTimeout(() => tone(n, 0.35, 'triangle', 0.09), i * 140)); },
};

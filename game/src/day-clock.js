// The day clock: one fishing day runs 06:00 to 20:30 in about four
// minutes. The sky palette is interpolated between keyframes so dawn,
// noon, golden hour and dusk all look different, and night species wake
// up once the sun is low.
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 20.5;
export const DAY_SECONDS = 240;

const SKY_KEYS = [
  { hour: 6,    top: '#7fb2e5', mid: '#f7c8a0', low: '#ffe3b3', sun: '#fff3b0', hill: '#5d7d99' },
  { hour: 10,   top: '#3e9be9', mid: '#8fd0f5', low: '#d8f3ff', sun: '#fffbe0', hill: '#4e7a5a' },
  { hour: 16,   top: '#4a90d9', mid: '#a8d8f0', low: '#ffe9c4', sun: '#fff3b0', hill: '#55785e' },
  { hour: 18.5, top: '#5b4a9e', mid: '#e86a92', low: '#ffb03a', sun: '#ff8c42', hill: '#3c3a5e' },
  { hour: 20.5, top: '#141b3d', mid: '#2b2a5e', low: '#6a4a8e', sun: '#ffb03a', hill: '#1d2740' },
];

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function skyPalette(hour) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && hour > SKY_KEYS[i + 1].hour) i++;
  const a = SKY_KEYS[i];
  const b = SKY_KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a.hour) / (b.hour - a.hour)));
  const out = {};
  for (const key of ['top', 'mid', 'low', 'sun', 'hill']) out[key] = mixHex(a[key], b[key], t);
  return out;
}

// Sun travels an arc: rises left, sets right, dips below the horizon.
export function sunPosition(hour, width, horizonY) {
  const t = (hour - DAY_START_HOUR) / (DAY_END_HOUR - DAY_START_HOUR);
  return {
    x: width * (0.12 + t * 0.72),
    y: horizonY - Math.sin(Math.min(1, t * 1.12) * Math.PI) * 300 + Math.max(0, t - 0.88) * 900,
    t,
  };
}

export function isNightHour(hour) {
  return hour >= 18.2;
}

export function formatHour(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayGoalCoins(day) {
  return 260 + (day - 1) * 140;
}

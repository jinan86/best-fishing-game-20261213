// HUD and panels: the top status bar (coins, catches counted, day goal,
// clock), spot tabs, the permanent right sidebar with today's catch log
// and the tackle shop, power/tension meters, the catch card and overlays.
import { VIEW } from './render-water.js';
import { SPOTS } from './spots.js';
import { TACKLE_TRACKS, nextTier } from './tackle-shop.js';
import { formatHour, dayGoalCoins } from './day-clock.js';
import { rarityLabel } from './species.js';
import { drawFish } from './render-angler.js';

export const SIDEBAR_X = VIEW.playWidth + 8;
const PANEL = 'rgba(16,26,48,0.88)';
const INK = '#f4f8ff';
const DIM = '#a8bdd8';
const GOLD = '#ffd23e';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, state) {
  panel(ctx, 12, 10, VIEW.playWidth - 24, 54);
  text(ctx, 'DUSKLINE', 30, 40, 27, GOLD);
  text(ctx, 'one more cast', 32, 58, 13, DIM, 'left', 600);
  const goal = dayGoalCoins(state.day);
  const items = [
    [`Day ${state.day}`, formatHour(state.hour)],
    [`Coins ${state.coins}`, `goal ${goal}`],
    [`Caught ${state.log.dayCount}`, `worth ${state.log.dayValue}c`],
    [`Spot: ${SPOTS[state.spot].name}`, SPOTS[state.spot].tag],
  ];
  items.forEach(([big, small], i) => {
    const x = 244 + i * 176;
    text(ctx, big, x, 36, i === 3 ? 18 : 22, INK);
    text(ctx, small, x, 56, 14, DIM, 'left', 600);
  });
  // Day progress sun-track along the bar's lower edge.
  const t = Math.min(1, Math.max(0, (state.hour - 6) / 14.5));
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(252, 60, 690, 3);
  ctx.fillStyle = GOLD;
  ctx.fillRect(252, 60, 690 * t, 3);
  ctx.beginPath();
  ctx.arc(252 + 690 * t, 61, 5, 0, Math.PI * 2);
  ctx.fill();
}

// Spot tabs under the top bar; rects shared with the click handler.
export function spotTabRects() {
  return SPOTS.map((_, i) => ({ x: 12 + i * 196, y: 72, w: 188, h: 40 }));
}

export function drawSpotTabs(ctx, state) {
  spotTabRects().forEach((r, i) => {
    ctx.fillStyle = i === state.spot ? 'rgba(255,176,58,0.92)' : 'rgba(16,26,48,0.72)';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 11);
    ctx.fill();
    const ink = i === state.spot ? '#2b1c05' : INK;
    text(ctx, `${i + 1}  ${SPOTS[i].name}`, r.x + 14, r.y + 19, 17, ink);
    text(ctx, `${SPOTS[i].tag} · ${SPOTS[i].depth}`, r.x + 14, r.y + 35, 12.5, i === state.spot ? '#5a3a1e' : DIM, 'left', 600);
  });
}

export function shopRowRects() {
  return TACKLE_TRACKS.map((_, i) => ({ x: SIDEBAR_X + 12, y: 372 + i * 62, w: 276, h: 56 }));
}

export function drawSidebar(ctx, state, time) {
  const x = SIDEBAR_X;
  const w = VIEW.width - x - 8;
  panel(ctx, x, 10, w, VIEW.height - 20, 16);

  text(ctx, "TODAY'S CATCH LOG", x + 16, 42, 19, GOLD);
  text(ctx, `${state.log.dayCount} fish · ${state.log.dayValue} coins`, x + 16, 66, 16, DIM, 'left', 600);
  if (state.log.entries.length === 0) {
    text(ctx, 'Nothing yet — cast out!', x + 16, 100, 16, DIM, 'left', 600);
  }
  state.log.entries.slice(0, 6).forEach((entry, i) => {
    const y = 92 + i * 42;
    ctx.fillStyle = entry.body;
    ctx.beginPath();
    ctx.ellipse(x + 30, y - 6, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 17, y - 6);
    ctx.lineTo(x + 7, y - 13);
    ctx.lineTo(x + 7, y + 1);
    ctx.closePath();
    ctx.fill();
    text(ctx, entry.name, x + 54, y, 16.5);
    text(ctx, `${entry.kg.toFixed(1)} kg · ${entry.hourLabel}`, x + 54, y + 17, 13, DIM, 'left', 600);
    text(ctx, `+${entry.coins}c`, x + w - 16, y + 2, 19, GOLD, 'right');
  });

  const goal = dayGoalCoins(state.day);
  const frac = Math.min(1, state.log.dayValue / goal);
  text(ctx, `Day goal ${state.log.dayValue}/${goal}c`, x + 16, 332, 16, INK);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x + 16, 338, w - 32, 9, 4);
  ctx.fill();
  ctx.fillStyle = frac >= 1 ? '#3ee68c' : GOLD;
  ctx.beginPath();
  ctx.roundRect(x + 16, 338, Math.max(9, (w - 32) * frac), 9, 4);
  ctx.fill();

  text(ctx, 'TACKLE SHOP — click to buy', x + 16, 366, 18, GOLD);
  shopRowRects().forEach((r, i) => {
    const track = TACKLE_TRACKS[i];
    const owned = track.tiers[state.tackle[track.id]];
    const next = nextTier(track, state.tackle);
    const afford = next && state.coins >= next.cost;
    ctx.fillStyle = next ? (afford ? 'rgba(46,125,91,0.55)' : 'rgba(255,255,255,0.08)') : 'rgba(255,210,62,0.18)';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    text(ctx, `${track.label}: ${owned.name}`, r.x + 12, r.y + 22, 16.5);
    if (next) {
      text(ctx, `→ ${next.name} · ${next.perk}`, r.x + 12, r.y + 43, 13, DIM, 'left', 600);
      text(ctx, `${next.cost}c`, r.x + r.w - 12, r.y + 34, 20, afford ? GOLD : '#e88a8a', 'right');
    } else {
      text(ctx, 'best in the bay ★', r.x + 12, r.y + 43, 13, GOLD, 'left', 600);
    }
  });

  text(ctx, `Coins ${state.coins} · bait: ${TACKLE_TRACKS[0].tiers[state.tackle.bait].name}`, x + 16, 648, 16, INK);
  text(ctx, 'Hold click/Space: cast · click: hook', x + 16, 674, 13.5, DIM, 'left', 600);
  text(ctx, 'Hold: reel · 1-3 spot · H help · M mute', x + 16, 694, 13.5, DIM, 'left', 600);
  void time;
}

export function drawPowerMeter(ctx, power, spot) {
  const x = 330;
  const y = 640;
  const w = 420;
  panel(ctx, x - 16, y - 34, w + 32, 66);
  text(ctx, 'CAST POWER — release in the green!', x + w / 2, y - 12, 17, INK, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x, y, w, 18);
  const sweetX = x + (spot.castNeed - 0.08) * w;
  ctx.fillStyle = 'rgba(62,230,140,0.85)';
  ctx.fillRect(sweetX, y, 0.26 * w, 18);
  ctx.fillStyle = power > 0.92 ? '#e83e3e' : GOLD;
  ctx.fillRect(x, y, power * w, 18);
}

export function drawTensionMeter(ctx, tension, speciesName) {
  const x = 330;
  const y = 640;
  const w = 420;
  panel(ctx, x - 16, y - 34, w + 32, 66);
  text(ctx, `REELING ${speciesName} — hold, ease off in the red!`, x + w / 2, y - 12, 17, INK, 'center');
  ctx.fillStyle = 'rgba(62,230,140,0.5)';
  ctx.fillRect(x, y, w * 0.62, 18);
  ctx.fillStyle = 'rgba(255,176,58,0.65)';
  ctx.fillRect(x + w * 0.62, y, w * 0.22, 18);
  ctx.fillStyle = 'rgba(232,62,62,0.75)';
  ctx.fillRect(x + w * 0.84, y, w * 0.16, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + (tension / 100) * w - 3, y - 4, 6, 26);
}

export function drawBanner(ctx, title, sub, color = GOLD) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 10;
  text(ctx, title, VIEW.playWidth / 2, 168, 46, color, 'center', 900);
  if (sub) text(ctx, sub, VIEW.playWidth / 2, 202, 21, '#ffffff', 'center', 700);
  ctx.restore();
}

export function drawCatchCard(ctx, card, time) {
  const w = 430;
  const h = 196;
  const x = VIEW.playWidth / 2 - w / 2;
  const y = 196;
  panel(ctx, x, y, w, h, 18);
  const rarity = rarityLabel(card.species);
  text(ctx, rarity, x + w / 2, y + 38, 19, card.species.legend ? GOLD : DIM, 'center', 900);
  drawFish(ctx, card.species, x + w / 2, y + 92, 1, 1.25, time);
  text(ctx, card.species.name, x + w / 2, y + 152, 30, INK, 'center', 900);
  text(ctx, `${card.kg.toFixed(1)} kg · +${card.coins} coins`, x + w / 2, y + 182, 21, GOLD, 'center');
}

export function drawDayEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,34,0.72)';
  ctx.fillRect(0, 0, VIEW.playWidth, VIEW.height);
  const goal = dayGoalCoins(state.day);
  const met = state.log.dayValue >= goal;
  drawBanner(ctx, `Day ${state.day} done!`, met ? 'Goal smashed — the bay provides.' : 'The fish win today. Tomorrow, revenge.');
  panel(ctx, VIEW.playWidth / 2 - 230, 250, 460, 240, 18);
  const rows = [
    ['Fish caught', `${state.log.dayCount}`],
    ['Day value', `${state.log.dayValue} coins`],
    ['Day goal', `${goal} coins ${met ? '✓' : '✗'}`],
    ['Best fish', state.log.bestName ? `${state.log.bestName} ${state.log.bestKg.toFixed(1)} kg` : '—'],
    ['Coins in pocket', `${state.coins}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, VIEW.playWidth / 2 - 200, 302 + i * 40, 21, DIM, 'left', 600);
    text(ctx, v, VIEW.playWidth / 2 + 200, 302 + i * 40, 21, INK, 'right');
  });
  text(ctx, 'Press Enter for the next day →', VIEW.playWidth / 2, 548, 24, GOLD, 'center', 900);
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,14,34,0.78)';
  ctx.fillRect(0, 0, VIEW.playWidth, VIEW.height);
  panel(ctx, 170, 120, 632, 440, 18);
  text(ctx, 'How to fish Duskline Bay', VIEW.playWidth / 2, 172, 32, GOLD, 'center', 900);
  const lines = [
    '1-3 or click tabs — choose a spot (deep water hides legends)',
    'HOLD click / Space — charge the cast, release in the green',
    'Wait for the bobber… when "!" pops, CLICK to hook!',
    'HOLD to reel. Ease off when tension hits the red or',
    'the line snaps. Fish run, tire and leap — ride it out.',
    'Spend coins in the tackle shop between casts.',
    'Beat the day goal before 20:30. Night fish are worth more.',
    '',
    'H help · P pause · R restart day · M mute',
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.playWidth / 2, 222 + i * 36, 20, INK, 'center', 600));
}

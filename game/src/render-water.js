// Scene rendering: gradient sky, sun and moon glow, drifting clouds,
// layered hills and pine forest, the lake itself with waves, sparkle and
// reflections, plus the wooden dock and the little rowboat.
import { skyPalette, sunPosition } from './day-clock.js';

export const VIEW = {
  width: 1280,
  height: 720,
  playWidth: 972,     // sidebar occupies the rest
  waterY: 428,
  dockEndX: 252,
};

const CLOUDS = [
  { x: 120, y: 78, s: 1.15, v: 4 }, { x: 430, y: 52, s: 0.8, v: 6 },
  { x: 700, y: 96, s: 1.3, v: 3 }, { x: 880, y: 60, s: 0.7, v: 7 },
  { x: 260, y: 140, s: 0.6, v: 5 },
];
const PINES = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 53) % 980 + ((i * 29) % 17),
  h: 34 + ((i * 37) % 42),
  layer: i % 2,
}));
const SPARKLES = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 137) % 950 + 12,
  y: VIEW.waterY + 14 + ((i * 61) % 250),
  phase: (i * 0.7) % 6.28,
}));

export function drawSky(ctx, hour, time) {
  const pal = skyPalette(hour);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.playWidth, VIEW.waterY);

  // Stars fade in at dusk.
  const starAlpha = Math.max(0, Math.min(1, (hour - 18.6) / 1.4));
  if (starAlpha > 0) {
    ctx.fillStyle = `rgba(255,255,255,${0.85 * starAlpha})`;
    for (let i = 0; i < 60; i++) {
      const sx = (i * 173) % 960 + 6;
      const sy = (i * 89) % 250 + 14;
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  const sun = sunPosition(hour, VIEW.playWidth, VIEW.waterY);
  if (sun.y < VIEW.waterY + 30) {
    const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 130);
    glow.addColorStop(0, 'rgba(255,220,150,0.75)');
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sun.x - 140, sun.y - 140, 280, 280);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds: soft overlapping ellipses drifting slowly.
  ctx.fillStyle = hour > 17.5 ? 'rgba(255,190,170,0.75)' : 'rgba(255,255,255,0.85)';
  for (const cloud of CLOUDS) {
    const cx = ((cloud.x + time * cloud.v) % 1080) - 60;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * cloud.s, cloud.y + dy * cloud.s, r * cloud.s * 1.5, r * cloud.s * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Birds: two-stroke wings flapping across the sky.
  ctx.strokeStyle = 'rgba(30,40,70,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((time * (16 + i * 3) + i * 210) % 1100) - 60;
    const by = 92 + i * 26 + Math.sin(time * 1.3 + i) * 8;
    const flap = Math.sin(time * 9 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
  return pal;
}

export function drawHills(ctx, pal, hour) {
  // Far mountain ridge.
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  const ridge = [300, 215, 275, 180, 255, 205, 290, 235, 315];
  ridge.forEach((y, i) => ctx.lineTo((i / (ridge.length - 1)) * VIEW.playWidth, y));
  ctx.lineTo(VIEW.playWidth, VIEW.waterY);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Near forested shore.
  ctx.fillStyle = hour > 17.5 ? '#24304f' : '#2e5d46';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.playWidth; x += 60) {
    ctx.lineTo(x, VIEW.waterY - 42 - Math.sin(x * 0.011) * 22 - Math.sin(x * 0.004) * 14);
  }
  ctx.lineTo(VIEW.playWidth, VIEW.waterY);
  ctx.closePath();
  ctx.fill();

  for (const pine of PINES) {
    const baseY = VIEW.waterY - 30 - Math.sin(pine.x * 0.011) * 20 - pine.layer * 16;
    ctx.fillStyle = pine.layer ? (hour > 17.5 ? '#1b2742' : '#26503b') : (hour > 17.5 ? '#141e36' : '#1d4230');
    const w = pine.h * 0.34;
    ctx.beginPath();
    ctx.moveTo(pine.x, baseY - pine.h);
    ctx.lineTo(pine.x - w, baseY);
    ctx.lineTo(pine.x + w, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(pine.x - 2, baseY, 4, 8);
  }
}

export function drawWater(ctx, spot, hour, time) {
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
  grad.addColorStop(0, spot.water[0]);
  grad.addColorStop(0.45, spot.water[1]);
  grad.addColorStop(1, spot.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.playWidth, VIEW.height - VIEW.waterY);

  // Sun glitter path on the surface.
  const sun = sunPosition(hour, VIEW.playWidth, VIEW.waterY);
  if (sun.y < VIEW.waterY + 10) {
    ctx.fillStyle = 'rgba(255,205,120,0.20)';
    for (let i = 0; i < 26; i++) {
      const yy = VIEW.waterY + 8 + i * 10;
      const spread = 26 + i * 5;
      const xx = sun.x + Math.sin(time * 2.2 + i * 1.9) * spread * 0.4;
      ctx.fillRect(xx - spread / 2, yy, spread, 3);
    }
  }

  // Rolling wave lines in three depths.
  for (let layer = 0; layer < 3; layer++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.34 - layer * 0.09})`;
    ctx.lineWidth = 2.2 - layer * 0.4;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.playWidth; x += 14) {
      const y = VIEW.waterY + 4 + layer * 46 + Math.sin(x * 0.02 + time * (1.6 - layer * 0.3) + layer * 2) * (3 + layer);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Sparkles and rising bubbles.
  for (const s of SPARKLES) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(time * 1.8 + s.phase));
    ctx.fillStyle = `rgba(255,255,255,${a * 0.5})`;
    ctx.fillRect(s.x, s.y + Math.sin(time + s.phase) * 3, 7, 2);
  }
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const bx = (i * 211) % 930 + 24;
    const by = VIEW.height - ((time * (18 + (i % 5) * 6) + i * 67) % 260);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(time * 2 + i) * 4, by, 2.5 + (i % 3), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sandy bottom with stones and weed tufts.
  ctx.fillStyle = 'rgba(238,214,160,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  for (let x = 0; x <= VIEW.playWidth; x += 50) ctx.lineTo(x, VIEW.height - 26 - Math.sin(x * 0.013) * 12);
  ctx.lineTo(VIEW.playWidth, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(46,125,90,0.9)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const wx = 60 + i * 58 + ((i * 31) % 23);
    const sway = Math.sin(time * 1.7 + i * 1.3) * 7;
    ctx.beginPath();
    ctx.moveTo(wx, VIEW.height - 18);
    ctx.quadraticCurveTo(wx + sway, VIEW.height - 52, wx + sway * 1.6, VIEW.height - 82 - (i % 4) * 9);
    ctx.stroke();
  }
}

export function drawDockAndBoat(ctx, time) {
  const y = VIEW.waterY;
  // Rowboat bobbing at the right, lantern glowing.
  const bx = 838;
  const by = y + 6 + Math.sin(time * 1.4) * 3;
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(bx - 58, by);
  ctx.lineTo(bx + 62, by);
  ctx.lineTo(bx + 40, by + 26);
  ctx.lineTo(bx - 36, by + 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a87347';
  ctx.fillRect(bx - 58, by - 6, 120, 8);
  ctx.strokeStyle = '#6e4525';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bx + 18, by - 4);
  ctx.lineTo(bx + 52, by + 30);
  ctx.stroke();
  const glow = ctx.createRadialGradient(bx - 40, by - 26, 2, bx - 40, by - 26, 34);
  glow.addColorStop(0, 'rgba(255,200,90,0.9)');
  glow.addColorStop(1, 'rgba(255,200,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(bx - 76, by - 62, 72, 72);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(bx - 45, by - 34, 10, 14);
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx - 45, by - 34, 10, 14);

  // Wooden dock planks and posts.
  ctx.fillStyle = '#9a6a3e';
  ctx.fillRect(0, y - 14, VIEW.dockEndX + 18, 14);
  ctx.fillStyle = '#7d5430';
  for (let x = 6; x < VIEW.dockEndX + 10; x += 34) ctx.fillRect(x, y - 14, 3, 14);
  ctx.fillStyle = '#6e4a2a';
  for (const px of [26, 120, 216, 258]) ctx.fillRect(px, y, 13, 74);
  // Tackle box and bucket on the dock.
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(52, y - 40, 46, 26);
  ctx.fillStyle = '#a83e3e';
  ctx.fillRect(52, y - 46, 46, 8);
  ctx.fillStyle = '#d9dee6';
  ctx.beginPath();
  ctx.moveTo(112, y - 14);
  ctx.lineTo(118, y - 42);
  ctx.lineTo(146, y - 42);
  ctx.lineTo(152, y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e8fb8';
  ctx.fillRect(118, y - 42, 28, 6);
}

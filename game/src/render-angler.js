// Character and fish rendering: the angler with a bending rod, the line
// itself (slack curve or taut straight pull), the bobber, and every fish
// drawn from its species palette with tail wag and species markings.
import { VIEW } from './render-water.js';

export const ANGLER = { x: 196, feetY: VIEW.waterY - 14, handX: 224, handY: VIEW.waterY - 96 };

// Rod tip for a given rod angle and bend (bend grows with tension).
export function rodTip(angle, bend) {
  const len = 168;
  return {
    x: ANGLER.handX + Math.cos(angle) * len,
    y: ANGLER.handY + Math.sin(angle) * len + bend,
  };
}

export function drawAngler(ctx, angle, bend, time, holding) {
  const { x, feetY } = ANGLER;
  const bob = Math.sin(time * 2) * 1.6;
  const hipY = feetY - 52 + bob;
  const shoulderY = feetY - 96 + bob;

  // Legs in waders and boots.
  ctx.strokeStyle = '#3c5a73';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, hipY);
  ctx.lineTo(x - 14, feetY - 4);
  ctx.moveTo(x + 8, hipY);
  ctx.lineTo(x + 20, feetY - 4);
  ctx.stroke();
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(x - 24, feetY - 8, 22, 8);
  ctx.fillRect(x + 12, feetY - 8, 24, 8);

  // Raincoat body.
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.moveTo(x - 20, hipY + 8);
  ctx.quadraticCurveTo(x - 24, shoulderY, x - 6, shoulderY - 8);
  ctx.lineTo(x + 16, shoulderY - 6);
  ctx.quadraticCurveTo(x + 26, hipY, x + 20, hipY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2994a';
  ctx.fillRect(x - 20, hipY - 2, 42, 7);

  // Head with a wide fishing hat.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(x + 4, shoulderY - 26, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e7d5b';
  ctx.beginPath();
  ctx.ellipse(x + 4, shoulderY - 38, 30, 8, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 4, shoulderY - 40, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#24304f';
  ctx.beginPath();
  ctx.arc(x + 14, shoulderY - 26, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Arms reaching to the rod grip; front arm pumps while reeling.
  const pump = holding ? Math.sin(time * 14) * 5 : 0;
  ctx.strokeStyle = '#f2994a';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 8, shoulderY + 2);
  ctx.lineTo(ANGLER.handX - 6, ANGLER.handY + 4 + pump);
  ctx.moveTo(x + 2, shoulderY + 10);
  ctx.lineTo(ANGLER.handX - 22, ANGLER.handY + 16 - pump);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(ANGLER.handX - 6, ANGLER.handY + 4 + pump, 6, 0, Math.PI * 2);
  ctx.fill();

  // The rod: two segments so it visibly bends under tension.
  const tip = rodTip(angle, bend);
  const mid = {
    x: ANGLER.handX + Math.cos(angle) * 88,
    y: ANGLER.handY + Math.sin(angle) * 88 + bend * 0.3,
  };
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(ANGLER.handX - 26, ANGLER.handY + 18);
  ctx.lineTo(ANGLER.handX, ANGLER.handY);
  ctx.stroke();
  ctx.strokeStyle = '#7d5430';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(ANGLER.handX, ANGLER.handY);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  // Reel drum under the grip, spinning while reeling.
  ctx.fillStyle = '#d9dee6';
  ctx.beginPath();
  ctx.arc(ANGLER.handX - 8, ANGLER.handY + 20, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a93a6';
  ctx.lineWidth = 2.5;
  const spin = holding ? time * 16 : 0.6;
  ctx.beginPath();
  ctx.moveTo(ANGLER.handX - 8, ANGLER.handY + 20);
  ctx.lineTo(ANGLER.handX - 8 + Math.cos(spin) * 13, ANGLER.handY + 20 + Math.sin(spin) * 13);
  ctx.stroke();
  return tip;
}

// Line from rod tip to its target: a sagging curve when slack, a straight
// taut pull (with a shiver at high tension) during the fight.
export function drawLine(ctx, tip, target, taut, time) {
  ctx.strokeStyle = taut ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = taut ? 2.4 : 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (taut) {
    const shiver = Math.sin(time * 40) * 1.6;
    ctx.lineTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + shiver);
    ctx.lineTo(target.x, target.y);
  } else {
    const sag = Math.min(90, Math.abs(target.x - tip.x) * 0.22);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  }
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dipping) {
  const dy = dipping ? 5 : 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y + dy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e83e3e';
  ctx.beginPath();
  ctx.arc(x, y + dy, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 1.5, y - 16 + dy, 3, 9);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 20 + (dipping ? 9 : 0), 5, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// One fish, facing dir (+1 right, -1 left), wagging its tail. Legendaries
// get a golden halo and sparkle trail handled by the caller.
export function drawFish(ctx, species, x, y, dir, scale, time, alpha = 1) {
  const len = species.len * scale;
  const hgt = len * (species.round ? 0.62 : species.long ? 0.26 : 0.42);
  const wag = Math.sin(time * 10 + x * 0.05) * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(wag * 0.35);

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.68, -hgt * 0.62 + wag * len * 0.3);
  ctx.lineTo(-len * 0.6, 0);
  ctx.lineTo(-len * 0.68, hgt * 0.62 + wag * len * 0.3);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.95, len * 0.22, -hgt * 0.4);
  ctx.closePath();
  ctx.fill();

  // Body and pale belly.
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(len * 0.04, hgt * 0.2, len * 0.4, hgt * 0.3, 0, 0, Math.PI);
  ctx.fill();

  // Species markings.
  if (species.spotsPattern) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [sx, sy, sr] of [[-0.2, -0.15, 0.13], [0.08, 0.05, 0.16], [0.28, -0.2, 0.1]]) {
      ctx.beginPath();
      ctx.arc(sx * len, sy * hgt, sr * hgt, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = Math.max(2, len * 0.045);
    for (const fx of [-0.22, -0.02, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(fx * len, -hgt * 0.4);
      ctx.quadraticCurveTo((fx + 0.07) * len, 0, fx * len, hgt * 0.4);
      ctx.stroke();
    }
  }
  if (species.whiskers) {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, s * hgt * 0.12);
      ctx.quadraticCurveTo(len * 0.66, s * hgt * 0.4, len * 0.6, s * hgt * 0.72);
      ctx.stroke();
    }
  }
  // Pectoral fin, eye, mouth.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.22, len * 0.13, hgt * 0.2, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.34, -hgt * 0.14, Math.max(3, hgt * 0.13), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16202e';
  ctx.beginPath();
  ctx.arc(len * 0.37, -hgt * 0.14, Math.max(1.8, hgt * 0.07), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(22,32,46,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.47, hgt * 0.06, hgt * 0.1, -0.9, 0.9);
  ctx.stroke();
  ctx.restore();
}

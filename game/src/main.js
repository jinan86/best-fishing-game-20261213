// Duskline — One More Cast. A complete fishing day in Duskline Bay:
// pick a spot, charge a cast, watch the bobber, hook on the bite, ride
// the tension while the fish runs and leaps, sell the catch into the log,
// upgrade tackle in the shop, and beat the day goal before dark.
// This module owns the state machine, input, particles and the frame loop;
// species, spots, tackle, clock, fish AI, mechanics and rendering live in
// their own small modules.
import { VIEW, drawSky, drawHills, drawWater, drawDockAndBoat } from './render-water.js';
import { drawAngler, drawLine, drawBobber, drawFish, ANGLER } from './render-angler.js';
import {
  drawTopBar, drawSpotTabs, drawSidebar, drawPowerMeter, drawTensionMeter,
  drawBanner, drawCatchCard, drawDayEnd, drawHelp, spotTabRects, shopRowRects,
} from './hud.js';
import { SPECIES, pickSpecies, rollWeightKg, priceFor } from './species.js';
import { SPOTS } from './spots.js';
import { TACKLE_TRACKS, freshTackle, tackleStats, nextTier } from './tackle-shop.js';
import { DAY_START_HOUR, DAY_END_HOUR, DAY_SECONDS, isNightHour, formatHour } from './day-clock.js';
import { freshCatchLog, recordCatch, resetDayLog } from './catch-log.js';
import { makeAmbientSchool, updateAmbientSchool, makeFight, updateFightMood } from './fish-ai.js';
import { chargePower, castDistance, castQuality, stepFight, bobberFlight } from './cast-and-reel.js';
import { sfx, setMuted, isMuted } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const rand = Math.random;

const state = {
  day: 1,
  hour: DAY_START_HOUR + 0.4,
  coins: 45,
  spot: 0,
  tackle: freshTackle(),
  log: freshCatchLog(),
  phase: 'idle', // idle charging flying waiting bite fight caught dayend
  paused: false,
  help: false,
  holding: false,
  chargeStart: 0,
  power: 0,
  bobber: null,
  flyT: 0,
  flyFrom: null,
  flyTo: null,
  biteTimer: 0,
  biteWindow: 0,
  quality: 'sweet',
  fight: null,
  card: null,
  cardTimer: 0,
  banner: '',
  bannerSub: '',
  bannerTimer: 0,
  reelClickTimer: 0,
  demo: null,
};

let time = 0;
const school = makeAmbientSchool(rand, VIEW.waterY, VIEW.height, VIEW.playWidth);
const particles = [];
const ripples = [];

function say(title, sub = '', seconds = 2.4) {
  state.banner = title;
  state.bannerSub = sub;
  state.bannerTimer = seconds;
}

function splash(x, y, count, color = 'rgba(255,255,255,0.9)', power = 1) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y,
      vx: (rand() - 0.5) * 260 * power,
      vy: -(60 + rand() * 240) * power,
      life: 0.55 + rand() * 0.5,
      age: 0,
      size: 2 + rand() * 4,
      color,
    });
  }
  ripples.push({ x, y: VIEW.waterY + 6, r: 8, age: 0 });
}

function sparkle(x, y, count) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x + (rand() - 0.5) * 130,
      y: y + (rand() - 0.5) * 60,
      vx: (rand() - 0.5) * 40,
      vy: -20 - rand() * 50,
      life: 0.8 + rand() * 0.7,
      age: 0,
      size: 2.5 + rand() * 3.5,
      color: 'rgba(255,210,62,0.95)',
    });
  }
}

function rodAngle() {
  if (state.phase === 'charging') return -0.55 - state.power * 0.55;
  if (state.phase === 'fight') return -0.82;
  if (state.phase === 'flying') return -0.35;
  if (state.phase === 'waiting' || state.phase === 'bite') return -0.62;
  return -0.5 + Math.sin(time * 1.4) * 0.03;
}

function rodBend() {
  if (state.phase === 'fight' && state.fight) return state.fight.tension * 0.5;
  if (state.phase === 'charging') return state.power * 22;
  return 4;
}

// Where the hooked fish is right now, for line and rendering.
function fightFishPos() {
  const fight = state.fight;
  const x = 315 + fight.distance * 545;
  if (fight.mood === 'leap') {
    return { x, y: VIEW.waterY - Math.sin(fight.leapT * Math.PI) * 165, leaping: true };
  }
  return { x, y: VIEW.waterY + 78 + Math.sin(time * 3.1) * 16, leaping: false };
}

function startCast() {
  const stats = tackleStats(state.tackle);
  const spot = SPOTS[state.spot];
  state.quality = castQuality(state.power, spot.castNeed);
  const dist = Math.min(VIEW.playWidth - 70, castDistance(state.power, stats.castRange, VIEW.playWidth));
  state.flyFrom = { x: ANGLER.handX + 130, y: ANGLER.handY - 110 };
  state.flyTo = { x: dist, y: VIEW.waterY + 4 };
  state.flyT = 0;
  state.phase = 'flying';
  sfx.cast();
}

function landBobber() {
  const spot = SPOTS[state.spot];
  state.bobber = { x: state.flyTo.x, y: VIEW.waterY + 4 };
  state.phase = 'waiting';
  const [lo, hi] = spot.biteSeconds;
  let wait = lo + rand() * (hi - lo);
  if (state.quality === 'short') wait *= 1.7;
  if (state.quality === 'far') wait *= 0.8;
  state.biteTimer = wait;
  splash(state.bobber.x, VIEW.waterY + 2, 16, 'rgba(255,255,255,0.9)', 0.6);
  sfx.splash();
  say(state.quality === 'sweet' ? 'Perfect cast!' : state.quality === 'far' ? 'Way out there!' : 'A bit short…',
    'Watch the bobber. Click when "!" pops!', 1.8);
}

function startBite() {
  state.phase = 'bite';
  state.biteWindow = 0.95;
  sfx.bite();
  splash(state.bobber.x, VIEW.waterY + 2, 22, 'rgba(255,255,255,0.95)', 0.8);
}

function hookFish() {
  const species = pickSpecies(state.spot, isNightHour(state.hour), state.tackle.bait, rand);
  state.fight = makeFight(species, rand);
  state.fight.tension = 26;
  state.fight.distance = Math.min(1, (state.bobber.x - 315) / 545);
  state.phase = 'fight';
  sfx.hook();
  say(`${species.name} on the line!`, 'Hold to reel — ease off in the red!', 2.2);
}

function landFish() {
  const species = state.fight.species;
  const kg = rollWeightKg(species, rand);
  const coins = priceFor(species, kg);
  state.coins += coins;
  recordCatch(state.log, species, kg, coins, formatHour(state.hour));
  state.card = { species, kg, coins };
  state.cardTimer = 2.8;
  state.phase = 'caught';
  state.fight = null;
  state.bobber = null;
  splash(300, VIEW.waterY, 40, 'rgba(255,255,255,0.95)', 1.1);
  if (species.legend) sparkle(430, 320, 42);
  sfx.catchJingle(species.legend);
  setTimeout(() => sfx.coin(), 260);
}

function loseFish(reason) {
  state.phase = 'idle';
  state.fight = null;
  state.bobber = null;
  sfx.snap();
  say(reason, 'Cast again — one more cast!', 2.4);
}

function pressAction() {
  if (state.help || state.paused || state.phase === 'dayend') return;
  state.holding = true;
  if (state.phase === 'idle') {
    state.phase = 'charging';
    state.chargeStart = time;
    state.power = 0;
  } else if (state.phase === 'bite') {
    hookFish();
  } else if (state.phase === 'waiting') {
    state.phase = 'idle';
    state.bobber = null;
    say('Too soon!', 'You scared it off. Wait for the "!".', 1.8);
  } else if (state.phase === 'caught') {
    state.phase = 'idle';
    state.card = null;
  }
}

function releaseAction() {
  const wasHolding = state.holding;
  state.holding = false;
  if (wasHolding && state.phase === 'charging') startCast();
}

function buyTrack(index) {
  const track = TACKLE_TRACKS[index];
  const next = nextTier(track, state.tackle);
  if (!next) { say(`${track.label} is maxed out!`, '', 1.4); return; }
  if (state.coins < next.cost) {
    sfx.denied();
    say(`Need ${next.cost} coins for ${next.name}`, `You have ${state.coins}. Catch more fish!`, 1.8);
    return;
  }
  state.coins -= next.cost;
  state.tackle[track.id] += 1;
  sfx.buy();
  say(`${next.name} equipped!`, next.perk, 2);
}

function nextDay() {
  state.day += 1;
  state.hour = DAY_START_HOUR + 0.4;
  resetDayLog(state.log);
  state.phase = 'idle';
  state.fight = null;
  state.bobber = null;
  say(`Day ${state.day} — dawn breaks`, 'Bigger goal today. One more cast!', 2.6);
}

function update(dt) {
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
    if (p.age > p.life) particles.splice(i, 1);
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    ripples[i].age += dt;
    ripples[i].r += 46 * dt;
    if (ripples[i].age > 1.1) ripples.splice(i, 1);
  }
  updateAmbientSchool(school, dt, time, VIEW.playWidth,
    state.phase === 'waiting' || state.phase === 'bite' ? state.bobber : null);

  if (state.demo || state.paused || state.help) return;

  if (state.phase !== 'dayend') {
    state.hour += dt * ((DAY_END_HOUR - DAY_START_HOUR) / DAY_SECONDS);
    if (state.hour >= DAY_END_HOUR && state.phase !== 'fight') {
      state.hour = DAY_END_HOUR;
      state.phase = 'dayend';
      state.bobber = null;
      sfx.dayEnd();
      return;
    }
  }

  switch (state.phase) {
    case 'charging':
      state.power = chargePower(time - state.chargeStart);
      break;
    case 'flying':
      state.flyT += dt * 1.5;
      if (state.flyT >= 1) landBobber();
      break;
    case 'waiting':
      state.biteTimer -= dt;
      if (state.biteTimer <= 0) startBite();
      break;
    case 'bite':
      state.biteWindow -= dt;
      if (state.biteWindow <= 0) {
        state.phase = 'idle';
        state.bobber = null;
        say('It got away…', 'Click the instant "!" pops.', 1.8);
      }
      break;
    case 'fight': {
      const fight = state.fight;
      const wasLeap = fight.mood === 'leap';
      updateFightMood(fight, dt);
      if (!wasLeap && fight.mood === 'leap') {
        const pos = fightFishPos();
        splash(pos.x, VIEW.waterY, 34, 'rgba(255,255,255,0.95)', 1.15);
        if (fight.species.legend) sparkle(pos.x, VIEW.waterY - 90, 26);
        sfx.splash();
      }
      const events = stepFight(fight, state.holding, tackleStats(state.tackle), SPOTS[state.spot], dt, rand);
      if (events.snagged) say('Snagged on the reef!', 'Ease off!', 1.1);
      if (state.holding) {
        state.reelClickTimer -= dt;
        if (state.reelClickTimer <= 0) { sfx.reelClick(); state.reelClickTimer = 0.09; }
        if (rand() < dt * 7) {
          const pos = fightFishPos();
          splash(pos.x, VIEW.waterY, 5, 'rgba(255,255,255,0.8)', 0.55);
        }
      }
      if (events.snapped) loseFish('The line snapped!');
      else if (events.landed) landFish();
      break;
    }
    case 'caught':
      state.cardTimer -= dt;
      if (state.cardTimer <= 0) { state.phase = 'idle'; state.card = null; }
      break;
    default:
      break;
  }
}

function draw() {
  const pal = drawSky(ctx, state.hour, time);
  drawHills(ctx, pal, state.hour);
  drawWater(ctx, SPOTS[state.spot], state.hour, time);

  // Ambient fish under the surface.
  for (const fish of school) {
    drawFish(ctx, fish.species, fish.x, fish.y, fish.dir, fish.scale, time, 0.82);
  }

  drawDockAndBoat(ctx, time);
  const tip = drawAngler(ctx, rodAngle(), rodBend(), time, state.holding && state.phase === 'fight');

  // Line, bobber and the hooked fish.
  if (state.phase === 'flying') {
    const pos = bobberFlight(state.flyFrom, state.flyTo, Math.min(1, state.flyT));
    drawLine(ctx, tip, pos, false, time);
    drawBobber(ctx, pos.x, pos.y, false);
  } else if ((state.phase === 'waiting' || state.phase === 'bite') && state.bobber) {
    const dip = state.phase === 'bite' || Math.sin(time * 2.4) > 0.86;
    const bobY = state.bobber.y + Math.sin(time * 2.2) * 3;
    drawLine(ctx, tip, { x: state.bobber.x, y: bobY }, false, time);
    drawBobber(ctx, state.bobber.x, bobY, dip);
    if (state.phase === 'bite') {
      ctx.fillStyle = '#e83e3e';
      ctx.font = '900 64px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', state.bobber.x, bobY - 42 + Math.sin(time * 18) * 4);
    }
  } else if (state.phase === 'fight' && state.fight) {
    const pos = fightFishPos();
    const species = state.fight.species;
    if (species.legend) {
      const halo = ctx.createRadialGradient(pos.x, pos.y, 6, pos.x, pos.y, 96);
      halo.addColorStop(0, 'rgba(255,210,62,0.55)');
      halo.addColorStop(1, 'rgba(255,210,62,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(pos.x - 100, pos.y - 100, 200, 200);
    }
    // Fish faces the dock while being pulled, mouth at the line's end.
    drawFish(ctx, species, pos.x, pos.y, -1, 1.35, time);
    const mouth = { x: pos.x - species.len * 0.62, y: pos.y - 4 };
    drawLine(ctx, tip, mouth, true, time);
    ctx.fillStyle = '#e83e3e';
    ctx.beginPath();
    ctx.arc(mouth.x, mouth.y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.phase === 'caught' && state.card) {
    drawFish(ctx, state.card.species, 318, VIEW.waterY - 120, -1, 1.2, time);
    drawLine(ctx, tip, { x: 318 - state.card.species.len * 0.55, y: VIEW.waterY - 124 }, true, time);
  }

  // Splash particles and ripples above everything in the scene.
  for (const r of ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.age / 1.1)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawTopBar(ctx, state);
  drawSpotTabs(ctx, state);
  drawSidebar(ctx, state, time);

  if (state.phase === 'charging') drawPowerMeter(ctx, state.power, SPOTS[state.spot]);
  if (state.phase === 'fight' && state.fight) {
    drawTensionMeter(ctx, state.fight.tension, state.fight.species.name.toUpperCase());
  }
  if (state.phase === 'idle' && !state.demo) {
    drawBanner(ctx, state.bannerTimer > 0 ? state.banner : 'Hold click / Space to cast',
      state.bannerTimer > 0 ? state.bannerSub : `${SPOTS[state.spot].name} · ${SPOTS[state.spot].tag}`);
  } else if (state.bannerTimer > 0 && state.phase !== 'dayend') {
    drawBanner(ctx, state.banner, state.bannerSub);
  }
  if (state.phase === 'caught' && state.card) drawCatchCard(ctx, state.card, time);
  if (state.phase === 'dayend') drawDayEnd(ctx, state);
  if (state.help) drawHelp(ctx);
  if (state.paused) drawBanner(ctx, 'Paused', 'Press P to keep fishing');
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  time += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// --- Input: mouse and keyboard play the same actions. ---
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPos(event);
  const shopIndex = shopRowRects().findIndex((r) => inside(p, r));
  if (shopIndex >= 0) { buyTrack(shopIndex); return; }
  const spotIndex = spotTabRects().findIndex((r) => inside(p, r));
  if (spotIndex >= 0 && (state.phase === 'idle' || state.phase === 'charging')) {
    state.spot = spotIndex;
    state.phase = 'idle';
    say(SPOTS[spotIndex].name, SPOTS[spotIndex].tag, 1.4);
    return;
  }
  pressAction();
});
window.addEventListener('pointerup', releaseAction);

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ') { event.preventDefault(); pressAction(); }
  else if (key === '1' || key === '2' || key === '3') {
    if (state.phase === 'idle') {
      state.spot = Number(key) - 1;
      say(SPOTS[state.spot].name, SPOTS[state.spot].tag, 1.4);
    }
  } else if (key === 'h') state.help = !state.help;
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'm') { setMuted(!isMuted()); say(isMuted() ? 'Sound off' : 'Sound on', '', 1); }
  else if (key === 'r' && state.phase !== 'dayend') {
    state.hour = DAY_START_HOUR + 0.4;
    resetDayLog(state.log);
    state.phase = 'idle';
    state.fight = null;
    state.bobber = null;
    say('Day restarted', 'Fresh water, fresh luck.', 1.6);
  } else if (key === 'enter' && state.phase === 'dayend') nextDay();
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') releaseAction();
});

// --- Demo scenes for screenshots: real game state, posed mid-action. ---
function seedLog(rows) {
  for (const [id, kg, hourLabel] of rows) {
    const species = SPECIES.find((s) => s.id === id);
    recordCatch(state.log, species, kg, priceFor(species, kg), hourLabel);
  }
  state.log.entries.reverse();
}

function setupDemo(scene) {
  state.demo = scene;
  if (scene === 'cover') {
    state.hour = 18.35;
    state.spot = 1;
    state.coins = 214;
    state.tackle = { bait: 1, rod: 1, reel: 1, line: 0 };
    seedLog([['perch', 1.0, '09:12'], ['darter', 1.3, '11:40'], ['koi', 1.9, '14:05'], ['catfish', 2.7, '16:22'], ['pike', 2.2, '17:48']]);
    const species = SPECIES.find((s) => s.id === 'sunfish');
    state.fight = makeFight(species, rand);
    state.fight.mood = 'leap';
    state.fight.leapT = 0.52;
    state.fight.distance = 0.52;
    state.fight.tension = 66;
    state.phase = 'fight';
    state.holding = true;
    splash(598, VIEW.waterY, 70, 'rgba(255,255,255,0.95)', 1.5);
    sparkle(598, VIEW.waterY - 150, 30);
    say('GILDED SUNFISH ON THE LINE!', 'Legendary! Hold to reel — ease off in the red!', 99);
  } else if (scene === 'fight') {
    state.hour = 15.1;
    state.spot = 2;
    state.coins = 128;
    state.tackle = { bait: 1, rod: 0, reel: 1, line: 1 };
    seedLog([['goby', 0.8, '08:30'], ['perch', 1.1, '10:15'], ['darter', 1.5, '13:02']]);
    const species = SPECIES.find((s) => s.id === 'pike');
    state.fight = makeFight(species, rand);
    state.fight.mood = 'run';
    state.fight.distance = 0.62;
    state.fight.tension = 79;
    state.phase = 'fight';
    state.holding = true;
    splash(653, VIEW.waterY, 36, 'rgba(255,255,255,0.9)', 1);
    say('GLASS PIKE IS RUNNING!', 'Tension in the red — let go or lose it!', 99);
  } else if (scene === 'shop') {
    state.hour = 10.6;
    state.spot = 0;
    state.coins = 342;
    state.tackle = { bait: 1, rod: 1, reel: 0, line: 1 };
    seedLog([['minnow', 0.3, '07:05'], ['perch', 0.9, '08:12'], ['goby', 0.7, '09:01'], ['koi', 2.1, '09:47'], ['catfish', 3.0, '10:20']]);
    state.phase = 'charging';
    state.power = 0.58;
    state.holding = true;
    say('Five fish in the log already!', 'Upgrade tackle, then one more cast!', 99);
  } else if (scene === 'night') {
    state.hour = 19.7;
    state.spot = 2;
    state.coins = 486;
    state.day = 2;
    state.tackle = { bait: 2, rod: 2, reel: 2, line: 1 };
    seedLog([['darter', 1.4, '12:10'], ['koi', 2.0, '15:33'], ['eel', 1.9, '18:41'], ['catfish', 3.2, '19:05']]);
    const species = SPECIES.find((s) => s.id === 'leviathan');
    state.fight = makeFight(species, rand);
    state.fight.mood = 'leap';
    state.fight.leapT = 0.45;
    state.fight.distance = 0.58;
    state.fight.tension = 84;
    state.phase = 'fight';
    state.holding = true;
    splash(631, VIEW.waterY, 80, 'rgba(255,255,255,0.95)', 1.6);
    sparkle(631, VIEW.waterY - 160, 40);
    say('AURORA LEVIATHAN!', 'The legend of the Deep Mouth — at dusk!', 99);
  }
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene) setupDemo(scene);
else say('Duskline Bay', 'Hold click / Space to cast. Beat the day goal!', 3.2);
requestAnimationFrame(frame);

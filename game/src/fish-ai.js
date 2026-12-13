// Fish behaviour: ambient fish drifting under the surface so the water
// always feels alive, plus the hooked fish's fight pattern — calm pulls,
// sudden runs away from the dock, and leaps when it gets close.
import { SPECIES } from './species.js';

export function makeAmbientSchool(rand, waterTop, waterBottom, width) {
  const school = [];
  for (let i = 0; i < 9; i++) {
    const species = SPECIES[Math.floor(rand() * 7)];
    school.push({
      species,
      x: 80 + rand() * (width - 160),
      y: waterTop + 40 + rand() * (waterBottom - waterTop - 90),
      dir: rand() < 0.5 ? 1 : -1,
      speed: 14 + rand() * 26,
      phase: rand() * Math.PI * 2,
      scale: 0.55 + rand() * 0.5,
    });
  }
  return school;
}

export function updateAmbientSchool(school, dt, time, width, bobber) {
  for (const fish of school) {
    // One curious fish shadows the bobber while waiting for a bite.
    if (bobber && fish === school[0]) {
      const tx = bobber.x - 46;
      const ty = bobber.y + 52;
      fish.x += (tx - fish.x) * Math.min(1, dt * 1.4);
      fish.y += (ty - fish.y) * Math.min(1, dt * 1.4);
      fish.dir = tx >= fish.x ? 1 : -1;
      continue;
    }
    fish.x += fish.dir * fish.speed * dt;
    fish.y += Math.sin(time * 1.6 + fish.phase) * 9 * dt;
    if (fish.x < 40) fish.dir = 1;
    if (fish.x > width - 40) fish.dir = -1;
  }
}

// A hooked fish fights in bursts. Returns its current mood so the reel
// logic and the renderer agree: 'run' (surging away, tension climbs),
// 'tire' (easy reeling), or 'leap' (airborne, slack line, big splash).
export function makeFight(species, rand) {
  return {
    species,
    distance: 1,          // 1 = far out at the bobber, 0 = at the dock
    mood: 'tire',
    moodTimer: 0.6 + rand() * 0.8,
    leapT: 0,
    rand,
  };
}

export function updateFightMood(fight, dt) {
  fight.moodTimer -= dt;
  if (fight.mood === 'leap') {
    fight.leapT += dt * 1.5;
    if (fight.leapT >= 1) {
      fight.mood = 'run';
      fight.moodTimer = 0.5 + fight.rand() * 0.7;
      fight.leapT = 0;
    }
    return;
  }
  if (fight.moodTimer > 0) return;
  const strength = fight.species.fight;
  if (fight.distance < 0.45 && fight.rand() < 0.4) {
    fight.mood = 'leap';
    fight.leapT = 0;
  } else if (fight.mood === 'tire') {
    fight.mood = 'run';
    fight.moodTimer = (0.55 + fight.rand() * 0.85) * strength;
  } else {
    fight.mood = 'tire';
    fight.moodTimer = Math.max(0.45, (1.25 - strength * 0.35) * (0.6 + fight.rand() * 0.8));
  }
}

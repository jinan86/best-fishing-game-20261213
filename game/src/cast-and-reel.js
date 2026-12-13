// Cast and reel mechanics: the power meter, the bobber's flight arc, and
// the tension model that decides whether a fish is landed or the line
// snaps. Pure numbers here; main.js owns the state machine.

// Power oscillates while held so timing the release matters.
export function chargePower(heldSeconds) {
  const cycle = (heldSeconds * 0.85) % 2;
  return cycle < 1 ? cycle : 2 - cycle;
}

// Where the bobber lands for a given power and rod range. The sweet zone
// for each spot is marked on the meter; landing short still fishes, but
// the bite is slower and only small fish bother.
export function castDistance(power, castRange, playWidth) {
  return 300 + power * castRange * (playWidth - 430);
}

export function castQuality(power, castNeed) {
  if (power >= castNeed + 0.18) return 'far';
  if (power >= castNeed - 0.08) return 'sweet';
  return 'short';
}

// One frame of the fight. Holding reels the fish in but builds tension,
// especially while it runs; letting go bleeds tension off while the fish
// claws back a little distance. Returns events for sound and particles.
export function stepFight(fight, holding, stats, spot, dt, rand) {
  const events = { snagged: false, snapped: false, landed: false };
  const strength = fight.species.fight;

  if (fight.mood === 'leap') {
    fight.tension = Math.max(0, fight.tension - 55 * dt);
    return events;
  }

  if (holding) {
    const pull = fight.mood === 'run' ? 0.035 : 0.16;
    fight.distance -= pull * stats.reelSpeed * dt * (1.15 - strength * 0.25);
    const climb = (fight.mood === 'run' ? 46 : 17) * strength * stats.tensionCalm;
    fight.tension += climb * dt;
    // Reef rocks: reeling hard through the cove can snag the line.
    if (spot.snag > 0 && rand() < spot.snag * dt * 0.55) {
      fight.tension += 22;
      events.snagged = true;
    }
  } else {
    fight.tension -= 42 * dt;
    fight.distance += (fight.mood === 'run' ? 0.075 : 0.018) * strength * dt;
  }

  fight.distance = Math.min(1.05, Math.max(0, fight.distance));
  fight.tension = Math.min(100, Math.max(0, fight.tension));

  if (fight.tension >= 99) {
    fight.overTension = (fight.overTension || 0) + dt;
    if (fight.overTension > stats.breakGrace) events.snapped = true;
  } else {
    fight.overTension = 0;
  }
  if (fight.distance <= 0.03) events.landed = true;
  return events;
}

// Bobber flight: simple parabola from rod tip to landing point.
export function bobberFlight(from, to, t) {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 150,
  };
}

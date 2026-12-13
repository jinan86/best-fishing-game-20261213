// The tackle shop: four upgrade tracks, three tiers each. Every tier
// changes real gameplay numbers, not just a label.
export const TACKLE_TRACKS = [
  {
    id: 'bait', label: 'Bait',
    tiers: [
      { name: 'Garden Worm', cost: 0,  perk: 'the classic' },
      { name: 'Glow Shrimp', cost: 35, perk: 'rare fish bite' },
      { name: 'Royal Lure',  cost: 90, perk: 'legends come' },
    ],
  },
  {
    id: 'rod', label: 'Rod',
    tiers: [
      { name: 'Bamboo Rod',  cost: 0,   perk: 'short casts' },
      { name: 'Carbon Rod',  cost: 60,  perk: 'casts 35% farther' },
      { name: 'Aurora Rod',  cost: 150, perk: 'casts 70% farther' },
    ],
  },
  {
    id: 'reel', label: 'Reel',
    tiers: [
      { name: 'Wooden Reel', cost: 0,   perk: 'jumpy tension' },
      { name: 'Smooth Reel', cost: 55,  perk: 'steadier tension' },
      { name: 'Silk Reel',   cost: 130, perk: 'silky tension' },
    ],
  },
  {
    id: 'line', label: 'Line',
    tiers: [
      { name: 'Cotton Line',  cost: 0,   perk: 'snaps if you panic' },
      { name: 'Braided Line', cost: 50,  perk: 'forgiving' },
      { name: 'Titan Line',   cost: 140, perk: 'unbreakable' },
    ],
  },
];

export function freshTackle() {
  return { bait: 0, rod: 0, reel: 0, line: 0 };
}

// Derived gameplay numbers from the owned tiers.
export function tackleStats(tackle) {
  return {
    castRange: 1 + tackle.rod * 0.35,          // multiplies cast power
    tensionCalm: 1 - tackle.reel * 0.28,       // multiplies tension spikes
    breakGrace: 0.7 + tackle.line * 0.9,       // seconds at max tension
    reelSpeed: 1 + tackle.reel * 0.18,
  };
}

// Next purchasable tier of a track, or null when maxed out.
export function nextTier(track, tackle) {
  const owned = tackle[track.id];
  return owned >= track.tiers.length - 1 ? null : track.tiers[owned + 1];
}

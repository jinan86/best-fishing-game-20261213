// The ten original species of Duskline Bay. Each has its own silhouette
// proportions, palette, weight range, coin value and rarity weight.
// spots: which fishing spots it haunts (0 dock, 1 reef cove, 2 deep mouth).
// night: bonus weight after dusk; legend: sparkles and fights hardest.
export const SPECIES = [
  { id: 'minnow',   name: 'Puddle Minnow',   body: '#9fd8e8', belly: '#e8fbff', fin: '#5aa7c4', len: 34,  kg: [0.1, 0.4],  coins: 4,   weight: 30, spots: [0, 1],    night: 0,  fight: 0.35 },
  { id: 'perch',    name: 'Ember Perch',     body: '#f2994a', belly: '#ffe3b3', fin: '#c75b39', len: 52,  kg: [0.4, 1.2],  coins: 10,  weight: 24, spots: [0, 1, 2], night: 0,  fight: 0.55 },
  { id: 'goby',     name: 'Mossback Goby',   body: '#7fae5a', belly: '#dcebb8', fin: '#4e7a3a', len: 46,  kg: [0.3, 0.9],  coins: 12,  weight: 18, spots: [0, 1],    night: 2,  fight: 0.5 },
  { id: 'darter',   name: 'Violet Darter',   body: '#8e6fd8', belly: '#e2d4ff', fin: '#5b3fa8', len: 58,  kg: [0.5, 1.6],  coins: 18,  weight: 14, spots: [1, 2],    night: 4,  fight: 0.75 },
  { id: 'catfish',  name: 'Whisker Catfish', body: '#5d7d99', belly: '#c9d8e2', fin: '#3c5a73', len: 78,  kg: [1.2, 3.4],  coins: 26,  weight: 11, spots: [0, 2],    night: 6,  fight: 0.85, whiskers: true },
  { id: 'pike',     name: 'Glass Pike',      body: '#bfe8d8', belly: '#ffffff', fin: '#4fae94', len: 86,  kg: [1.0, 2.8],  coins: 34,  weight: 8,  spots: [1, 2],    night: 0,  fight: 1.0, long: true },
  { id: 'koi',      name: 'Lantern Koi',     body: '#ff7a59', belly: '#fff1d6', fin: '#ffb03a', len: 72,  kg: [0.9, 2.4],  coins: 48,  weight: 5,  spots: [0, 1],    night: 8,  fight: 0.9, spotsPattern: true },
  { id: 'eel',      name: 'Midnight Eel',    body: '#33415e', belly: '#8fb3d9', fin: '#1d2740', len: 96,  kg: [0.8, 2.2],  coins: 62,  weight: 3.5, spots: [2],      night: 14, fight: 1.15, long: true },
  { id: 'sunfish',  name: 'Gilded Sunfish',  body: '#ffd23e', belly: '#fff3b0', fin: '#f2994a', len: 66,  kg: [0.7, 1.9],  coins: 85,  weight: 2.2, spots: [1, 2],   night: 0,  fight: 1.05, round: true, legend: true },
  { id: 'leviathan',name: 'Aurora Leviathan',body: '#3ee6c4', belly: '#e6fff8', fin: '#8e6fd8', len: 128, kg: [4.0, 9.5],  coins: 180, weight: 1.1, spots: [2],       night: 10, fight: 1.45, legend: true },
];

export function rarityLabel(species) {
  if (species.legend) return 'LEGENDARY';
  if (species.weight <= 4) return 'RARE';
  if (species.weight <= 9) return 'UNCOMMON';
  return 'COMMON';
}

// Weighted pick honouring spot, dusk bonus and bait quality (0,1,2).
// Better bait shifts weight toward rare fish instead of just adding luck.
export function pickSpecies(spotIndex, isNight, baitTier, rand) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    if (!s.spots.includes(spotIndex)) return 0;
    let w = s.weight + (isNight ? s.night : 0);
    if (baitTier > 0 && s.weight <= 9) w *= 1 + baitTier * 0.9;
    if (baitTier > 0 && s.weight >= 24) w *= 1 - baitTier * 0.22;
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeightKg(species, rand) {
  const [lo, hi] = species.kg;
  return Math.round((lo + rand() * (hi - lo)) * 10) / 10;
}

// Heavier specimens of a species are worth more than the base price.
export function priceFor(species, kg) {
  const span = species.kg[1] - species.kg[0] || 1;
  const frac = Math.min(1, Math.max(0, (kg - species.kg[0]) / span));
  return Math.round(species.coins * (0.75 + frac * 0.7));
}

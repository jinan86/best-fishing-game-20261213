// Three fishing spots along Duskline Bay. Each changes the water colour,
// how far a cast must travel, how fast fish bite and how snaggy the bottom
// is (snag = chance the line catches rock while reeling and spikes tension).
export const SPOTS = [
  {
    name: 'Shallow Dock',
    tag: 'calm · easy',
    depth: '2 m',
    biteSeconds: [2.2, 4.5],
    snag: 0.0,
    castNeed: 0.25,
    water: ['#2e8fb8', '#155e86', '#0b3d5c'],
    skyShift: 0,
  },
  {
    name: 'Reef Cove',
    tag: 'colourful · snaggy',
    depth: '6 m',
    biteSeconds: [3.0, 5.5],
    snag: 0.35,
    castNeed: 0.5,
    water: ['#1fa8a0', '#127a7d', '#0a4a56'],
    skyShift: 1,
  },
  {
    name: 'Deep Mouth',
    tag: 'dark · legends',
    depth: '14 m',
    biteSeconds: [3.8, 7.0],
    snag: 0.15,
    castNeed: 0.72,
    water: ['#2b6cb8', '#1a4480', '#0d2650'],
    skyShift: 2,
  },
];

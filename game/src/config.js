// Tumbleworks — shared tuning constants for the whole game.
// One job: every number the physics, parts, world and UI agree on.
export const CONFIG = {
  width: 1280,
  height: 720,
  groundY: 620, // grass strip shows above the 84px toolbar (canvas 720)
  gravity: 0.55,
  airDrag: 0.96, // terminal speed ≈ accel / (1 - drag); 0.96 keeps falls sane
  constraintIterations: 6,
  breakStrain: 0.32, // beams snap when stretched past this fraction
  windMax: 0.22,
  roundSeconds: 90,
  idleBotSeconds: 5,
  toolbarHeight: 84,
  colors: {
    skyTop: '#7ec8f2',
    skyBottom: '#dff3ff',
    ground: '#8a6b46',
    grass: '#5da24a',
    wood: '#b07a3f',
    woodDark: '#7d5527',
    steel: '#7d8aa0',
    rope: '#d9c08a',
    spring: '#e05252',
    balloon: '#e2574c',
    wheel: '#2b2f36',
    hub: '#f2c14e',
    ball: '#3d5a80',
    thruster: '#ff8c1a',
  },
};

// The eight buildable parts, in toolbar order. Each entry is the single
// source of truth for its name, key, cost, colour and help text.
export const PART_DEFS = [
  { id: 'beam', name: 'Beam', key: '1', cost: 1, color: '#b07a3f', help: 'Drag to span a beam' },
  { id: 'plank', name: 'Plank', key: '2', cost: 1, color: '#c99a5b', help: 'Drag to lay a plank' },
  { id: 'wheel', name: 'Wheel', key: '3', cost: 2, color: '#2b2f36', help: 'Click to drop a wheel' },
  { id: 'ball', name: 'Heavy Ball', key: '4', cost: 2, color: '#3d5a80', help: 'Click to drop a wrecking ball' },
  { id: 'balloon', name: 'Balloon', key: '5', cost: 2, color: '#e2574c', help: 'Click to float a balloon' },
  { id: 'rope', name: 'Rope', key: '6', cost: 1, color: '#d9c08a', help: 'Drag between two points' },
  { id: 'spring', name: 'Spring', key: '7', cost: 2, color: '#e05252', help: 'Drag to link a spring' },
  { id: 'thruster', name: 'Thruster', key: '8', cost: 3, color: '#ff8c1a', help: 'Click to bolt on thrust' },
];

export function partDef(id) {
  return PART_DEFS.find((d) => d.id === id) || PART_DEFS[0];
}

// EMBERMOON — tuning constants in one place: arena geometry, palette,
// wave growth and the risk-pays scoring zones the whole game is built on.

export const VIEW = { width: 960, height: 720 };

// The planet Novaris sits a little below centre so the score bar owns the top.
export const PLANET = { x: 480, y: 396, radius: 54 };

// The moon rides three orbit rings; inner rings sweep faster for the same
// tangential speed, which is what makes ring choice a real decision.
export const RINGS = [112, 172, 232];

export const MOON = {
  radius: 17,
  speed: 372,          // tangential px/s while cruising
  dashSpeed: 760,      // tangential px/s during a surge
  dashTime: 0.22,      // seconds a surge lasts
  dashCooldown: 1.1,   // seconds before the next surge
};

export const SHIELD = { start: 4, max: 6 };

export const COMET = { radius: 13, shardRadius: 16, gildedRadius: 12 };

// Scoring zones by the comet's distance from the planet's centre at the
// moment it is smashed: dive late for the big multipliers, or play safe
// outside for scraps. This is the risk the score pays for.
export const ZONES = [
  { maxR: 150, mult: 5, label: 'CORE SAVE' },
  { maxR: 240, mult: 3, label: 'CLOSE SAVE' },
  { maxR: Infinity, mult: 1, label: '' },
];

export const BASE_POINTS = { ember: 100, gilded: 250, shard: 150 };
export const CHAIN_BONUS = 25;      // extra points per chain step
export const CHAIN_WINDOW = 2.4;    // seconds to keep a smash chain alive

export const COLORS = {
  spaceTop: '#04060f',
  spaceBottom: '#0b1132',
  nebulaA: 'rgba(88, 44, 160, 0.20)',
  nebulaB: 'rgba(16, 92, 110, 0.18)',
  ringLine: 'rgba(140, 170, 255, 0.16)',
  dangerLine: 'rgba(255, 92, 92, 0.35)',
  planetGlow: 'rgba(64, 224, 190, 0.35)',
  planetHi: '#9ff5dd',
  planetMid: '#2fbf9a',
  planetLow: '#0d5f52',
  moon: '#ffcf6e',
  moonHot: '#fff3c4',
  ember: '#ff8a3c',
  emberHot: '#ffd23c',
  gilded: '#ffe95a',
  shard: '#8a7bff',
  shardCore: '#ff4d6d',
  hud: '#eaf6ff',
  hudDim: '#8fb4d8',
  accent: '#ffcf6e',
  danger: '#ff5c5c',
};

// How a wave is stocked: more comets, faster, closer together, and the
// dangerous kinds (gilded sprinters, moon-cracking shards) show up more.
export function waveSpec(wave) {
  return {
    comets: 6 + wave * 3,
    speed: 92 + wave * 10,
    spawnEvery: Math.max(0.55, 1.45 - wave * 0.1),
    gildedChance: Math.min(0.22, 0.04 + wave * 0.02),
    shardChance: wave < 2 ? 0 : Math.min(0.3, 0.07 + wave * 0.025),
  };
}

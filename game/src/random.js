// A tiny seeded random number generator (mulberry32) so staged screenshot
// scenes and the title attract mode are perfectly reproducible: the same
// seed always grows the same sky and the same comet patterns.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (min, max) => min + next() * (max - min);
  next.int = (min, max) => Math.floor(next.range(min, max + 1));
  next.pick = (items) => items[Math.floor(next() * items.length)];
  next.chance = (p) => next() < p;
  return next;
}

// Two layers of stars with different sizes and twinkle phases, generated
// once from a fixed seed so the sky never changes between frames or runs.
export function makeStarfield(rng, count, width, height) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng.range(0, width),
      y: rng.range(0, height),
      r: rng.range(0.6, 1.9),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.4, 1.4),
      far: rng.chance(0.6),
    });
  }
  return stars;
}

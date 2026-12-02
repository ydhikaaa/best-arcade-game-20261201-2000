// The comet director: builds each incoming comet just outside a random
// screen edge, aimed at the planet with a little spread, and picks its
// kind from the wave's odds — plain embers, fast gilded sprinters worth
// bonus points, and shards the moon must dodge instead of smash.

import { PLANET, VIEW, COMET, waveSpec } from './config.js';

export { waveSpec };

export function makeComet(rng, wave) {
  const spec = waveSpec(wave);

  let kind = 'ember';
  const roll = rng();
  if (roll < spec.shardChance) kind = 'shard';
  else if (roll < spec.shardChance + spec.gildedChance) kind = 'gilded';

  // Spawn on a random edge, a little outside the frame.
  const edge = rng.int(0, 3);
  let x = 0;
  let y = 0;
  if (edge === 0) { x = rng.range(0, VIEW.width); y = -30; }
  else if (edge === 1) { x = VIEW.width + 30; y = rng.range(0, VIEW.height); }
  else if (edge === 2) { x = rng.range(0, VIEW.width); y = VIEW.height + 30; }
  else { x = -30; y = rng.range(0, VIEW.height); }

  // Aim at the planet with a spread, so some comets cross the orbit rings
  // at a slant and can be intercepted far out or late, by the player's call.
  const targetX = PLANET.x + rng.range(-52, 52);
  const targetY = PLANET.y + rng.range(-52, 52);
  const dx = targetX - x;
  const dy = targetY - y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = spec.speed * rng.range(0.85, 1.25) * (kind === 'gilded' ? 1.35 : 1);

  return {
    x,
    y,
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
    kind,
    radius: kind === 'shard' ? COMET.shardRadius : kind === 'gilded' ? COMET.gildedRadius : COMET.radius,
    angle: rng.range(0, Math.PI * 2),
    spin: rng.range(-1.6, 1.6),
    wobblePhase: rng.range(0, Math.PI * 2),
    trail: [],
  };
}

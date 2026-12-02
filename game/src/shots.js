// Staged screenshot scenes. Each scene builds a deterministic moment of
// EMBERMOON — the title over a live arena, mid-wave action under the
// autopilot, a dramatic core save, and the game-over screen — by stepping
// the fixed-step simulation a set number of frames from a seed. The same
// seed always lands on the same frame, so the maker's screenshots are
// real renders of the game's own code, reproducible byte for byte in
// everything but the pixels' compression.

import { PLANET, RINGS } from './config.js';
import { makeComet } from './waves.js';

const STEP = 1 / 60;
const AUTOPILOT = { autopilot: true };
const PARKED = { orbit: 0, ringPressed: 0, dashPressed: false, useMouse: false, mouseAngle: 0, mouseRing: 1 };

function step(world, control, frames) {
  for (let i = 0; i < frames; i++) world.update(STEP, control);
}

function stageStart(world, seed) {
  world.reset(seed);
  world.state = 'title';
  step(world, PARKED, 170);
}

function stagePlay(world, seed) {
  world.startRun(seed);
  step(world, AUTOPILOT, 780);
  if (world.state !== 'playing') {
    world.startRun(seed + 100);
    step(world, AUTOPILOT, 780);
  }
  // Guarantee a busy sky for the cover's smaller sibling: fresh comets
  // dive in from three corners while the autopilot is mid-patrol, placed
  // by hand so the frame always reads as mid-action, trails and all.
  const inbound = [
    { x: 128, y: 108, kind: 'ember' },
    { x: 838, y: 96, kind: 'gilded' },
    { x: 726, y: 618, kind: 'ember' },
  ];
  for (const spec of inbound) {
    const comet = makeComet(world.rng, Math.max(2, world.wave));
    const dx = PLANET.x - spec.x;
    const dy = PLANET.y - spec.y;
    const dist = Math.hypot(dx, dy) || 1;
    comet.x = spec.x;
    comet.y = spec.y;
    comet.kind = spec.kind;
    comet.radius = spec.kind === 'gilded' ? 12 : 13;
    comet.vx = (dx / dist) * 112;
    comet.vy = (dy / dist) * 112;
    comet.trail = [];
    world.comets.push(comet);
  }
  step(world, AUTOPILOT, 22);
}

function stageLateSave(world, seed) {
  world.startRun(seed);
  world.comets.length = 0;
  world.toSpawn = 0;
  world.wave = 3;
  world.score = 4250;
  world.banner = null;

  // One ember comet already inside the red ring, diving at the planet,
  // and the moon swinging in from just behind it on the inner ring.
  const a = -0.65;
  const cx = PLANET.x + Math.cos(a) * 138;
  const cy = PLANET.y + Math.sin(a) * 138;
  const speed = 118;
  world.comets.push({
    x: cx,
    y: cy,
    vx: -Math.cos(a) * speed,
    vy: -Math.sin(a) * speed,
    kind: 'ember',
    radius: 13,
    angle: 0,
    spin: 1,
    wobblePhase: 0,
    warned: true,
    trail: [],
  });
  world.moon.angle = a - 0.55;
  world.moon.ring = 0;
  world.moon.radius = RINGS[0];

  // The autopilot closes the gap and smashes it inside the x5 zone; a few
  // extra frames let the burst and the CORE SAVE floater bloom.
  for (let i = 0; i < 90 && world.floaters.length === 0; i++) {
    world.update(STEP, AUTOPILOT);
  }
  step(world, AUTOPILOT, 7);
}

function stageGameOver(world, seed) {
  world.startRun(seed);
  step(world, AUTOPILOT, 900);
  // Now the moon parks and the sky does its worst: impacts are certain,
  // and they land a wave or two in, on a score worth showing.
  let guard = 0;
  while (world.state === 'playing' && guard < 3200) {
    world.update(STEP, PARKED);
    guard += 1;
  }
  if (world.state === 'playing') {
    world.shield = 1;
    const a = 2.2;
    world.comets.push({
      x: PLANET.x + Math.cos(a) * 96,
      y: PLANET.y + Math.sin(a) * 96,
      vx: -Math.cos(a) * 130,
      vy: -Math.sin(a) * 130,
      kind: 'ember',
      radius: 13,
      angle: 0,
      spin: 1,
      wobblePhase: 0,
      trail: [],
    });
    step(world, PARKED, 90);
  }
  // Let the last impact floater fade and land on the blink phase where
  // the restart prompt is lit, so the screen reads clean.
  let settle = 0;
  while ((world.floaters.length > 0 || Math.floor(world.time * 1.6) % 2 !== 0) && settle < 300) {
    world.update(STEP, PARKED);
    settle += 1;
  }
}

export function stageShot(world, name, seed) {
  if (name === 'play') stagePlay(world, seed);
  else if (name === 'late') stageLateSave(world, seed);
  else if (name === 'end') stageGameOver(world, seed);
  else stageStart(world, seed);
}

// EMBERMOON's boot and game loop. With a ?shot= scene in the URL it stages
// one deterministic frame for the maker's screenshots and stops; otherwise
// it runs the live game on a fixed timestep (the simulation advances in
// exact 1/60 steps no matter the display's refresh rate, so controls and
// physics feel identical everywhere).

import { VIEW, PLANET } from './config.js';
import { makeRng, makeStarfield } from './random.js';
import { Input } from './input.js';
import { SoundKit } from './audio.js';
import { World, nearestRingIndex } from './world.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundKit();
const world = new World(sound);
const stars = makeStarfield(makeRng(20261201), 170, VIEW.width, VIEW.height);
const renderer = new Renderer(stars);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

if (shotName) {
  const seed = Number(params.get('seed') ?? 1) || 1;
  stageShot(world, shotName, seed);
  renderer.draw(ctx, world, world.time);
  window.__shotReady = true;
} else {
  const input = new Input(canvas);
  const STEP = 1 / 60;
  let last = performance.now();
  let accumulator = 0;

  const wantsStart = () =>
    input.pressed('Enter', 'Space', 'NumpadEnter') || input.clickQueued;

  const buildControl = () => {
    const mouse = input.mouse;
    const dist = Math.hypot(mouse.x - PLANET.x, mouse.y - PLANET.y);
    return {
      orbit: input.orbitAxis(),
      ringPressed:
        (input.pressed('ArrowDown', 'KeyS') ? 1 : 0) - (input.pressed('ArrowUp', 'KeyW') ? 1 : 0),
      dashPressed: input.pressed('Space', 'ShiftLeft', 'ShiftRight'),
      useMouse: mouse.inside,
      mouseAngle: Math.atan2(mouse.y - PLANET.y, mouse.x - PLANET.x),
      mouseRing: nearestRingIndex(dist),
    };
  };

  const frame = (now) => {
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      if (world.state === 'title' || world.state === 'over') {
        if (wantsStart()) {
          sound.unlock();
          world.startRun((Math.random() * 1e9) | 0);
        } else if (world.state === 'title') {
          world.update(STEP, { autopilot: false, orbit: 0, ringPressed: 0, dashPressed: false, useMouse: false, mouseAngle: 0, mouseRing: 1 });
        } else {
          world.update(STEP, { autopilot: false, orbit: 0, ringPressed: 0, dashPressed: false, useMouse: false, mouseAngle: 0, mouseRing: 1 });
        }
      } else {
        sound.unlock();
        world.update(STEP, buildControl());
      }
      input.endStep();
    }
    sound.music(STEP, world.state === 'playing');
    renderer.draw(ctx, world, now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

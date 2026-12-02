// EMBERMOON's simulation: the moon's orbit, the comet traffic, collisions,
// the chain-and-zone scoring, shield damage and the title / playing /
// game-over flow. Pure fixed-step logic with a seeded RNG, so a staged
// scene stepped a fixed number of frames always lands on the same frame.

import { PLANET, RINGS, MOON, SHIELD, ZONES, BASE_POINTS, CHAIN_BONUS, CHAIN_WINDOW, waveSpec } from './config.js';
import { makeRng } from './random.js';
import { makeComet } from './waves.js';

const TAU = Math.PI * 2;

function angleDelta(from, to) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export class World {
  constructor(sound) {
    this.sound = sound;
    this.hi = 0;
    this.state = 'title';
    this.reset(1);
  }

  reset(seed) {
    this.rng = makeRng(seed);
    this.time = 0;
    this.score = 0;
    this.wave = 0;
    this.shield = SHIELD.start;
    this.moon = {
      angle: -Math.PI / 2,
      ring: 1,
      radius: RINGS[1],
      dashT: 0,
      dashCd: 0,
      trail: [],
    };
    this.comets = [];
    this.particles = [];
    this.shockwaves = [];
    this.floaters = [];
    this.chain = 0;
    this.chainT = 0;
    this.spec = waveSpec(1);
    this.toSpawn = 0;
    this.spawnT = 0;
    this.wavePauseT = 0;
    this.banner = null;
    this.shake = 0;
    this.planetFlash = 0;
    this.attractT = 0;
  }

  startRun(seed) {
    const hi = this.hi;
    this.reset(seed);
    this.hi = hi;
    this.state = 'playing';
    this.nextWave();
  }

  nextWave() {
    this.wave += 1;
    this.spec = waveSpec(this.wave);
    this.toSpawn = this.spec.comets;
    this.spawnT = 0.5;
    this.banner = { text: `WAVE ${this.wave}`, sub: `${this.spec.comets} COMETS INBOUND`, t: 1.7 };
    if (this.state === 'playing') this.sound.waveStart();
  }

  moonPos() {
    return {
      x: PLANET.x + Math.cos(this.moon.angle) * this.moon.radius,
      y: PLANET.y + Math.sin(this.moon.angle) * this.moon.radius,
    };
  }

  // One fixed step. `control` is { orbit, ringPressed, dashPressed,
  // useMouse, mouseAngle, mouseRing } from a human, or { autopilot: true }
  // for the title attract mode and the staged screenshot scenes.
  update(dt, control) {
    this.time += dt;
    this.updateFx(dt);
    if (this.banner) {
      this.banner.t -= dt;
      if (this.banner.t <= 0) this.banner = null;
    }

    if (this.state === 'title') {
      this.updateTitle(dt);
      return;
    }
    if (this.state === 'over') {
      this.updateComets(dt, false);
      return;
    }

    this.updateMoon(dt, control);
    this.updateSpawning(dt);
    this.updateComets(dt, true);
    if (this.chainT > 0) {
      this.chainT -= dt;
      if (this.chainT <= 0) this.chain = 0;
    }
    if (this.toSpawn === 0 && this.comets.length === 0 && this.state === 'playing') {
      this.wavePauseT -= dt;
      if (this.wavePauseT <= 0) {
        if (this.wave % 3 === 0 && this.shield < SHIELD.max) {
          this.shield += 1;
          this.addFloater(PLANET.x, PLANET.y - 90, 'SHIELD +1', '#5eead4', 26);
        }
        this.nextWave();
      }
    } else {
      this.wavePauseT = 1.3;
    }
  }

  updateTitle(dt) {
    // The attract mode: the moon patrols on its own and a few comets drift
    // in and burn up before they can reach the planet.
    this.moon.angle += 0.3 * dt;
    this.moon.radius += (RINGS[1] - this.moon.radius) * Math.min(1, dt * 3);
    this.pushTrail(this.moonTrailTarget());
    this.attractT -= dt;
    if (this.attractT <= 0 && this.comets.length < 4) {
      this.attractT = 1.5;
      this.comets.push(makeComet(this.rng, 1));
    }
    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i];
      this.stepComet(c, dt);
      const r = Math.hypot(c.x - PLANET.x, c.y - PLANET.y);
      if (r < 205) {
        this.burst(c.x, c.y, '#ff8a3c', 8, 90);
        this.comets.splice(i, 1);
      }
    }
  }

  moonTrailTarget() {
    return this.moonPos();
  }

  pushTrail(pos) {
    const trail = this.moon.trail;
    trail.push({ x: pos.x, y: pos.y });
    if (trail.length > 12) trail.shift();
  }

  updateMoon(dt, control) {
    const moon = this.moon;
    let orbitDir = 0;
    let dashWanted = false;

    if (control.autopilot) {
      const target = this.nearestComet();
      if (target) {
        const want = Math.atan2(target.y - PLANET.y, target.x - PLANET.x);
        const d = angleDelta(moon.angle, want);
        orbitDir = Math.abs(d) < 0.03 ? 0 : Math.sign(d);
        const targetR = Math.hypot(target.x - PLANET.x, target.y - PLANET.y);
        moon.ring = nearestRingIndex(targetR);
        dashWanted = Math.abs(d) > 0.9;
      }
    } else {
      orbitDir = control.orbit;
      if (control.ringPressed !== 0) {
        moon.ring = Math.max(0, Math.min(RINGS.length - 1, moon.ring + control.ringPressed));
      }
      if (control.useMouse) {
        const d = angleDelta(moon.angle, control.mouseAngle);
        orbitDir = Math.abs(d) < 0.02 ? 0 : Math.sign(d);
        moon.ring = control.mouseRing;
      }
      dashWanted = control.dashPressed;
    }

    if (dashWanted && moon.dashCd <= 0 && moon.dashT <= 0) {
      moon.dashT = MOON.dashTime;
      moon.dashCd = MOON.dashCooldown;
      this.sound.surge();
    }
    moon.dashT = Math.max(0, moon.dashT - dt);
    moon.dashCd = Math.max(0, moon.dashCd - dt);

    const speed = moon.dashT > 0 ? MOON.dashSpeed : MOON.speed;
    moon.angle += orbitDir * (speed / moon.radius) * dt;
    const targetRadius = RINGS[moon.ring];
    moon.radius += Math.sign(targetRadius - moon.radius) * Math.min(Math.abs(targetRadius - moon.radius), 300 * dt);
    this.pushTrail(this.moonPos());
  }

  nearestComet() {
    let best = null;
    let bestR = Infinity;
    for (const c of this.comets) {
      const r = Math.hypot(c.x - PLANET.x, c.y - PLANET.y);
      if (r < bestR) {
        bestR = r;
        best = c;
      }
    }
    return best;
  }

  updateSpawning(dt) {
    if (this.toSpawn <= 0) return;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = this.spec.spawnEvery * this.rng.range(0.7, 1.3);
      this.toSpawn -= 1;
      this.comets.push(makeComet(this.rng, this.wave));
    }
  }

  stepComet(c, dt) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.kind === 'shard') {
      const px = -c.vy;
      const py = c.vx;
      const len = Math.hypot(px, py) || 1;
      const wobble = Math.sin(this.time * 3.1 + c.wobblePhase) * 16;
      c.x += (px / len) * wobble * dt;
      c.y += (py / len) * wobble * dt;
    }
    c.angle += c.spin * dt;
    c.trail.push({ x: c.x, y: c.y });
    if (c.trail.length > 10) c.trail.shift();
  }

  updateComets(dt, lethal) {
    const moon = this.moonPos();
    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i];
      this.stepComet(c, dt);
      if (!lethal) continue;

      const distMoon = Math.hypot(c.x - moon.x, c.y - moon.y);
      if (distMoon < MOON.radius + c.radius + 2) {
        this.comets.splice(i, 1);
        if (c.kind === 'shard') this.shardCrack(c);
        else this.smash(c);
        continue;
      }
      const distPlanet = Math.hypot(c.x - PLANET.x, c.y - PLANET.y);
      // One warning as a comet crosses into the core-save zone: the player
      // should always know which comet is about to cost a shield, and that
      // diving in now is exactly where the x5 money is.
      if (!c.warned && distPlanet < 168) {
        c.warned = true;
        this.addFloater(c.x, c.y - 26, 'INCOMING!', '#ff9a5c', 15);
      }
      if (distPlanet < PLANET.radius + c.radius * 0.35) {
        this.comets.splice(i, 1);
        this.planetImpact(c);
      }
    }
  }

  smash(c) {
    const distPlanet = Math.hypot(c.x - PLANET.x, c.y - PLANET.y);
    const zone = ZONES.find((z) => distPlanet <= z.maxR) || ZONES[ZONES.length - 1];
    this.chain = this.chainT > 0 ? this.chain + 1 : 1;
    this.chainT = CHAIN_WINDOW;
    const points = (BASE_POINTS[c.kind] + (this.chain - 1) * CHAIN_BONUS) * zone.mult;
    this.score += points;
    const label = zone.label ? `+${points} ${zone.label} x${zone.mult}` : `+${points}`;
    this.addFloater(c.x, c.y - 18, label, zone.mult >= 5 ? '#ffd23c' : zone.mult >= 3 ? '#ffb35c' : '#eaf6ff', zone.mult >= 3 ? 25 : 20);
    if (this.chain >= 3) {
      this.addFloater(c.x, c.y + 14, `CHAIN x${this.chain}`, '#8be9ff', 18);
    }
    this.burst(c.x, c.y, c.kind === 'gilded' ? '#ffe95a' : '#ff8a3c', 16, 190);
    if (c.kind === 'gilded') this.sound.gilded();
    else this.sound.smash(zone.mult);
  }

  shardCrack(c) {
    this.chain = 0;
    this.chainT = 0;
    this.shield -= 1;
    this.shake = 9;
    this.shockwaves.push({ x: c.x, y: c.y, r: 12, life: 0.4, maxLife: 0.4, color: '#8a7bff' });
    this.moon.ring = RINGS.length - 1;
    this.addFloater(c.x, c.y - 16, 'CRACKED! SHIELD -1', '#ff5c5c', 24);
    this.burst(c.x, c.y, '#8a7bff', 18, 210);
    this.sound.crack();
    if (this.shield <= 0) this.gameOver();
  }

  planetImpact(c) {
    this.chain = 0;
    this.chainT = 0;
    this.shield -= 1;
    this.shake = 12;
    this.planetFlash = 1;
    this.shockwaves.push({ x: PLANET.x, y: PLANET.y, r: PLANET.radius, life: 0.5, maxLife: 0.5, color: '#ff6a5c' });
    this.addFloater(PLANET.x, PLANET.y - PLANET.radius - 26, 'IMPACT! SHIELD -1', '#ff5c5c', 24);
    this.burst(c.x, c.y, '#ff6a5c', 22, 240);
    this.sound.impact();
    if (this.shield <= 0) this.gameOver();
  }

  gameOver() {
    this.state = 'over';
    this.hi = Math.max(this.hi, this.score);
    this.sound.gameOver();
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, TAU);
      const v = this.rng.range(speed * 0.25, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: this.rng.range(0.3, 0.7),
        maxLife: 0.7,
        size: this.rng.range(1.6, 3.6),
        color,
      });
    }
  }

  addFloater(x, y, text, color, size) {
    this.floaters.push({ x, y, text, color, size, t: 0, life: 1.15 });
  }

  updateFx(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      f.y -= 34 * dt;
      if (f.t >= f.life) this.floaters.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      s.r += 300 * dt;
      if (s.life <= 0) this.shockwaves.splice(i, 1);
    }
    this.shake = Math.max(0, this.shake - 30 * dt);
    this.planetFlash = Math.max(0, this.planetFlash - 2.2 * dt);
  }
}

export function nearestRingIndex(radius) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < RINGS.length; i++) {
    const d = Math.abs(RINGS[i] - radius);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

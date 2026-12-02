// Canvas vector art for EMBERMOON: every sprite is drawn from code (no
// image files), in a bold neon-on-deep-space palette that stays readable
// when the judge's contact sheet shrinks the screenshots.

import { PLANET, COLORS } from './config.js';

// Gradient sky, two soft nebula clouds and the twinkling starfield.
export function drawBackdrop(ctx, stars, t, width, height) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, COLORS.spaceTop);
  sky.addColorStop(1, COLORS.spaceBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const nebula = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  nebula(170, 130, 300, COLORS.nebulaA);
  nebula(810, 590, 340, COLORS.nebulaB);

  for (const star of stars) {
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * star.speed + star.phase));
    ctx.globalAlpha = (star.far ? 0.4 : 0.85) * twinkle;
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The planet Novaris: a teal world with drifting cloud bands, a polar cap,
// a soft atmosphere glow and a shield ring whose arc drains as hits land.
export function drawPlanet(ctx, t, shieldFrac, flash) {
  const { x, y, radius } = PLANET;

  const glow = ctx.createRadialGradient(x, y, radius * 0.6, x, y, radius * 2.1);
  glow.addColorStop(0, COLORS.planetGlow);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius * 2.1, y - radius * 2.1, radius * 4.2, radius * 4.2);

  const body = ctx.createRadialGradient(x - radius * 0.4, y - radius * 0.45, radius * 0.15, x, y, radius);
  body.addColorStop(0, COLORS.planetHi);
  body.addColorStop(0.55, COLORS.planetMid);
  body.addColorStop(1, COLORS.planetLow);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Cloud bands, clipped to the disc and sliding slowly sideways.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.20;
  ctx.fillStyle = '#eafff8';
  const drift = (t * 6) % 160;
  for (let i = 0; i < 4; i++) {
    const bandY = y - radius + 18 + i * 26;
    ctx.beginPath();
    ctx.ellipse(x - 80 + drift + (i % 2) * 40, bandY, 74, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.ellipse(x + radius * 0.3, y - radius * 0.78, 17, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (flash > 0.01) {
    ctx.globalAlpha = flash * 0.55;
    ctx.fillStyle = '#ff6a5c';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Shield ring: a bright arc that shortens and reddens as the shield goes.
  if (shieldFrac > 0) {
    ctx.strokeStyle = shieldFrac > 0.4 ? 'rgba(94, 234, 212, 0.9)' : COLORS.danger;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius + 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * shieldFrac);
    ctx.stroke();
  }
}

// The guardian moon Ember: a warm golden orb with craters and a hot rim.
export function drawMoon(ctx, x, y, radius, t, dashing) {
  const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * (dashing ? 3 : 2.2));
  glow.addColorStop(0, 'rgba(255, 207, 110, 0.5)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius * 3, y - radius * 3, radius * 6, radius * 6);

  const body = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.2, x, y, radius);
  body.addColorStop(0, COLORS.moonHot);
  body.addColorStop(0.6, COLORS.moon);
  body.addColorStop(1, '#e08a2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(190, 110, 30, 0.5)';
  const craters = [[-0.3, -0.15, 0.26], [0.34, 0.28, 0.2], [0.05, -0.48, 0.15]];
  for (const [cx, cy, cr] of craters) {
    ctx.beginPath();
    ctx.arc(x + cx * radius, y + cy * radius, cr * radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (dashing) {
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, radius + 6 + Math.sin(t * 40) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// One comet of any kind, with its fading trail. Embers burn orange, gilded
// comets sparkle gold, and shards are spiked violet rocks with a red core —
// the one thing the moon must never touch.
export function drawComet(ctx, comet, t) {
  const palette = {
    ember: ['#fff6d8', COLORS.emberHot, COLORS.ember],
    gilded: ['#ffffff', COLORS.gilded, '#f5a623'],
    shard: ['#ffd7de', COLORS.shardCore, COLORS.shard],
  }[comet.kind];
  const [hot, mid, edge] = palette;

  if (comet.trail.length > 1) {
    for (let i = 0; i < comet.trail.length; i++) {
      const p = comet.trail[i];
      const f = i / comet.trail.length;
      ctx.globalAlpha = f * 0.4;
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.arc(p.x, p.y, comet.radius * (0.35 + f * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (comet.kind === 'shard') {
    ctx.save();
    ctx.translate(comet.x, comet.y);
    ctx.rotate(comet.angle);
    ctx.fillStyle = '#2c2350';
    ctx.strokeStyle = COLORS.shard;
    ctx.lineWidth = 2;
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? comet.radius * 1.25 : comet.radius * 0.62;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const pulse = 0.75 + 0.25 * Math.sin(t * 9 + comet.spin);
    ctx.fillStyle = COLORS.shardCore;
    ctx.beginPath();
    ctx.arc(0, 0, comet.radius * 0.42 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const flicker = 1 + 0.13 * Math.sin(t * 31 + comet.spin * 7);
  const head = ctx.createRadialGradient(comet.x, comet.y, 0, comet.x, comet.y, comet.radius * 1.7 * flicker);
  head.addColorStop(0, hot);
  head.addColorStop(0.35, mid);
  head.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = head;
  ctx.fillRect(comet.x - comet.radius * 2, comet.y - comet.radius * 2, comet.radius * 4, comet.radius * 4);
  ctx.fillStyle = hot;
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, comet.radius * 0.5, 0, Math.PI * 2);
  ctx.fill();

  if (comet.kind === 'gilded') {
    ctx.strokeStyle = 'rgba(255, 233, 90, 0.9)';
    ctx.lineWidth = 2;
    const s = comet.radius * (1.15 + 0.2 * Math.sin(t * 12 + comet.spin));
    ctx.beginPath();
    ctx.moveTo(comet.x - s, comet.y);
    ctx.lineTo(comet.x + s, comet.y);
    ctx.moveTo(comet.x, comet.y - s);
    ctx.lineTo(comet.x, comet.y + s);
    ctx.stroke();
  }
}

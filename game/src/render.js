// EMBERMOON's renderer: backdrop, orbit rings, comets, planet, moon,
// particles and floating score text, then the arcade HUD — score across
// the top, wave at the left, shield pips in the bottom-left corner,
// credit and surge meter at the bottom-right — and the title, wave
// banner and game-over screens.

import { VIEW, PLANET, RINGS, MOON, SHIELD, COLORS } from './config.js';
import { drawBackdrop, drawPlanet, drawMoon, drawComet } from './sprites.js';

const FONT_NUM = '"Courier New", monospace';
const FONT_FACE = '"Trebuchet MS", "Segoe UI", sans-serif';

function padScore(n) {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0');
}

export class Renderer {
  constructor(stars) {
    this.stars = stars;
  }

  draw(ctx, world, t) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawBackdrop(ctx, this.stars, t, VIEW.width, VIEW.height);

    ctx.save();
    if (world.shake > 0.2) {
      ctx.translate(Math.sin(t * 91) * world.shake * 0.35, Math.cos(t * 83) * world.shake * 0.35);
    }
    this.drawRings(ctx);
    for (const comet of world.comets) drawComet(ctx, comet, t);
    drawPlanet(ctx, t, world.shield / SHIELD.max, world.planetFlash);
    this.drawShockwaves(ctx, world);
    this.drawMoonTrail(ctx, world);
    const mp = world.moonPos();
    drawMoon(ctx, mp.x, mp.y, 17, t, world.moon.dashT > 0);
    this.drawParticles(ctx, world);
    this.drawFloaters(ctx, world);
    ctx.restore();

    this.drawHud(ctx, world);
    if (world.banner) this.drawBanner(ctx, world.banner);
    if (world.state === 'title') this.drawTitle(ctx, world, t);
    if (world.state === 'over') this.drawGameOver(ctx, world, t);
  }

  drawRings(ctx) {
    for (const r of RINGS) {
      ctx.strokeStyle = COLORS.ringLine;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 9]);
      ctx.beginPath();
      ctx.arc(PLANET.x, PLANET.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The core-save ring: inside this dashed red circle a smash pays x5.
    ctx.strokeStyle = COLORS.dangerLine;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.arc(PLANET.x, PLANET.y, 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.dangerLine;
    ctx.font = `700 11px ${FONT_FACE}`;
    ctx.textAlign = 'left';
    ctx.fillText('CORE SAVE x5', PLANET.x + 108, PLANET.y - 104);
  }

  drawShockwaves(ctx, world) {
    for (const s of world.shockwaves) {
      ctx.globalAlpha = Math.max(0, (s.life / s.maxLife) * 0.8);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawMoonTrail(ctx, world) {
    const trail = world.moon.trail;
    if (trail.length < 2) return;
    for (let i = 0; i < trail.length; i++) {
      const p = trail[i];
      const f = i / trail.length;
      ctx.globalAlpha = f * 0.35;
      ctx.fillStyle = COLORS.moon;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 + f * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawParticles(ctx, world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, world) {
    ctx.textAlign = 'center';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
      ctx.font = `800 ${f.size}px ${FONT_NUM}`;
      ctx.strokeStyle = 'rgba(2, 6, 16, 0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, world) {
    // Score across the top, centred, the way a cabinet shows it.
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `700 13px ${FONT_FACE}`;
    ctx.fillText('S C O R E', VIEW.width / 2, 26);
    ctx.fillStyle = COLORS.hud;
    ctx.font = `800 36px ${FONT_NUM}`;
    ctx.fillText(padScore(world.score), VIEW.width / 2, 62);

    if (world.chain >= 2 && world.state === 'playing') {
      ctx.fillStyle = COLORS.accent;
      ctx.font = `800 17px ${FONT_NUM}`;
      ctx.fillText(`CHAIN x${world.chain}`, VIEW.width / 2, 88);
    }

    // Wave at the top-left, hi-score at the top-right.
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `700 13px ${FONT_FACE}`;
    ctx.fillText('WAVE', 24, 26);
    ctx.fillStyle = COLORS.hud;
    ctx.font = `800 28px ${FONT_NUM}`;
    ctx.fillText(String(Math.max(1, world.wave)).padStart(2, '0'), 24, 56);

    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `700 13px ${FONT_FACE}`;
    ctx.fillText('HI-SCORE', VIEW.width - 24, 26);
    ctx.fillStyle = COLORS.hud;
    ctx.font = `800 28px ${FONT_NUM}`;
    ctx.fillText(padScore(Math.max(world.hi, world.score)), VIEW.width - 24, 56);

    // Shield pips in the bottom-left corner: one planet per shield point.
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `700 12px ${FONT_FACE}`;
    ctx.fillText('SHIELD', 24, VIEW.height - 44);
    for (let i = 0; i < SHIELD.max; i++) {
      const x = 34 + i * 26;
      const y = VIEW.height - 24;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      if (i < world.shield) {
        ctx.fillStyle = '#2fbf9a';
        ctx.fill();
        ctx.fillStyle = 'rgba(234, 255, 248, 0.75)';
        ctx.beginPath();
        ctx.arc(x - 3, y - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(143, 180, 216, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Credit and the surge meter in the bottom-right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `700 12px ${FONT_FACE}`;
    ctx.fillText('CREDIT 01', VIEW.width - 24, VIEW.height - 44);
    ctx.fillText('SURGE', VIEW.width - 130, VIEW.height - 16);
    const ready = world.moon.dashCd <= 0;
    const frac = world.moon.dashT > 0 ? 1 : 1 - world.moon.dashCd / MOON.dashCooldown;
    ctx.strokeStyle = 'rgba(143, 180, 216, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(VIEW.width - 118, VIEW.height - 26, 94, 10);
    ctx.fillStyle = ready ? COLORS.accent : 'rgba(255, 207, 110, 0.45)';
    ctx.fillRect(VIEW.width - 117, VIEW.height - 25, 92 * Math.max(0, Math.min(1, frac)), 8);

    // The one-line control reminder along the bottom centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(143, 180, 216, 0.65)';
    ctx.font = `600 12.5px ${FONT_FACE}`;
    ctx.fillText('ARROWS / WASD ORBIT + RING · SPACE SURGE · MOUSE STEERS', VIEW.width / 2, VIEW.height - 18);
  }

  drawBanner(ctx, banner) {
    const alpha = Math.min(1, banner.t / 0.5, (1.7 - banner.t) / 0.4 + 0.6);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hud;
    ctx.font = `800 46px ${FONT_FACE}`;
    ctx.fillText(banner.text, VIEW.width / 2, 210);
    ctx.fillStyle = COLORS.accent;
    ctx.font = `700 17px ${FONT_FACE}`;
    ctx.fillText(banner.sub, VIEW.width / 2, 240);
    ctx.restore();
  }

  drawTitle(ctx, world, t) {
    ctx.fillStyle = 'rgba(3, 6, 18, 0.52)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';

    ctx.save();
    ctx.shadowColor = 'rgba(255, 207, 110, 0.8)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#ffe9b0';
    ctx.font = `800 74px ${FONT_FACE}`;
    ctx.fillText('EMBERMOON', VIEW.width / 2, 168);
    ctx.restore();

    ctx.fillStyle = COLORS.accent;
    ctx.font = `700 18px ${FONT_FACE}`;
    ctx.fillText('T H E   L A S T   M O O N   O F   N O V A R I S', VIEW.width / 2, 204);

    ctx.fillStyle = COLORS.hud;
    ctx.font = `600 17.5px ${FONT_FACE}`;
    const lines = [
      'Ride the orbit rings. Smash every comet with your moon',
      'before it hits Novaris — late saves pay more:',
      'CORE SAVE x5 inside the red ring, CLOSE SAVE x3 beyond it.',
      'Bank chains for bonus points, chase the gold sprinters,',
      'and never touch a violet shard: it cracks your shield.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 262 + i * 26));

    if (Math.floor(t * 1.6) % 2 === 0) {
      ctx.fillStyle = '#8be9ff';
      ctx.font = `800 22px ${FONT_FACE}`;
      ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW.width / 2, 452);
    }
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `600 14px ${FONT_FACE}`;
    ctx.fillText('A complete arcade game in one screen: score up top, shield in the corner, wave on the dial.', VIEW.width / 2, 492);
  }

  drawGameOver(ctx, world, t) {
    ctx.fillStyle = 'rgba(3, 6, 18, 0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';

    ctx.save();
    ctx.shadowColor = 'rgba(255, 92, 92, 0.75)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffb3ab';
    ctx.font = `800 58px ${FONT_FACE}`;
    ctx.fillText('GAME OVER', VIEW.width / 2, 268);
    ctx.restore();

    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `700 15px ${FONT_FACE}`;
    ctx.fillText('F I N A L   S C O R E', VIEW.width / 2, 322);
    ctx.fillStyle = COLORS.hud;
    ctx.font = `800 46px ${FONT_NUM}`;
    ctx.fillText(padScore(world.score), VIEW.width / 2, 368);

    ctx.fillStyle = COLORS.accent;
    ctx.font = `700 20px ${FONT_FACE}`;
    ctx.fillText(`WAVE REACHED ${Math.max(1, world.wave)}`, VIEW.width / 2, 410);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = `600 16px ${FONT_FACE}`;
    ctx.fillText(`HI-SCORE ${padScore(world.hi)}`, VIEW.width / 2, 440);

    if (Math.floor(t * 1.6) % 2 === 0) {
      ctx.fillStyle = '#8be9ff';
      ctx.font = `800 20px ${FONT_FACE}`;
      ctx.fillText('PRESS ENTER — INSTANT RESTART', VIEW.width / 2, 492);
    }
  }
}

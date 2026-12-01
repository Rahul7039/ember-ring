// EMBER RING — everything the eye sees, drawn on one canvas.
// The look: a dying star at the centre, a bright cyan ring to ride, orange
// embers to catch and red-rimmed rocks to dodge, all on deep night blue.
// Glow sprites are pre-rendered once so the hot loop stays cheap.
import { CONFIG, COLORS } from './config.js';
import { polarToXY } from './entities.js';

function makeGlowSprite(size, innerColor, outerColor) {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, innerColor);
  gradient.addColorStop(0.35, outerColor);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = CONFIG.canvasWidth;
    this.height = CONFIG.canvasHeight;
    this.centerX = CONFIG.centerX;
    this.centerY = CONFIG.centerY;

    this.emberGlow = makeGlowSprite(96, 'rgba(255,214,120,0.95)', 'rgba(255,140,20,0.45)');
    this.rockGlow = makeGlowSprite(96, 'rgba(255,90,90,0.55)', 'rgba(255,40,40,0.18)');
    this.playerGlow = makeGlowSprite(128, 'rgba(190,235,255,0.9)', 'rgba(60,180,255,0.35)');
    this.starGlow = makeGlowSprite(420, 'rgba(255,220,140,0.95)', 'rgba(255,110,20,0.28)');

    // A fixed starfield, twinkling by time.
    this.stars = [];
    for (let i = 0; i < 130; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 0.6 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.8,
      });
    }
    // Soft nebula blobs, fixed so the sky never flickers.
    this.nebulae = [];
    for (let i = 0; i < 7; i++) {
      this.nebulae.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 120 + Math.random() * 180,
        color: ['rgba(64,90,180,0.10)', 'rgba(120,60,160,0.09)', 'rgba(20,120,140,0.09)'][i % 3],
      });
    }
  }

  clear() {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  drawBackground(time) {
    const ctx = this.ctx;
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, COLORS.backgroundTop);
    gradient.addColorStop(1, COLORS.backgroundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    for (const nebula of this.nebulae) {
      const g = ctx.createRadialGradient(nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.r);
      g.addColorStop(0, nebula.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(nebula.x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }

    for (const star of this.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawStar(time) {
    const ctx = this.ctx;
    const pulse = 1 + 0.05 * Math.sin(time * 1.7);
    const coreRadius = 46 * pulse;
    ctx.drawImage(this.starGlow, this.centerX - 210, this.centerY - 210, 420, 420);

    // Corona spikes.
    ctx.save();
    ctx.translate(this.centerX, this.centerY);
    ctx.rotate(time * 0.12);
    ctx.strokeStyle = 'rgba(255,180,80,0.5)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const len = coreRadius + 14 + 10 * Math.sin(time * 2.1 + i * 1.3);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (coreRadius - 6), Math.sin(a) * (coreRadius - 6));
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();

    const core = ctx.createRadialGradient(
      this.centerX, this.centerY, 0, this.centerX, this.centerY, coreRadius,
    );
    core.addColorStop(0, COLORS.starCore);
    core.addColorStop(0.55, COLORS.starGlow);
    core.addColorStop(1, COLORS.starOuter);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, coreRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRing(time) {
    const ctx = this.ctx;
    // The lane the Keeper rides: a bright band with a dim twin inside it.
    ctx.save();
    ctx.lineWidth = CONFIG.ringWidth;
    ctx.strokeStyle = COLORS.ringDim;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, CONFIG.ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ring;
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, CONFIG.ringRadius - CONFIG.ringWidth / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, CONFIG.ringRadius + CONFIG.ringWidth / 2 + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // A slow travelling glint along the ring, so the lane feels alive.
    const glintAngle = time * 0.35;
    const glint = polarToXY(glintAngle, CONFIG.ringRadius, this.centerX, this.centerY);
    this.ctx.globalAlpha = 0.7;
    ctx.drawImage(this.playerGlow, glint.x - 18, glint.y - 18, 36, 36);
    ctx.globalAlpha = 1;
  }

  drawEmber(ember, time) {
    const ctx = this.ctx;
    const pos = polarToXY(ember.angle, ember.radius, this.centerX, this.centerY);
    const flicker = 0.85 + 0.15 * Math.sin(time * 5 + ember.pulse);
    const size = 46 * flicker;
    ctx.drawImage(this.emberGlow, pos.x - size / 2, pos.y - size / 2, size, size);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(ember.spin);
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.emberCore;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 0);
    ctx.lineTo(0, 5);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawRock(rock) {
    const ctx = this.ctx;
    const pos = polarToXY(rock.angle, rock.radius, this.centerX, this.centerY);
    const size = rock.size * 2.6;
    ctx.drawImage(this.rockGlow, pos.x - size / 2, pos.y - size / 2, size, size);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(rock.spin);
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(rock.points[0].x, rock.points[0].y);
    for (let i = 1; i < rock.points.length; i++) ctx.lineTo(rock.points[i].x, rock.points[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COLORS.rockRim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,90,90,0.85)';
    ctx.beginPath();
    ctx.arc(-rock.size * 0.2, -rock.size * 0.15, 3, 0, Math.PI * 2);
    ctx.arc(rock.size * 0.25, rock.size * 0.2, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPlayer(player, time) {
    const ctx = this.ctx;
    const pos = polarToXY(player.angle, CONFIG.ringRadius, this.centerX, this.centerY);
    const tangent = player.angle + Math.PI / 2;
    const blink = player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    const glowSize = player.dashing ? 150 : 120;
    ctx.drawImage(this.playerGlow, pos.x - glowSize / 2, pos.y - glowSize / 2, glowSize, glowSize);

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(tangent);
    if (blink) ctx.globalAlpha = 0.35;
    // Hull: a little skiff pointing along the ring.
    ctx.fillStyle = COLORS.playerHull;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    // The lantern flame on its deck, flickering.
    const flame = 1 + 0.25 * Math.sin(time * 11) + 0.12 * Math.sin(time * 23);
    ctx.fillStyle = COLORS.playerFlame;
    ctx.beginPath();
    ctx.moveTo(2, -6 * flame);
    ctx.quadraticCurveTo(7 * flame, 0, 2, 6 * flame);
    ctx.quadraticCurveTo(-3, 0, 2, -6 * flame);
    ctx.fill();
    ctx.fillStyle = COLORS.playerFlameHot;
    ctx.beginPath();
    ctx.arc(1, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(popups) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    for (const popup of popups) {
      const alpha = Math.max(0, popup.life / popup.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;
  }

  // One small lantern icon, for the lives row.
  drawLanternIcon(x, y, lit) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    if (!lit) ctx.globalAlpha = 0.22;
    ctx.fillStyle = COLORS.playerHull;
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.playerFlame;
    ctx.beginPath();
    ctx.arc(1, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawHud(state) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    // Score, big, top centre.
    ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText(String(state.score), this.width / 2, 52);
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('S C O R E', this.width / 2, 72);
    // Progress to the next wave, under the score.
    const barWidth = 150;
    const barX = this.width / 2 - barWidth / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(barX, 80, barWidth, 5);
    ctx.fillStyle = COLORS.ember;
    ctx.fillRect(barX, 80, barWidth * state.waveProgress, 5);

    // Lives, top left, as lanterns.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('LANTERNS', 24, 30);
    for (let i = 0; i < state.maxLives; i++) {
      this.drawLanternIcon(36 + i * 26, 50, i < state.lives);
    }

    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('WAVE ' + state.wave, this.width - 24, 52);
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(state.waveName, this.width - 24, 72);

    // Combo, when it is actually paying a multiplier.
    if (state.comboMultiplier > 1) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = COLORS.good;
      ctx.fillText('COMBO x' + state.comboMultiplier + '  (' + state.combo + ')', this.width / 2, 112);
    }

    // Dash readiness, bottom centre.
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    if (state.dashReady) {
      ctx.fillStyle = COLORS.good;
      ctx.fillText('SPACE — DASH READY', this.width / 2, this.height - 18);
    } else {
      ctx.fillStyle = COLORS.hudDim;
      ctx.fillText('DASH …', this.width / 2, this.height - 18);
    }
    if (state.muted) {
      ctx.textAlign = 'right';
      ctx.fillStyle = COLORS.hudDim;
      ctx.fillText('MUTED (M)', this.width - 24, this.height - 18);
    }
  }

  drawBanner(banner) {
    if (!banner) return;
    const ctx = this.ctx;
    const alpha = Math.min(1, banner.life / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = banner.color || COLORS.banner;
    ctx.fillText(banner.text, this.width / 2, 240);
    if (banner.sub) {
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = COLORS.hudText;
      ctx.fillText(banner.sub, this.width / 2, 272);
    }
    ctx.restore();
  }

  drawTitle(best) {
    const ctx = this.ctx;
    // A dark panel behind the text so it reads over the bright ring.
    ctx.fillStyle = 'rgba(2,4,12,0.66)';
    ctx.beginPath();
    ctx.roundRect(this.width / 2 - 330, 128, 660, 316, 18);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.ember;
    ctx.fillText('EMBER RING', this.width / 2, 190);
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('Keeper of the last lantern — feed the dying star.', this.width / 2, 228);
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('Ride the ring. Catch the embers. Dodge the rocks.', this.width / 2, 258);
    ctx.fillText('Graze a rock for +25. Chain catches for a combo. Dash with SPACE.', this.width / 2, 284);
    ctx.fillText('← → or A / D to steer — or point with the mouse. P pauses. M mutes.', this.width / 2, 310);
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.good;
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', this.width / 2, 380);
    if (best > 0) {
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = COLORS.hudDim;
      ctx.fillText('BEST  ' + best, this.width / 2, 420);
    }
  }

  drawGameOver(score, best) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(2,4,12,0.72)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.danger;
    ctx.fillText('THE LANTERN DIED', this.width / 2, 260);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('The star goes dark — but the ring remembers.', this.width / 2, 296);
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('FINAL SCORE', this.width / 2, 360);
    ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.ember;
    ctx.fillText(String(score), this.width / 2, 440);
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('BEST  ' + best, this.width / 2, 478);
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.good;
    ctx.fillText('PRESS R TO LIGHT IT AGAIN', this.width / 2, 540);
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(2,4,12,0.6)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudText;
    ctx.fillText('PAUSED', this.width / 2, 350);
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('Press P to keep riding', this.width / 2, 384);
  }

  // A red flash and shake offset after a hit, so every death has a reason.
  applyHitShake(ctx, shake) {
    if (shake <= 0) return;
    const magnitude = shake * 9;
    const dx = (Math.random() - 0.5) * magnitude;
    const dy = (Math.random() - 0.5) * magnitude;
    ctx.translate(dx, dy);
  }
}

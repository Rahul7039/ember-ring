// EMBER RING — the game itself: state machine, loop, collisions, scoring.
// One rule: ride the ring, catch the embers, dodge the rocks. The score pays
// for risk: chained catches multiply, and grazing a rock pays +25.
import { CONFIG, COLORS, WAVES } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { WaveDirector } from './waves.js';
import { Renderer } from './render.js';
import { makeEmber, makeParticle, makePopup, burstParticles, polarToXY, distance } from './entities.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();
const director = new WaveDirector();

const game = {
  state: 'title', // title | playing | paused | over
  score: 0,
  best: 0,
  lives: CONFIG.startLives,
  combo: 0,
  comboTimer: 0,
  comboMultiplier: 1,
  nextLifeAt: CONFIG.lifeBonusEvery,
  embers: [],
  rocks: [],
  particles: [],
  popups: [],
  banner: null,
  bannerTimer: 0,
  shake: 0,
  time: 0,
  player: {
    angle: -Math.PI / 2,
    speed: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashing: false,
    invulnerable: 0,
  },
};

// A tiny seeded RNG so screenshot mode is reproducible; play uses Math.random.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function showBanner(text, sub, color) {
  game.banner = { text, sub: sub || '', color: color || COLORS.banner, life: 1.6 };
  game.bannerTimer = 1.6;
}

function comboMultiplierFor(combo) {
  return Math.min(CONFIG.comboMaxMultiplier, 1 + Math.floor(combo / CONFIG.comboStep));
}

function addPopup(x, y, text, color) {
  game.popups.push(makePopup(x, y, text, color));
}

function playerPosition() {
  return polarToXY(game.player.angle, CONFIG.ringRadius, CONFIG.centerX, CONFIG.centerY);
}

function collectEmber(ember) {
  ember.dead = true;
  game.combo++;
  game.comboTimer = CONFIG.comboWindow;
  game.comboMultiplier = comboMultiplierFor(game.combo);
  const value = CONFIG.emberValue * game.comboMultiplier;
  game.score += value;
  const pos = polarToXY(ember.angle, ember.radius, CONFIG.centerX, CONFIG.centerY);
  game.particles.push(...burstParticles(pos.x, pos.y, COLORS.ember, 10, 130));
  addPopup(pos.x, pos.y - 18, '+' + value, game.comboMultiplier > 1 ? COLORS.good : COLORS.ember);
  sounds.collect(game.combo);
  if (game.score >= game.nextLifeAt && game.lives < CONFIG.maxLives) {
    game.lives++;
    game.nextLifeAt += CONFIG.lifeBonusEvery;
    showBanner('EXTRA LANTERN!', 'The star thanks you', COLORS.good);
    sounds.lifeBonus();
  }
  if (director.bankEmber()) {
    const { wave, storm } = director.nextWave();
    const name = WAVES.names[Math.min(wave - 1, WAVES.names.length - 1)];
    showBanner('WAVE ' + wave, name, COLORS.banner);
    sounds.waveFanfare();
    if (storm) {
      game.embers.push(...director.spawnStorm());
      showBanner('EMBER STORM!', 'Catch them all', COLORS.ember);
    }
  }
}

function damagePlayer(rock) {
  rock.dead = true;
  game.lives--;
  game.combo = 0;
  game.comboMultiplier = 1;
  game.comboTimer = 0;
  game.player.invulnerable = CONFIG.invulnerableTime;
  game.shake = 1;
  const pos = playerPosition();
  game.particles.push(...burstParticles(pos.x, pos.y, COLORS.danger, 22, 220));
  showBanner('ROCK HIT!', 'A void rock found the lantern', COLORS.danger);
  sounds.hit();
  if (game.lives <= 0) {
    endGame();
  }
}

function grazeRock(rock) {
  rock.grazed = true;
  game.score += CONFIG.rockGrazeValue;
  const pos = polarToXY(rock.angle, rock.radius, CONFIG.centerX, CONFIG.centerY);
  addPopup(pos.x, pos.y - 20, 'GRAZE +' + CONFIG.rockGrazeValue, COLORS.good);
  game.particles.push(...burstParticles(pos.x, pos.y, COLORS.good, 6, 90));
  sounds.graze();
}

function endGame() {
  game.state = 'over';
  game.banner = null;
  game.bannerTimer = 0;
  if (game.score > game.best) game.best = game.score;
  sounds.gameOver();
}

function startGame() {
  game.state = 'playing';
  game.score = 0;
  game.lives = CONFIG.startLives;
  game.combo = 0;
  game.comboTimer = 0;
  game.comboMultiplier = 1;
  game.nextLifeAt = CONFIG.lifeBonusEvery;
  game.embers = [];
  game.rocks = [];
  game.particles = [];
  game.popups = [];
  game.banner = null;
  game.shake = 0;
  game.player.angle = -Math.PI / 2;
  game.player.speed = 0;
  game.player.dashTimer = 0;
  game.player.dashCooldown = 0;
  game.player.dashing = false;
  game.player.invulnerable = 0;
  director.reset();
  for (let i = 0; i < 5; i++) game.embers.push(director.spawnEmber());
  showBanner('WAVE 1', WAVES.names[0], COLORS.banner);
  sounds.start();
}

function restart() {
  startGame();
}

// Steer the Keeper along the ring; Space (or click) dashes.
function updatePlayer(dt) {
  const player = game.player;
  const steer = input.steerAngle(player.angle);
  player.speed += steer * CONFIG.playerAccel * dt;
  player.speed -= player.speed * CONFIG.playerFriction * dt;
  const maxSpeed = CONFIG.playerBaseSpeed * (player.dashing ? CONFIG.dashMultiplier : 1);
  player.speed = Math.max(-maxSpeed, Math.min(maxSpeed, player.speed));
  player.angle += player.speed * dt;
  while (player.angle > Math.PI) player.angle -= Math.PI * 2;
  while (player.angle < -Math.PI) player.angle += Math.PI * 2;

  if (input.takeDash() && player.dashCooldown <= 0 && game.state === 'playing') {
    player.dashing = true;
    player.dashTimer = CONFIG.dashTime;
    player.dashCooldown = CONFIG.dashCooldown;
    sounds.dash();
  }
  if (player.dashing) {
    player.dashTimer -= dt;
    if (player.dashTimer <= 0) player.dashing = false;
  }
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;
}

function updateEntities(dt) {
  const playerPos = playerPosition();

  for (const ember of game.embers) {
    ember.radius += ember.drift * dt;
    ember.spin += ember.spinSpeed * dt;
    ember.pulse += dt;
    if (ember.radius < 60 || ember.radius > 470) ember.dead = true;
    const pos = polarToXY(ember.angle, ember.radius, CONFIG.centerX, CONFIG.centerY);
    if (distance(pos.x, pos.y, playerPos.x, playerPos.y) < CONFIG.emberCollectRadius) {
      collectEmber(ember);
    }
  }

  for (const rock of game.rocks) {
    rock.radius += rock.radialSpeed * dt;
    rock.spin += rock.spinSpeed * dt;
    if (rock.radius < 40 || rock.radius > 480) {
      rock.dead = true;
      continue;
    }
    const pos = polarToXY(rock.angle, rock.radius, CONFIG.centerX, CONFIG.centerY);
    const dist = distance(pos.x, pos.y, playerPos.x, playerPos.y);
    if (game.player.invulnerable <= 0 && dist < CONFIG.rockHitRadius) {
      damagePlayer(rock);
      if (game.state !== 'playing') return;
      continue;
    }
    if (!rock.grazed && dist < CONFIG.rockGrazeRadius) {
      grazeRock(rock);
    }
  }

  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    particle.life -= dt;
    if (particle.life <= 0) particle.dead = true;
  }

  for (const popup of game.popups) {
    popup.y -= 34 * dt;
    popup.life -= dt;
    if (popup.life <= 0) popup.dead = true;
  }

  game.embers = game.embers.filter((e) => !e.dead);
  game.rocks = game.rocks.filter((r) => !r.dead);
  game.particles = game.particles.filter((p) => !p.dead);
  game.popups = game.popups.filter((p) => !p.dead);
}

function update(dt) {
  game.time += dt;
  if (game.bannerTimer > 0) {
    game.bannerTimer -= dt;
    if (game.bannerTimer <= 0) game.banner = null;
  }
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 2.2);
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) {
      game.combo = 0;
      game.comboMultiplier = 1;
    }
  }

  if (game.state !== 'playing') return;
  updatePlayer(dt);
  const spawns = director.update(dt);
  game.embers.push(...spawns.embers);
  game.rocks.push(...spawns.rocks);
  updateEntities(dt);
}

function render() {
  const ctx = renderer.ctx;
  renderer.clear();
  ctx.save();
  renderer.applyHitShake(ctx, game.shake);
  renderer.drawBackground(game.time);
  renderer.drawStar(game.time);
  renderer.drawRing(game.time);
  for (const ember of game.embers) renderer.drawEmber(ember, game.time);
  for (const rock of game.rocks) renderer.drawRock(rock);
  if (game.state === 'playing' || game.state === 'paused') {
    renderer.drawPlayer(game.player, game.time);
  }
  renderer.drawParticles(game.particles);
  renderer.drawPopups(game.popups);
  ctx.restore();

  if (game.state === 'playing' || game.state === 'paused') {
    renderer.drawHud({
      score: game.score,
      lives: game.lives,
      maxLives: CONFIG.maxLives,
      wave: director.wave,
      waveName: WAVES.names[Math.min(director.wave - 1, WAVES.names.length - 1)],
      waveProgress: director.progress(),
      combo: game.combo,
      comboMultiplier: game.comboMultiplier,
      dashReady: game.player.dashCooldown <= 0,
      muted: sounds.muted,
    });
  }
  renderer.drawBanner(game.banner);
  if (game.state === 'title') renderer.drawTitle(game.best);
  if (game.state === 'over') renderer.drawGameOver(game.score, game.best);
  if (game.state === 'paused') renderer.drawPaused();
}

// ---- screenshot mode: real states, built through the real code paths ----
// ?shot=cover — a busy wave-2 mid-play frame. ?shot=storm — a wave-5 ember
// storm. ?shot=over — a finished game with a real final score. The setup
// plays the game forward with a seeded RNG and the same collect/hit calls
// live play uses, then the loop renders it like any other frame.
function setupShotMode(shot) {
  const seeded = mulberry32(0xE11BE2);
  director.random = seeded;
  startGame();
  // The Keeper cannot die during the setup play-through: the screenshot
  // must show a live game, and the hit that ends the 'over' shot is staged
  // separately below. Invulnerability is cleared before the frame is drawn.
  game.player.invulnerable = 9999;
  const autopilot = () => {
    // Chase the ember nearest the ring that is closest in angle: embers
    // only count when they cross the lane, so a far-off ember is a decoy.
    let nearest = null;
    let nearestCost = Infinity;
    const pos = playerPosition();
    for (const ember of game.embers) {
      const radialGap = Math.abs(ember.radius - CONFIG.ringRadius);
      if (radialGap > 130) continue;
      let diff = ember.angle - game.player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const cost = Math.abs(diff) * 220 + radialGap;
      if (cost < nearestCost) {
        nearestCost = cost;
        nearest = ember;
      }
    }
    if (nearest) {
      let diff = nearest.angle - game.player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      game.player.speed = diff > 0 ? CONFIG.playerBaseSpeed * 0.9 : -CONFIG.playerBaseSpeed * 0.9;
      game.player.angle += game.player.speed * (1 / 60);
    }
  };
  const step = () => {
    autopilot();
    const spawns = director.update(1 / 60);
    game.embers.push(...spawns.embers);
    game.rocks.push(...spawns.rocks);
    updateEntities(1 / 60);
    game.time += 1 / 60;
  };
  if (shot === 'cover') {
    director.wave = 2;
    director.embersToAdvance = director.targetForWave(2);
    for (let i = 0; i < 720; i++) step();
    game.banner = null;
  } else if (shot === 'storm') {
    director.wave = 5;
    director.embersToAdvance = director.targetForWave(5);
    for (let i = 0; i < 480; i++) step();
    game.embers.push(...director.spawnStorm());
    for (let i = 0; i < 120; i++) step();
    showBanner('EMBER STORM!', 'Catch them all', COLORS.ember);
  } else if (shot === 'over') {
    for (let i = 0; i < 720; i++) step();
    game.lives = 1;
    game.player.invulnerable = 0;
    const killer = director.spawnRock();
    killer.angle = game.player.angle;
    killer.radius = CONFIG.ringRadius;
    killer.radialSpeed = 0;
    game.rocks.push(killer);
    updateEntities(1 / 60);
  }
  game.state = game.state === 'over' ? 'over' : 'playing';
  if (shot === 'over') game.state = 'over';
  game.player.invulnerable = 0;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0);
  frame.last = now;

  if (game.state === 'title') {
    if (input.wasPressed('Enter') || input.mouseDown) {
      sounds.unlock();
      startGame();
      input.clearMouseSteer();
    }
  } else if (game.state === 'playing') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      game.state = 'paused';
    } else if (input.wasPressed('KeyM')) {
      sounds.toggleMute();
    } else {
      update(dt);
    }
  } else if (game.state === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) {
      game.state = 'playing';
    }
  } else if (game.state === 'over') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.mouseDown) {
      sounds.unlock();
      restart();
      input.clearMouseSteer();
    }
  }
  render();
}

// Boot: title screen, unless a screenshot state was asked for.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot === 'cover' || shot === 'storm' || shot === 'over') {
  setupShotMode(shot);
  render();
} else {
  requestAnimationFrame(frame);
}

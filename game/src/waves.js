// EMBER RING — the wave director: what spawns, how fast, and when a wave ends.
// A wave lasts until the Keeper banks enough embers; each wave is faster and
// denser, and every fifth wave breaks into an ember storm.
import { CONFIG } from './config.js';
import { makeEmber, makeRock } from './entities.js';

export class WaveDirector {
  constructor(random) {
    this.random = random || Math.random;
    this.wave = 1;
    this.embersBanked = 0;
    this.embersToAdvance = this.targetForWave(1);
    this.rockTimer = 1.4;
    this.emberTimer = 0.4;
    this.storm = false;
  }

  targetForWave(wave) {
    return CONFIG.embersToAdvanceBase + CONFIG.embersToAdvancePerWave * wave;
  }

  reset() {
    this.wave = 1;
    this.embersBanked = 0;
    this.embersToAdvance = this.targetForWave(1);
    this.rockTimer = 1.4;
    this.emberTimer = 0.4;
    this.storm = false;
  }

  rockSpeed() {
    return CONFIG.rockSpeedBase + CONFIG.rockSpeedPerWave * (this.wave - 1);
  }

  spawnInterval() {
    const interval = CONFIG.spawnIntervalBase - CONFIG.spawnIntervalPerWave * (this.wave - 1);
    return Math.max(CONFIG.spawnIntervalMin, interval);
  }

  // A random angle anywhere on the ring.
  randomAngle() {
    return this.random() * Math.PI * 2;
  }

  // An ember drifting across the ring, from inside or outside.
  spawnEmber() {
    const angle = this.randomAngle();
    const fromInside = this.random() < 0.5;
    const radius = fromInside
      ? CONFIG.ringRadius - 90 - this.random() * 70
      : CONFIG.ringRadius + 90 + this.random() * 70;
    const drift = fromInside
      ? CONFIG.emberDriftMin + this.random() * (CONFIG.emberDriftMax - CONFIG.emberDriftMin)
      : -(CONFIG.emberDriftMin + this.random() * (CONFIG.emberDriftMax - CONFIG.emberDriftMin));
    return makeEmber(angle, radius, drift, CONFIG.emberValue);
  }

  // A rock crossing the ring, from the dark outside or the burning inside.
  spawnRock() {
    const angle = this.randomAngle();
    const fromOutside = this.random() < 0.62;
    const radius = fromOutside ? CONFIG.ringRadius + 210 : CONFIG.ringRadius - 210;
    const speed = this.rockSpeed() * (0.85 + this.random() * 0.4);
    const radialSpeed = fromOutside ? -speed : speed;
    const size = CONFIG.rockRadius * (0.85 + this.random() * 0.5);
    return makeRock(angle, radius, radialSpeed, size);
  }

  // A storm: a burst of embers all at once, worth chasing.
  spawnStorm() {
    const embers = [];
    for (let i = 0; i < CONFIG.stormEmberBurst; i++) {
      embers.push(this.spawnEmber());
    }
    return embers;
  }

  // Advance the clock; returns the spawns due this frame.
  update(dt) {
    const spawns = { embers: [], rocks: [] };
    this.emberTimer -= dt;
    if (this.emberTimer <= 0) {
      this.emberTimer = 0.45 + this.random() * 0.4;
      spawns.embers.push(this.spawnEmber());
    }
    this.rockTimer -= dt;
    if (this.rockTimer <= 0) {
      this.rockTimer = this.spawnInterval() * (0.8 + this.random() * 0.5);
      spawns.rocks.push(this.spawnRock());
      // From wave 3, rocks sometimes hunt in pairs.
      if (this.wave >= 3 && this.random() < 0.3) spawns.rocks.push(this.spawnRock());
    }
    return spawns;
  }

  // Called when an ember is banked; returns true when the wave is cleared.
  bankEmber() {
    this.embersBanked++;
    return this.embersBanked >= this.embersToAdvance;
  }

  // Move to the next wave; returns its storm flag and display name.
  nextWave() {
    this.wave++;
    this.embersBanked = 0;
    this.embersToAdvance = this.targetForWave(this.wave);
    this.storm = this.wave % CONFIG.stormEveryWave === 0;
    return { wave: this.wave, storm: this.storm };
  }

  progress() {
    return Math.min(1, this.embersBanked / this.embersToAdvance);
  }
}

// EMBER RING — tuning and look, one place. Every number the game plays by lives here.
export const CONFIG = {
  canvasWidth: 960,
  canvasHeight: 720,
  centerX: 480,
  centerY: 360,
  ringRadius: 250,
  ringWidth: 14,

  playerRadius: 20,
  playerBaseSpeed: 2.6, // radians per second along the ring
  playerAccel: 14,
  playerFriction: 6,
  dashMultiplier: 2.3,
  dashTime: 0.28, // seconds
  dashCooldown: 1.2, // seconds

  emberRadius: 13,
  emberCollectRadius: 30,
  emberValue: 10,
  emberDriftMin: 22,
  emberDriftMax: 48,
  comboWindow: 4, // seconds to keep the combo alive
  comboStep: 8, // collects per multiplier step
  comboMaxMultiplier: 5,

  rockRadius: 22,
  rockHitRadius: 38, // player + rock overlap that counts as a hit
  rockGrazeRadius: 62, // pass this close without a hit and it pays
  rockGrazeValue: 25,
  rockSpeedBase: 55,
  rockSpeedPerWave: 7,

  startLives: 3,
  maxLives: 5,
  lifeBonusEvery: 600, // points per extra lantern
  invulnerableTime: 1.6, // seconds after a hit

  embersToAdvanceBase: 6,
  embersToAdvancePerWave: 2,
  stormEveryWave: 5,
  stormEmberBurst: 12,

  spawnIntervalBase: 1.15, // seconds between rock spawns, wave 1
  spawnIntervalMin: 0.42,
  spawnIntervalPerWave: 0.06,
};

export const COLORS = {
  backgroundTop: '#070d24',
  backgroundBottom: '#02040a',
  starCore: '#fff3c4',
  starGlow: '#ffb347',
  starOuter: '#ff7a18',
  ring: '#39d5ff',
  ringDim: '#1b7fa8',
  ember: '#ffb020',
  emberCore: '#fff0b3',
  rock: '#3a3f4d',
  rockRim: '#ff4d4d',
  playerHull: '#e8f6ff',
  playerFlame: '#ffcf3f',
  playerFlameHot: '#fff6c9',
  hudText: '#f2f7ff',
  hudDim: '#9fb4d8',
  banner: '#ffe9a8',
  danger: '#ff5a5a',
  good: '#7dffb0',
};

export const WAVES = {
  names: [
    'FIRST LIGHT',
    'EMBER DRIFT',
    'COLD CURRENT',
    'SPARK TIDE',
    'EMBER STORM',
    'DEEP BURN',
    'VOID SURGE',
    'LAST LIGHT',
  ],
};

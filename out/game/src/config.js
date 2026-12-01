// VOLTLINE tuning: every number the game balances on lives here, so a
// playtest tweak never has to hunt through the simulation or the drawing.
export const VIEW = { width: 1280, height: 720 };

// The arena is the canvas minus a cabinet bezel; the HUD sits on the bezel.
export const ARENA = { x: 28, y: 96, width: 1224, height: 596 };

export const PALETTE = {
  bgTop: '#141a3d',
  bgBottom: '#0a0e26',
  bezel: '#1b2144',
  bezelEdge: '#2c3568',
  trace: 'rgba(92, 110, 190, 0.16)',
  grid: 'rgba(120, 140, 220, 0.07)',
  text: '#f2ead8',
  dim: '#9aa3c7',
  gold: '#ffc53d',
  playerCore: '#ffd9a0',
  playerRing: '#ff8a1e',
  playerTrail: 'rgba(255, 150, 40, 0.35)',
  wispBody: '#8a3fd1',
  wispEye: '#ffe9f4',
  danger: '#ff4d6d',
  ok: '#39d5a0',
};

// The chain the player learns in ten seconds: collect cells in this order,
// amber -> cyan -> magenta -> amber ... A cell of the next colour pays the
// chain; any other colour still scores a little but breaks the chain.
export const CHAIN = ['amber', 'cyan', 'magenta'];
export const CELL_COLORS = {
  amber: '#ffc53d',
  cyan: '#39d5e8',
  magenta: '#ff5da2',
};

export const PLAYER = {
  radius: 15,
  speed: 345,
  dashSpeed: 820,
  dashTime: 0.16,
  dashCooldown: 0.9,
  invulnerableTime: 2.0,
  trailLength: 14,
};

export const CELL = {
  radius: 13,
  baseScore: 50,
  wrongScore: 10,
  hotScore: 150,
  bobAmp: 3,
  spawnPulse: 0.45,
};

export const WISP = {
  radius: 17,
  baseSpeed: 62,
  speedPerWave: 13,
  maxSpeed: 235,
  wobble: 1.6,
  ramScore: 150,
  touchKnockback: 260,
};

export const SURGE = {
  duration: 8,
  scoreMult: 2,
  spawnEveryWaves: 2,
  radius: 15,
};

export const WAVES = {
  // Cells a wave asks for before it clears; wisps and cells on the field
  // grow with the wave so the board reads busier as it gets harder.
  quota: (wave) => 8 + wave * 3,
  cellsOnField: (wave) => Math.min(6 + wave, 12),
  wisps: (wave) => Math.min(1 + Math.floor(wave * 0.8), 9),
  clearBonus: (wave) => 200 + wave * 100,
};

export const COMBO = {
  perStep: 5, // every 5 chained cells the multiplier climbs by one
  maxMult: 8,
};

export const LIVES_START = 3;

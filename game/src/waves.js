// The wave director: what each wave asks for, when the next wisp walks
// in, and when the board earns a surge cell. It owns the wave clock;
// main.js owns the score and the lives.
import { SURGE, WAVES, WISP } from './config.js';
import { spawnCell, spawnSurgeCell, spawnWisp } from './entities.js';

export function createDirector() {
  return {
    wave: 1,
    collected: 0, // cells banked toward this wave's quota
    wispTimer: 4, // first wisp walks in a few seconds after the wave starts
    surgeTimer: 20, // a surge cell shows up now and then, never at once
    surgeSpawnedThisWave: false,
    banner: 0, // seconds left on the "WAVE N" banner
    bannerText: '',
  };
}

export function waveQuota(director) {
  return WAVES.quota(director.wave);
}

export function startWave(board, director, wave) {
  director.wave = wave;
  director.collected = 0;
  director.wispTimer = 3.5;
  director.surgeTimer = 14 + board.rng() * 8;
  director.surgeSpawnedThisWave = false;
  director.banner = 2.2;
  director.bannerText = `WAVE ${wave}`;
  board.cells = [];
  board.wisps = [];
  board.surgeCell = null;
  const target = WAVES.cellsOnField(wave);
  for (let i = 0; i < target; i += 1) spawnCell(board);
}

export function wispSpeedFor(wave) {
  return Math.min(WISP.baseSpeed + WISP.speedPerWave * (wave - 1), WISP.maxSpeed);
}

/** Keep the board stocked and the pressure rising; returns event flags. */
export function stepDirector(board, director, dt, overdrive) {
  let events = 0;
  director.banner = Math.max(0, director.banner - dt);

  // Top the cells back up to the wave's field count.
  const target = WAVES.cellsOnField(director.wave);
  if (board.cells.length < target) spawnCell(board);

  // Wisps walk in on a timer, up to the wave's count.
  director.wispTimer -= dt;
  if (director.wispTimer <= 0 && board.wisps.length < WAVES.wisps(director.wave)) {
    spawnWisp(board, wispSpeedFor(director.wave));
    director.wispTimer = Math.max(2.2, 6.5 - director.wave * 0.45);
  }

  // One surge cell a wave, on its own slow timer.
  director.surgeTimer -= dt;
  if (director.surgeTimer <= 0 && !director.surgeSpawnedThisWave && !board.surgeCell) {
    spawnSurgeCell(board);
    director.surgeSpawnedThisWave = true;
  }
  return events;
}

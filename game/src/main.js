// VOLTLINE entry point: owns the canvas, the game loop and the screens
// (title, playing, paused, over). The rules live in entities.js and
// waves.js, the drawing in render.js; this file only glues them to the
// player's keyboard and mouse and turns board events into sound and
// score. The chain rule: collect cells in amber -> cyan -> magenta
// order; every 5 in a row raises the multiplier, a wrong colour breaks
// it, hot cells pay triple, and a gold surge cell buys eight seconds
// of overdrive in which the runner rams wisps instead of fearing them.
import { ARENA, CELL, CHAIN, COMBO, LIVES_START, SURGE, WAVES, WISP } from './config.js';
import { mulberry32 } from './random.js';
import { EV, burst, createBoard, knockPlayerBack, popup, removeCell, removeWisp, spawnCell, stepBoard, touchingCell, touchingWisp } from './entities.js';
import { createSound } from './audio.js';
import { createInput } from './input.js';
import { createDirector, startWave, stepDirector, waveQuota } from './waves.js';
import { drawBanner, drawHUD, drawOver, drawPaused, drawScene, drawTitle } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput(canvas);
const sound = createSound();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '7') || 7;

const board = createBoard(mulberry32(seed));
const director = createDirector();
const game = {
  screen: 'title', // title | play | paused | over
  score: 0,
  best: 0,
  lives: LIVES_START,
  wave: 1,
  chain: 0,
  bestChain: 0,
  cellsBanked: 0,
  wispsRammed: 0,
  overdriveLeft: 0,
  deathReason: '',
  collected: 0,
  quota: waveQuota(director),
};

function nextColor() {
  return CHAIN[game.chain % CHAIN.length];
}

function multiplier() {
  return Math.min(1 + Math.floor(game.chain / COMBO.perStep), COMBO.maxMult);
}

function syncWaveState() {
  game.wave = director.wave;
  game.collected = director.collected;
  game.quota = waveQuota(director);
}

function newGame() {
  board.cells = [];
  board.wisps = [];
  board.surgeCell = null;
  board.particles = [];
  board.popups = [];
  board.player.x = ARENA.x + ARENA.width / 2;
  board.player.y = ARENA.y + ARENA.height / 2;
  board.player.trail = [];
  board.player.invulnerable = 0;
  board.player.dashLeft = 0;
  board.player.dashCooldown = 0;
  game.score = 0;
  game.lives = LIVES_START;
  game.chain = 0;
  game.bestChain = 0;
  game.cellsBanked = 0;
  game.wispsRammed = 0;
  game.overdriveLeft = 0;
  game.deathReason = '';
  startWave(board, director, 1);
  syncWaveState();
  game.screen = 'play';
  sound.start();
}

function endGame(reason) {
  game.screen = 'over';
  game.deathReason = reason;
  game.best = Math.max(game.best, game.score);
  status.textContent = `Game over. Final score ${game.score} on wave ${game.wave}.`;
  sound.gameOver();
}

function scoreCell(cell) {
  const overdrive = game.overdriveLeft > 0;
  const base = cell.hot ? CELL.hotScore : CELL.baseScore;
  if (cell === board.surgeCell) {
    game.overdriveLeft = SURGE.duration;
    const points = 100 * multiplier() * (overdrive ? SURGE.scoreMult : 1);
    game.score += points;
    popup(board, cell.x, cell.y - 20, `SURGE +${points}`, '#ffe066');
    burst(board, cell.x, cell.y, '#ffe066', 24, 220);
    sound.surge();
    return;
  }
  if (cell.color === nextColor()) {
    game.chain += 1;
    game.bestChain = Math.max(game.bestChain, game.chain);
    const points = base * multiplier() * (overdrive ? SURGE.scoreMult : 1);
    game.score += points;
    game.cellsBanked += 1;
    director.collected += 1;
    popup(board, cell.x, cell.y - 20, `+${points}`, cell.hot ? '#ff5d7a' : '#ffc53d');
    burst(board, cell.x, cell.y, cell.hot ? '#ff5d7a' : '#ffc53d', cell.hot ? 20 : 12, 150);
    if (cell.hot) sound.hot();
    else sound.pickup(game.chain);
  } else {
    game.chain = 0;
    const points = CELL.wrongScore;
    game.score += points;
    game.cellsBanked += 1;
    director.collected += 1;
    popup(board, cell.x, cell.y - 20, `+${points} · chain lost`, '#9aa3c7');
    burst(board, cell.x, cell.y, '#9aa3c7', 8, 90);
    sound.wrong();
  }
  if (director.collected >= waveQuota(director)) {
    const bonus = WAVES.clearBonus(director.wave);
    game.score += bonus;
    popup(board, board.player.x, board.player.y - 40, `WAVE CLEAR +${bonus}`, '#39d5a0');
    sound.waveClear();
    startWave(board, director, director.wave + 1);
    syncWaveState();
  }
}

function hitByWisp(wisp) {
  if (game.overdriveLeft > 0) {
    const points = WISP.ramScore * multiplier();
    game.score += points;
    game.wispsRammed += 1;
    popup(board, wisp.x, wisp.y - 24, `+${points}`, '#ffe066');
    burst(board, wisp.x, wisp.y, '#c98bf5', 24, 240);
    removeWisp(board, wisp);
    sound.ram();
    return;
  }
  game.lives -= 1;
  game.chain = 0;
  burst(board, board.player.x, board.player.y, '#ff4d6d', 26, 240);
  knockPlayerBack(board, wisp.x, wisp.y);
  removeWisp(board, wisp);
  sound.hurt();
  if (game.lives <= 0) {
    endGame('A wisp caught the last spark.');
  }
}

function playEvents(events) {
  if (events & EV.dash) sound.dash();
}

function handlePress(code) {
  if (game.screen === 'title') {
    if (code === 'Enter' || code === 'Space') {
      sound.unlock();
      newGame();
    }
    return;
  }
  if (game.screen === 'over') {
    if (code === 'KeyR' || code === 'Enter') newGame();
    return;
  }
  if (code === 'KeyP' || code === 'Escape') {
    game.screen = game.screen === 'paused' ? 'play' : 'paused';
  }
}

if (shotName) {
  game.screen = stageShot(board, director, game, shotName);
  syncWaveState();
  if (shotName === 'over') game.best = Math.max(game.best, game.score);
} else {
  startWave(board, director, 1);
  syncWaveState();
}

const STEP = 1 / 60;
let accumulator = 0;
let lastStamp = performance.now();
let time = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastStamp) / 1000);
  lastStamp = now;
  time += dt;

  for (const code of input.takePresses()) handlePress(code);

  if (game.screen === 'play' && !shotName) {
    game.overdriveLeft = Math.max(0, game.overdriveLeft - dt);
    const move = input.moveAxis();
    const wantDash = input.dashHeld() || input.wasClicked();
    if (input.wasClicked()) input.clearClick();
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = stepBoard(board, STEP, move, wantDash, game.overdriveLeft > 0);
      playEvents(events);
      stepDirector(board, director, STEP, game.overdriveLeft > 0);
      const cell = touchingCell(board);
      if (cell) {
        removeCell(board, cell);
        scoreCell(cell);
        spawnCell(board);
      }
      const wisp = touchingWisp(board);
      if (wisp) hitByWisp(wisp);
      if (game.screen !== 'play') break;
    }
    syncWaveState();
  }

  const view = {
    score: game.score,
    best: game.best,
    lives: game.lives,
    wave: game.wave,
    chain: game.chain,
    mult: multiplier(),
    nextColor: nextColor(),
    overdriveLeft: game.overdriveLeft,
    collected: game.collected,
    quota: game.quota,
    bestChain: game.bestChain,
    cellsBanked: game.cellsBanked,
    wispsRammed: game.wispsRammed,
    deathReason: game.deathReason,
  };
  drawScene(ctx, board, view, time);
  if (game.screen !== 'title') drawHUD(ctx, view);
  if (game.screen === 'title') drawTitle(ctx, view, time);
  if (game.screen === 'paused') drawPaused(ctx);
  if (game.screen === 'over') drawOver(ctx, view);
  if (game.screen === 'play' && director.banner > 0) {
    drawBanner(ctx, director.bannerText, director.banner);
  }
}

canvas.addEventListener('mousedown', () => {
  sound.unlock();
  if (game.screen === 'title') newGame();
});

requestAnimationFrame(frame);

// Screenshot harnesses wait for this flag: the staged scene has rendered.
if (shotName) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    window.__shotReady = true;
    status.textContent = `VOLTLINE screenshot scene: ${shotName}`;
  }));
}

// A small read-only handle for playtests: score, lives, wave and counts.
window.__voltline = {
  state: () => ({
    screen: game.screen,
    score: game.score,
    lives: game.lives,
    wave: game.wave,
    chain: game.chain,
    cells: board.cells.length,
    wisps: board.wisps.length,
    overdriveLeft: game.overdriveLeft,
    collected: director.collected,
    quota: waveQuota(director),
    player: { x: board.player.x, y: board.player.y },
    cellPos: board.cells.map((c) => ({ x: c.x, y: c.y, color: c.color, hot: c.hot })),
    wispPos: board.wisps.map((w) => ({ x: w.x, y: w.y })),
    surgePos: board.surgeCell ? { x: board.surgeCell.x, y: board.surgeCell.y } : null,
  }),
};

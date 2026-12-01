// Screenshot scenes behind ?shot=title|play|overdrive|over. Each scene
// stages the real game — same board, same rules — at a believable
// moment: a busy mid-wave board with the chain running, an overdrive
// rampage, and the game-over screen with its final score. Fixed seeds
// keep them repeatable; the numbers are set after staging so the HUD
// shows the staged score, lives and wave.
import { ARENA } from './config.js';
import { burst, popup, spawnCell, spawnWisp } from './entities.js';
import { startWave, wispSpeedFor } from './waves.js';

export const SHOT_NAMES = ['title', 'play', 'overdrive', 'over'];

function placeCellNear(board, x, y, color, hot = false) {
  const cell = { x, y, color, hot, born: board.time, phase: board.rng() * Math.PI * 2 };
  board.cells.push(cell);
  return cell;
}

function placeWisp(board, x, y, speed, flash = 0) {
  const w = {
    x, y, speed,
    wobblePhase: board.rng() * Math.PI * 2,
    wobbleSpeed: 1.8,
    born: board.time,
    flash,
  };
  board.wisps.push(w);
  return w;
}

export function stageShot(board, director, game, name) {
  const cx = ARENA.x + ARENA.width / 2;
  const cy = ARENA.y + ARENA.height / 2;
  const speed = (wave) => wispSpeedFor(wave);

  if (name === 'title') {
    startWave(board, director, 1);
    director.banner = 0;
    game.score = 0;
    game.lives = 3;
    game.chain = 0;
    game.collected = 0;
    board.player.x = cx + 40;
    board.player.y = cy + 30;
    board.player.faceX = -0.8;
    board.player.faceY = -0.6;
    placeWisp(board, cx + 320, cy - 140, speed(1));
    placeWisp(board, cx - 360, cy + 150, speed(1));
    return 'title';
  }

  if (name === 'play') {
    startWave(board, director, 3);
    director.banner = 0;
    game.score = 1840;
    game.lives = 2;
    game.chain = 12;
    director.collected = 7;
    game.cellsBanked = 31;
    board.player.x = cx - 60;
    board.player.y = cy + 40;
    board.player.faceX = 0.9;
    board.player.faceY = -0.4;
    // A trail behind the runner: it just dashed for the next cell.
    board.player.trail = [];
    for (let i = 0; i < 12; i += 1) {
      board.player.trail.push({ x: cx - 60 - i * 14, y: cy + 40 + i * 5 });
    }
    placeCellNear(board, cx + 120, cy - 60, 'amber');
    placeCellNear(board, cx + 260, cy + 110, 'cyan', true);
    placeCellNear(board, cx - 240, cy - 150, 'magenta');
    placeWisp(board, cx + 180, cy - 180, speed(3));
    placeWisp(board, cx - 300, cy + 180, speed(3));
    placeWisp(board, cx + 330, cy + 60, speed(3));
    popup(board, cx + 40, cy - 90, '+300', '#ffc53d');
    burst(board, cx + 120, cy - 60, '#39d5e8', 10, 120);
    return 'play';
  }

  if (name === 'overdrive') {
    startWave(board, director, 4);
    director.banner = 0;
    game.score = 4210;
    game.lives = 3;
    game.chain = 23;
    director.collected = 9;
    game.cellsBanked = 52;
    game.wispsRammed = 6;
    game.overdriveLeft = 6.2;
    board.player.x = cx;
    board.player.y = cy;
    board.player.faceX = 1;
    board.player.faceY = -0.2;
    board.player.trail = [];
    for (let i = 0; i < 12; i += 1) {
      board.player.trail.push({ x: cx - i * 16, y: cy + i * 3 });
    }
    placeCellNear(board, cx - 260, cy - 140, 'cyan');
    placeCellNear(board, cx + 240, cy - 120, 'magenta');
    placeCellNear(board, cx + 200, cy + 170, 'amber', true);
    board.surgeCell = null;
    placeWisp(board, cx + 150, cy - 40, speed(4), 0.4);
    placeWisp(board, cx - 190, cy + 90, speed(4));
    placeWisp(board, cx + 90, cy + 200, speed(4));
    burst(board, cx + 150, cy - 40, '#c98bf5', 22, 220);
    popup(board, cx + 150, cy - 90, '+300', '#ffe066');
    popup(board, cx - 40, cy - 120, '×6 CHAIN', '#ffc53d');
    return 'play';
  }

  // over: the line went dark on wave 6, final score on the screen.
  startWave(board, director, 6);
  director.banner = 0;
  game.score = 5280;
  game.lives = 0;
  game.chain = 0;
  director.collected = 4;
  game.cellsBanked = 47;
  game.bestChain = 19;
  game.wispsRammed = 5;
  game.deathReason = 'A wisp caught the last spark on wave 6.';
  board.player.x = cx + 20;
  board.player.y = cy + 10;
  placeWisp(board, cx + 60, cy - 20, speed(6));
  placeWisp(board, cx - 120, cy + 90, speed(6));
  burst(board, cx + 20, cy + 10, '#ff8a1e', 26, 240);
  return 'over';
}

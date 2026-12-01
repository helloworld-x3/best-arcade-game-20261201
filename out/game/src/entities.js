// Entities: the things on the board — the runner, the cells it chases,
// the wisps that chase it, and the sparks and score popups they leave
// behind. Spawning and movement live here; the scoring rules live in
// main.js, the drawing in render.js.
import { ARENA, CELL, CHAIN, PLAYER, SURGE, WISP } from './config.js';
import { clamp, dist, pick } from './random.js';

export const EV = {
  none: 0,
  pickup: 1,
  wrong: 2,
  hot: 4,
  dash: 8,
  hurt: 16,
  ram: 32,
  surge: 64,
  waveClear: 128,
  gameOver: 256,
};

export function createBoard(seed) {
  return {
    rng: seed,
    player: {
      x: ARENA.x + ARENA.width / 2,
      y: ARENA.y + ARENA.height / 2,
      vx: 0, vy: 0,
      faceX: 0, faceY: -1,
      dashLeft: 0, dashCooldown: 0,
      invulnerable: 0,
      trail: [],
    },
    cells: [],
    wisps: [],
    surgeCell: null,
    particles: [],
    popups: [],
    shake: 0,
    time: 0,
  };
}

/** A point inside the arena, clear of the player and the board's edge. */
function freeSpot(board, minPlayerDist = 130) {
  const { rng } = board;
  for (let tries = 0; tries < 40; tries += 1) {
    const x = ARENA.x + 50 + rng() * (ARENA.width - 100);
    const y = ARENA.y + 50 + rng() * (ARENA.height - 100);
    if (dist(x, y, board.player.x, board.player.y) < minPlayerDist) continue;
    let crowded = false;
    for (const c of board.cells) {
      if (dist(x, y, c.x, c.y) < 56) { crowded = true; break; }
    }
    if (!crowded) return { x, y };
  }
  return {
    x: ARENA.x + 60 + rng() * (ARENA.width - 120),
    y: ARENA.y + 60 + rng() * (ARENA.height - 120),
  };
}

export function spawnCell(board, forcedColor) {
  const spot = freeSpot(board);
  const hot = board.rng() < 0.18;
  const color = forcedColor ?? pick(board.rng, CHAIN);
  board.cells.push({
    x: spot.x, y: spot.y,
    color,
    hot,
    born: board.time,
    phase: board.rng() * Math.PI * 2,
  });
  return board.cells[board.cells.length - 1];
}

export function spawnSurgeCell(board) {
  const spot = freeSpot(board, 180);
  board.surgeCell = { x: spot.x, y: spot.y, born: board.time, phase: 0 };
}

export function spawnWisp(board, speed) {
  // Wisps enter at the arena edge, never on top of the player.
  const side = Math.floor(board.rng() * 4);
  let x;
  let y;
  if (side === 0) { x = ARENA.x + 30; y = ARENA.y + 40 + board.rng() * (ARENA.height - 80); }
  else if (side === 1) { x = ARENA.x + ARENA.width - 30; y = ARENA.y + 40 + board.rng() * (ARENA.height - 80); }
  else if (side === 2) { x = ARENA.x + 40 + board.rng() * (ARENA.width - 80); y = ARENA.y + 30; }
  else { x = ARENA.x + 40 + board.rng() * (ARENA.width - 80); y = ARENA.y + ARENA.height - 30; }
  board.wisps.push({
    x, y,
    speed,
    wobblePhase: board.rng() * Math.PI * 2,
    wobbleSpeed: 1.4 + board.rng() * 1.2,
    born: board.time,
    flash: 0,
  });
}

export function burst(board, x, y, color, n = 14, speed = 160) {
  for (let i = 0; i < n; i += 1) {
    const a = board.rng() * Math.PI * 2;
    const s = speed * (0.4 + board.rng() * 0.8);
    board.particles.push({
      x, y,
      vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.5 + board.rng() * 0.4,
      age: 0,
      size: 2 + board.rng() * 3.5,
      color,
    });
  }
}

export function popup(board, x, y, text, color) {
  board.popups.push({ x, y, text, color, age: 0, life: 0.9 });
}

function stepPlayer(board, dt, move, wantDash) {
  const p = board.player;
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invulnerable = Math.max(0, p.invulnerable - dt);

  if (wantDash && p.dashCooldown <= 0 && p.dashLeft <= 0 && (move.x !== 0 || move.y !== 0)) {
    p.dashLeft = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.dashDirX = move.x;
    p.dashDirY = move.y;
    burst(board, p.x, p.y, 'rgba(255, 170, 60, 0.7)', 8, 90);
    return EV.dash;
  }

  let speed = PLAYER.speed;
  let dx = move.x;
  let dy = move.y;
  if (p.dashLeft > 0) {
    p.dashLeft -= dt;
    speed = PLAYER.dashSpeed;
    dx = p.dashDirX ?? move.x;
    dy = p.dashDirY ?? move.y;
  }
  p.x = clamp(p.x + dx * speed * dt, ARENA.x + PLAYER.radius, ARENA.x + ARENA.width - PLAYER.radius);
  p.y = clamp(p.y + dy * speed * dt, ARENA.y + PLAYER.radius, ARENA.y + ARENA.height - PLAYER.radius);
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    p.faceX = dx / len;
    p.faceY = dy / len;
  }
  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > PLAYER.trailLength) p.trail.pop();
  return EV.none;
}

function stepWisps(board, dt, overdrive) {
  const p = board.player;
  for (const w of board.wisps) {
    const a = Math.atan2(p.y - w.y, p.x - w.x);
    const wob = Math.sin(board.time * w.wobbleSpeed + w.wobblePhase) * WISP.wobble;
    const vx = Math.cos(a + wob * 0.35) * w.speed;
    const vy = Math.sin(a + wob * 0.35) * w.speed;
    w.x = clamp(w.x + vx * dt, ARENA.x + WISP.radius, ARENA.x + ARENA.width - WISP.radius);
    w.y = clamp(w.y + vy * dt, ARENA.y + WISP.radius, ARENA.y + ARENA.height - WISP.radius);
    w.flash = Math.max(0, w.flash - dt);
  }
  return EV.none;
}

function stepParticles(board, dt) {
  for (const pt of board.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
  }
  board.particles = board.particles.filter((pt) => pt.age < pt.life);
  for (const pp of board.popups) pp.age += dt;
  board.popups = board.popups.filter((pp) => pp.age < pp.life);
  board.shake = Math.max(0, board.shake - dt * 2.2);
}

/** Advance the board one fixed step. Returns the events main.js scores. */
export function stepBoard(board, dt, move, wantDash, overdrive) {
  board.time += dt;
  let events = stepPlayer(board, dt, move, wantDash);
  events |= stepWisps(board, dt, overdrive);
  stepParticles(board, dt);
  return events;
}

/** The wisp touching the player right now, if any (and the player can be hit). */
export function touchingWisp(board) {
  const p = board.player;
  if (p.invulnerable > 0) return null;
  for (const w of board.wisps) {
    if (dist(p.x, p.y, w.x, w.y) < PLAYER.radius + WISP.radius - 4) return w;
  }
  return null;
}

/** The cell (or surge cell) the player overlaps right now, if any. */
export function touchingCell(board) {
  const p = board.player;
  for (const c of board.cells) {
    if (dist(p.x, p.y, c.x, c.y) < PLAYER.radius + CELL.radius + 4) return c;
  }
  if (board.surgeCell && dist(p.x, p.y, board.surgeCell.x, board.surgeCell.y) < PLAYER.radius + SURGE.radius + 6) {
    return board.surgeCell;
  }
  return null;
}

export function removeCell(board, cell) {
  if (cell === board.surgeCell) { board.surgeCell = null; return; }
  const i = board.cells.indexOf(cell);
  if (i !== -1) board.cells.splice(i, 1);
}

export function removeWisp(board, wisp) {
  const i = board.wisps.indexOf(wisp);
  if (i !== -1) board.wisps.splice(i, 1);
}

export function knockPlayerBack(board, fromX, fromY) {
  const p = board.player;
  const a = Math.atan2(p.y - fromY, p.x - fromX);
  p.x = clamp(p.x + Math.cos(a) * WISP.touchKnockback * 0.12, ARENA.x + PLAYER.radius, ARENA.x + ARENA.width - PLAYER.radius);
  p.y = clamp(p.y + Math.sin(a) * WISP.touchKnockback * 0.12, ARENA.y + PLAYER.radius, ARENA.y + ARENA.height - PLAYER.radius);
  p.invulnerable = PLAYER.invulnerableTime;
  board.shake = 0.55;
}

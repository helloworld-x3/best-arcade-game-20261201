// Canvas drawing: the arena, the entities, the HUD and the screens.
// Nothing here changes the rules; it only shows the board main.js hands
// it, so a screenshot and a live frame draw from the same code.
import { ARENA, CELL, CELL_COLORS, PALETTE, PLAYER, SURGE, VIEW, WISP } from './config.js';
import { mulberry32 } from './random.js';

// The circuit traces etched into the arena floor: fixed at load, so the
// board looks the same every frame and every screenshot.
const TRACES = (() => {
  const rng = mulberry32(20261201);
  const lines = [];
  for (let i = 0; i < 26; i += 1) {
    const x = ARENA.x + 40 + rng() * (ARENA.width - 80);
    const y = ARENA.y + 40 + rng() * (ARENA.height - 80);
    const horizontal = rng() < 0.5;
    const len = 60 + rng() * 180;
    lines.push({ x, y, horizontal, len });
  }
  const dots = [];
  for (let i = 0; i < 60; i += 1) {
    dots.push({
      x: ARENA.x + 20 + rng() * (ARENA.width - 40),
      y: ARENA.y + 20 + rng() * (ARENA.height - 40),
      r: 1 + rng() * 2,
    });
  }
  return { lines, dots };
})();

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.bgTop);
  g.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawArena(ctx, time) {
  // Bezel: a cabinet frame around the playfield.
  ctx.fillStyle = PALETTE.bezel;
  roundedRect(ctx, ARENA.x - 14, ARENA.y - 14, ARENA.width + 28, ARENA.height + 28, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.bezelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Rivets on the bezel corners.
  ctx.fillStyle = '#3d467a';
  for (const [rx, ry] of [
    [ARENA.x - 7, ARENA.y - 7],
    [ARENA.x + ARENA.width + 7, ARENA.y - 7],
    [ARENA.x - 7, ARENA.y + ARENA.height + 7],
    [ARENA.x + ARENA.width + 7, ARENA.y + ARENA.height + 7],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Playfield floor.
  const floor = ctx.createRadialGradient(
    ARENA.x + ARENA.width / 2, ARENA.y + ARENA.height / 2, 80,
    ARENA.x + ARENA.width / 2, ARENA.y + ARENA.height / 2, 760,
  );
  floor.addColorStop(0, '#1a2150');
  floor.addColorStop(1, '#0d1233');
  ctx.fillStyle = floor;
  roundedRect(ctx, ARENA.x, ARENA.y, ARENA.width, ARENA.height, 12);
  ctx.fill();
  ctx.save();
  roundedRect(ctx, ARENA.x, ARENA.y, ARENA.width, ARENA.height, 12);
  ctx.clip();

  // Faint grid and circuit traces.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (let x = ARENA.x + 51; x < ARENA.x + ARENA.width; x += 51) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.height); ctx.stroke();
  }
  for (let y = ARENA.y + 51; y < ARENA.y + ARENA.height; y += 51) {
    ctx.beginPath(); ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.width, y); ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.trace;
  ctx.lineWidth = 2;
  for (const t of TRACES.lines) {
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    if (t.horizontal) ctx.lineTo(t.x + t.len, t.y);
    else ctx.lineTo(t.x, t.y + t.len);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(t.horizontal ? t.x + t.len : t.x, t.horizontal ? t.y : t.y + t.len, 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(140, 160, 230, 0.12)';
  for (const d of TRACES.dots) {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // A slow sweep of light across the floor, so the board never looks flat.
  const sweep = ((time * 24) % (ARENA.width + 400)) - 200;
  const sg = ctx.createLinearGradient(ARENA.x + sweep - 90, 0, ARENA.x + sweep + 90, 0);
  sg.addColorStop(0, 'rgba(120, 150, 255, 0)');
  sg.addColorStop(0.5, 'rgba(120, 150, 255, 0.05)');
  sg.addColorStop(1, 'rgba(120, 150, 255, 0)');
  ctx.fillStyle = sg;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.width, ARENA.height);
  ctx.restore();
}

function drawCell(ctx, cell, time) {
  const bob = Math.sin(time * 2.4 + cell.phase) * CELL.bobAmp;
  const pulse = 1 + Math.sin(time * 3.2 + cell.phase) * 0.06;
  const r = CELL.radius * pulse;
  const color = CELL_COLORS[cell.color];
  const glow = ctx.createRadialGradient(cell.x, cell.y + bob, 1, cell.x, cell.y + bob, r * 2.6);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cell.x, cell.y + bob, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Faceted gem: a bright core, a darker rim and a white glint.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cell.x, cell.y + bob, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  ctx.arc(cell.x - r * 0.3, cell.y + bob - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 10, 30, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cell.x, cell.y + bob, r, 0, Math.PI * 2);
  ctx.stroke();
  if (cell.hot) {
    // Hot cells pay triple: a red ring says so from across the room.
    ctx.strokeStyle = PALETTE.danger;
    ctx.lineWidth = 2.5;
    const hr = r + 6 + Math.sin(time * 6) * 2;
    ctx.beginPath();
    ctx.arc(cell.x, cell.y + bob, hr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('×3', cell.x, cell.y + bob - r - 12);
  }
}

function drawSurgeCell(ctx, cell, time) {
  const bob = Math.sin(time * 2.4 + cell.phase) * 3;
  const r = SURGE.radius + Math.sin(time * 5) * 1.5;
  const glow = ctx.createRadialGradient(cell.x, cell.y + bob, 1, cell.x, cell.y + bob, r * 3);
  glow.addColorStop(0, 'rgba(255, 224, 102, 0.9)');
  glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cell.x, cell.y + bob, r * 3, 0, Math.PI * 2);
  ctx.fill();
  // A four-point star: the surge cell is the one prize on the board.
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  const spikes = 4;
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2 + time * 0.6;
    const rr = i % 2 === 0 ? r * 1.5 : r * 0.45;
    const px = cell.x + Math.cos(a) * rr;
    const py = cell.y + bob + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff8d6';
  ctx.beginPath();
  ctx.arc(cell.x, cell.y + bob, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawWisp(ctx, wisp, time) {
  const squish = 1 + Math.sin(time * 5 + wisp.wobblePhase) * 0.08;
  const alpha = wisp.flash > 0 ? 0.55 : 1;
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(wisp.x, wisp.y, 2, wisp.x, wisp.y, WISP.radius * 2.4);
  glow.addColorStop(0, 'rgba(150, 70, 220, 0.55)');
  glow.addColorStop(1, 'rgba(150, 70, 220, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(wisp.x, wisp.y, WISP.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  // A smoky body: three overlapping blobs, darker at the tail.
  ctx.fillStyle = PALETTE.wispBody;
  for (let i = 0; i < 3; i += 1) {
    const off = (i - 1) * 7;
    ctx.beginPath();
    ctx.arc(wisp.x + off * 0.4, wisp.y + off * 0.3, WISP.radius * (0.72 - i * 0.12) * squish, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#c98bf5';
  ctx.beginPath();
  ctx.arc(wisp.x, wisp.y, WISP.radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // Two pale eyes on the front of the wisp.
  ctx.fillStyle = PALETTE.wispEye;
  ctx.beginPath();
  ctx.arc(wisp.x - 5.5, wisp.y - 3, 2.6, 0, Math.PI * 2);
  ctx.arc(wisp.x + 5.5, wisp.y - 3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a0a44';
  ctx.beginPath();
  ctx.arc(wisp.x - 5.5, wisp.y - 3, 1.2, 0, Math.PI * 2);
  ctx.arc(wisp.x + 5.5, wisp.y - 3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx, board, time, overdrive) {
  const p = board.player;
  // Trail: fading amber ghosts of where the runner just was.
  for (let i = p.trail.length - 1; i >= 0; i -= 1) {
    const t = p.trail[i];
    const f = 1 - i / p.trail.length;
    ctx.globalAlpha = f * 0.28;
    ctx.fillStyle = overdrive ? '#ffe066' : PALETTE.playerTrail;
    ctx.beginPath();
    ctx.arc(t.x, t.y, PLAYER.radius * (0.4 + f * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const blink = p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  const glowColor = overdrive ? 'rgba(255, 224, 102, 0.85)' : 'rgba(255, 150, 50, 0.7)';
  const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, PLAYER.radius * 3);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius * 3, 0, Math.PI * 2);
  ctx.fill();

  // The runner: a copper spark with a bright core and a facing tick.
  ctx.fillStyle = PALETTE.playerRing;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.arc(p.x - 3, p.y - 3.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + p.faceX * (PLAYER.radius + 2), p.y + p.faceY * (PLAYER.radius + 2));
  ctx.lineTo(p.x + p.faceX * (PLAYER.radius + 9), p.y + p.faceY * (PLAYER.radius + 9));
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, board) {
  for (const pt of board.particles) {
    const f = 1 - pt.age / pt.life;
    ctx.globalAlpha = f;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * f + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pp of board.popups) {
    const f = 1 - pp.age / pp.life;
    ctx.globalAlpha = Math.min(1, f * 1.6);
    ctx.fillStyle = pp.color;
    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pp.text, pp.x, pp.y - pp.age * 42);
  }
  ctx.globalAlpha = 1;
}

function drawLantern(ctx, x, y, lit, size = 11) {
  // A little paper lantern: the lives counter.
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? '#ffb347' : '#3a3f63';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.72, size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#ff8a1e' : '#2c3160';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.72 * Math.abs(i) * 0.5 + 2, size, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = lit ? '#ffe9b0' : '#2c3160';
  ctx.fillRect(-size * 0.4, -size - 3, size * 0.8, 3);
  ctx.fillRect(-size * 0.4, size, size * 0.8, 3);
  ctx.restore();
}

export function drawHUD(ctx, game) {
  const top = 34;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Lives, top left: lanterns that go dark as they are spent.
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('LIVES', 40, top - 8);
  for (let i = 0; i < 3; i += 1) {
    drawLantern(ctx, 56 + i * 30, top + 16, i < game.lives);
  }

  // Score, top centre: the number the whole game is about.
  if (game.overdriveLeft <= 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText('SCORE', VIEW.width / 2, top - 8);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, top + 32);

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 40, top - 8);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(String(game.wave), VIEW.width - 40, top + 32);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText(`cells ${game.collected}/${game.quota}`, VIEW.width - 40, top + 54);

  // Chain line under the score: the next colour, the multiplier, the
  // quota bar — the whole risk/reward read at a glance.
  const chainY = top + 58;
  const nextColor = CELL_COLORS[game.nextColor];
  ctx.fillStyle = nextColor;
  ctx.beginPath();
  ctx.arc(VIEW.width / 2 - 148, chainY - 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText(`NEXT ${game.nextColor.toUpperCase()}`, VIEW.width / 2 - 136, chainY);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.chain >= 5 ? PALETTE.gold : PALETTE.text;
  ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText(`CHAIN ${game.chain}  ×${game.mult}`, VIEW.width / 2 + 148, chainY);

  // Quota bar.
  const barW = 220;
  const barX = VIEW.width / 2 - barW / 2;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(barX, chainY + 10, barW, 5);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(barX, chainY + 10, barW * Math.min(1, game.collected / game.quota), 5);

  // Overdrive: a gold bar that burns down.
  if (game.overdriveLeft > 0) {
    const ow = 300;
    const ox = VIEW.width / 2 - ow / 2;
    ctx.fillStyle = 'rgba(255, 224, 102, 0.25)';
    ctx.fillRect(ox, 8, ow, 6);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(ox, 8, ow * (game.overdriveLeft / 8), 6);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVERDRIVE — RAM THE WISPS', VIEW.width / 2, 30);
  }
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(8, 10, 26, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawTitle(ctx, game, time) {
  dimScreen(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('VOLTLINE', VIEW.width / 2, 218);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText('Ride the current. Chain the colours. Never touch a wisp.', VIEW.width / 2, 256);
  ctx.font = '14.5px Verdana, sans-serif';
  ctx.fillStyle = '#cfd4ea';
  const story = [
    'You are the last spark on a dead circuit board. Cells rain down in a fixed',
    'order — amber, cyan, magenta — and every cell in order feeds your chain.',
    'Break the order and the chain dies. Hot cells pay triple but hug the wisps.',
    'Grab the gold star and the board is yours for eight seconds: ram them all.',
  ];
  story.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 306 + i * 23));
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('HOW TO RIDE', VIEW.width / 2, 424);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px Verdana, sans-serif';
  const how = [
    'WASD / arrows move  ·  Space or Shift dashes  ·  mouse shows the way',
    'Collect cells in order: amber → cyan → magenta. Every 5 in a row raises the multiplier.',
    'A wisp costs a lantern. Three lanterns, then the line goes dark.',
    'Clear a wave’s quota to raise the stakes — more wisps, faster board, richer cells.',
  ];
  how.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 450 + i * 21));
  const pulse = 0.7 + Math.sin(time * 2.4) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('— Press Enter, or click, to ride —', VIEW.width / 2, 580);
  ctx.globalAlpha = 1;
  if (game.best > 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText(`Best score so far: ${game.best}`, VIEW.width / 2, 614);
  }
}

export function drawPaused(ctx) {
  dimScreen(ctx, 0.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('Paused', VIEW.width / 2, 340);
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillText('The current waits. Press P or Esc to ride on.', VIEW.width / 2, 376);
}

export function drawOver(ctx, game) {
  dimScreen(ctx, 0.62);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('THE LINE WENT DARK', VIEW.width / 2, 236);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(game.deathReason, VIEW.width / 2, 274);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`FINAL SCORE  ${game.score}`, VIEW.width / 2, 340);
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillStyle = '#cfd4ea';
  const lines = [
    `Wave ${game.wave}   ·   Best chain ${game.bestChain}   ·   Cells banked ${game.cellsBanked}   ·   Wisps rammed ${game.wispsRammed}`,
    `Best score: ${Math.max(game.best, game.score)}`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 388 + i * 26));
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Press R to run it back', VIEW.width / 2, 470);
}

export function drawBanner(ctx, text, left) {
  const alpha = Math.min(1, left * 2);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText(text, VIEW.width / 2, 330);
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, board, game, time) {
  ctx.save();
  if (board.shake > 0) {
    const s = board.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx);
  drawArena(ctx, time);
  for (const cell of board.cells) drawCell(ctx, cell, time);
  if (board.surgeCell) drawSurgeCell(ctx, board.surgeCell, time);
  for (const wisp of board.wisps) drawWisp(ctx, wisp, time);
  drawPlayer(ctx, board, time, game.overdriveLeft > 0);
  drawParticles(ctx, board);
  ctx.restore();
  // Vignette: darkens the corners so the eye stays on the board.
  const vg = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85,
  );
  vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vg.addColorStop(1, 'rgba(4, 6, 18, 0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

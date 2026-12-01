# VOLTLINE — Ride the Current

[![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/helloworld-x3/best-arcade-game-20261201/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/helloworld-x3/best-arcade-game-20261201/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original 2D arcade game that runs offline in a desktop browser from
static files — no build step, no network, no libraries. You are the last
spark on a dead circuit board. Cells rain down in a fixed order — amber,
cyan, magenta — and every cell in order feeds your chain. Break the order
and the chain dies. Hot cells pay triple but hug the wisps. Grab the gold
star and the board is yours for eight seconds: ram them all.

## How to play

```sh
node serve.ts          # then open http://localhost:8080
```

- **Move** — WASD / arrow keys · **Dash** — Space or Shift (or click)
- **Collect** — run into cells in order: amber → cyan → magenta → amber…
- **Chain** — every 5 cells in a row raises the multiplier, up to ×8
- **Hot cells** — ringed in red, worth triple, usually next to a wisp
- **Surge star** — gold star: 8 seconds of overdrive, double points, ram the wisps for +150
- **P** / Esc — pause · **R** — run it back after game over

## The loop

One rule, learned in ten seconds: take the next colour. The depth is in
the risk. The chain pays more the longer it runs, so the greedy line —
through the hot cell beside a wisp, across the board for the surge star —
is always the rich one and always the one that can cost a lantern. Three
lanterns, then the line goes dark. Clear a wave's quota and the board
answers: more wisps, a faster board, a bigger clear bonus.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to the output directory and writes
  `dossier.json` with `vendor/makefun-game.ts`.
- `game/index.html` — the page; everything it loads lives under `game/`.
- `game/src/config.js` — all tuning: speeds, scores, wave curve, palette.
- `game/src/random.js` — the seeded random source behind the shot scenes.
- `game/src/entities.js` — the board: runner, cells, wisps, sparks, popups.
- `game/src/waves.js` — the wave director: quotas, wisp timer, surge timer.
- `game/src/render.js` — canvas drawing: arena, entities, HUD, screens.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/audio.js` — procedural Web Audio effects, no audio files.
- `game/src/shots.js` — the deterministic scenes behind `shots.json`.
- `screenshots/` — four real renders of the game (play, overdrive, game
  over, title), taken with the scenes in `shots.json`.

## License

MIT — see `LICENSE`.

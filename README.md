# STARWARD — Survey of the Veyr Expanse

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Biggals12/starward-survey/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Biggals12/starward-survey/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A space exploration game for the [make.fun best space exploration game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200).

Pilot the survey ship **SS Lumen** across the Veyr Expanse. Six original worlds —
Cindral, Veyra, Ostryn, Kethra, Morvain and the ringed giant Durn — plus a
derelict station and a comet wait out there, and every survey is worth points.
Fuel and the ten-minute mission clock are finite, so the route you choose is
the game: scan to reveal what is near, hold E to survey a world in range,
dodge the asteroid belt, and refuel at Port Meridian before the long haul out
to the far worlds. Discoveries change what happens next — surveying Ostryn's
ruins reveals the derelict Hollow Choir, and the far worlds pay the most.

## Play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in desktop Chrome. No network requests,
no build step, keyboard + mouse.

- **W / Up** — thrust · **A D / arrows** — steer · **S** — brake
- **SPACE** — scan ping · **E** (hold) — survey in range
- **R** — refuel at Port Meridian · **Click a world** — set target
- **ENTER** — launch / continue

## Layout

- `game/index.html` — the page; `game/src/` — one file per job:
  `config.js` (tuning + world data), `random.js` (seeded RNG),
  `world.js` (system build), `input.js` (keyboard + mouse),
  `ship.js` (flight + fuel + hull), `scan.js` (scan, survey, log),
  `render.js` (all drawing), `shots.js` (screenshot staging),
  `main.js` (loop, states, self-test).
- `main.ts` — the hand-in: copies `game/` + `screenshots/` and writes
  `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `screenshots/` — four renders of the game's own code (start, transit,
  discovery, full log), staged with `?shot=…&seed=1`.

## Self-test

Open `game/index.html?selftest=1&seed=1` — a scripted mission runs
headlessly (thrust, scan, survey, refuel, clock-out) and prints
`SELFTEST PASS` with a deterministic state hash. Two runs with the same
seed print the same hash.

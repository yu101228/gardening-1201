[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yu101228/gardening-1201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yu101228/gardening-1201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# 🌻 Sunpatch Garden

A complete gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). Grow a garden through four seasons — plant seeds, water them with your watering can, harvest ripe crops, and sell them to earn **300 coins before winter ends**.

## How to play

- **🌱 Plant** — pick a seed (keys `1`–`5` or click a row in the seed inventory), then click an empty garden bed.
- **💧 Water** — press `C` for the watering can and click a bed. Watered crops grow one stage overnight; dry beds stall for two days, then wither.
- **✋ Harvest** — press `H` and click a `READY!` crop. Sell your basket with `S` or the Sell button.
- **☀ End the day** — press `Space`. Rain waters every bed for free.
- **★ Seasons matter** — each crop sells for 50% more in its favourite season, and the calendar strip at the top shows the whole 20-day year.

Five original crops — Sunpetal, Cloudberry, Ember Pepper, Moonmelon and Frost Turnip — grow on different schedules, so you must choose what to plant now and what the season rewards.

## Run it

No build step, no network: open `game/index.html` from any static server, e.g.

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

or serve `game/` with any static file server and open it in desktop Chrome. Keyboard and mouse both work. Sound effects and a gentle music loop are synthesized with the Web Audio API (`M` or the button mutes).

## Layout

- `game/` — the game itself: `index.html` plus `src/` modules (`crops.js`, `state.js`, `render.js`, `input.js`, `audio.js`, `shots.js`, `main.js`).
- `screenshots/` — screenshots of the game running in a browser.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` (run `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

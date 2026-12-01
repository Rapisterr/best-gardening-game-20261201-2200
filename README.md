[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Rapisterr/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Rapisterr/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sprout & Season — a garden of four seasons

A complete gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). It runs in a desktop browser from static files with no network request, played with keyboard and mouse.

Plant seeds, water them through four seasons, and harvest a fortune before the year ends.

## How to play

Serve the game locally and open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- **1–4 pick a tool** — Plant, Water, Harvest, Clear — then click a bed to use it.
- **Buy seeds** in the seed shop (click a row to pick it, Buy to stock up).
- **Watered crops grow one stage each night.** Ripe crops glow gold — harvest them.
- **Rain waters every bed for free.** Winter growth runs at half speed.
- **Crops pay DOUBLE in their season** — check the calendar and plant ahead.
- **Weeds sprout overnight** on empty plots; clear them to plant again.
- **End the day** when you are done. Reach **500 coins by Day 20** to win.

## The garden

- 4 beds, 24 plots, 6 crops — lettuce, carrot, strawberry, tomato, corn, pumpkin — each with its own grow time, price and season.
- A watering can (8 water, refill free at the pond), a seed shop, a harvest basket and a 20-day season calendar with all four seasons.
- Synthesised sound effects (Web Audio, no audio files) and a title screen, help panel and season-end summary.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code, staged deterministically with `?shot=cover|mid|harvest|finale&seed=7`.

## Entry

`main.ts` (Node 22) hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).

## License

MIT — see [LICENSE](LICENSE).

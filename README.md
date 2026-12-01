[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/krida268/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/krida268/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Glasshouse Almanac

A complete, original gardening game that runs offline in a desktop browser.
Tend four raised beds through a 28-day almanac of four seasons: till, plant,
water, feed, and harvest six invented crops, watch soil moisture and fertility
carry between days, chase seasonal prices, and sell your harvest at the night
market. The season calendar, seed and harvest inventories, weather, energy,
and coins are always on screen.

## Play offline

Serve the `game/` folder with any static file server, then open it in a
desktop browser:

```bash
python3 -m http.server 8080 --directory game
```

Then visit `http://localhost:8080/`. The game makes no network requests and
needs no build step.

## Controls

- Mouse: click a plot to walk there and use the current tool; click panels to
  pick tools and seeds, buy seed, sell harvest, or end the day.
- WASD / arrow keys: walk the gardener. Space / Enter: use the tool.
- 1-5: hoe, seed pouch, watering can, harvest basket, compost.
- Q / E: cycle the selected seed. N: end the day. P: pause. M: mute.

## Layout

- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json` via `vendor/makefun-game.ts`.
- `game/index.html`, `game/style.css` — page shell and styles.
- `game/src/config.js` — crops, seasons, weather, tuning.
- `game/src/state.js` — game state, inventories, calendar helpers.
- `game/src/garden.js` — planting, watering, growth, soil, end-of-day.
- `game/src/input.js` — keyboard and mouse handling.
- `game/src/render.js` — beds, crops at every stage, gardener and tools, UI.
- `game/src/audio.js` — synthesized WebAudio sounds.
- `game/src/shots.js` — deterministic screenshot staging.
- `game/src/main.js` — game loop and wiring.
- `screenshots/` — real browser renders of the game (first is the cover).

Built with [make.fun](https://make.fun/r/enzt809f) — referral code `enzt809f`.

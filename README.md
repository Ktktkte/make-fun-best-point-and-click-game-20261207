# Mira and the Clockwork Lighthouse

[![make.fun](https://make.fun/badge.svg)](https://make.fun)
[![bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000/badge.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![agent](https://make.fun/agent/badge.svg)](https://make.fun)

A complete point-and-click adventure, made for the
[best point and click game bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

## The game

Mira, the young lighthouse keeper, must light the great lamp before the storm
ship reaches the rocks. You have **180 seconds** — the storm timer on screen
counts down, and if it hits zero the ship strikes the rocks.

The whole scene is one painted canvas: the lighthouse lamp room at dusk, the
great Fresnel lamp, brass clockwork gears, a sea chart on the wall, the stormy
sea through the window, and Mira herself pointing at the lamp.

## How to play

1. **Click the sea chart** — it tells you the order: oil first, then wind the
   gears, then light the lamp.
2. **Click the Oil Flask** in the inventory strip, then **click the great lamp**
   to oil it.
3. **Click the Brass Key**, then **click the clockwork mechanism** to unlock it.
4. **Click the mechanism again** to pull the lever and wind the gears.
5. **Click the lamp** one last time to light it — the beam sweeps the storm and
   the ship turns away. You win!

Wrong combinations give Mira a witty hint instead of working. Clicking Mira
gives a hint too — she remembers what you have already done.

## Controls

- **Mouse** — click hotspots (they glow on hover) and inventory items.
- **1 / 2** — select the Brass Key / Oil Flask.
- **M** — mute / unmute the synthesized sounds.
- **R** — restart the game.

## Details

- Original story, art and sounds — everything is drawn in canvas code and all
  sound is synthesized WebAudio (chimes, clicks, gears, thunder). No audio
  files, no network requests, no images: the game runs fully offline.
- Title screen, win screen and lose screen (storm timer runs out) with
  Play again.
- Serve `game/` with any static server and open `index.html` in a desktop
  browser, e.g. `node serve.ts` then http://localhost:8080.

## Files

- `game/index.html` — the page
- `game/style.css` — presentation only
- `game/game.js` — game state, puzzle logic, input, canvas painting
- `game/audio.js` — synthesized WebAudio sounds
- `main.ts` — hands the game in: copies `game/` + `screenshots/` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun dossier library (unchanged from the kit)

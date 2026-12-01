# Ashwood Vale — a survival game

[![Ashwood Vale](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/chiidaichii1-boop/ashwood-vale/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/chiidaichii1-boop/ashwood-vale/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

https://make.fun/bounty/best-survival-game-20261130-2200

A complete, original 2D survival game that plays offline in a desktop browser
from its own static files — no network requests, no libraries, just canvas and
vanilla JavaScript.

You wake in Ashwood Vale, a misty ash forest with a still pond, drifting
leaves, and something moving in the treeline. Survive **3 days**.

## How it plays

- **Gather by day** — click a tree, rock, berry bush or fiber grass (or press
  Space) to swing your axe. Wood, stone, berries and fiber go into your pack.
- **Craft to answer the night** — `1` campfire (5 wood + 3 stone, light and
  warmth, wolves keep away), `2` torch (2 wood + 1 fiber, carry light with
  you), `3` log wall (8 wood, blocks wolves). `C` opens the recipe panel.
- **Stay alive** — health, hunger and warmth gauges drain through the day;
  hunger falls fastest, warmth falls at night unless you stand by a fire.
  Eat berries with `Q` (raw wolf meat fills you at a cost).
- **The threat** — at dusk, shadow wolves slip out of the trees, circle you,
  and lunge. Your axe kills them (a pelt and meat each); at dawn the
  survivors melt back into the forest. Survive the third night to win.

Day and night run on a 150-second cycle with a sun/moon dial in the HUD;
dawn and dusk ease the light in and out, and firelight punches holes in the
darkness. Weather drifts through as falling leaves and ash.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Click / Space | Swing axe (gather or fight) |
| 1 / 2 / 3 | Craft campfire / torch / log wall |
| Q | Eat berry (or meat when out of berries) |
| C | Toggle the crafting panel |
| P | Pause · M mute · R restart after the end |

## Play it

Serve `game/` with any static server and open `index.html`, e.g.:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 — click to begin.

## Layout

- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html` — the page; everything the game loads lives under `game/`.
- `game/src/config.js` — tuning constants and recipes.
- `game/src/random.js` — the seeded generator that grows the vale.
- `game/src/world.js` — world generation and gatherable nodes.
- `game/src/player.js` — movement, the axe swing, health/hunger/warmth.
- `game/src/wolves.js` — the night threat: stalking, lunging, biting.
- `game/src/crafting.js` — inventory, recipes and structures.
- `game/src/render.js` — all drawing: world, creatures, firelight, HUD.
- `game/src/audio.js` — synthesized WebAudio effects, no audio files.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/main.js` — the loop, the day-night clock, win/lose, screenshots.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — four real renders of the game: morning gathering, night
  wolves at the campfire, the built camp with the crafting panel, dawn of day 3.

Screenshots 1–4 were staged with `?shot=1..4`, which fast-forwards the same
game to a moment worth showing and holds the clock still — the render path is
identical to live play.

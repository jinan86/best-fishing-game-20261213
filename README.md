# Duskline — One More Cast

![competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jinan86/best-fishing-game-20261213/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jinan86/best-fishing-game-20261213/reward.svg)

Entry for [Make the best fishing game](https://make.fun/c/best-fishing-game-20261213-1200) on make.fun.

A complete fishing day in Duskline Bay, drawn entirely in code on a
1280×720 canvas: gradient dawn-to-dusk sky, layered hills and pine shore,
sparkling water with ambient fish, a wooden dock, a lantern rowboat, and
ten original species — from the humble Puddle Minnow to the legendary
Aurora Leviathan that only stirs in the Deep Mouth at dusk.

## How to play

- **1–3 / click tabs** — choose a spot: Shallow Dock, Reef Cove (snaggy
  rocks, colourful fish), or the Deep Mouth (legends live there).
- **Hold click / Space** — charge the cast; release in the green zone.
- **Watch the bobber** — when "!" pops, click instantly to hook.
- **Hold to reel** — ride the tension meter. Fish run, tire and leap
  clear of the water; stay in the red too long and the line snaps.
- **Catch log & tackle shop** (right sidebar) — every fish is counted and
  priced into the day's worth. Spend coins between casts on bait, rod,
  reel and line upgrades that really change casting range, tension
  stability, break grace and rare-fish odds.
- **Beat the day goal** before 20:30. The sky runs dawn → noon → golden
  hour → dusk, night species wake up after dark, and each next day sets
  a bigger goal. **H** help, **P** pause, **R** restart day, **M** mute.

Sound is generated live with WebAudio (casts, splashes, reel clicks,
catch jingles) — no audio files, no network, no build step.

## Run it

Serve `game/` with any static HTTP server and open `index.html`:

```sh
python3 -m http.server -d game 8080
```

`main.ts` (Node, standard library only) packages the entry: it copies
`game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and
writes `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`.

## Layout

- `game/src/species.js` — the ten species, rarity and pricing
- `game/src/spots.js` — the three fishing spots
- `game/src/tackle-shop.js` — upgrade tracks and derived stats
- `game/src/cast-and-reel.js` — cast power and the tension model
- `game/src/fish-ai.js` — ambient school and hooked-fish fight moods
- `game/src/day-clock.js` — day cycle and sky palettes
- `game/src/catch-log.js` — the day's ledger
- `game/src/render-water.js` / `render-angler.js` / `hud.js` — drawing
- `game/src/sound.js` — generated WebAudio effects
- `game/src/main.js` — state machine, input, particles, demo scenes

MIT licensed — see `LICENSE`.

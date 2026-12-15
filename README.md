# Senja di Dermaga — Spot the Difference 🌅🎡✨⚓

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Sagabolt/spot-the-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Sagabolt/spot-the-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

Four Indonesian scenes that are almost — but not quite — identical twice:
a **sunset pier**, a **night market** with a ferris wheel, a **firefly
forest** with an owl, and a **dawn harbour** with cranes and containers.
Find every difference before the clock runs out.

## Why it's not two static pictures

Every scene is **drawn procedurally on canvas from a seed**: sky, sea,
boats, warung stalls, ferris cabins, fireflies, cranes and clutter are
placed by a seeded RNG per theme, so levels never run out and there are
no image assets to load. Differences are **programmed mutations** of named
objects — something vanishes, changes colour, flips direction, moves,
gets recounted (ferris cabins, tree branches, fish in a bucket), goes
dark, or its sign/container code is retexted — and each find is **labelled
with its mutation type** (Hilang 👻, Ganti warna 🎨, Geser ↔️, …).

## Features

- **4 themes × 12 levels**, 5 → 12 differences (**102 total**), shrinking tap slack
- **4 modes**: 🖼️ Gallery · 📅 Daily (date seed, same scene for everyone) ·
  ⚡ **Blitz** (60s, chained scenes, +2s per find, combo up to ×4) ·
  🪞 **Mirror** (right panel mirrored)
- 🔍 **Magnifier loupe ×2.3** following the pointer, plus pinch/scroll zoom + pan
- 🎟️ **Stamp collection** — finish a level to collect its theme stamp (🌅🎡✨⚓)
- **Streak scoring** 🔥, wrong taps cost **−5s**, limited hints 💡 (−50 pts)
- **1–3 stars** per level, 🏆 best score per mode, progress in `localStorage`
- ⏸️ Pause/resume, ↻ restart, 🔊 sound on/off (muted by default), high-contrast mode
- Animated scenes: rotating ferris wheel, drifting fireflies, swaying crane
  loads, bobbing boats, flickering lamps, blinking owl, wagging cat tail
- Win screen with stars, stamp earned, best score and share-to-clipboard

## Play locally

```sh
node serve.ts        # then open http://localhost:8080
```

Static offline game in `game/` (vanilla JS modules + canvas, zero network
requests). `main.ts` hands the game and screenshots in as the entry dossier.

## Layout

- `game/index.html` — page, HUD, mode buttons, level select
- `game/src/scene.js` — seeded 4-theme scene generator + mutation engine
- `game/src/render.js` — canvas painter for both panels, all themes
- `game/src/main.js` — game loop, modes, loupe, input, scoring, storage
- `game/src/audio.js` — tiny WebAudio synth

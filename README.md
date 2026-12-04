# Galleon Interferometer – The Sunken Quest

> *"Silence is survival. Precision is power."*

A complete 2D stealth-puzzle adventure game built with **HTML5, CSS3, Vanilla JavaScript, and the HTML5 Canvas API** at a responsive 16:9 (`1280 × 720`) viewport.

---

## Overview

A legendary galleon sank beneath the ocean while carrying an experimental wave-control device—the **Galleon Interferometer**. As a young underwater salvager, explore five flooded chambers, route cyan ripples through rotating 45° mirrors and wave-splitters, cancel destructive phase energy, hide from surging cannon ballast, and restore the central core.

## Playable Chambers

1. **Level 1 – The Silent Hold** (*Easy – Tutorial*): 12-step guided introduction to wave-splitters, 45° mirror rotation, opposing phase (`0° / 180°`) cancellation, and stealth cargo cover.
2. **Level 2 – The Twin Channels** (*Medium*): Two-deck engine chamber with climbable ladders, dual splitters, four mirrors, two independent channels, and two cannon ballasts.
3. **Level 3 – The Engine Chamber** (*Medium–Hard*): Three decks, three channels, animated gears, and a **9.0s Engine Pulse** cycle (`0°` / `+180°`) requiring timed splitter sync and Central Engine Stabilizer activation.
4. **Level 4 – The Depth Junction** (*Hard*): Branching wave conduits across broken walkways with strict leak enforcement (`strictNoLeaks`) and seven rotating mirrors feeding three junction chambers.
5. **Level 5 – The Lost Core** (*Very Hard – Finale*): Giant central crystal core, three wave sources, three cannon ballasts, Core Sync timing, and a full chamber restoration ending (*"THE INTERFEROMETER IS RESTORED / THE SUNKEN GALLEON IS AT PEACE"*).

## Controls

| Key / Input | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Move left / right & step off ladders |
| `W` / `S` or `↑` / `↓` | Climb ladders between decks |
| `Q` | Shift nearby Wave-Splitter mode |
| `E` or Left Click | Toggle Switch (`+45°` mirror), Stabilizer, or Exit Hatch |
| `Space` | Crouch & dim brass lantern (hide inside `COVER` alcoves) |
| `R` | Instant level restart |
| `Esc` | Pause / Resume / Close overlay |

## Project Structure

- `index.html` — Game stage, menus, HUD, briefing, victory, and game-over overlays
- `styles/main.css` — Nautical brass & abyss navy responsive 16:9 styling
- `js/config.js` — Palette, dimensions, player, and wave constants
- `js/gameState.js` — Stability tracking, level progression state, and Level 1 tutorial flow
- `js/collision.js` — Deterministic AABB, circle, and platform support helpers
- `js/wavePhysics.js` — Ray-traced wave propagation and phasor interference solver
- `js/interferometer.js` — Splitter modes, 45° mirror toggles, and Engine Pulse timer
- `js/player.js` — Salvager movement, ladder traversal, stealth, and 10 animation states
- `js/hazards.js` — Cannon Ballast surge state machine and underwater particle effects
- `js/levels.js` — Modular configurations for Levels 1–5
- `js/artwork.js` & `js/renderer.js` — Cached offscreen backdrops, gears, machinery, and wave beams
- `js/cinematic.js` — 5-scene (~46s) animated opening story with subtitles & Skip/Replay
- `js/audioManager.js` — Real-time Web Audio API procedural SFX synthesizer
- `js/saveManager.js` — Persistent `localStorage` unlocks, completion, best times, ranks, and settings
- `js/assetLoader.js`, `js/inputManager.js`, `js/uiManager.js`, `js/main.js`
- `assets/` — Standalone SVG artwork (`backgrounds/`, `characters/`, `machinery/`, `effects/`)
- `tests/run_tests.js` — Automated Node QA suite

## Running & Testing

Serve locally with any static HTTP server:

```powershell
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://localhost:8765/index.html`.

Run the automated QA suite:

```powershell
node tests/run_tests.js
```

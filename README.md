# Galleon Interferometer – The Sunken Quest

> **"Silence is survival. Precision is power."**

A complete, single-screen 2D underwater stealth-puzzle adventure game built from scratch with **HTML5 Canvas**, **CSS3**, and **modular Vanilla JavaScript** (`1280×720` logical resolution with crisp HiDPI responsive scaling).

---

## Story

Long ago, a grand brass-hulled galleon vanished beneath the waves while carrying an experimental wave-control engine known as the **Galleon Interferometer**. When its harmonic crystals fractured, runaway ripples tore through the ship's cargo holds and dragged the vessel into the abyss.

Years later, an underwater salvager descends into the wreck to calm five submerged chambers, evade surging Cannon Ballast rails, align 45° mirrors and wave splitters into destructive interference, stabilize the Engine Pulse, and restore the sunken galleon to peace.

---

## Key Features

- **5 Complete Playable Chambers** (Medium → Extreme):
  1. **Chamber 1 – The Silent Hold** (Interactive 12-step tutorial covering movement, splitting, 45° mirrors, stealth cover, and ballast timing)
  2. **Chamber 2 – The Twin Channels** (Dual converging conduits, upper catwalks, obstacle bypass, and twin ballast patrols)
  3. **Chamber 3 – The Engine Chamber** (Multi-deck gear catwalks, periodic 180° **Engine Pulse**, and the **Harmonic Stabilizer**)
  4. **Chamber 4 – The Depth Junction** (`strictNoLeaks` multi-relay cascading routing across 3 splitters & 6 mirrors)
  5. **Chamber 5 – The Lost Core** (Three synchronized core chambers, Core Engine Pulse, **Core Synchronizer**, and final restoration ending)
- **Animated 5-Scene Opening Cinematic** (~46 seconds) with synchronized subtitles, progress bar, Skip, and Replay options.
- **Original Salvager Character** featuring **13 animation states**: `idle`, `walkLeft`, `walkRight`, `turn`, `crouch`, `hide`, `interact`, `operateSwitch`, `shiftSplitter`, `lookAround`, `startled`, `victory`, and `defeat`.
- **Deterministic Wave Interference Physics**: Real ray-routed propagation, exact 45° mirror reflection, phase-shifted splitter modes (`PASS`, `IN-PHASE`, `ANTI-PHASE`), constructive clash alarms, and true phasor cancellation.
- **Tactical Stealth & Hazards**: `CannonBallast` rails cycle through `patrol`, `warning`, `surge`, and `cooldown` states; crouch inside recessed `COVER` alcoves (`Space` / `C`) or climb ladders (`W` / `S`) to evade surges.
- **Persistent Progress & Settings** (`localStorage`): Unlocks chambers 1 → 5, saves best clear times, scores, and ranks (`Gold`, `Silver`, `Bronze`), audio volume/mute, tutorial hints, and screen shake toggles.
- **Procedural Web Audio SFX**: Synthesized underwater footsteps, prism shifts, switch levers, mirror clicks, sonar warnings, ballast surges, stabilizer locks, and fanfare with zero external audio files.

---

## Controls

| Action | Keys / Input |
| :--- | :--- |
| **Walk Left / Right** | `A` / `D` or `←` / `→` |
| **Climb / Descend Ladders** | `W` / `S` or `↑` / `↓` |
| **Crouch / Hide in Cover** | `Space` or `C` |
| **Toggle Switch / Rotate Mirror +45° / Stabilizer / Exit** | `E`, `Enter`, or Mouse Click nearby machine |
| **Shift Nearest Wave-Splitter** | `Q` |
| **Restart Current Chamber** | `R` |
| **Pause / Resume** | `Esc` or `P` |

---

## Project Structure

```text
Galleon-Interferometer---2D-Game/
├── index.html               # Semantic game canvas & menu/HUD overlays
├── css/
│   └── style.css            # Responsive 16:9 nautical steampunk styling
├── js/
│   ├── config.js            # Logical resolution, palette, player & wave constants
│   ├── gameState.js         # Chamber stability, exit unlock & Level 1 tutorial flow
│   ├── saveSystem.js        # LocalStorage persistence, ranks, & settings
│   ├── assetLoader.js       # Preloads 14 standalone SVG assets
│   ├── audio.js             # Procedural Web Audio synthesizer
│   ├── collision.js         # AABB, platform support & solid-obstacle push-out
│   ├── input.js             # Frame-accurate keyboard & scaled pointer input
│   ├── player.js            # Salvager physics, ladder navigation & 13 animations
│   ├── hazards.js           # CannonBallast patrol/warning/surge AI & particles
│   ├── waveSystem.js        # Deterministic ray tracer & phasor solver
│   ├── interferometer.js    # Splitter/switch/+45° mirror & Engine Pulse controller
│   ├── levelManager.js      # Chamber definitions for Levels 1–5
│   ├── artwork.js           # Cached hull backdrops, gears, machinery & Salvager art
│   ├── cinematic.js         # 5-scene (~46s) Canvas opening sequence
│   ├── renderer.js          # High-DPI Canvas frame compositor & wave FX
│   ├── hud.js               # Menu, briefing, telemetry, pause, victory & defeat UI
│   └── main.js              # Application boot, requestAnimationFrame loop & cleanup
├── assets/
│   ├── backgrounds/         # Standalone hull, cargo, engine & core SVGs
│   ├── characters/          # Standalone Salvager SVGs (idle, crouch, interact)
│   ├── machinery/           # Emitter, splitter, mirror, chamber & ballast SVGs
│   ├── effects/             # Wave ripple & bubble particle SVGs
│   └── audio/README.md      # Procedural audio architecture notes
└── tests/
    └── run_tests.js         # Automated Node QA suite across all 5 chambers
```

---

## Running Locally & Running Tests

### Play in Browser

Serve the folder via any static HTTP server (recommended so localStorage & SVG preloading behave identically to production):

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open **http://127.0.0.1:8765/** in a modern Chromium/Firefox/Edge browser.

### Run Automated QA Suite

```bash
node tests/run_tests.js
```

Verifies syntax/loading of all 17 JS modules, all 14 standalone SVG assets, `index.html` asset wiring, puzzles and reachability for Levels 1–5 (including Level 3 Engine Pulse non-blocking movement and Level 4 `strictNoLeaks`), all 13 Salvager animation states, and `SaveSystem` rank/unlock persistence.

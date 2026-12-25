# TRAP QUEST

> **TRUST NO PLATFORM. EXPECT EVERY TRAP.**

An original, retro pixel-art 2D precision trap platformer built with vanilla HTML5, CSS3, JavaScript ES modules, the Canvas API, and a real-time procedural Web Audio synthesizer. Guide **Pip, the Lantern Scout**, through **5 worlds** and **20 hand-crafted surprise-trap stages** on desktop or mobile browsers.

---

## Features

- **Original Pixel-Art Identity**: Procedurally drawn tiles, animated sprites for Pip (`idle`, `blink`, `run`, `jump`, `fall`, `dead`), parallax world backdrops, floating atmospheric motes, glowing portals, relics, and lanterns.
- **5 Distinct Worlds · 20 Playable Stages**:
  1. **Mystery Forest** (`1-1` to `1-4`) — Mossy ruins, hidden spikes, crumbling bridges, falling blocks, and the first sneaky portal.
  2. **Lava Kingdom** (`2-1` to `2-4`) — Bubbling lava pools, obsidian crushers, moving bridges, timed lasers, and pushing walls.
  3. **Frozen Cave** (`3-1` to `3-4`) — Slippery ice physics, dropping icicle crushers, drifting glaciers, and crystal decoys.
  4. **Haunted Castle** (`4-1` to `4-4`) — Shimmering phantom floors, alternating clockwork toggle blocks, decoy doors, and double-shifting exits.
  5. **Cyber Trap City** (`5-1` to `5-4`) — Directional conveyor belts, neon laser grids, high-speed patrol drones, and the **Core Overload** finale.
- **Responsive, Fair Platforming Physics**: Fixed 60 Hz timestep, coyote time, jump buffering, variable jump height, apex hang time, corner correction, ice traction, conveyor momentum, and moving platform riding.
- **Creative Surprise Traps**: Hidden proximity spikes, timed retracting spikes, crumbling floors, falling platforms, moving platforms, ceiling crushers, patrol saws, timed laser beams, fake floors, sliding push walls, alternating toggle blocks, bounce pads, lava/acid hazards, decoy portals, and shifting exit portals.
- **Original Procedural Audio**: Web Audio API synthesizer with 6 original themes (menu + 5 worlds) and responsive SFX (unlocked cleanly after user interaction), plus Master/Music/SFX volume controls and Mute toggle.
- **Full Game Loop & Persistence**: Animated Main Menu, Level Select (world tabs + lock status + relics + best times), Settings, How to Play, Credits, Pause Menu, Game Over (with Checkpoint retry), Stage Clear, and Grand Victory — saved via `localStorage`.
- **Desktop & Mobile Ready**: Full keyboard support, accessible menu keyboard navigation, automatic multi-touch controls on mobile/narrow viewports, `touch-action: none` scroll prevention, and **Reduced Motion** support.

---

## Controls

### Desktop (Keyboard)
| Key | Action |
|-----|--------|
| `A` / `D` or `←` / `→` | Move left / right |
| `W` / `↑` / `Space` | Jump (hold longer for higher jump) |
| `R` | Instant restart stage |
| `Esc` / `P` | Pause / Resume / Close modal |
| `M` | Toggle audio mute |
| `Tab` / `↑` / `↓` / `Enter` | Navigate menus |

### Mobile (Touch)
- On-screen **Left (◀)**, **Right (▶)**, and **Jump (▲)** buttons appear automatically on touch devices and small screens (can also be forced **ON** or **OFF** in **Settings → Touch Controls**).
- Top-right HUD icons provide quick **Restart**, **Mute**, and **Pause**.

---

## Quick Start

TRAP QUEST uses ES modules, so it must be served over HTTP (not opened directly via `file://`).

### Option 1: Included zero-dependency Node server
```bash
npm start
# or: node server.js
```
Then open **http://127.0.0.1:5173/** in your browser.

### Option 2: Python HTTP server
```bash
python -m http.server 5173
```

### Run Automated Checks
```bash
npm run verify
# or: node tests/verify.js
```
Verifies all 20 levels (bounds, row consistency, relic counts, trap-to-tile overlap, gap reachability, goal safety), player physics invariants (jump height & distance), trap triggers, and ES module import integrity.

---

## Project Structure

```text
├── index.html                  # App shell, canvas, HUD, touch buttons, menus & modals
├── package.json                # Scripts (start, verify)
├── server.js                   # Zero-dependency static dev server (Node.js)
├── README.md                   # Documentation & deployment guide
├── assets/
│   └── favicon.svg             # Original pixel-art favicon
├── css/
│   ├── main.css                # Theme tokens, layout, shared pixel button styles
│   ├── menu.css                # Main menu, level select, settings, modals
│   └── controls.css            # HUD, banners, toasts, responsive mobile touch controls
├── docs/
│   └── GAME_DESIGN_DOCUMENT.md # Full original GDD
├── tests/
│   └── verify.js               # Automated level, physics, trap & import verifier
└── src/
    ├── main.js                 # GameApp orchestrator
    ├── config.js               # Physics constants, world palettes, death quips
    ├── core/
    │   ├── engine.js           # Fixed-timestep RAF loop & FPS counter
    │   ├── camera.js           # Smooth follow, lookahead, clamping, screen shake
    │   ├── state.js            # Game state enum
    │   └── events.js           # Lightweight event bus
    ├── physics/
    │   ├── physics.js          # Horizontal/vertical acceleration, ice, conveyors
    │   └── collision.js        # Axis-separated AABB collision & corner correction
    ├── player/
    │   ├── player.js           # Pip state, coyote time, jump buffer, animations
    │   └── deathEffects.js     # Funny particle bursts & pop-up words
    ├── traps/
    │   ├── trapSystem.js       # All 14 trap/hazard/platform behaviors & rendering
    │   └── worldProps.js       # Tiles, checkpoints, relics, signs, fake & shifting portals
    ├── levels/
    │   ├── index.js            # Aggregates all 20 levels
    │   ├── levelLoader.js      # ASCII map parser & entity builder
    │   ├── world1Forest.js     # World 1: Mystery Forest (1-1 to 1-4)
    │   ├── world2Lava.js       # World 2: Lava Kingdom (2-1 to 2-4)
    │   ├── world3Frozen.js     # World 3: Frozen Cave (3-1 to 3-4)
    │   ├── world4Haunted.js    # World 4: Haunted Castle (4-1 to 4-4)
    │   └── world5Cyber.js      # World 5: Cyber Trap City (5-1 to 5-4)
    ├── render/
    │   ├── renderer.js         # Crisp pixelated responsive viewport renderer
    │   ├── pixelArt.js         # Procedural sprite & tile atlas generator
    │   ├── backgrounds.js      # World-specific parallax backdrops & particles
    │   ├── particles.js        # Pooled particles & floating text
    │   └── transitions.js      # Pixel-block wipe transitions
    ├── audio/
    │   ├── audioEngine.js      # Web Audio context, gain routing & unlock
    │   ├── sfx.js              # Procedural sound effects
    │   └── music.js            # Original 6-theme chiptune sequencer
    ├── controls/
    │   ├── input.js            # Unified desktop + touch input state
    │   ├── keyboard.js         # Keyboard bindings
    │   └── touch.js            # Multi-touch pointer controls
    ├── save/
    │   └── storage.js          # LocalStorage save manager
    └── ui/
        ├── uiManager.js        # Screens, HUD, level select, settings & keyboard nav
        └── menuCanvas.js       # Animated main menu diorama
```

---

## Deployment

Because TRAP QUEST is a pure static web app with no build step or backend, you can deploy the repository root directly to any static host:

- **GitHub Pages**: Push to GitHub, open *Settings → Pages*, select your branch and root folder (`/`).
- **Netlify**: Drag and drop the project folder or connect the repository (no build command; publish directory `.`).
- **Vercel / Cloudflare Pages**: Connect the repository with *Other / Static* preset and output directory `.`.

---

## Originality & Licenses

- **Code, Artwork, Levels, Hero & Audio**: 100% original procedural implementation created specifically for **TRAP QUEST**. No copyrighted assets or code are used.
- **Fonts**: Uses `Press Start 2P` and `VT323` via Google Fonts (SIL Open Font License), with crisp local monospace fallbacks if offline.

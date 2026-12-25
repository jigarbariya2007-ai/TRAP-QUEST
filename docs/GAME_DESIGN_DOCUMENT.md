# TRAP QUEST — Game Design Document (GDD)

## 1. High Concept
- **Title**: TRAP QUEST
- **Tagline**: *Trust No Platform. Expect Every Trap.*
- **Genre**: 2D Precision Surprise-Trap Platformer
- **Platform**: Modern desktop and mobile web browsers (HTML5 / Canvas / ES Modules)
- **Visual Style**: Retro dark pixel-art aesthetic — deep navy backgrounds, mossy emerald terrain, glowing lime accents, and distinct high-contrast color themes per world.
- **Tone**: Challenging, mysterious, cheeky, and humorous. Every trap death is snappy, funny, and immediately retryable.

## 2. Core Design Pillars
1. **Surprise + Fairness**: Traps catch players off guard with comedic timing, yet every trap includes a subtle visual cue (glinting hidden spike pixels, cracking crumble lines, crusher tracks, shimmering fake floors, laser warm-up flashes) so mastery always feels earned.
2. **Tight, Forgiving Platforming**: Responsive acceleration, coyote time (`0.11s`), jump buffering (`0.12s`), variable jump height, apex hang time, corner correction, and smaller-than-sprite hurtboxes ensure deaths feel like the player's or trap's fault — never sloppy controls.
3. **Instant Momentum**: Quick death animations (`0.72s`), one-key restart (`R`), generous mid-level checkpoints, and optional Endless KO mode vs. 5-Heart Challenge mode keep frustration low and laughs high.
4. **Cross-Device Playability**: Adaptive virtual pixel viewport (`image-rendering: pixelated`) scales crisply across widescreen monitors, tablets, and portrait/landscape phones with multi-touch controls.

## 3. Player Character: Pip, the Lantern Scout
- **Visuals**: Hooded explorer in a teal/forest tunic, glowing lime scarf, gold lantern buckle, expressive cream eyes that blink when idle and widen on KO.
- **Animations**: `idle` (breathing + periodic blink), `run` (4-frame bouncy stride), `jump`, `fall`, `dead` (spin launch or crusher pancake squash), plus dynamic squash-and-stretch on jump/land/bounce.
- **Movement Metrics** (`TILE_SIZE = 16px`, 60 Hz fixed step):
  - Hitbox: `10 × 14 px`
  - Max horizontal speed: `114 px/s` (`7.1 tiles/s`)
  - Verified flat jump reach: **`5.11 tiles`** (safe design cap: `≤ 4 tiles`)
  - Verified jump height: **`2.66 tiles`** (safe climb cap: `≤ 2 tiles` without bounce pad)
  - Bounce pad velocity: `-348 px/s` (~`5+ tiles` vertical reach)

## 4. Worlds & Progression (5 Worlds · 20 Stages)
| World | Stages | Theme Palette | Signature Mechanics |
|-------|--------|---------------|---------------------|
| 1. Mystery Forest | `1-1` – `1-4` | Deep navy / forest green / lime | Hidden spikes, crumbling bridges, falling blocks, crushers, first decoy & shifting portal |
| 2. Lava Kingdom | `2-1` – `2-4` | Ember charcoal / volcanic crimson / gold | Bubbling lava pits, obsidian crushers, moving bridges, timed lasers, push walls |
| 3. Frozen Cave | `3-1` – `3-4` | Glacier navy / frost blue / cyan | Slippery ice traction, ceiling icicles, glacier platforms, crystal vault finale |
| 4. Haunted Castle | `4-1` – `4-4` | Midnight indigo / stone plum / violet | Shimmering phantom floors, alternating toggle blocks, multiple decoy portals, double-shifting exit |
| 5. Cyber Trap City | `5-1` – `5-4` | Cyber void / neon teal / magenta | Directional conveyor belts, dense laser grids, high-speed patrol drones, Core Overload finale |

Each stage contains **3 optional emerald Relics** to reward exploration and mastery, plus mid-stage **Lantern Checkpoints** on longer levels (`1-2` through `5-4`).

## 5. Trap Catalog
- **Static & Ceiling Spikes** (`^` / `v`): Always visible hazards with forgiving inner hitboxes.
- **Hidden Spikes**: Appear as tiny glinting pixels until the player approaches within trigger radius, then snap upward.
- **Timed Spikes**: Cycle smoothly between retracted, warning flash (gold), and extended.
- **Crumbling Floors**: Shake with warning color on footfall, shatter into particles, and regenerate so players can retry cleanly.
- **Falling Platforms**: Telegraph briefly before plunging downward; respawn automatically.
- **Moving Platforms**: Sine-oscillating bridges that carry the player cleanly across hazards.
- **Collapsing Ceiling Crushers**: Tracked heavy blocks with grumpy eyes that drop when passed under, shake the camera on impact, and reset.
- **Patrol Saws / Drones**: Spinning circular hazards patrolling horizontal or vertical routes.
- **Timed Lasers**: Emitter-capped beams with clear warm-up flashing before firing.
- **Fake Floors**: Identical to solid tiles except for a subtle periodic top shimmer; drop immediately when stepped on.
- **Sliding Push Walls**: Unexpectedly slide into place on proximity to tighten jumps.
- **Toggle Rhythm Blocks**: Alternating phased solid/ghost blocks rewarding timing.
- **Bounce Pads**: Glowing spring pads for dramatic vertical launches.
- **Decoy & Shifting Portals**: Playful red-tinted fake doors and sneaky exit portals that hop away once or twice before settling with a glowing rune pedestal.

## 6. Audio Direction
- **Original Procedural Web Audio Synthesizer** — zero external audio files required, zero licensing risk.
- **Music**: 6 distinct looping chiptune themes (Menu + 5 Worlds) scaled in tempo and waveform from mysterious forest triangle tones to high-energy cyber synth leads.
- **SFX**: Crisp original tones and filtered noise bursts for jump, land, bounce, relic pickup, checkpoint chime, trap warning, crumble, spike pop, slam, portal sneak, comedic death variants (bonk / zap / squish), victory fanfare, and UI clicks.
- Unlocks safely only after the first user interaction.

## 7. UI, Modes & Accessibility
- **Modes**:
  - **Hearts Mode (default)**: 5 HP per attempt; running out opens the Game Over screen with *Retry Checkpoint* or *Restart Stage*.
  - **Endless KO Mode**: Toggleable in Settings for pure speedrun/practice flow with unlimited deaths.
- **Persistence**: `localStorage` stores unlocked levels, last-played stage, best completion times, lowest deaths, collected relics per stage, total deaths, and all user settings.
- **Accessibility**: Full keyboard menu navigation (`Tab`, `ArrowUp/Down`, `Enter`, `Escape`), high-contrast readable typography, ARIA labels, `prefers-reduced-motion` detection + manual toggle (tones down camera shake, lookahead, background motes, and particle counts).

## 8. Future Polish Ideas (Post v1.0)
- Ghost replay runner against personal best time
- Speedrun timer split indicator & medal tiers (Bronze / Silver / Gold / Emerald)
- Optional custom level editor with shareable JSON codes
- Gamepad API controller support

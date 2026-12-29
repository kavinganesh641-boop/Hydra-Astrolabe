# Hydra Astrolabe

A celestial puzzle-strategy game built with **HTML5, CSS3, and Vanilla JavaScript (ES Modules)**. Rotate concentric astrolabe rings to align starlight beams with outer constellation beacons, defend your Astral Shield against orbiting Hydra heads, and wield Celestial Relics across three difficulty modes.

---

## Difficulty Levels

| Difficulty | Rings | Rotation Step | Move Limit | Time Limit | Hydra Heads |
| --- | :---: | :---: | :---: | :---: | :---: |
| **Easy** | 3 | 30° | 25 | 120s | 3 |
| **Medium** | 4 | 15° | 32 | 90s | 5 |
| **Hard** | 5 | 10° | 40 | 60s | 7 |

---

## Controls

- **Mouse / Touch Drag:** Click or touch any concentric ring and drag clockwise/counter-clockwise.
- **Keyboard:**
  - `ArrowUp` / `W` and `ArrowDown` / `S` — Switch active ring
  - `ArrowLeft` / `A` and `ArrowRight` / `D` — Rotate active ring
  - `1`–`5` — Jump directly to Ring 1–5
  - `Space` — Activate **Astral Shield**
  - `Escape` — Close any open modal
- **On-Screen Controls:** Ring selector pills, `↺ -Step°` / `+Step° ↻` buttons, `🛡 Shield Ready`, `💡 Hint`, and Celestial Relics.

---

## Features

- **Starlight Beam Engine:** Rays cast from the central Hydra core pierce through aligned ring notches to illuminate outer target beacons.
- **Hydra Threat & Astral Shield:** Misaligned rings allow orbiting Hydra heads to charge and strike your Astral HP; activate the Astral Shield to block 80% of incoming damage.
- **Celestial Relics:**
  - **Starlight Freeze:** Pauses the countdown timer and Hydra charging for 6 seconds.
  - **Auto-Align:** Snaps one misaligned ring into place without costing a move.
  - **Hydra Sever:** Drains all Hydra head charges to 0% and restores +15% Astral HP.
- **Wave Progression & Milestones:** Coupled rings and auto-locking milestone waves every 3 levels.
- **Daily Challenge Mode:** Date-seeded deterministic puzzle with streak tracking in `localStorage`.
- **Records & Achievements Codex:** Per-difficulty high scores, fastest clears, and 6 unlockable badges.
- **Procedural Web Audio:** Zero-asset synthesizer for SFX and generative cosmic ambient music with mute/volume controls.
- **Accessibility & Mobile Support:** High-Contrast theme, Reduced Motion mode, colorblind-safe `R1`–`R5` ring labels, and responsive touch layout.

---

## Running Locally

Because the game uses ES modules (`<script type="module">`), serve the folder with any static HTTP server:

```powershell
# Using Python
python -m http.server 8080

# Or using Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.

---

## Project Structure

- `index.html` — Main game shell, HUD, controls, and modals
- `css/style.css` — Cosmic theme, responsive breakpoints, and high-contrast overrides
- `js/main.js` — Game loop, state orchestration, and UI bindings
- `js/astrolabeRenderer.js` — High-DPI HTML5 Canvas rendering engine
- `js/controls.js` — Pointer/touch drag and keyboard controls
- `js/difficulty.js` — Easy, Medium, and Hard configurations
- `js/puzzleGenerator.js` — Guaranteed-solvable puzzle generator
- `js/waveSystem.js` — Escalating wave modifiers and milestone waves
- `js/beamEngine.js` — Starlight ray alignment calculations
- `js/hydraManager.js` — Orbiting Hydra head threat and strike logic
- `js/shieldSystem.js` — Astral HP, shield barrier, and strike flash
- `js/powerUps.js` — Celestial Relics manager
- `js/particles.js` — Parallax starfield, nebula glow, and starburst particles
- `js/soundEngine.js` — Procedural Web Audio SFX and ambient music
- `js/tutorial.js` — Interactive How-to-Play guide and smart hint solver
- `js/storage.js` — LocalStorage leaderboard persistence
- `js/achievements.js` — Unlockable badges and Codex evaluation
- `js/dailyChallenge.js` — Date-seeded Daily Challenge and streak tracker
- `js/accessibility.js` — Accessibility preferences and theme toggling
- `ROADMAP.md` — 22-phase development log

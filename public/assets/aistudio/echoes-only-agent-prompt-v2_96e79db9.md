# Echoes Only — Full Agent Build Prompt

Build a fully functional, single-screen interactive web app called **"Echoes Only"** — a dark-facility sonar stealth explorer set in a pitch-black underground lab. Build it as a responsive React web app using an interactive **CSS Grid / SVG tile map** and **client-side state** (do not use raw HTML5 `<canvas>` game loops, and do not set up a backend database).

## 1. Visual Theme & Dashboard Aesthetic
- **Full-viewport dark layout (`#05070A`)** with zero page scrolling on desktop and a high-contrast bioluminescent sonar aesthetic:
  - **Unrevealed tiles:** Pitch black (`#05070A`) so walls, corridors, and enemies remain hidden in total darkness until hit by a sound wave.
  - **Player:** Glowing cyan marker (`#38BDF8`).
  - **Sonar & Sound Ripples:** Expanding animated cyan/white circular rings (CSS/SVG animations) that briefly illuminate walls, cores, exit, and enemies within radius, then fade back to pitch black over `1.8s`.
  - **Revealed Walls / Pillars:** Crisp slate-blue outlines (`#334155` / `#64748B`) that fade smoothly back into darkness after illumination.
  - **Data Cores:** Warm amber diamonds (`#F59E0B`).
  - **Exit Beacon:** Emerald marker (`#10B981`) that stays locked until all Data Cores in the sector are collected, then pulses softly.
  - **Sound-Sensitive "Listeners" (Enemies):** Crimson markers (`#EF4444`) hidden in the dark until hit by a sound wave or when they shriek—flashing amber while investigating and bright crimson while hunting.

## 2. Top HUD Bar
- **Sector Indicator:** `SECTOR 1 / 3`, `SECTOR 2 / 3`, `SECTOR 3 / 3`
- **Data Cores Collected:** Live counter (e.g., `1 / 3`) that unlocks the Exit when full
- **Noise Meter:** Live status bar + mini waveform indicator showing `SILENT` (dim green), `AUDIBLE` (cyan), or `LOUD` (crimson)
- **Lives / Integrity:** `3` shield icons
- **Controls & Toggles:** **Audio** (On/Off), **Audio-First Mode** toggle (extra-dark fade + stronger directional/text sound alerts), and **Pause / Restart** button

## 3. Center Sonar Grid & Controls (Keyboard + On-Screen)
- Support **keyboard controls** (`WASD` / `Arrow Keys` to move, `Shift` hold or toggle to Sneak, `Space` for Sonar Pulse, `E` to Throw Decoy) AND **clickable on-screen controls** (D-pad, Sneak toggle, Sonar button, Decoy button) for desktop and mobile play.
- **4 Core Actions:**
  1. **Normal Move:** Standard step speed; emits a small footstep ripple (`2`-tile radius, sets Noise Meter to `AUDIBLE`).
  2. **Sneak (`Shift`):** Slower step speed; emits **zero** sound ripples (`SILENT`) and never alerts Listeners.
  3. **Sonar Pulse (`Space`, `1.5s` cooldown):** Emits a wide expanding cyan ring (`6`-tile radius, `LOUD`), revealing walls, Data Cores, Exit, and Listeners—**but** alerts any Listener inside that radius.
  4. **Decoy Pebble (`E`, `3` charges per sector):** Throws a pebble `4` tiles in the player's facing direction (or toward a clicked tile), creating a `LOUD` ripple at the landing tile to lure Listeners away.

## 4. Bottom Alert Caption & Control Hint Bar
- Display a live **directional caption feed** for accessibility and muted play (e.g., `[PING: 2 Cores detected]`, `[ALERT: Listener moving North-East]`, `[DECOY: Lure triggered West]`).
- Show a compact control legend beside it: `WASD Move` • `SHIFT Sneak` • `SPACE Sonar` • `E Decoy`.

## 5. Sound-Sensitive Enemy AI ("Listeners")
- Run a client-side tick loop (`~350ms` per step) for Listener movement:
  - **Patrol State:** Slowly patrols preset waypoints in the dark.
  - **Investigate State:** When a footstep, Sonar Pulse, or Decoy ripple reaches a Listener, it flashes amber, logs a directional caption, and moves toward the **last heard sound coordinates** (not the player's live position—so sneaking away silently after pulsing lets you escape).
  - **Hunt State:** If a Listener hears a second sound within `3` tiles while already investigating, it turns bright crimson and moves faster toward the new sound coordinates.
  - **Damage & Collision:** Touching a Listener costs `1` Life, triggers a brief red screen flash + `1.5s` invulnerability, and resets nearby Listeners to Patrol. `0` Lives triggers Game Over.

## 6. 3 Escalating Sectors (Built-In Grid Maps)
- **Sector 1 — Intake Wing (Intro):** `14×10` grid, `2` Cores, `1` Listener, open corridors to learn Pulse → Sneak.
- **Sector 2 — Research Vault:** `16×12` grid, `3` Cores, `2` Listeners, tighter hallways and pillar cover requiring Decoys.
- **Sector 3 — Blackout Core:** `18×12` grid, `3` Cores, `3` Listeners with overlapping patrol routes and a maze-like path to the Exit.

## 7. Synthesized Web Audio Cues
- Generate lightweight procedural `AudioContext` tones (with safe fallback if blocked/muted): soft sonar *ping*, subtle footstep *tap*, metallic decoy *clink*, chime on Core pickup, and a low warning tone when a Listener enters Investigate/Hunt.

## 8. Start Screen & Mission Summary Modals
- **Start Overlay:** Title (**Echoes Only**), 3-item visual legend (Cyan = You, Amber = Data Cores, Crimson = Sound-Sensitive Listeners), quick controls, **Audio-First Mode** toggle, and **"Enter the Dark"** button.
- **Sector Clear / Game Over Modal:** Displays **Time Survived**, **Sonar Pulses Used**, **Decoys Used**, **Times Alerted**, and a **Stealth Rating** (`Ghost` for 0–1 alerts, `Shadow` for 2–4, `Exposed` for 5+), with **Next Sector** and **Play Again** buttons.

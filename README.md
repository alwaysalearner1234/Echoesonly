# Echoes Only

A dark-facility sonar stealth game set in a pitch-black underground lab. Navigate exclusively by sound ripples, collect Data Cores, evade sound-sensitive **Listeners**, and reach the unlocked Exit Beacon across three escalating sectors.

**Live Demo:** [https://echoesonly-henna.vercel.app/](https://echoesonly-henna.vercel.app/)  
**Demo Video:** [Watch on YouTube] (https://youtu.be/wZS932tllNE?si=J96VWd31rdS6yGZn)

## Demo Video

[![Echoes Only Gameplay Demo](docs/demo.gif)](https://youtu.be/a8tgsCYHKFk)

- **[Watch the Demo Video on YouTube](https://youtu.be/wZS932tllNE?si=J96VWd31rdS6yGZn)**
- **[Play the Live App on Vercel](https://echoesonly-henna.vercel.app/)**
- [Local MP4 Demo with stereo sonar audio (`docs/demo.mp4`)](docs/demo.mp4)

## Screenshots

| Title Screen | Sonar Pulse & Listener Alert |
| --- | --- |
| ![Echoes Only Title Screen](docs/screenshots/title-screen.png) | ![Sonar Pulse in Sector 1 Intake Wing](docs/screenshots/sonar-pulse.png) |
| **Decoy Lure & Sneak Mode** | **Audio-First Accessibility Mode** |
| ![Decoy Pebble Lure in Sector 2 Research Vault](docs/screenshots/decoy-lure.png) | ![Audio-First Mode in Sector 3 Blackout Core](docs/screenshots/audio-first.png) |

## Features

- **Pitch-Black Sonar Map:** Built with an interactive CSS Grid and SVG ripple overlay (no HTML5 `<canvas>` game loop or backend database). Walls, pillars, Data Cores, the Exit Beacon, and Listeners stay hidden in darkness until illuminated by a sound wave, then smoothly fade back to black.
- **Four Core Actions:**
  - **Normal Move (`WASD` / Arrow Keys):** Standard step speed; emits a small `2`-tile `AUDIBLE` footstep ripple.
  - **Sneak (`Shift` hold or on-screen toggle):** Slower step speed; emits zero ripples (`SILENT`) and never alerts Listeners.
  - **Sonar Pulse (`Space`, `1.5s` cooldown):** Wide `6`-tile `LOUD` cyan wave that reveals corridors, Data Cores, the Exit, and Listeners—but alerts any Listener inside its radius.
  - **Decoy Pebble (`E` or click a tile, `3` charges per sector):** Throws a pebble up to `4` tiles to trigger a `LOUD` lure ripple away from your position.
- **Sound-Sensitive Listener AI:** Enemies operate on a client-side tick loop with three states:
  - **Patrol:** Slowly walks preset waypoints in the dark.
  - **Investigate:** Turns amber and moves toward the *last heard sound coordinates* (letting you sneak away silently after pulsing).
  - **Hunt:** Escalates to bright crimson and moves faster when hearing a second sound within `3` tiles while already investigating.
- **Three Escalating Sectors:**
  1. **Intake Wing** (`14×10`, `2` Data Cores, `1` Listener)
  2. **Research Vault** (`16×12`, `3` Data Cores, `2` Listeners)
  3. **Blackout Core** (`18×12`, `3` Data Cores, `3` Listeners)
- **Procedural Web Audio:** Lightweight `AudioContext` sound design with horizontal stereo panning for footsteps, wall bumps, resonant sonar pings, metallic decoy clinks, core chimes, exit unlock chords, and directional warning tones.
- **Audio-First Accessibility Mode:** Darker, shorter visual echo decay paired with expanded live directional captions and on-screen compass bearing arcs around the player.
- **Local Progress & Ratings:** Saves unlocked sectors and best Stealth Ratings (`Ghost`, `Shadow`, `Exposed`) in `localStorage`.

## Controls

| Action | Keyboard | On-Screen / Mouse |
| --- | --- | --- |
| Move | `W` `A` `S` `D` or Arrow Keys | D-pad buttons |
| Sneak | Hold `Shift` | Toggle **Sneak** button |
| Sonar Pulse | `Space` | **Sonar** button (or click player tile) |
| Throw Decoy | `E` (facing direction) | **Decoy** button or click any grid tile |
| Pause / Resume | `P` or `Esc` | Pause button in top bar |

## Project Structure

```text
├── docs/
│   ├── demo.mp4                 # 1280×720 H.264 gameplay demo with procedural stereo audio
│   ├── demo.gif                 # Optimized looping README preview GIF
│   └── screenshots/
│       ├── title-screen.png     # Start overlay, visual legend, and sector selector
│       ├── sonar-pulse.png      # Sector 1 active sonar wave revealing walls, Core, and Listener
│       ├── decoy-lure.png       # Sector 2 decoy pebble throw arc while sneaking silently
│       └── audio-first.png      # Sector 3 Audio-First Mode with compass bearing arc
├── index.html                   # App metadata and Google Fonts (Urbanist, JetBrains Mono)
├── src/
│   ├── App.tsx                  # Game state machine, input handlers, ripple propagation, AI tick loop
│   ├── audio.ts                 # Procedural Web Audio synthesizer with stereo panning
│   ├── index.css                # Tailwind theme tokens and GPU-composited sonar animations
│   ├── pathfinding.ts           # BFS pathfinding, decoy raycast, compass bearings, stereo pan math
│   ├── sectors.ts               # Built-in ASCII maps, sector parser, and stealth rating calculator
│   ├── types.ts                 # Shared TypeScript interfaces and types
│   └── components/
│       ├── CaptionBar.tsx       # Live directional accessibility caption feed and control hints
│       ├── ControlDock.tsx      # Responsive D-pad and Sneak / Sonar / Decoy buttons
│       ├── SonarGrid.tsx        # CSS Grid tile map, exposed wall edges, SVG ripple overlay
│       ├── StartModal.tsx       # Title screen, legend, sector picker, Audio-First toggle
│       ├── SummaryModal.tsx     # Pause, Sector Clear, Victory, and Game Over summaries
│       └── TopHud.tsx           # Sector counter, Data Cores, noise waveform, shields, toggles
```

## Local Development

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` — Start the Vite dev server on port `3000`.
- `npm run build` — Build the production bundle into `dist/`.
- `npm run preview` — Preview the production build locally.
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`).

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 8**
- **Tailwind CSS v4**
- **lucide-react**
- **Web Audio API** (zero external audio assets)

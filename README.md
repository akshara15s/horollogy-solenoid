# G1458 – Horology Solenoid

A pastel mechanical pocketwatch puzzle-action game built with pure HTML5 Canvas, vanilla JavaScript, CSS, and synthesized Web Audio (zero external runtime dependencies).

## Game Description

Step inside the open-heart movement of **Caliber G1458**, a hand-crafted pastel pocketwatch. Guide a miniature clockwork automaton along interior brass shelves, trigger electromagnetic plungers in synchronized sequence order, unlock jeweled pin-locks, dodge slipping mainspring coils, and adapt as gravity shifts inside the watch case.

## Game Objectives

- Activate each **magnetic plunger** in the glowing sequence order shown on the HUD and on the dial.
- Slide every **mechanical pin-lock** into its unlocked position without exhausting your **3 jewel hearts**.
- Complete all three pocketwatch calibers to restore Caliber G1458 and unlock the **Grand Horology Victory** screen.

## Features

- **Magnetic Plungers & Pin-Locks**: Interactive solenoid coils (`[1]`–`[4]`) linked to multi-stage mechanical pin-locks with duplicate-scoring protection.
- **Sequence & Rhythm System**: Clear **NEXT** / **NEXT ×2** indicators, up to 4-step sequence previews, limited mistake buffering (`3` mistakes = `-1` heart), and optional **Perfect / Good** beat timing bonuses.
- **4-Direction Gravity Engine**: Gravity shifts 90° clockwise (`Down → Left → Up → Right`) after every **5th valid pulse** in Levels 2 and 3, updating supported platforms and movable counterweights.
- **Mechanical Hazards & Telegraphing**: Slipping mainspring coils, moving gear barriers, counter-rotating arms, and gravity blocks with `!` pre-movement warnings and brief post-hit invulnerability shields (`1.6s`).
- **Web Audio Synthesis & Settings**: Autoplay-compliant synthesized mechanical SFX and optional music-box waltz background audio, with independent **SFX**, **BGM**, master volume, and mute controls.
- **Persistent Progression (`localStorage`)**: Saves unlocked calibers, completed levels, stars, best scores, audio settings, and final victory status cleanly with safe recovery and a confirmed reset option.
- **Responsive Stage & Touch Support**: Maintains a crisp `16:9` high-DPI Canvas across desktop, laptop, tablet, and phone screens, preventing unwanted touch scrolling and offering an optional on-screen **Touch Pad**.

## Levels

1. **Level 1 — The First Tick** *(Easy)*
   - 2 magnetic plungers (`[1]`, `[2]`), 2 pin-locks, and a relaxed 2-step sequence.
   - Steady downward gravity and zero active hazards, accompanied by a skippable guided tutorial.
2. **Level 2 — Gravity in Motion** *(Medium)*
   - 3 magnetic plungers (`[1]`–`[3]`), 3 pin-locks, and 6-action sequences.
   - Gravity rotates 90° clockwise every 5 valid pulses; introduces 2 slipping mainsprings and 3 dynamic obstacles.
3. **Level 3 — The Grand Escapement** *(Challenging)*
   - 4 magnetic plungers (`[1]`–`[4]`), 4 pin-locks, and balanced 8-action sequences featuring repeated nodes.
   - Gravity rotates 90° clockwise every 5 valid pulses alongside 3 slipping mainsprings, twin moving gear barriers, counter-rotating mechanical arms, and a gravity-responsive block.

## Controls

| Action | Keyboard | Mouse / Touch |
| :--- | :--- | :--- |
| Move Character | `A` / `D` or `←` / `→` (`W`/`S`/`↑`/`↓` on side walls / hop) | **Touch Pad** `◀` / `▶` buttons |
| Select Plunger | `Q` / `E` | Hover pointer or tap/walk near plunger |
| Activate Selected Plunger | `Space` or `1`–`4` | Click/tap plunger or **PULSE ⚡** button |
| Toggle Optional Touch Controls | — | **Touch Pad** pill (bottom-left during play) |
| Pause / Resume | `P` or `Esc` | **Pause** HUD button |
| Restart Current Level | `R` | **Restart** HUD / Pause button |
| Mute Audio | `M` | **Sound** HUD / Pause button |

## Running Locally

Because browsers enforce standard origin/storage behavior on HTTP, serve the project folder over any local static HTTP server rather than opening `index.html` directly via `file://`:

```bash
# Using Python 3 (built into most systems)
python -m http.server 8000
```

Then open:

```text
http://localhost:8000/index.html
```

*(Alternatively, `npx serve .` or VS Code's Live Server extension works identically—no build step required.)*

## Publishing

The project consists solely of static assets (`index.html`, `style.css`, and `js/`) and can be deployed directly to any static host.

### GitHub Pages

1. Push the repository to GitHub (`git push -u origin main`).
2. Open your repository's **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select branch `main` and folder `/ (root)`, then click **Save**.
5. Once built, GitHub Pages serves the game at `https://<your-username>.github.io/<repo-name>/`.

### Netlify

1. Log in to Netlify and click **Add new site → Import an existing project** (or drag and drop the project folder onto Netlify Drop for manual upload).
2. Connect your GitHub repository.
3. Leave **Build command** empty and set **Publish directory** to `.` (root).
4. Click **Deploy site**; Netlify will publish `index.html` immediately.

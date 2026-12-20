# Fresco Caliper

**Live Demo:** https://sandhiyatamilarasan.github.io/fresco-caliper/

A 2D Renaissance workshop sorting and stealth strategy game built with vanilla HTML, CSS, and JavaScript on HTML5 Canvas.

## Description

High up on the scaffolding of a Renaissance dome workshop, glazed mosaic tiles roll out from the kiln along a timber conveyor beam. As the apprentice calibrator, you must adjust wet lime-plaster caliper gates so each tile drops into its matching target bin — before the plaster dries and locks, and without making too much noise near the patrolling sentries.

## How to Play

1. **Choose a shift:** Level 1 is available at the start; complete it successfully to unlock Level 2. Your unlocked level is saved for future visits.
2. **Select a Gate:** Click or tap any caliper gate along the beam (or press `1`–`4`).
3. **Match Target Bins:** Adjust the selected gate's width range (`min–max mm`) to match the target range displayed above the bin underneath it.
   - **Correct bin:** `+10` points
   - **Wrong bin:** `-5` points
   - **Missed / Reject bin:** `-2` points
   - **Drying plaster:** Sort each mosaic within 12 seconds; the plaster timer resets after each correct sort and pausing stops the countdown.
4. **Avoid the Sentries:** Sound-sensitive sentries patrol the central walkway, slowing smoothly as they turn. Adjustments alert only guards within hearing range; hurried adjustments and incorrect measurements carry farther. Alerted sentries glow and pulse while they investigate. The Noise Meter warns at **40%**; reaching **60%** alerts all sentries. Noise slowly decays, and the warning clears after it falls below **30%**.
5. **Keep Plaster Wet:** Levels 1 and 2 gates dry over **15 seconds**; press `R` (or tap **Re-wet**) to refresh a locked gate for **3 points** and extra noise. Level 3 cycles through a **9-second wet window** and a **4-second lock**; wait for a dry gate to cycle back rather than re-wetting it.
6. **Complete Level 1:** Survive the **90-second** shift. Completing a bin's 4-tile order rotates that bin to a fresh target range.
7. **Enter the Renaissance Dome Workshop (Level 2):** Both split lanes have active mosaics, remembered caliper settings, and independent **12-second** plaster deadlines. Select Split A or B to calibrate and sort its part into the matching width lane. Complete all **10** parts before the **50-second** shift timer expires.
8. **Reach the exit:** Keep the plaster wet, stay quiet around both sentries, finish all four calibration orders, then click the glowing workshop arch before time expires.
9. **Unlock Level 3:** Winning Level 2 unlocks the Upper Dome briefing. Level 3 sends **12 edge-width parts** through four adjacent, narrower tolerances. The HUD previews the next two widths; each gate cycles through a **9-second wet window** and a **4-second locked interval**. The two faster sentries add more noise when they hear adjustments. Sort every part, keep noise below 100%, and click the exit before the 90-second timer expires.
10. **Unlock Level 4:** Winning Level 3 unlocks the Lantern Crown briefing. Level 4 sends **16 parts** through four exact-width gates (8–11 mm) at a faster pace. The wet/dry cycle, sentry patrols, and exit rules continue from Level 3.
11. **Unlock Level 5:** Winning Level 4 unlocks the final Master's Crown. Level 5 sends **20 parts** through the same four exact-width gates at a faster pace, with a **7-second wet window** and a **5-second locked interval**. Sort every part, keep noise below 100%, and click the exit to win the game.

## Controls

| Action | Keyboard | Mouse / Touch |
| --- | --- | --- |
| Select Gate | `1` – `4` | Click/tap a gate on canvas or Gate pill |
| Select Level 2 Split | — | On-screen **Split A** / **Split B** buttons |
| Adjust Min Width | `↑` / `↓` | On-screen `Min −` / `+` buttons |
| Adjust Max Width | `←` / `→` | On-screen `Max −` / `+` buttons |
| Re-wet Plaster | `R` | On-screen `💧 Re-wet (R)` button |
| Toggle Sound | — | On-screen Sound button |

## Features

- Warm Renaissance fresco palette (terracotta, ochre, lime-plaster white, faded blue) rendered on a responsive 16:9 high-DPI HTML5 Canvas.
- Object-oriented architecture (`Game`, `Tile`, `Caliper`, `Bin`, `Sentry`, `NoiseMeter`) driven by `requestAnimationFrame` with delta time.
- Dynamic bin orders, drying plaster countdowns, proximity-based sentry acoustics, and synthesized Web Audio cues for caliper adjustments, sorting outcomes, and shift success or failure. The Sound button mutes or restores effects and remembers your preference.
- A 12-second per-mosaic plaster deadline with a visible HUD countdown; letting the plaster dry ends the shift.
- A finite Level 2 workshop with a distinct Renaissance dome scene, faster moving parts, four tighter width challenges, a second sentry, and a dedicated completion screen.
- An unlockable Level 3 master scaffold with edge-width mosaic queues, a two-part preview, automatic wet/dry gate cycles, louder sentry responses, and win/lose conditions.
- Persistent high score saved in `localStorage` (with safe fallback).
- Works on desktop laptops and mobile viewports with zero frameworks or build tools.

## Tech Stack

- **HTML5** (`index.html`)
- **CSS3** (`style.css`)
- **Vanilla JavaScript + HTML5 Canvas** (`config.js`, `ui.js`, `renderer.js`, `game.js`)

## Phase 2 Structure

- `config.js` stores level settings and mosaic width configuration.
- `ui.js` owns HUD and overlay DOM bindings.
- `renderer.js` owns the 960 x 540 logical canvas and high-DPI initialization.
- `game.js` owns gameplay state, updates, input, timers, and the animation loop.

## Phase 3 Visuals

- Detailed Renaissance dome shell, ribs, oculus, and workshop lighting.
- Timber scaffold beams, diagonal braces, platforms, and lower workshop textures.
- Animated atmospheric dust motes integrated with the existing canvas loop.

## Phase 4 Platforms

- Central timber walkway with evenly spaced rails and plank divisions.
- Four visually aligned sorting lanes beneath the scaffold walkway.
- Matching lane markings, station labels, and colored sorting surfaces.

## Phase 5 Controls

- Move the apprentice with `A` / `D` or the on-screen arrow buttons.
- Use Left / Right arrows for caliper adjustment and Space to sort.
- Select the exit with `E`, the Exit button, or the glowing canvas exit.

## How to Run Locally

1. Clone or download this repository.
2. Double-click `index.html` to open it directly in any modern web browser (no server or build step required).
   - Or serve locally with Python: `python -m http.server 8000` and open `http://localhost:8000`.

# CLAUDE.md — Copybook

Copybook is a browser drawing notebook for screenless pen tablets (developed and tested on a Gaomon). The full spec is in `docs/PRD.md`. Read it before starting a milestone.

## Current goal

Build the **MVP only**: one full-screen page, a pressure-sensitive black pen, and calibration that maps the tablet surface onto the page. Follow milestones M0–M5 in `docs/PRD.md` §12, one at a time. Do not build notebooks, flipping, sound, shelf, or import yet.

## Stack

- Vite + TypeScript 7 (strict). No UI framework in the MVP.
- Biome for lint and format (not ESLint: typescript-eslint does not support TypeScript 7 yet).
- `perfect-freehand` for strokes, `idb-keyval` for storage, Vitest for tests.
- Target Chromium (Chrome/Edge) on desktop.
- Deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `master`. The site is served from `/<repo-name>/`, so asset paths must stay relative to Vite's `base`.

## Commands

- `npm run dev` — dev server
- `npm run build` — type-check and build
- `npm run test` — Vitest
- `npm run lint` — Biome check (lint + format)
- `npm run format` — Biome, applying fixes

## Key design rules

- **No OS-, vendor- or model-specific code.** Use standard Pointer Events only. Detect what the device delivers (pressure, hover) and fall back when it is missing: constant-width ink without pressure, cursor only on contact without hover. The tablet's aspect ratio is a user setting, not a lookup table.
- **Mapping is the heart of the app.** The tablet driver maps the whole tablet to the whole screen, and the browser only sees screen positions. The app runs full screen, normalises each pointer event to tablet coordinates `(u, v) = (clientX / innerWidth, clientY / innerHeight)`, then maps a calibrated tablet region onto the page. See PRD §3.
- Keep `src/input/mapping.ts` and `src/calibration/calibration.ts` **pure functions with unit tests**. No DOM in them.
- The calibrated region must match the page's **physical** aspect ratio (PRD §3.2), or circles turn into ellipses.
- Listen for pointer events on `window`, use `getCoalescedEvents()`, and `setPointerCapture` on pen down.
- Hide the system cursor; draw a custom cursor at the mapped position on hover.
- Pause drawing and show a prompt whenever the app is not full screen.
- Store strokes in **normalised page coordinates** (0–1) with pressure, never screen pixels.
- Two canvases: committed strokes + live stroke/cursor. The live layer uses `{ desynchronized: true }`. Size canvases by `devicePixelRatio`.
- Black ink on off-white paper only.

## Working style

- Small, focused changes. Finish a milestone, then stop and tell me what to test on the tablet.
- Don't add features, dependencies, or abstractions beyond the current milestone without asking.
- When behaviour depends on the real device (pressure, hover, rotation direction, driver mode), say so and rely on the diagnostics overlay (`D`) rather than guessing.
- Update `docs/PRD.md` when a decision changes during testing.

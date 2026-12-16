# Copybook — Product Requirements Document

Working name: **Copybook**. Owner: Suraj. Status: v0.4, building the MVP.

---

## 1. Summary

Copybook is a web app that feels like a shelf of physical drawing notebooks ("copies"), built for drawing with a **screenless pen tablet** (developed and tested on a Gaomon). Long term: pull a notebook off a shelf, flip pages by the corner with sound and animation, draw on the pages, and paste existing drawings in.

**The MVP is deliberately tiny: one sheet of paper, a pressure-sensitive black pen, and calibration that maps the tablet surface onto the page.** Every later feature depends on drawing feeling right, so that comes first.

Approach: build, try it on the real tablet, fix, repeat. This document sets direction; details are expected to change as we test.

---

## 2. Decisions

| Topic | Decision |
|---|---|
| Device | Any screenless pen tablet: draw on the pad, look at the monitor. No OS-, vendor- or model-specific code; tested on a Gaomon |
| Users | Single user (Suraj). No accounts. All data stored locally in the browser |
| Colour | Black and white only: black ink on off-white paper |
| Writing paper | Ruled lines only, 25–30 lines per page, no margin |
| Library | One bookshelf with several shelf levels |
| Imported drawings | Simplest first: converted to B/W and flattened into the page |
| Tools | Pen only for now (plus undo/clear) |
| MVP | One page + pen + calibration. Nothing else |
| Platform | Desktop browser, Chromium first (Chrome / Edge) |
| Hosting | GitHub Pages, deployed from `master` by GitHub Actions |

---

## 3. The core problem: tablet-to-page mapping

A pen tablet without a screen works in **absolute mode**: the tablet driver maps the whole tablet surface to the whole monitor. The browser only receives **screen positions**. It cannot read raw tablet coordinates and cannot change the driver mapping.

Result seen in an earlier attempt: the page sits in the middle of the screen, so only the middle part of the tablet lands on the page. Most of the pad is wasted, and precision is poor.

### 3.1 Solution: remap in the app

1. The app runs **full screen**, so the browser window covers the whole monitor, and therefore the whole tablet.
2. Each pen event is converted to a **normalised tablet position**:
   `u = clientX / innerWidth`, `v = clientY / innerHeight` (both 0–1). Because the driver maps tablet → screen linearly, `(u, v)` is where the pen is on the tablet.
3. Calibration defines a **tablet region** `R = {u0, v0, u1, v1}`. That region is mapped linearly onto the page:
   `pageX = (u − u0) / (u1 − u0)`, `pageY = (v − v0) / (v1 − v0)` (page coordinates 0–1).
4. The system cursor is hidden (`cursor: none`). The app draws its own cursor at the mapped page position while the pen hovers.
5. Pen positions outside `R` are ignored for drawing (cursor clamps to the page edge).

### 3.2 Keeping shapes true (aspect ratio)

`R` must have the **same physical aspect ratio as the page**, or circles become ellipses.

Physical size of R on the tablet:
`physW = (u1 − u0) × tabletW`, `physH = (v1 − v0) × tabletH`.
Constraint: `physW / physH = pageW / pageH`.

`tabletW / tabletH` (the tablet's active-area aspect) depends on the driver setting:

- Driver in **"proportional / screen ratio"** mode: the driver already crops the tablet to the screen's aspect, so `tabletAspect = screenAspect`. This is the default assumption.
- Driver **stretching** the full pad onto the screen: `tabletAspect` = the pad's real active area (e.g. 10 × 6.25 in = 1.6). The user can enter this in calibration.

The circle test in calibration (section 6.4) catches a wrong assumption immediately.

### 3.3 How much of the tablet is usable

Most pads are wide (around 1.6:1, varies by model). Fraction of the pad that maps to the page:

| Page | Tablet orientation | Pad used (approx.) |
|---|---|---|
| A4 portrait (1 : 1.414) | Landscape | ~44% |
| A4 landscape (1.414 : 1) | Landscape | ~88% |
| A4 portrait | Rotated 90° | ~88% |

So the app supports page orientation choice and a tablet rotation setting.

### 3.4 Tablet rotation

If the user turns the pad 90° **and sets rotation in the tablet driver**, the app needs nothing extra. If rotation is set **in the app** instead, remap before applying R:

- 90° clockwise: `u' = v`, `v' = 1 − u`
- 180°: `u' = 1 − u`, `v' = 1 − v`
- 270°: `u' = 1 − v`, `v' = u`

(Exact direction to be verified on the device; keep it a pure, tested function.)

### 3.5 Fallback: driver mapping

Most tablet drivers can map the tablet to a portion of the screen. That needs no code, but it affects every other app and breaks when the window moves or resizes. Documented as a fallback, not the design.

### 3.6 Requirements and risks

- Driver mapped to **one monitor** only.
- Browser must deliver **hover** `pointermove` events from the pen (buttons = 0) to show the cursor before touching down.
- **Pressure** in the browser depends on OS and driver. For example, on Windows some drivers (Gaomon included) need **Windows Ink** enabled, and Linux support varies by vendor. The diagnostics overlay (section 7) shows what arrives.
- **Capability detection, not device detection.** The app never checks the OS or tablet model. It watches what the pointer events carry and falls back: no pressure (always 0 or 0.5) → constant-width ink; no hover events → cursor shown only while touching.
- Full screen needs a user gesture (`requestFullscreen` from a click). Esc exits full screen; the app must show a "Return to full screen" prompt and pause drawing while not full screen, because the mapping is wrong outside full screen.

---

## 4. MVP scope

### In

- One full-screen page, plain paper.
- Black pen, line width driven by pressure.
- Calibration (tablet region ↔ page), saved.
- Custom cursor on hover.
- Diagnostics overlay.
- Undo / redo, clear page.
- Auto-save of the page and calibration.
- Export page as PNG.

### Out (later phases)

Multiple pages, notebooks, page flip, sounds, shelf/library, image import, eraser, ruled paper, colours, layers, sync.

---

## 5. MVP screens

### 5.1 Start screen

- App name, one button: **Start drawing** (enters full screen; required user gesture).
- If no calibration saved: goes to calibration first, otherwise straight to the page.

### 5.2 Drawing screen

- Dark-grey surround (desk), page centred, as large as the screen allows at the page's aspect ratio.
- Off-white paper (`#FAF8F3` or similar), black ink (`#111`).
- No visible toolbar. A small, low-contrast menu button in a screen corner (outside the page) opens: Calibrate, Clear page, Export PNG, Toggle diagnostics, Page orientation.
- Custom cursor: small ring when hovering, hidden while drawing.

### 5.3 Calibration screen

See section 6.

### 5.4 Not-full-screen state

Overlay: "Drawing is paused — the tablet mapping needs full screen." Button: **Return to full screen**.

---

## 6. Calibration flow

### 6.1 Step 1 — Setup

- Page orientation: portrait / landscape.
- Tablet rotation: 0° / 90° / 180° / 270° (default 0°; "set in driver" means 0° here).
- Tablet aspect: **Same as screen** (default) or **Custom** (enter active-area width × height in mm or inches).

### 6.2 Step 2 — Region

- Default region = largest rectangle with the page's physical aspect, **centred** on the tablet.
- Shown as a tablet-shaped diagram with the region drawn in it.
- Option: **Set by tapping** → "Tap the top-left corner of your drawing area on the tablet", then "Tap the bottom-right corner". The app computes R from the two taps and corrects it to the page aspect (keep top-left, keep width, derive height; if it overflows, shrink both proportionally).

### 6.3 Step 3 — Margin (optional)

- Small inset slider (0–10%) so the pen does not need to reach the very edge of the pad.

### 6.4 Step 4 — Test

- Show the page with faint targets at the four corners and the centre.
- User traces the page border and draws a circle. Ink shows live.
- Buttons: **Looks right** (save), **Adjust** (back to step 2), **Reset to default**.

### 6.5 Storage

Calibration saved to IndexedDB and reloaded on start. Recalibrate from the menu at any time. Strokes are stored in page coordinates, so recalibrating never distorts existing drawings.

---

## 7. Diagnostics overlay

Toggle with `D`. Small panel in a screen corner showing:

- `pointerType` (pen / mouse / touch)
- pressure (0–1), tiltX / tiltY if present
- hover detected yes/no
- event rate (Hz), coalesced events per frame
- raw `(u, v)` and mapped page `(x, y)`
- full-screen state, `innerWidth × innerHeight`, `devicePixelRatio`

Purpose: confirm on the real machine that pressure and hover arrive, and that the mapping is right.

---

## 8. Pen behaviour

- Pressure → width: `width = minWidth + pressure^gamma × (maxWidth − minWidth)`; defaults roughly min 0.6 px, max 4 px at page scale, gamma ~1.0–1.5. Tuned by feel.
- Mouse fallback (no pressure): constant pressure 0.5, so it is usable for development.
- Smoothing via **perfect-freehand** (`getStroke` with `simulatePressure: false` for pen).
- Use `getCoalescedEvents()` so fast strokes keep every sample.
- Ink must appear within one frame (~16 ms) — no visible gap between pen tip and line at normal speed.
- Pen side buttons: none in MVP (to be decided after testing).

---

## 9. Keyboard shortcuts (MVP)

| Key | Action |
|---|---|
| Ctrl/Cmd + Z | Undo |
| Ctrl/Cmd + Shift + Z, Ctrl + Y | Redo |
| D | Toggle diagnostics |
| K | Open calibration |
| E | Export PNG |
| Shift + Delete | Clear page (with confirm) |
| F | Enter full screen |

---

## 10. Data model (MVP)

```ts
type Point = { x: number; y: number; p: number; t: number }; // x,y in page units 0–1, p pressure 0–1, t ms

type Stroke = {
  id: string;
  points: Point[];
  size: { min: number; max: number }; // width settings at time of drawing
  createdAt: number;
};

type Page = {
  id: string;
  orientation: 'portrait' | 'landscape';
  paper: 'plain';          // later: 'drawing' | 'ruled'
  strokes: Stroke[];
  updatedAt: number;
};

type Calibration = {
  region: { u0: number; v0: number; u1: number; v1: number };
  rotation: 0 | 90 | 180 | 270;
  tabletAspect: number | 'screen';
  margin: number;           // 0–0.1
  screen: { w: number; h: number }; // screen size when calibrated; warn if it changes
  updatedAt: number;
};
```

- Page coordinates are **normalised** to page width (x 0–1) and page height (y 0–1). Stroke widths are stored relative to page width so export at any resolution looks the same.
- Undo stack = stroke list + redo stack (no bitmap snapshots needed).

---

## 11. Architecture (MVP)

### 11.1 Stack

- **Vite + TypeScript 7** (strict), no UI framework for the MVP (React can arrive with the library screens).
- **perfect-freehand** for stroke outlines.
- **idb-keyval** (or a thin IndexedDB wrapper) for storage.
- **Vitest** for unit tests of pure logic (mapping, calibration maths, width curve).
- **Biome** for lint and format. (ESLint's TypeScript support, typescript-eslint, does not support TypeScript 7 yet.)
- **GitHub Actions**: lint, test and build on every push and pull request; deploy to GitHub Pages from `master`.

### 11.2 Rendering

- Two canvases stacked over the page area:
  - **Committed layer**: all finished strokes; redrawn only on undo/redo/clear/resize.
  - **Live layer**: the stroke in progress + cursor; cleared each frame.
- Live canvas created with `getContext('2d', { desynchronized: true })` where supported, for lower latency.
- Canvas backing size = CSS size × `devicePixelRatio`.
- On `pointerup` the live stroke is drawn onto the committed layer.

### 11.3 Input pipeline

```
PointerEvent (window, full screen)
  → coalesced samples
  → normalise to (u, v)               [mapping.ts, pure]
  → apply rotation                    [mapping.ts, pure]
  → apply region R + margin → (x, y)  [mapping.ts, pure]
  → inside page?  → stroke builder → live render
  → hover?        → cursor render
```

Listen on `window` (not the canvas), since the pen can be anywhere on screen while still inside R's mapping. Call `setPointerCapture` on pen down.

### 11.4 Suggested structure

```
copybook/
  CLAUDE.md
  docs/PRD.md
  index.html
  package.json
  vite.config.ts
  src/
    main.ts                 # boot, routing between start / calibrate / draw
    state.ts                # app state + simple event emitter
    input/
      mapping.ts            # pure: normalise, rotate, region → page
      pointer.ts            # pointer listeners, coalesced events, hover
      capabilities.ts       # pure: detect pressure / hover support from events
      eventRate.ts          # event rate for diagnostics
    calibration/
      calibration.ts        # pure: default region, two-tap → region, aspect fit
      calibrationView.ts    # calibration UI
    render/
      layout.ts             # page rect on screen for orientation + screen size
      strokes.ts            # perfect-freehand → Path2D, width curve
      canvasLayers.ts       # committed + live canvases, DPR handling
      cursor.ts
    storage/
      db.ts                 # load/save page + calibration
    ui/
      startView.ts
      menu.ts
      diagnostics.ts
      fullscreen.ts         # enter full screen + pause overlay
    export/
      png.ts                # render page at fixed resolution, download
  tests/
    mapping.test.ts
    capabilities.test.ts
    eventRate.test.ts
    calibration.test.ts
    strokes.test.ts
```

---

## 12. Build milestones

Each milestone ends with a test **on a real tablet** (the Gaomon used for development).

| # | Milestone | Done when |
|---|---|---|
| M0 | Scaffold | Vite + TS app runs; lint and tests run; CI deploys to GitHub Pages |
| M1 | Diagnostics + raw ink | Full screen; pen draws directly at screen position (no remap); diagnostics shows pressure and hover |
| M2 | Page + mapping | Page centred; default region maps whole usable tablet area onto the page; custom cursor |
| M3 | Calibration UI | Setup, two-tap region, margin, test step; saved and reloaded |
| M4 | Pen quality | perfect-freehand smoothing, pressure curve tuned, low-latency layers |
| M5 | Undo / clear / save / export | Shortcuts work; refresh keeps drawing and calibration; PNG export |

### Acceptance criteria (MVP)

| Check | Pass when |
|---|---|
| Coverage | The calibrated region reaches every edge of the page |
| Accuracy | Tapping the region's corners lands within 2 px of the page corners |
| Shape | A circle drawn on the tablet is a circle on the page |
| Pressure | Light and hard strokes give clearly different widths |
| Latency | No visible gap between pen and ink at normal drawing speed |
| Persistence | Drawing and calibration survive a reload |
| Full-screen guard | Leaving full screen pauses drawing and shows the prompt |

---

## 13. Roadmap after MVP

| Phase | Adds |
|---|---|
| 1. MVP | One page, pen, calibration |
| 2. Notebook | Multiple pages, two-page spread, page flip with curl, flip/cover sounds, paper types (drawing, plain, ruled 25–30 lines) |
| 3. Library | One bookshelf with several levels, notebook spines, create notebook, open/close animation |
| 4. Import | Paste/drop existing drawings onto a page (B/W, flattened); bulk import one image per page |
| 5. Polish | Drawing sounds, eraser, page tear, page overview, export notebook as PDF |

---

## 14. Later phases in more detail

### 14.1 Notebook (phase 2)

- Notebook = cover + ordered pages. Opens closed (cover), then two-page spread on landscape screens.
- **Flip:** drag a page corner; the page curls, follows the pen, and settles with momentum. Arrow keys flip too.
- **Drawing vs flipping conflict:** pen draws everywhere except a small corner hot-zone (~6% of page width) that flips. A "read mode" disables ink.
- **Paper types:**
  - Drawing: off-white, subtle paper texture, blank.
  - Plain: smooth white, blank.
  - Ruled: 25–30 evenly spaced horizontal lines, no margin. Lines are a background, never part of the ink.
- **Sounds:** page turn (several randomised samples, varied by speed), riffle when flipping fast, cover open/close. Global mute.
- Pages lazy-loaded; thumbnails cached.

```ts
type Notebook = {
  id: string;
  title: string;
  type: 'drawing' | 'plain' | 'ruled';
  cover: { color: string; pattern?: string };
  orientation: 'portrait' | 'landscape';
  pageIds: string[];
  shelf: { level: number; index: number };
  createdAt: number;
  updatedAt: number;
};
```

### 14.2 Library (phase 3)

- One bookshelf, several levels, drawn as a flat 2.5D illustration (no 3D camera).
- Notebooks shown as vertical spines: title, type icon, cover colour; thickness reflects page count.
- Hover: spine slides out slightly, soft wood sound. Click: notebook slides out, turns to face you, opens.
- An empty slot at the end of a level: **+ New copy** → pick type, cover, title, page count.
- Later: drag spines to reorder or move between levels.

### 14.3 Import (phase 4)

- Drop, paste, or pick an image (PNG, JPG, WebP).
- Converted to black and white (greyscale + threshold, adjustable), white made transparent so the paper shows through, so it looks drawn on the page.
- Position/scale on the page, then **flattened** into the page as a raster layer under the ink. Not editable afterwards (for now).
- Bulk import: select many files → new notebook, one image per page, in file-name order.

### 14.4 Polish (phase 5)

- Pencil-scratch sound driven by stroke speed and pressure (Web Audio).
- Eraser (stroke-level first).
- Page tear-out animation and sound.
- Page overview (fan of thumbnails).
- Export notebook as PDF.

---

## 15. Non-functional requirements

| Area | Target |
|---|---|
| Ink latency | Within one frame (~16 ms) of the pointer event |
| Frame rate | 60 fps while drawing (and later, flipping) |
| Offline | Fully usable offline (PWA in a later phase) |
| Storage | All local (IndexedDB); export/backup available |
| Browser | Chromium first; Firefox nice-to-have; Safari not targeted |

---

## 16. Open questions (resolve while building)

1. Does pressure and hover arrive in Chromium on the test machine (Ubuntu)? Check with the diagnostics overlay in M1.
2. What is the test pad's active-area aspect? Used to verify the Custom tablet-aspect setting, not hard-coded.
3. Default page orientation: portrait or landscape?
4. Should pen side buttons do anything (e.g. undo)?
5. Does the driver run in proportional or stretched mode?

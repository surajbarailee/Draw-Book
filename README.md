# Draw-Book

A browser drawing notebook for screenless pen tablets. Working name: **Copybook**.

The long-term goal is a shelf of notebooks: take one down, flip pages by the corner, draw on them, and paste in existing drawings. The first milestone is much smaller: **one page you can draw on properly**.

## Status

Early development. Building the MVP:

- One full-screen sheet of paper
- Black ink with pressure-sensitive line width
- Calibration that maps a region of the tablet onto the page

Notebooks, page flipping, sound, the bookshelf and image import come later.

## Why calibration

A screenless tablet maps its whole surface to the whole screen, and a web page only sees screen positions. If the page sits in the middle of the screen, only the middle of the tablet lands on it.

Draw-Book runs full screen, converts each pointer position back to a tablet position, and maps a calibrated tablet region onto the page. The region keeps the page's physical aspect ratio, so circles stay circles.

## Compatibility

Built on standard Pointer Events, with no OS- or vendor-specific code. It should work with any screenless pen tablet whose driver reports pen input to the browser.

- **Browser:** Chromium-based (Chrome, Edge). Firefox is a nice-to-have.
- **Pressure and hover** depend on your OS and tablet driver. The app will detect what it receives and fall back to constant-width ink or a touch-only cursor when they are missing, with a diagnostics overlay (`D`) to check what arrives.

## Stack

Vite, TypeScript 7, Canvas 2D, [perfect-freehand](https://github.com/steveruizok/perfect-freehand), IndexedDB. Everything is stored locally in the browser; there are no accounts.

## Development

Requires Node 22+.

```sh
npm install
npm run dev      # dev server
npm test         # unit tests (Vitest)
npm run lint     # lint and format check (Biome)
npm run build    # type-check and production build
```

Every push to `master` is tested, built and deployed to GitHub Pages: <https://surajbarailee.github.io/Draw-Book/>

The full spec is in [`docs/PRD.md`](docs/PRD.md).

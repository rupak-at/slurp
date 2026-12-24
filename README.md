# Slurp

A looping, single-page site for a fictional ramen bar. One 3D noodle writes the logo, carries the copy, hoops the toppings, feeds the chef and comes back round to the top.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

## How it works

- **Layout drives 3D.** Every model and noodle waypoint is pinned to a `data-slot` element. `measure()` in `src/App.jsx` reads those boxes and `src/world/path.js` routes the noodle through them, so responsive CSS is responsive 3D.
- **The loop is exact.** The noodle's path repeats every `scrollHeight - viewport`, the same distance Lenis wraps at. The last screen is a copy of the hero.
- **One clock.** `gsap.ticker` runs Lenis, then the simulation, then the React Three Fiber render. Per-frame state is in `src/store.js`, never in React state.
- **No assets.** All models (`src/world/geo.js`), shaders (`src/world/toon.jsx`) and sounds (`src/sound.js`) are generated in code.

## Checks

With `npm run build && npm run preview` running (needs Chromium at `/usr/bin/chromium`):

```bash
npm run qa         # layout at 7 sizes, resize, reduced motion, no WebGL, all interactions
npm run qa:perf    # frame pacing over the whole loop
```

`three` is pinned to 0.187.0. GSAP is free to use under its [standard licence](https://gsap.com/standard-license); the fonts are SIL OFL.

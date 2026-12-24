# Slurp

An endless, single-page site for a fictional ramen bar. One 3D noodle runs through forty stops and does a different job at each: clothesline, phone cord, rollercoaster, Loch Ness monster, lasso. After stop 40 comes stop 41, in new colours.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
```

## How it works

- **Layout drives 3D.** Every model and noodle waypoint is pinned to a `data-slot` element. `measure()` in `src/App.jsx` reads those boxes and `src/world/path.js` routes the noodle through them, so responsive CSS is responsive 3D.
- **The loop is exact.** The noodle's path repeats every `scrollHeight - viewport`, the same distance Lenis wraps at. The last screen is a copy of the hero.
- **Length is free.** Only the stretch of noodle near the screen is sent to the GPU (`src/world/Noodle.jsx`), and scenes are built when idle and detached when off screen (`src/world/Stops.jsx`).
- **One clock.** `gsap.ticker` runs Lenis, then the simulation, then the React Three Fiber render. Per-frame state is in `src/store.js`, never in React state.
- **No assets.** All models (`src/world/geo.js`, `src/world/kit.js`), shaders (`src/world/toon.jsx`) and sounds (`src/sound.js`) are generated in code. Sound stays off until the visitor turns it on.

## Adding a stop

1. `src/stops.js`: title, line, layout (`split`, `flip`, `wide` or `poster`), aspect ratio and colours, then its place in the order.
2. `src/world/poses.js`: the shape the noodle takes, in a box 10 units wide. An optional `live()` moves it.
3. `src/world/acts.js`: the models around it, in the same coordinates, with a `tick()` for movement.
4. `src/sound.js`: what it says when poked.

## Checks

With `npm run build && npm run preview` running (needs Chromium at `/usr/bin/chromium`):

```bash
npm run qa         # layout at 7 sizes, every stop at 7 sizes, resize, reduced motion, no WebGL, interactions, sound
npm run qa:perf    # frame pacing over the whole loop
node qa/stops.mjs phone   # a picture of every stop, in qa/out
```

`three` is pinned to 0.187.0. GSAP is free to use under its [standard licence](https://gsap.com/standard-license); the fonts are SIL OFL.

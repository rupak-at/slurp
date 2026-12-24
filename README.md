# Slurp

**An endless website about one noodle.** Slurp is a landing page for a ramen bar that doesn't exist. A single 3D noodle runs through the whole page and has a different job at every stop. When you reach the bottom, it carries on.

![The opening screen: a 3D noodle writes the word Slurp above a cat bathing in a bowl of ramen](docs/hero.webp)

## What it is

You scroll, and you follow the noodle. It writes the logo, then becomes a clothesline, a phone cord, a skipping rope, a snake, a rollercoaster, the Loch Ness monster, Christmas lights, the rings of a planet and a lasso. Along the way it also stops at the ordinary parts of a restaurant site: toppings, a menu, the chef, opening hours.

There are **forty stops**. After stop 40 comes stop 41, with no jump and no reload, and every second lap wears different colours.

![Scrolling from the clothesline to the rollercoaster along one unbroken noodle](docs/scroll.gif)

Everything you see and hear is made in code. There are no 3D model files, no images and no audio files; the only downloads besides the code are two fonts.

![Nine of the forty stops](docs/stops.webp)

## Things to try

| Do this | And this happens |
| --- | --- |
| Pull the noodle | It stretches, wobbles and springs back. Pull too far and it escapes. |
| Run the cursor along it | It plays like a harp, low notes on the left and high on the right. |
| Stroke a cat | It purrs. |
| Click the chef | It takes a bite. |
| Hold **Hold to slurp** | The headline grows for as long as you do. |
| Click any scene | All 34 noodle jobs react, each with its own sound. |
| Pick a ramen from the menu | The 3D bowl changes its broth and toppings. |
| Tug the wire at "Popular with birds" | See who leaves. |

![The chef slurping, with manga speed lines and a stretched Slurp headline](docs/slurp.webp)

**Sound is on by default.** Browsers keep every page silent until the first click, tap or key press, so that is when it starts. The button at the top right mutes it, and the choice is remembered.

It is built for phones as well as desktops. A swipe scrolls, and a sideways pull or a short press grabs the noodle.

![Five stops on a phone](docs/phone.webp)

With reduced motion switched on, the text appears without its entrance animations. Without WebGL, the page falls back to a readable version with no 3D.

## Run it

Needs Node 20.19 or newer, or 22.12 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

## Put it online

```bash
npm run build      # writes a static site to dist/
```

Upload `dist/` to any static host. On Vercel, Netlify or Cloudflare Pages, use `npm run build` as the build command and `dist` as the output folder. Paths are relative, so it also works in a subfolder, such as on GitHub Pages. There is no server and there are no environment variables.

## How it works

Built with React 19, [React Three Fiber](https://github.com/pmndrs/react-three-fiber) and three.js for the 3D, [GSAP](https://gsap.com) for text and timing, [Lenis](https://github.com/darkroomengineering/lenis) for the infinite scroll, and Vite.

- **The page layout positions the 3D.** Scenes and noodle waypoints are pinned to ordinary HTML boxes marked `data-slot`. The code measures those boxes and routes the noodle through them, so responsive CSS gives responsive 3D.
- **The loop has no seam.** The noodle's path repeats at exactly the distance where the scroll wraps, and the last screen is a copy of the first.
- **A longer page costs almost nothing extra to draw.** Only the stretch of noodle near the screen goes to the graphics card. Scenes are built while the browser is idle and taken out when off screen.
- **One clock runs everything.** Each frame goes scroll, then physics, then drawing, so nothing drifts apart.
- **The sound always fits together.** Everything pitched is tuned to one five-note scale over four slow chords, so strumming, scrolling and clicking don't clash.

| File | What's in it |
| --- | --- |
| `src/stops.js` | Words, colours, layout and order of the stops |
| `src/world/poses.js` | The shape the noodle takes at each stop |
| `src/world/acts.js` | The models around it and how they move |
| `src/world/path.js` | Joins every pose into one noodle |
| `src/world/Noodle.jsx` | Noodle drawing, physics and grabbing |
| `src/world/toon.jsx` | The cartoon shading and ink outlines |
| `src/sound.js` | Every sound |

### Add a stop

1. In `src/stops.js`, add a title, a line, a layout (`split`, `flip`, `wide` or `poster`), a shape and colours to one of the groups. The page order follows.
2. In `src/world/poses.js`, draw the noodle in a box 10 units wide. An optional `live()` moves it.
3. In `src/world/acts.js`, add the models in the same coordinates, with a `tick()` for movement.
4. In `src/sound.js`, give it something to say.

## Tests

These drive a real browser, and expect Chromium at `/usr/bin/chromium`. Build first and leave `npm run preview` running in another terminal.

```bash
npm run qa         # every stop at seven screen sizes, resizing, reduced motion, no WebGL, interactions, sound
npm run qa:perf    # frame rate over the whole loop
npm run pictures   # retakes the pictures on this page (needs ffmpeg)
```

They have only been run in Chromium. Phone checks use simulated touch, not real devices.

## Credits

Slurp is a fictional bar, and so are its menu and prices. Fonts: Bagel Fat One and Instrument Sans, both under the SIL Open Font License. GSAP is used under its [standard licence](https://gsap.com/standard-license).

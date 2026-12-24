// Per-frame state lives in a plain mutable object. React never re-renders for it;
// the render loop reads it directly. Discrete changes go through emit/on.
export const UNIT = 100; // CSS pixels per world unit at z = 0

export const S = {
  w: 1, h: 1,            // canvas size in px
  scroll: 0, loop: 1,    // scroll position and loop length in px
  vel: 0,                // smoothed scroll velocity, px per frame
  px: -9999, py: -9999,  // pointer, viewport px
  mx: 0, my: 0,          // eased pointer, -1..1
  time: 0, dt: 0.016,
  flow: 0,               // how far the noodle has travelled along itself
  power: 0, holding: false, metres: 0,
  reveal: 0,             // 0..1 intro draw-on of the noodle
  bowl: 0,               // selected menu bowl
  slots: {},             // measured DOM rects, document px
  version: 0,            // bumped on every re-measure
  reduced: false, touch: false,
  grabbing: false,
  pet: 0, petting: null, // how much the cat under the pointer is being stroked, and which one
  bite: 0,               // the chef just got poked
  stop: 1, lap: 1,       // where we are in the endless walk
  acts: {},              // per-stop animation state shared by models and noodle
  mouth: null,           // world-space offset of the chef's mouth from rest
};

const subs = {};
export const on = (name, fn) => {
  (subs[name] ||= new Set()).add(fn);
  return () => subs[name].delete(fn);
};
export const emit = (name, value) => subs[name]?.forEach((fn) => fn(value));

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wx = (px) => (px - S.w / 2) / UNIT;
export const wy = (py) => -py / UNIT;

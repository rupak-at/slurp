// Small imperative kit for building stop scenes: groups, cats and shared props.
import * as THREE from 'three';
import { part, merge, toonMaterial, inkMaterial, PAL } from './toon.jsx';
import * as G from './geo.js';
import { S, damp } from '../store.js';

const { sin, max, PI, random } = Math;
export const { ball, tube, lathe, cap, box, cyl, spiral, once, FLAT, V3 } = G;
export const C = { ...PAL, blue: '#24507A', navy: '#1B3550', sky: '#9CCBEA', sand: '#F2CF8E', dark: '#3A2A33', grey: '#AEB9BE', stone: '#D8D2C2', red: PAL.chilli };

const place = (g, { p, r, s } = {}) => { if (p) g.position.set(...p); if (r) g.rotation.set(...r); if (s != null) Array.isArray(s) ? g.scale.set(...s) : g.scale.setScalar(s); return g; };
/** An empty group holding children. */
export const grp = (o, ...kids) => { const g = place(new THREE.Group(), o); if (kids.length) g.add(...kids.flat()); return g; };
/** A cel-shaded mesh with its ink outline. Accepts one geometry or a list of parts. */
export const ink = (geo, o = {}, ...kids) => {
  const g = Array.isArray(geo) ? merge(geo) : geo, m = place(new THREE.Group(), o);
  m.add(new THREE.Mesh(g, toonMaterial));
  if (o.line !== false) m.add(new THREE.Mesh(g, inkMaterial));
  if (kids.length) m.add(...kids.flat());
  return m;
};
/** Extrude a 2D outline, centred in depth. */
export const slab = (pts, depth, bevel = 0.05, curve = false) => {
  const v = pts.map((p) => new THREE.Vector2(...p)), sh = new THREE.Shape(curve ? new THREE.SplineCurve([...v, v[0]]).getPoints(pts.length * 8) : v);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, -depth / 2); return g;
};
export const rbox = (w, h, d, r = 0.12) => {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, PI / 2); s.absarc(-x, y, r, PI / 2, PI); s.absarc(-x, -y, r, PI, PI * 1.5); s.absarc(x, -y, r, PI * 1.5, PI * 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -d / 2 + 0.04); return g;
};

/* ---------- Props used in more than one stop ---------- */
export const TOPS = { egg: G.eggGeo, naruto: G.narutoGeo, chashu: G.chashuGeo, nori: G.noriGeo, scallion: G.scallionGeo, chilli: G.chilliGeo };
export const starGeo = once(() => merge(part(slab(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.46 : 1; return [Math.cos(a) * r, sin(a) * r]; }), 0.22, 0.07), C.yolk, { gloss: 0.6 })));
export const sparkGeo = once(() => merge(part(slab(Array.from({ length: 8 }, (_, i) => { const a = (i * PI) / 4, r = i % 2 ? 0.26 : 1; return [Math.cos(a) * r, sin(a) * r]; }), 0.1, 0.02), C.white, { gloss: 2 })));
export const cloudGeo = once(() => merge(
  part(ball(24), C.white, { s: [0.95, 0.8, 0.6] }), part(ball(22), C.white, { p: [0.95, -0.16, 0], s: [0.72, 0.58, 0.5] }),
  part(ball(22), C.white, { p: [-0.98, -0.2, 0.05], s: [0.68, 0.54, 0.5] }), part(ball(18), C.white, { p: [1.6, -0.36, 0], s: [0.46, 0.34, 0.4] }), part(ball(18), C.white, { p: [-1.55, -0.38, 0], s: [0.4, 0.3, 0.36] }),
));
export const fishGeo = (() => { const m = {}; return (c) => (m[c] ||= merge(
  part(ball(26), c, { s: [0.72, 0.44, 0.3], gloss: 0.8 }), part(slab([[0, 0], [-0.55, 0.42], [-0.42, 0], [-0.55, -0.42]], 0.08, 0.03), c, { p: [-0.6, 0, 0] }),
  part(slab([[-0.3, 0], [0.25, 0], [-0.2, 0.32]], 0.07, 0.02), C.white, { p: [0, 0.38, 0] }), part(ball(12), C.white, { p: [0.4, 0.1, 0.24], s: [0.13, 0.13, 0.07], gloss: 2 }), part(ball(10), C.dark, { p: [0.43, 0.1, 0.3], s: 0.065, gloss: 2 }),
  part(ball(10), C.pink, { p: [0.28, -0.12, 0.27], s: [0.1, 0.06, 0.04], gloss: 2 }),
)); })();
export const giftGeo = (a, b) => merge(part(rbox(1.2, 1, 1.2, 0.08), a), part(rbox(1.32, 0.28, 1.32, 0.06), a, { p: [0, 0.56, 0] }), part(box(0.24, 1.3, 1.36), b, { p: [0, 0.08, 0] }), part(box(1.38, 1.3, 0.24), b, { p: [0, 0.08, 0] }),
  part(new THREE.TorusGeometry(0.24, 0.085, 8, 22), b, { p: [-0.24, 0.92, 0], r: [0.3, 0, 0.5] }), part(new THREE.TorusGeometry(0.24, 0.085, 8, 22), b, { p: [0.24, 0.92, 0], r: [0.3, 0, -0.5] }));
/** A pair of cartoon eyes to stick on anything. */
export const eyesGeo = once(() => merge([-1, 1].flatMap((s) => [
  part(ball(20), C.white, { p: [0.27 * s, 0, 0], s: [0.25, 0.3, 0.16] }), part(ball(14), C.dark, { p: [0.27 * s + 0.05, 0, 0.13], s: [0.12, 0.16, 0.07], gloss: 2 }), part(ball(10), '#FFFFFF', { p: [0.27 * s + 0.01, 0.07, 0.19], s: 0.045, gloss: 2 }),
])));
/** Water, earth or sand as a chunky slab with a scalloped top edge. */
export const seaGeo = (w, h, d, color, amp = 0.12, waves = 9) => {
  const top = Array.from({ length: waves * 8 + 1 }, (_, i) => { const t = i / (waves * 8); return [-w / 2 + w * t, h / 2 - Math.abs(sin(t * waves * PI)) * amp]; });
  return part(slab([...top, [w / 2, -h / 2], [-w / 2, -h / 2]].reverse(), d, 0.05), color);
};

/* ---------- The cat ---------- */
const ears = once(() => [G.earGeo(C.orange), G.earGeo('#4A3A3A')]);
const bunny = once(() => merge(part(cap(0.24, 1), C.white, { p: [0, 0.5, 0], s: [1, 1, 0.6] }), part(cap(0.12, 0.8), C.pink, { p: [0, 0.5, 0.12], s: [1, 1, 0.4] })));
const coats = {};
/**
 * The chef in another job. body: a coat colour, or none for just the head.
 * hats sit in head space (skull radius about 1.2). tick(c, mood) animates it.
 */
export function cat({ p, r, s, body, arms = true, hats = [], ear = 'cat', look = 1, tail = false } = {}) {
  const head = grp({}), eyes = [], shut = [], ear3 = [];
  head.add(ink(G.headGeo()));
  [-1, 1].forEach((sd, i) => {
    const e = ear === 'bunny' ? ink(bunny(), { p: [0.42 * sd, 0.85, -0.05] }) : grp({ p: [0.7 * sd, 0.98, -0.05], r: [0, 0.18 * sd, 0] }, ink(ears()[i]));
    ear3.push(e);
    eyes.push(ink(G.eyeGeo(), { p: [0.47 * sd, 0.05, 0.94], r: [0, 0.34 * sd, 0], line: false }));
    shut.push(ink(G.squintGeo(), { p: [0.48 * sd, 0.02, 1], r: [0, 0.34 * sd, 0], s: [-sd, 1, 1], line: false }));
  });
  const smile = ink(G.smileGeo(), { p: [0, -0.32, 1.08], line: false }), mouth = ink(G.mouthGeo(), { p: [0, -0.46, 1.03], line: false });
  head.add(...ear3, ...eyes, ...shut, smile, mouth, ...hats);
  const root = grp({ p, r, s }), limbs = [];
  let tl;
  if (body) {
    const co = (coats[body] ||= { b: G.coatOf(body), a: G.armOf(body) });
    head.position.set(0, 0.95, 0.1); head.scale.setScalar(1.1);
    if (tail) root.add(tl = ink(G.tailGeo(), { p: [0.6, -1.2, -0.6] }));
    root.add(ink(co.b, { p: [0, -0.25, 0] }));
    if (arms) [-1, 1].forEach((sd) => { const a = grp({ p: [0.86 * sd, -0.42, 0.25], s: [sd, 1, 1] }, ink(co.a, { r: [0, -0.1, 0] })); limbs.push(a); root.add(a); });
  }
  root.add(head);
  const st = { blink: 0, next: 1 + random() * 2, tw: 0 };
  return {
    g: root, head, arms: limbs, tail: tl, eyes,
    tick(c, { squeeze = 0, open = 0, asleep = false, lx = S.mx, ly = S.my } = {}) {
      if ((st.next -= c.dt) < 0) { st.blink = 1; st.next = 1.6 + random() * 3.4; st.tw = random() < 0.5 ? 1 : 0; }
      st.blink = max(0, st.blink - c.dt * 7); st.tw = max(0, st.tw - c.dt * 2.6);
      const close = asleep || squeeze > 0.3 || c.kick > 0.45, sy = max(0.08, 1 - sin(st.blink * PI));
      head.rotation.y = damp(head.rotation.y, asleep ? 0 : lx * 0.32 * look, 7, c.dt);
      head.rotation.x = damp(head.rotation.x, asleep ? 0 : ly * 0.18 * look, 7, c.dt);
      eyes.forEach((e, i) => { e.visible = !close; e.scale.y = sy; e.position.x = (i ? 0.47 : -0.47) + lx * 0.035 * look; });
      shut.forEach((e) => { e.visible = close; });
      if (ear === 'cat') ear3.forEach((e, i) => { e.rotation.z = (i ? -0.42 : 0.42) + sin(st.tw * 20) * st.tw * (i ? 0.13 : 0.05); });
      else ear3.forEach((e, i) => { e.rotation.z = (i ? -0.14 : 0.14) + sin(c.t * 2.2 + i) * 0.07; e.rotation.x = -0.1 + sin(c.t * 1.7 + i * 2) * 0.08; });
      mouth.visible = open > 0.02; smile.visible = !mouth.visible; mouth.scale.setScalar(max(0.01, open));
      if (tl) tl.rotation.z = sin(c.t * 2.1) * 0.18;
    },
  };
}
export { G, part, merge, THREE };

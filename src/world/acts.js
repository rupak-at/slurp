/*
 * One small scene per stop. Coordinates match poses.js: 10 units wide, y up.
 * Each builder runs once, shortly before it is needed, and returns { g, tick(c) }.
 *   c.t c.dt c.kick   time, frame time, and 1 -> 0 after a poke
 *   c.on(x)           live point of the noodle nearest to x  -> [x, y, z]
 *   c.go(k)           live point k (0..1) along the pose, plus its angle in .a
 */
import { G, C, THREE, part, merge, ball, tube, lathe, cap, box, cyl, spiral, FLAT, grp, ink, slab, rbox, cat, TOPS, starGeo, sparkGeo, cloudGeo, fishGeo, giftGeo, eyesGeo, seaGeo } from './kit.js';
import { S, clamp, damp } from '../store.js';
import { twist } from './poses.js';

const { sin, cos, PI, abs, max, min, floor } = Math;
const TAU = PI * 2, frac = (v) => v - floor(v), range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// Shrunk to nothing means gone: an ink outline never gets thinner, so it would leave a dot
const size = (o, v) => { o.visible = v > 0.02; o.scale.setScalar(max(0.02, v)); };
const pin = (o, p, dy = 0, dz = 0) => o.position.set(p[0], p[1] + dy, p[2] + dz);
const post = (h, r = 0.13, c = C.woodDark) => part(cyl(r, r, h, 16), c);
const straw = (p) => ink([
  part(cyl(1.75, 1.75, 0.1, 40), C.wood), part(lathe([[0, 0.85], [0.7, 0.8], [0.98, 0.6], [1.08, 0]], 40), C.wood), part(cyl(1.1, 1.1, 0.24, 40), C.chilli, { p: [0, 0.16, 0] }),
], p);

export const ACTS = {
  laundry() {
    const poles = ink([-3.7, 3.7].flatMap((x) => [part(cyl(0.12, 0.12, 4.1, 16), C.wood, { p: [x, -0.4, 0] }), part(cap(0.1, 1.3), C.wood, { p: [x, 1.3, 0], r: [0, 0, PI / 2] }), part(ball(14), C.yolk, { p: [x, 1.72, 0], s: 0.18 })]));
    const shirt = (c, t) => [part(slab([[-0.42, 0], [0.42, 0], [0.86, -0.34], [0.64, -0.68], [0.45, -0.52], [0.48, -1.5], [-0.48, -1.5], [-0.45, -0.52], [-0.64, -0.68], [-0.86, -0.34]], 0.1, 0.05), c), part(box(0.98, 0.16, 0.24), t, { p: [0, -1.18, 0] })];
    const sock = (c, t) => [part(slab([[-0.2, 0], [0.2, 0], [0.2, -0.7], [0.62, -0.92], [0.58, -1.2], [-0.1, -1.18], [-0.22, -0.9]], 0.14, 0.05), c), part(box(0.52, 0.18, 0.3), t, { p: [0, -0.14, 0] })];
    const items = [[-2.9, sock(C.yolk, C.chilli)], [-2, shirt(C.blue, C.white)], [-0.85, sock(C.chilli, C.white)], [0.95, sock(C.pink, C.yolk)], [2, shirt(C.white, C.chilli)], [3, sock(C.leaf, C.white)]].map(([x, parts]) => ({ x, o: grp({}, ink(parts), ink([part(box(0.09, 0.3, 0.2), C.wood)], { p: [-0.12, 0.05, 0] }), ink([part(box(0.09, 0.3, 0.2), C.wood)], { p: [0.14, 0.05, 0] })) }));
    const k = cat({ p: [0, -1.25, 0.6], s: 0.62, look: 1.3 });
    const basket = ink([part(lathe([[0, -0.6], [0.9, -0.6], [1.12, 0.35], [1.2, 0.38], [1.2, 0.22], [1.02, 0.1]], 40), C.wood), ...range(3, (i) => part(new THREE.TorusGeometry(0.97 + i * 0.07, 0.06, 8, 40), C.woodDark, { p: [0, -0.42 + i * 0.3, 0], r: FLAT }))], { p: [0, -1.65, 0.6] });
    const sock2 = ink(sock(C.pink, C.white), { p: [-0.3, 0.75, 0.6], r: [0.2, 0.3, 1.9], s: 0.9 }); k.head.add(sock2);
    return { g: grp({}, poles, ...items.map((i) => i.o), basket, k.g), tick(c) {
      items.forEach(({ x, o }, i) => { pin(o, c.on(x)); o.rotation.x = sin(c.t * 1.6 + i) * 0.16 - clamp(S.vel * 0.012, -0.6, 0.6); o.rotation.z = sin(c.t * 1.9 + i * 1.7) * 0.09 + sin(c.t * 22 + i) * 0.35 * c.kick; });
      k.g.position.y = -1.2 + sin(c.t * 1.2) * 0.07 + c.kick * 0.5; k.tick(c);
    } };
  },

  phone() {
    const body = ink([
      part(slab([[-2.3, -1.2], [2.3, -1.2], [1.5, 0.9], [-1.5, 0.9]], 2, 0.2), C.chilli, { gloss: 0.8 }), part(box(3.9, 0.3, 2.2), '#A9210F', { p: [0, -1.3, 0] }),
      part(cyl(0.98, 0.98, 0.2, 40), C.white, { p: [0, -0.15, 1.2], r: FLAT }), part(cyl(0.34, 0.34, 0.12, 24), C.yolk, { p: [0, -0.15, 1.34], r: FLAT }),
      ...[-1, 1].flatMap((s) => [part(box(0.35, 0.6, 0.8), C.chilli, { p: [s * 1.05, 1.15, 0], gloss: 0.5 }), part(box(0.35, 0.3, 0.3), C.chilli, { p: [s * 1.55, 1.3, 0] })]),
    ], { p: [0.2, -1.7, 0] });
    const dial = grp({ p: [0.2, -1.85, 1.33] }, ink(range(10, (i) => part(cyl(0.135, 0.135, 0.06, 14), C.nori, { p: [cos(i * 0.56 + 0.6) * 0.7, sin(i * 0.56 + 0.6) * 0.7, 0], r: FLAT })), { line: false }));
    const set = grp({ p: [0, 3.2, 0] }, ink([part(tube([[-2, 0, 0], [-1.2, 0.55, 0], [0, 0.72, 0], [1.2, 0.55, 0], [2, 0, 0]], 0.34, 40), C.chilli, { gloss: 1 }), ...[-1, 1].map((s) => part(cyl(0.72, 0.55, 0.55, 30), C.chilli, { p: [2 * s, -0.25, 0], r: [0, 0, s * 0.2], gloss: 0.7 })), ...[-1, 1].map((s) => part(cyl(0.56, 0.56, 0.1, 30), C.nori, { p: [2.07 * s, -0.55, 0], r: [0, 0, s * 0.2] }))]));
    const eyes = ink(eyesGeo(), { p: [0.2, -0.05, 1.1], s: 0.95 }); body.add(eyes); eyes.position.set(0, 1.45, 0.6);
    return { g: grp({}, body, dial, set), tick(c) {
      const ring = max(c.kick, sin(c.t * 0.9) > 0.6 ? 0.35 : 0);
      set.position.y = 3.05 + sin(c.t * 1.5) * 0.1 + abs(sin(c.t * 22)) * 0.5 * ring; set.rotation.z = sin(c.t * 1.1) * 0.05 + sin(c.t * 40) * 0.09 * ring;
      body.rotation.z = sin(c.t * 44) * 0.03 * ring; dial.rotation.z = damp(dial.rotation.z, -c.kick * 4, 8, c.dt); eyes.scale.y = 0.95 * (frac(c.t * 0.31) > 0.96 ? 0.1 : 1);
    } };
  },

  skip() {
    const holders = [-1, 1].map((s) => cat({ p: [3.05 * s, -0.75, 0], r: [0, -0.4 * s, 0], s: 0.62, body: s < 0 ? C.chilli : C.blue }));
    const jump = ['naruto', 'egg', 'chashu'].map((n, i) => ({ x: (i - 1) * 1.05, o: grp({}, grp({}, ink(TOPS[n](), { s: 0.42 }), ink([-1, 1].map((s) => part(cap(0.05, 0.2), C.nori, { p: [0.14 * s, -0.5, 0] })), { line: false })), ink(eyesGeo(), { p: [0, 0.05, i === 1 ? 0.3 : 0.16], s: 0.42 })) }));
    const floor2 = ink([part(rbox(9.2, 0.5, 2.6, 0.2), C.wood)], { p: [0, -2.2, 0] });
    return { g: grp({}, floor2, ...holders.map((h) => h.g), ...jump.map((j) => j.o)), init(c) { c.phase = 0; }, tick(c) {
      if (!S.reduced) c.phase += c.dt * (4.6 + c.kick * 9);
      const up = max(0, -cos(c.phase)) ** 0.8;
      jump.forEach(({ x, o }, i) => { o.position.set(x, -1.42 + up * 0.95, 0); o.scale.set(1 + (1 - up) * 0.08, 1 - (1 - up) * 0.1, 1); o.rotation.z = sin(c.phase * 0.5 + i) * 0.12 * up; });
      holders.forEach((h, i) => { h.tick(c, { lx: i ? -0.8 : 0.8, ly: sin(c.phase) * 0.3 }); h.arms.forEach((a, j) => { a.rotation.x = -0.5 + sin(c.phase) * 0.35 * (j === i ? 0.3 : 1); a.rotation.z = cos(c.phase) * 0.2; }); });
    } };
  },

  snake() {
    const k = cat({ p: [3, -2.2, 0], r: [0, -0.5, 0], s: 0.85, body: C.chilli });
    k.head.add(ink([part(ball(26), C.yolk, { s: [1.08, 0.62, 1.02] }), part(new THREE.TorusGeometry(0.95, 0.2, 10, 36), C.white, { p: [0, -0.2, 0], r: FLAT }), part(ball(14), C.chilli, { p: [0, -0.05, 1], s: 0.18, gloss: 1 })], { p: [0, 1, 0] }));
    const flute = grp({ p: [1.7, -2.3, 1.1], r: [0, 0, 0.55] }, ink([part(cyl(0.1, 0.16, 1.7, 16), C.woodDark, { r: [0, 0, PI / 2] }), part(ball(18), C.wood, { p: [0.25, 0, 0], s: 0.3 })]));
    const basket = ink([part(lathe([[0, -1], [1, -1], [1.5, -0.3], [1.4, 0.45], [1.05, 0.7], [0.95, 0.62], [1.2, 0.3]], 44), C.wood), ...range(4, (i) => part(new THREE.TorusGeometry([1.2, 1.44, 1.5, 1.34][i], 0.07, 8, 44), i % 2 ? C.chilli : C.yolk, { p: [0, -0.72 + i * 0.36, 0], r: FLAT }))], { p: [-0.4, -3, 0] });
    const face = grp({}, ink(eyesGeo(), { p: [0, 0.18, 0.3], s: 0.85 }), ink([part(slab([[-0.06, 0], [0.06, 0], [0.06, -0.4], [0.18, -0.62], [0, -0.5], [-0.18, -0.62], [-0.06, -0.4]], 0.05, 0.02), C.chilli)], { p: [0, -0.18, 0.3] }));
    const notes = range(3, () => ink([part(ball(14), C.nori, { s: [0.2, 0.15, 0.1] }), part(box(0.05, 0.7, 0.05), C.nori, { p: [0.17, 0.35, 0] }), part(slab([[0, 0], [0.32, -0.2], [0.3, -0.4], [0, -0.2]], 0.05, 0.01), C.nori, { p: [0.17, 0.7, 0] })], { line: false }));
    return { g: grp({}, basket, k.g, flute, face, ...notes), tick(c) {
      k.tick(c, { lx: -0.8, ly: 0 }); k.g.rotation.z = sin(c.t * 2.2) * 0.07; flute.rotation.z = 0.5 + sin(c.t * 2.2) * 0.12;
      const i = c.near(0, 3.1), p = c.at(i); pin(face, p, 0.05, 0.1); face.rotation.z = sin(c.t * 2.2) * 0.25; face.scale.setScalar(1 + c.kick * 0.5);
      notes.forEach((n, j) => { const u = frac(c.t * 0.35 + j / 3); n.position.set(1.1 - u * 1.4 + sin(u * 9) * 0.3, -1 + u * 3.4, 1.2); size(n, sin(u * PI) * 1.1); n.rotation.z = sin(u * 8) * 0.4; });
    } };
  },

  coaster() {
    const legs = ink([-3.9, -3.1, -2.4, -1.8, 3, 3.7, 4.5].map((x) => { const y = { '-3.9': 0, '-3.1': 1.3, '-2.4': 1.55, '-1.8': 0.75, 3: 0.35, 3.7: 0.2, 4.5: -0.5 }[x]; return part(box(0.1, y + 2.6, 0.1), C.white, { p: [x, (y - 2.6) / 2, 0] }); }));
    const ground = ink([part(rbox(9.6, 0.4, 2, 0.16), C.leaf)], { p: [0, -2.45, 0] });
    const riders = [() => null, () => ink(G.eggGeo(), { p: [0, 0.35, 0], s: 0.42 }), () => ink(G.narutoGeo(), { p: [0, 0.35, 0], s: 0.4 }), () => ink(G.chilliGeo(), { p: [0, 0.4, 0], s: 0.4 })];
    const k = cat({ p: [0, 0.42, 0], s: 0.36, look: 0.5 });
    const cars = riders.map((r, i) => grp({}, i ? r() : k.g, ink([part(slab([[-0.42, 0.3], [-0.36, -0.12], [0.36, -0.12], [0.42, 0.3], [0.3, 0.1], [-0.3, 0.1]], 0.5, 0.06), [C.chilli, C.yolk, C.pink, C.leaf][i], { gloss: 0.6 }), ...[-0.22, 0.22].map((x) => part(cyl(0.1, 0.1, 0.62, 14), C.nori, { p: [x, -0.18, 0], r: FLAT }))])));
    const st = { u: 0, v: 0.12 };
    return { g: grp({}, ground, legs, ...cars), tick(c) {
      const h = c.go(clamp(st.u, 0, 1));
      st.v = damp(st.v, clamp(0.16 - h[1] * 0.045, 0.07, 0.26) * (1 + c.kick * 1.6), 3, c.dt); st.u = (st.u + st.v * c.dt * (S.reduced ? 0.2 : 1)) % 1.12;
      cars.forEach((o, i) => { const u = st.u - i * 0.036; o.visible = u > 0.005 && u < 0.995; if (!o.visible) return; const p = c.go(u); o.position.set(p[0] - sin(p.a) * 0.32, p[1] + cos(p.a) * 0.32, p[2]); o.rotation.z = p.a; });
      k.tick(c, { open: st.v > 0.17 ? 0.8 : 0, lx: 0.6, ly: 0 });
    } };
  },

  pulse() {
    const heart = ink([part(slab([[0, -0.95], [0.55, -0.42], [0.95, 0.15], [0.86, 0.62], [0.45, 0.78], [0, 0.42], [-0.45, 0.78], [-0.86, 0.62], [-0.95, 0.15], [-0.55, -0.42]], 0.35, 0.16, true), C.chilli, { gloss: 1 })], { p: [2.05, 0, 0.2] });
    heart.add(ink(eyesGeo(), { p: [0, 0.12, 0.36], s: 0.7 }), ink(G.smileGeo(), { p: [0, -0.24, 0.38], s: 0.8, line: false }));
    const arms = [-1, 1].map((s) => grp({ p: [0.95 * s, 0, 0] }, ink([part(cap(0.07, 0.45), C.chilli, { p: [0.25 * s, 0.1, 0], r: [0, 0, -s * 1.1] }), part(ball(14), C.white, { p: [0.5 * s, 0.24, 0], s: 0.17 })]))); heart.add(...arms);
    return { g: grp({}, heart), tick(c) {
      const p = (c.t * 0.95) % 1, b = Math.exp(-(((p - 0.63) * 11) ** 2)) + 0.5 * Math.exp(-(((p - 0.8) * 12) ** 2)) + c.kick * 0.5;
      heart.scale.setScalar(1 + b * 0.2); heart.rotation.z = sin(c.t * 1.4) * 0.08; heart.rotation.y = S.mx * 0.4; arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * b * 0.8; });
    } };
  },

  shoe() {
    const side = [[-3.1, -1.5], [3.2, -1.5], [3.55, -1.05], [3.3, -0.45], [2.6, -0.1], [1.7, 0.4], [0.7, 1.3], [-0.2, 2.2], [-0.7, 2.75], [-2.2, 2.65], [-2.75, 2.2], [-2.7, 1], [-3.05, -0.3]];
    const shoe = ink([
      part(slab(side, 1.7, 0.18), C.chilli, { gloss: 0.3 }), part(slab([[-3.25, -2.05], [3.35, -2.05], [3.75, -1.6], [3.6, -1.15], [-3.2, -1.15]], 2.1, 0.14), C.white),
      part(slab([[-3.22, -1.72], [3.7, -1.72], [3.72, -1.55], [-3.24, -1.55]], 2.4, 0.03), C.yolk), part(slab([[2.2, -1.3], [3.55, -1.3], [3.5, -0.7], [3, -0.35], [2.5, -0.3]], 2, 0.1), C.white),
      part(slab([[-0.5, 2.4], [-1.3, 3.5], [-0.6, 3.75], [0.6, 2.2], [0.5, 1.6]], 1, 0.12), C.yolk), ...range(5, (i) => [1, -1].map((s) => part(cyl(0.13, 0.13, 0.08, 14), C.white, { p: [2.15 - i * 0.62, -0.05 + i * 0.52, 1.05 * s], r: FLAT }))).flat(),
      part(slab([[0, 0.6], [0.17, 0.2], [0.6, 0.16], [0.26, -0.1], [0.38, -0.52], [0, -0.28], [-0.38, -0.52], [-0.26, -0.1], [-0.6, 0.16], [-0.17, 0.2]], 0.08, 0.05), C.yolk, { p: [-1.45, 0.7, 1.08] }),
    ]);
    const eyes = ink(eyesGeo(), { p: [2.75, -0.62, 1.2], s: 0.9 }); shoe.add(eyes);
    return { g: grp({}, shoe), tick(c) { const s = max(0, sin(c.t * 3)); shoe.rotation.z = s * 0.03 + c.kick * 0.25 * sin(c.t * 14); shoe.position.y = c.kick * 0.5; } };
  },

  loch() {
    const front = ink([seaGeo(9.4, 1.15, 0.5, '#3E8FB8', 0.17, 11)], { p: [0, -1.6, 1.1] }), back = ink([seaGeo(9.4, 1.3, 0.5, '#2F7199', 0.17, 9)], { p: [0, -1.35, -1.1] });
    const hill = ink([[C.leaf, 2.6, 1.5, -2.6], ['#3F8A4C', 2.2, 1.9, 3]].map(([c, w, h, x]) => part(new THREE.SphereGeometry(1, 40, 14, 0, TAU, 0, PI / 2), c, { s: [w, h, 0.5], p: [x, -1.25, -2.2] })));
    const face = grp({}, ink(eyesGeo(), { p: [0.12, 0.05, 0.22], s: 0.62 }),
      ink([part(ball(24), C.chilli, { s: [0.52, 0.2, 0.46] }), part(new THREE.TorusGeometry(0.32, 0.08, 8, 28), C.blue, { p: [0, -0.12, 0], r: FLAT }), part(ball(14), C.yolk, { p: [0, 0.24, 0], s: 0.14 })], { p: [-0.05, 0.42, 0], r: [0, 0, 0.18] }));
    const k = cat({ p: [0, 0.62, 0], s: 0.46, look: 0.6 });
    const boat = grp({ p: [-2.25, -0.75, 0.55] }, k.g, ink([part(slab([[-1, 0.25], [1.05, 0.25], [0.72, -0.35], [-0.78, -0.35]], 0.7, 0.08), C.wood), part(box(2.1, 0.12, 0.95), C.chilli, { p: [0.03, 0.27, 0] })]), ink([part(box(0.3, 0.24, 0.3), C.nori), part(cyl(0.09, 0.09, 0.2, 14), C.grey, { r: FLAT, p: [0, 0, 0.2] })], { p: [0.48, 0.55, 0.4], s: 0.9 }));
    const flash = ink(sparkGeo(), { p: [-1.75, -0.1, 1.2], line: false });
    return { g: grp({}, hill, back, front, boat, face, flash), tick(c) {
      front.position.x = sin(c.t * 0.9) * 0.16; back.position.x = -sin(c.t * 0.7) * 0.2; front.position.y = -1.6 + sin(c.t * 1.3) * 0.05;
      boat.position.y = -0.75 + sin(c.t * 1.3 + 1) * 0.07; boat.rotation.z = sin(c.t * 1.1) * 0.06; pin(face, c.at(c.near(2.2, 1.55)), 0.02, 0.05); face.rotation.z = sin(c.t * 1.1) * 0.12;
      const f = max(c.kick, frac(c.t * 0.22) < 0.04 ? 1 : 0); size(flash, f * 0.9); flash.rotation.z = c.t; k.tick(c, { lx: 0.9, ly: -0.3 });
    } };
  },

  tree() {
    const tree = ink([...range(4, (i) => part(new THREE.ConeGeometry(2.75 - i * 0.58, 2.3 - i * 0.12, 11), i % 2 ? '#3F8A4C' : C.leaf, { p: [0, -2 + i * 1.45, 0] })), part(cyl(0.45, 0.55, 1.3, 16), C.woodDark, { p: [0, -3.7, 0] }), part(lathe([[0, -0.6], [0.75, -0.6], [0.95, 0.3], [0.8, 0.3]], 30), C.blue, { p: [0, -4.1, 0] })]);
    const star = ink(starGeo(), { p: [0, 4.25, 0], s: 0.85 }); star.add(ink(eyesGeo(), { p: [0, 0, 0.2], s: 0.5 }));
    const cols = ['#FF5A35', '#FFB800', '#7FD0F5', '#FF8FB4', '#FFFFFF'];
    const bulbs = range(26, (i) => { const o = grp({}, ink([part(cyl(0.09, 0.09, 0.16, 10), C.nori), part(ball(14), cols[i % 5], { p: [0, -0.24, 0], s: [0.16, 0.22, 0.16], gloss: 2 })])); return o; });
    const gifts = [ink(giftGeo(C.yolk, C.chilli), { p: [2.55, -4, 1], r: [0, -0.35, 0], s: 0.95 }), ink(giftGeo(C.pink, C.white), { p: [-1.9, -4.15, 1.6], r: [0, 0.5, 0], s: 0.8 })];
    const k = cat({ p: [1.35, -3.9, 2], s: 0.5 }); k.head.add(ink([part(new THREE.ConeGeometry(0.72, 1.3, 26), C.white, { p: [0, 0.5, 0] }), part(new THREE.TorusGeometry(0.72, 0.17, 10, 30), C.yolk, { r: FLAT, p: [0, -0.1, 0] }), part(ball(16), C.yolk, { p: [0, 1.2, 0], s: 0.24 })], { p: [0.15, 1.15, 0], r: [0, 0, -0.15] }));
    return { g: grp({}, tree, star, ...bulbs, ...gifts, k.g), tick(c) {
      star.rotation.y = sin(c.t * 1.2) * 0.5 + c.kick * 6; star.scale.setScalar(0.85 + sin(c.t * 3) * 0.05); tree.rotation.z = sin(c.t * 20) * 0.03 * c.kick;
      bulbs.forEach((b, i) => { const p = c.go(0.12 + (i / 26) * 0.75); pin(b, p, -0.12); b.rotation.z = sin(c.t * 2 + i) * 0.2 + sin(c.t * 25 + i) * 0.5 * c.kick; const on = c.kick > 0.05 ? sin(c.t * 14 + i * 2) > 0 : sin(c.t * 2.4 + (i % 5) * 1.26) > -0.35; b.scale.setScalar(on ? 1.18 : 0.78); });
      gifts.forEach((g, i) => { g.position.y = [-4, -4.15][i] + max(0, sin(c.t * 2 + i * 2) - 0.85) * 1.6; }); k.tick(c);
    } };
  },

  planet() {
    const planet = ink([part(ball(56), C.yolk, { s: 2.05, gloss: 0.4 }), ...[[0.5, 0.6, 0.62, 0.42], [-0.62, 0.15, 0.77, 0.3], [0.2, -0.55, 0.81, 0.36], [-0.3, 0.78, 0.55, 0.22], [0.86, -0.12, 0.5, 0.24], [0.3, 0.2, -0.93, 0.5], [-0.8, -0.3, -0.5, 0.4]].map(([x, y, z, r]) => part(ball(20), C.orange, { p: [x * 1.88, y * 1.88, z * 1.88], s: r })), part(new THREE.SphereGeometry(1, 40, 12, 0, TAU, 0, 0.55), C.white, { s: 2.09 })]);
    const eyes = ink(eyesGeo(), { p: [0, 0.05, 2.1], s: 1.5 });
    const k = cat({ s: 0.52, body: C.white, look: 0.6 });
    k.head.add(ink([part(new THREE.TorusGeometry(1.52, 0.1, 10, 60), C.grey, {}), part(new THREE.TorusGeometry(1.2, 0.17, 10, 40), C.chilli, { p: [0, -1, 0], r: FLAT }), part(cyl(0.03, 0.03, 0.6, 8), C.grey, { p: [0.5, 1.75, 0] }), part(ball(12), C.chilli, { p: [0.5, 2.1, 0], s: 0.14, gloss: 1 })]));
    const moon = ink([part(ball(26), C.stone, { s: 0.55 }), part(ball(12), C.grey, { p: [0.2, 0.15, 0.42], s: 0.15 }), part(ball(12), C.grey, { p: [-0.2, -0.12, 0.45], s: 0.1 })]);
    const stars = range(16, (i) => ink(sparkGeo(), { p: [sin(i * 7.3) * 7, cos(i * 4.1) * 3.6, -3], line: false }));
    return { g: grp({}, planet, eyes, k.g, moon, ...stars), tick(c) {
      planet.rotation.y = c.t * 0.25; planet.rotation.z = 0.25; planet.scale.setScalar(1 + sin(c.t * 24) * 0.05 * c.kick); eyes.position.x = S.mx * 0.35; eyes.position.y = 0.4 - S.my * 0.2; eyes.scale.y = frac(c.t * 0.27) > 0.97 ? 0.15 : 1.5;
      const a = c.t * 0.35; k.g.position.set(2.9 + sin(a) * 0.4, 2.35 + sin(c.t * 0.8) * 0.25, 1.2); k.g.rotation.set(0, -0.3, sin(c.t * 0.5) * 0.35 - 0.2 + c.kick * 6.28 * (1 - c.kick)); k.arms.forEach((m, i) => { m.rotation.x = -0.7 + sin(c.t * 1.6 + i * 2) * 0.4; }); k.tick(c, { lx: -0.4, ly: 0.2 });
      moon.position.set(-3.5 + sin(c.t * 0.3) * 0.2, -2.3, 0.6); moon.rotation.y = c.t * 0.5; stars.forEach((s, i) => { s.scale.setScalar(0.09 + 0.09 * max(0, sin(c.t * 1.6 + i * 2.1))); });
    } };
  },

  clef() {
    const staff = ink(range(5, (i) => part(cap(0.035, 8.6), C.nori, { p: [0, -2.35 + i * 1.05, -1.3], r: [0, 0, PI / 2] })), { line: false });
    const eighth = (c, two) => ink([part(ball(22), c, { s: [0.5, 0.38, 0.32], r: [0, 0, 0.3], gloss: 0.7 }), part(box(0.11, 1.9, 0.11), c, { p: [0.43, 0.95, 0] }), ...(two ? [part(ball(22), c, { p: [1.5, 0.15, 0], s: [0.5, 0.38, 0.32], r: [0, 0, 0.3], gloss: 0.7 }), part(box(0.11, 1.9, 0.11), c, { p: [1.93, 1.1, 0] }), part(slab([[0.38, 1.7], [1.98, 1.85], [1.98, 2.2], [0.38, 2.05]], 0.14, 0.03), c)] : [part(slab([[0.43, 1.9], [1, 1.35], [0.95, 0.9], [0.43, 1.45]], 0.1, 0.04), c)])]);
    const ns = [[3, -1.2, C.chilli, 1], [-3.7, 0.4, C.blue, 0], [2.7, 2.4, C.leaf, 0], [-3.6, -2.7, C.pink, 1]].map(([x, y, c, t]) => ({ x, y, o: grp({}, eighth(c, t), ink(eyesGeo(), { p: [0, 0.02, 0.3], s: 0.42 })) }));
    return { g: grp({}, staff, ...ns.map((n) => n.o)), tick(c) { ns.forEach(({ x, y, o }, i) => { const b = abs(sin(c.t * 2.4 + i * 0.8)); o.position.set(x - (i === 0 || i === 3 ? 0.4 : 0), y + b * 0.28 + c.kick * abs(sin(c.t * 12 + i)) * 0.9, 0.2); o.rotation.z = sin(c.t * 2.4 + i) * 0.13; o.scale.set(1, 0.94 + b * 0.09, 1); }); } };
  },

  bridge() {
    const tower = (x) => [part(box(0.3, 4.2, 0.35), C.chilli, { p: [x, -0.35, 0.6] }), part(box(0.3, 4.2, 0.35), C.chilli, { p: [x, -0.35, -0.6] }), ...[1.45, 0.4, -1.3].map((y) => part(box(0.24, 0.24, 1.4), C.chilli, { p: [x, y, 0] })), part(box(0.7, 0.4, 2), C.stone, { p: [x, -2.2, 0] })];
    const deck = ink([part(box(12, 0.18, 1.5), C.grey, { p: [0, -0.9, 0] }), part(box(12, 0.12, 0.08), C.white, { p: [0, -0.76, 0.72] }), ...tower(-2.6), ...tower(2.6)]);
    const sea = ink([seaGeo(9.6, 0.7, 1.6, '#3E8FB8', 0.14, 12)], { p: [0, -2.25, 0.6] });
    const ties = range(19, (i) => ({ x: -4.5 + i * 0.5, o: ink([part(cyl(0.022, 0.022, 1, 6), C.nori)], { line: false }) }));
    const van = (c, top) => grp({}, ink([part(rbox(0.85, 0.4, 0.5, 0.1), c, { p: [0, 0.22, 0], gloss: 0.6 }), part(rbox(0.5, 0.3, 0.46, 0.08), C.sky, { p: [-0.05, 0.5, 0], gloss: 1 }), ...[-0.26, 0.26].map((x) => part(cyl(0.12, 0.12, 0.56, 16), C.nori, { p: [x, 0.02, 0], r: FLAT }))]), ink(TOPS[top](), { p: [-0.05, 0.86, 0], s: 0.26 }));
    const cars = [[C.yolk, 'egg', 1], [C.pink, 'naruto', -1], [C.leaf, 'chilli', 1], [C.white, 'chashu', -1], [C.chilli, 'scallion', 1]].map(([c, t, d], i) => ({ d, i, o: van(c, t) }));
    const k = cat({ s: 0.34, body: C.blue }), tug = grp({ p: [0, -1.85, 1.3] }, ink([part(slab([[-1, 0.2], [1.1, 0.2], [0.75, -0.3], [-0.85, -0.3]], 0.6, 0.06), C.wood)]), k.g); k.g.position.set(-0.1, 0.72, -0.35);
    return { g: grp({}, deck, ...ties.map((t) => t.o), ...cars.map((v) => v.o), tug, sea), tick(c) {
      ties.forEach(({ x, o }) => { const p = c.on(x), h = max(0.05, p[1] + 0.82); o.position.set(p[0], p[1] - h / 2, 0); o.scale.y = h; });
      cars.forEach(({ d, i, o }) => { const u = frac(c.t * (0.055 + i * 0.006) + i * 0.21); o.position.set(d * (u * 13 - 6.5), -0.72 + abs(sin(c.t * 9 + i)) * 0.03 + c.kick * abs(sin(c.t * 13 + i)) * 0.4, d * 0.33); o.scale.x = d; });
      tug.position.x = sin(c.t * 0.18) * 1.9; tug.position.y = -1.72 + sin(c.t * 1.6) * 0.05; tug.rotation.z = sin(c.t * 1.2) * 0.05; sea.position.x = sin(c.t * 0.8) * 0.15; k.tick(c, { ly: -0.7 });
    } };
  },

  boxing() {
    const base = ink([part(rbox(7, 0.7, 5, 0.1), C.blue, { p: [0, -0.85, 0] }), part(box(6.5, 0.1, 4.6), C.white, { p: [0, -0.46, 0] }), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z], i) => part(cyl(0.17, 0.17, 1.8, 18), i % 2 ? C.blue : C.chilli, { p: [x * 2.95, 0.35, z * 2.05], gloss: 0.6 })), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => part(ball(14), C.yolk, { p: [x * 2.95, 1.3, z * 2.05], s: 0.24 }))]);
    const glove = (c) => ink([part(ball(20), c, { s: [0.32, 0.29, 0.29], gloss: 1 }), part(ball(12), c, { p: [0.05, 0.2, 0.15], s: 0.13 })]);
    const mk = (top, s, c, sc) => { const g1 = glove(c), g2 = glove(c), b = grp({}, ink(TOPS[top](), { s: sc }), ink(eyesGeo(), { p: [0.1 * s, 0.12, 0.36], s: 0.62 })); return { s, b, g1, g2, o: grp({ p: [1.05 * s, 0.35, 0] }, b, g1, g2) }; };
    const f = [mk('chilli', -1, C.chilli, 0.85), mk('egg', 1, C.blue, 0.78)];
    const bell = ink([part(lathe([[0, 0.4], [0.24, 0.36], [0.32, 0], [0.46, -0.16]], 30), C.chilli, { gloss: 1 }), part(ball(12), C.nori, { p: [0, -0.2, 0], s: 0.11 })], { p: [0, 2.2, -1], s: 0.9 });
    return { g: grp({}, base, ...f.map((x) => x.o), bell), tick(c) {
      f.forEach(({ s, b, g1, g2, o }, i) => {
        const j = c.t * 3.2 + i * 1.7, hit = max(c.kick * abs(sin(c.t * 15 + i * 1.6)), sin(c.t * 1.9 + i * PI) > 0.86 ? 1 : 0), st = (o.userData.h = damp(o.userData.h || 0, hit, 16, c.dt));
        o.position.set(s * (1.1 + sin(c.t * 0.9) * 0.15) - s * st * 0.25, 0.72 + abs(sin(j)) * 0.16, sin(c.t * 0.7) * 0.5); b.rotation.z = sin(j) * 0.1 + s * st * 0.25; b.rotation.y = -s * 0.35;
        g1.position.set(-s * (0.72 + st * 0.85), 0.05 + sin(j * 1.3) * 0.1, 0.55); g2.position.set(-s * 0.62, -0.18 + cos(j * 1.3) * 0.1, 0.72);
      }); bell.rotation.z = sin(c.t * 26) * 0.5 * c.kick;
    } };
  },

  bean() {
    const pot = ink([part(lathe([[0, -1.05], [0.95, -1.05], [1.3, 0.3], [1.5, 0.32], [1.5, 0.66], [1.2, 0.66], [1.1, 0.4]], 44), '#D2703F'), part(cyl(1.15, 1.15, 0.1, 40), C.woodDark, { p: [0, 0.5, 0] })], { p: [-0.1, -4.2, 0] }); pot.add(ink(eyesGeo(), { p: [0, -0.2, 1.22], s: 1.05 }), ink(G.smileGeo(), { p: [0, -0.62, 1.12], s: 1.3, line: false }));
    const leafG = merge(part(slab([[0, 0], [0.45, 0.3], [1.05, 0.28], [1.5, 0], [1.05, -0.28], [0.45, -0.3]], 0.06, 0.04, true), C.leaf), part(cap(0.02, 1), '#3F8A4C', { p: [0.75, 0, 0.09], r: [0, 0, PI / 2] }));
    const leaves = range(9, (i) => ({ k: 0.3 + i * 0.057, s: i % 2 ? 1 : -1, o: ink(leafG) }));
    const clouds = [ink(cloudGeo(), { p: [1.9, 3.5, -0.6], s: 1.1 }), ink(cloudGeo(), { p: [-2.4, 3, 1], s: 0.75 }), ink(cloudGeo(), { p: [2.9, -0.4, -0.9], s: 0.6 })];
    const k = cat({ s: 0.52, body: C.yolk, tail: true });
    const can = ink([part(cyl(0.42, 0.46, 0.7, 24), C.blue, { gloss: 0.6 }), part(tube([[0.35, -0.2, 0], [0.75, 0.05, 0], [1.05, 0.45, 0]], 0.08, 14), C.blue), part(cyl(0.2, 0.1, 0.16, 16), C.blue, { p: [1.1, 0.52, 0], r: [0, 0, -0.7] }), part(new THREE.TorusGeometry(0.34, 0.06, 8, 22), C.blue, { p: [-0.45, 0.1, 0] })], { p: [-2.9, -2.5, 1.2] });
    const drops = range(5, () => ink([part(ball(10), C.sky, { s: [0.07, 0.12, 0.07], gloss: 2 })]));
    return { g: grp({}, pot, ...leaves.map((l) => l.o), ...clouds, k.g, can, ...drops), tick(c) {
      leaves.forEach(({ k: q, s, o }, i) => { const p = c.go(q); pin(o, p); o.rotation.set(0.2, s < 0 ? PI : 0, s * (0.35 + sin(c.t * 1.6 + i) * 0.14) * (s < 0 ? -1 : 1) + c.kick * 0.5 * sin(c.t * 16 + i)); o.scale.setScalar(0.72 + 0.1 * sin(c.t + i)); });
      clouds.forEach((o, i) => { o.position.x += sin(c.t * 0.4 + i * 2) * 0.002; });
      const u = 0.52 + sin(c.t * 0.35) * 0.09, p = c.go(u); pin(k.g, p, 0, 1); k.g.position.x += 0.15; k.g.rotation.z = sin(c.t * 2) * 0.1; k.arms.forEach((a, i) => { a.rotation.x = -1.5 + sin(c.t * 5 + i * PI) * 0.35; }); k.tick(c, { ly: -0.8 });
      can.rotation.z = -0.55 + sin(c.t * 1.2) * 0.12; drops.forEach((d, i) => { const w = frac(c.t * 0.9 + i / 5); d.position.set(-1.75 + w * 0.7, -2.5 - w * w * 1.3, 1.2); d.visible = w < 0.9; });
    } };
  },

  spy() {
    const k = cat({ p: [0, -0.25, 0], s: 2.75, look: 0.25 });
    const shades = grp({ p: [0, 0.08, 1.16] }, ink([-1, 1].flatMap((s) => [part(slab([[-0.42, 0.24], [0.42, 0.24], [0.36, -0.16], [0.12, -0.3], [-0.2, -0.28], [-0.4, -0.08]].map(([x, y]) => [x * s, y]), 0.06, 0.04), C.nori, { p: [0.5 * s, 0, 0], r: [0, 0.28 * s, 0], gloss: 1 }), part(box(0.06, 0.3, 0.04), C.white, { p: [0.36 * s, 0.03, 0.09], r: [0, 0.28 * s, 0.4], gloss: 2 })]).concat(part(box(0.24, 0.08, 0.08), C.nori, { p: [0, 0.14, 0.05] }))));
    k.head.add(shades); k.head.add(ink([part(cyl(1.62, 1.62, 0.09, 44), '#4A3A3A'), part(lathe([[0, 0.62], [0.42, 0.74], [0.8, 0.7], [0.92, 0], [0, 0]], 40), '#4A3A3A'), part(cyl(0.95, 0.96, 0.24, 40), C.chilli, { p: [0, 0.15, 0] })], { p: [0, 0.86, 0.05], r: [-0.12, 0, 0.05] }));
    return { g: grp({}, k.g), tick(c) { const d = max(c.kick, 0); shades.position.y = damp(shades.position.y, d > 0.3 ? -0.3 : 0.08, 12, c.dt); shades.position.z = damp(shades.position.z, d > 0.3 ? 1.3 : 1.16, 12, c.dt); k.tick({ ...c, kick: 0 }); k.g.rotation.z = sin(c.t * 0.8) * 0.03; } };
  },

  spring() {
    const k = cat({ p: [0, 2, 0], s: 1.05 }); k.head.add(ink([part(ball(30), C.chilli, { s: [1.18, 0.72, 1.1], gloss: 1 }), part(box(0.34, 0.12, 2.2), C.white, { p: [0, 0.62, 0] })], { p: [0, 0.72, 0] }));
    const plate = ink([part(cyl(1.55, 1.55, 0.24, 40), C.chilli, { gloss: 0.6 })]), base = ink([part(cyl(1.95, 2.1, 0.45, 44), C.blue)], { p: [0, -4.45, 0] });
    const stars = range(5, () => ink(starGeo(), { s: 0.2 })), st = { y: 0, v: 0 };
    return { g: grp({}, k.g, plate, base, ...stars), init(c) { c.squash = 0; }, tick(c) {
      if (c.kick > 0.96) st.v = -9; st.v += (-(c.squash) * 62 - st.v * 1.1 + sin(c.t * 6) * 5) * c.dt; c.squash = clamp(c.squash + st.v * c.dt, -2.1, 1); if (S.reduced) c.squash = 0;
      const y = 0.55 + c.squash; plate.position.y = y; const fly = max(0, st.v) * 0.09; k.g.position.y = y + 1.25 + fly; k.g.scale.set(1.05 - c.squash * 0.06, 1.05 + c.squash * 0.08, 1.05); k.tick(c, { open: fly > 0.3 ? 0.8 : 0 });
      stars.forEach((s, i) => { const a = c.t * 2.4 + i * 1.257; s.position.set(cos(a) * 2, k.g.position.y + 1.6 + sin(a * 2) * 0.12, sin(a) * 1.2); s.rotation.y = a; s.visible = c.squash < -0.5 || c.kick > 0.05; });
    } };
  },

  metro() {
    const flat = (pts, c, z) => part(tube(pts.map((p) => [...p, z]), 0.13, 80), c, { s: [1, 1, 0.5] });
    const lines = ink([flat([[-5, -1.5], [-3, -1.5], [-2, -0.6], [-1.2, 0.6], [-0.3, 1.5], [1.5, 1.6], [5, 1.6]], C.blue, -0.5), flat([[-3.2, 2.2], [-2.6, 0.9], [-1, -1], [0.2, -1.8], [2, -1.9], [5, -1.9]], C.chilli, -0.7), flat([[3.2, 2.2], [3, 0.8], [1.9, -0.2], [1.8, -2.1]], C.pink, -0.6)]);
    const xs = [-2.65, -1.25, 0.05, 1.5, 2.75], stops = xs.map(() => ink([part(cyl(0.34, 0.34, 0.16, 32), C.nori, { r: FLAT }), part(cyl(0.24, 0.24, 0.2, 32), C.white, { r: FLAT, gloss: 2 })]));
    const k = cat({ p: [0.1, 0.4, 0.15], s: 0.24, look: 0.5 });
    const cars = range(3, (i) => grp({}, ink([part(rbox(0.82, 0.52, 0.5, 0.14), i ? C.white : C.chilli, { gloss: 0.6 }), ...[-0.2, 0.2].map((x) => part(rbox(0.26, 0.22, 0.56, 0.05), i ? C.sky : C.yolk, { p: [x, 0.06, 0], gloss: 1 }))]), ...(i ? [] : [k.g])));
    let prev = 0; const pop = xs.map(() => 0);
    return { g: grp({}, lines, ...stops, ...cars), tick(c) {
      const u = frac(c.t * 0.075), e = u; const h = c.go(e);
      xs.forEach((x, i) => { if (abs(h[0] - x) < 0.3 || c.kick > 0.9) pop[i] = 1; pop[i] = damp(pop[i], 0, 3, c.dt); const p = c.on(x); pin(stops[i], p, 0, 0.32); stops[i].scale.setScalar(1 + pop[i] * 0.5); }); prev = h[0];
      cars.forEach((o, i) => { const q = e - i * 0.062; o.visible = q > 0.01 && q < 0.99; if (!o.visible) return; const p = c.go(q); o.position.set(p[0] - sin(p.a) * 0.1, p[1] + cos(p.a) * 0.1, p[2] + 0.62); o.rotation.z = p.a; }); k.tick(c);
    } };
  },

  mummy() {
    const k = cat({ p: [0, 2, 0.1], s: 1.35, look: 0.6 });
    k.head.add(ink([part(new THREE.SphereGeometry(1, 36, 18, 0, TAU, 0, 1.15), C.blue, { s: [1.36, 1.2, 1.16], p: [0, 0.12, -0.12] }), ...[-1, 1].map((s) => part(slab([[0, 0.7], [0.42, 0.4], [0.6, -1.1], [0, -1.15]].map(([x, y]) => [x * s, y]), 0.3, 0.05), C.blue, { p: [1.02 * s, -0.2, 0.05] })), ...[-1, 1].flatMap((s) => range(3, (i) => part(box(0.5, 0.13, 0.42), C.yolk, { p: [1.3 * s, -0.2 - i * 0.36, 0.05] }))), part(cyl(1.2, 1.28, 0.2, 44), C.yolk, { p: [0, 0.68, -0.02], s: [1.02, 1, 0.92] }), part(tube([[0, 0.7, 1.05], [0, 1, 1.25], [0.05, 1.25, 1.1]], 0.08, 14), C.leaf)]));
    const body = ink([part(lathe([[0, 0.7], [0.8, 0.6], [1.25, 0], [1.2, -1.6], [0.95, -3.6], [0, -3.7]], 40), C.stone)], { p: [0, 0.1, 0] });
    const pyr = ink([part(new THREE.ConeGeometry(2.6, 3.1, 4), C.sand, { p: [-2.6, -2.9, -3.2], r: [0, 0.6, 0] }), part(new THREE.ConeGeometry(1.9, 2.2, 4), C.sand, { p: [2.7, -3.3, -2.8], r: [0, 0.9, 0] }), part(rbox(9, 0.5, 4, 0.2), '#E2B568', { p: [0, -4.6, -0.6] })]);
    const arms = [-1, 1].map((s) => grp({ p: [1.15 * s, 0, 0.5] }, ink([part(cap(0.3, 1.3), C.noodle, { p: [0, 0, 0.8], r: [PI / 2, 0, 0] }), part(ball(18), C.fur, { p: [0, 0, 1.75], s: 0.34 }), ...range(3, (i) => part(new THREE.TorusGeometry(0.31, 0.05, 8, 24), C.white, { p: [0, 0, 0.3 + i * 0.45] }))])));
    return { g: grp({}, pyr, body, k.g, ...arms), tick(c) { const w = sin(c.t * 1.4); k.g.position.x = 0.1 + w * 0.09; k.g.rotation.z = w * 0.06; body.rotation.z = -w * 0.02; arms.forEach((a, i) => { a.rotation.x = -0.12 + sin(c.t * 1.4 + i * 1.5) * 0.12 - c.kick * 0.8; a.position.x = (i ? 1.15 : -1.15) + w * 0.05; }); k.tick(c, { open: c.kick > 0.1 ? 0.9 : 0 }); } };
  },

  more() {
    const k = cat({ s: 0.36, body: C.chilli });
    const pen = grp({}, ink([part(cyl(0.09, 0.09, 1.7, 14), C.woodDark, { p: [0, 0.95, 0] }), part(cyl(0.12, 0.12, 0.2, 14), C.yolk, { p: [0, 0.2, 0] }), part(new THREE.ConeGeometry(0.15, 0.42, 16), C.nori, { p: [0, -0.05, 0], r: [PI, 0, 0] })]));
    return { g: grp({}, pen, k.g), tick(c) { const u = 0.06 + frac(c.t * 0.085 + 0.2) * 0.86, p = c.go(u); pen.position.set(p[0] + 0.05, p[1] + 0.3, p[2] + 0.3); pen.rotation.z = -0.4 + sin(c.t * 5) * 0.06; k.g.position.set(p[0] + 0.75, p[1] + 0.88 + sin(c.t * 5) * 0.04 + c.kick * 0.5, p[2] - 0.2); k.g.rotation.z = -0.1; k.tick(c, { lx: -0.8, ly: 0.7 }); k.arms.forEach((a) => { a.rotation.x = -0.5; }); } };
  },

  hammock() {
    const palm = (x, s) => [part(tube([[x, -2.2, -0.4], [x + 0.1 * s, -0.6, -0.4], [x + 0.35 * s, 1, -0.4], [x + 0.3 * s, 2.1, -0.4]], 0.2, 30), C.wood), ...range(5, (i) => part(new THREE.TorusGeometry(0.21, 0.04, 6, 18), C.woodDark, { p: [x + 0.06 * i * s, -1.7 + i * 0.75, -0.4], r: FLAT })), part(ball(12), C.woodDark, { p: [x + 0.12 * s, 1.95, 0], s: 0.2 }), part(ball(12), C.woodDark, { p: [x + 0.5 * s, 1.92, -0.1], s: 0.2 })];
    const leaf = merge(part(slab([[0, 0], [0.5, 0.34], [1.3, 0.2], [1.9, -0.45], [1.2, -0.18], [0.5, -0.1]], 0.07, 0.04, true), '#3F8A4C'));
    const crowns = [-3.1, 3.1].map((x) => grp({ p: [x + 0.3 * Math.sign(x), 2.1, -0.4] }, ...range(6, (i) => { const a = (i / 6) * TAU + 0.3; return ink(leaf, { r: [0, a, 0.15], s: 0.95 }); })));
    const isle = ink([part(ball(40), C.sand, { p: [0, -2.22, -0.3], s: [4.6, 0.55, 1.8] }), ...palm(-3.1, -1), ...palm(3.1, 1)]);
    const sl = cat({ p: [-1.05, 0.28, 0.35], r: [0, 0.15, 0.42], s: 0.55 }); sl.head.add(ink([part(slab([[-0.5, 0.18], [0.5, 0.18], [0.42, -0.22], [-0.42, -0.22]], 0.06, 0.06), C.blue)], { p: [0, 0.06, 1.12] }));
    const body = ink([part(ball(30), '#24507A', { s: [1.15, 0.5, 0.55] }), part(ball(16), C.fur, { p: [1.15, 0.05, 0.25], s: [0.3, 0.2, 0.2] }), part(ball(16), C.fur, { p: [1.1, 0.12, -0.2], s: [0.3, 0.2, 0.2] }), part(tube([[0.9, 0, -0.3], [1.5, -0.3, -0.4], [1.7, -0.9, -0.3], [1.45, -1.2, -0.2]], 0.11, 24), C.fur)]);
    const zed = merge(part(slab([[-0.3, 0.3], [0.3, 0.3], [0.3, 0.15], [-0.08, -0.17], [0.3, -0.17], [0.3, -0.32], [-0.3, -0.32], [-0.3, -0.17], [0.08, 0.15], [-0.3, 0.15]], 0.1, 0.03), C.white)), zs = range(3, () => ink(zed));
    const all = grp({}, body, sl.g), drink = ink([part(lathe([[0, -0.35], [0.28, -0.35], [0.34, 0.3], [0.3, 0.3]], 26), C.woodDark), part(cyl(0.3, 0.3, 0.05, 24), C.white, { p: [0, 0.24, 0] }), part(cyl(0.03, 0.03, 0.7, 8), C.chilli, { p: [0.1, 0.5, 0], r: [0, 0, -0.3] })], { p: [1.7, -1.6, 1.2] });
    return { g: grp({}, isle, ...crowns, all, drink, ...zs), tick(c) {
      const p = c.on(0.05), a = sin(c.t * 1.3); all.position.set(0.25, p[1] + 0.52 + c.kick * 0.8 * abs(sin(c.t * 8)), 0.1 + a * 0.4); all.rotation.x = a * 0.08; body.scale.y = 1 + sin(c.t * 1.6) * 0.05; sl.tick(c, { asleep: c.kick < 0.05, open: c.kick > 0.05 ? 0.8 : 0 });
      crowns.forEach((o, i) => { o.rotation.z = sin(c.t * 0.9 + i) * 0.06; o.rotation.y = sin(c.t * 0.5 + i) * 0.1; });
      zs.forEach((z, i) => { const u = frac(c.t * 0.28 + i / 3); z.position.set(-1.15 + u * 0.8 + sin(u * 7) * 0.15, 0.9 + u * 1.15, 0.6); size(z, (0.5 + u * 0.7) * (u > 0.85 ? (1 - u) / 0.15 : min(1, u * 6)) * (c.kick > 0.05 ? 0 : 1)); z.rotation.z = sin(u * 6) * 0.25; });
    } };
  },

  fishing() {
    const k = cat({ p: [-0.5, 4.55, 0], s: 0.68, body: C.yolk, hats: [straw({ p: [0, 0.78, 0], r: [-0.12, 0, 0.06], s: 0.85 })] });
    const boat = grp({ p: [0, 0, 0] }, k.g, ink([part(slab([[-2.1, 0.45], [2.1, 0.45], [1.5, -0.55], [-1.6, -0.55]], 1.1, 0.12), C.chilli), part(box(4.4, 0.16, 1.4), C.white, { p: [0, 0.48, 0] })], { p: [-0.3, 3.55, 0.2] }), ink([part(cap(0.055, 3.1), C.woodDark, { p: [1.3, 4.75, 0.7], r: [0, 0, -1.35] })]));
    const surf = ink([seaGeo(7.6, 0.55, 1.6, C.sky, 0.14, 9)], { p: [-0.2, 2.95, 0.3] });
    const fish = [[C.yolk, -0.4, 1.35, 1, 0.9], [C.pink, 0.7, -0.3, -1, 1.1], [C.leaf, -1.6, -1.6, 1, 0.8], [C.chilli, 0.2, -2.8, -1, 1.25]].map(([c, x, y, d, s]) => ({ x, y, d, s, o: ink(fishGeo(c)) }));
    const bait = grp({}, ink(G.narutoGeo(), { s: 0.42 })), weeds = range(4, (i) => ink([part(tube([[0, 0, 0], [0.15, 0.5, 0], [-0.1, 1, 0], [0.1, 1.6, 0]], 0.1, 20), '#3F8A4C')], { p: [-3 + i * 0.55 + (i > 1 ? 3.6 : 0), -5.4, -0.6], s: 0.8 + (i % 2) * 0.35 }));
    const bubs = range(7, (i) => ink([part(ball(12), C.sky, { s: 0.12 + (i % 3) * 0.04, gloss: 2 })]));
    return { g: grp({}, boat, surf, ...fish.map((f) => f.o), bait, ...weeds, ...bubs), tick(c) {
      boat.position.y = sin(c.t * 1.2) * 0.07; boat.rotation.z = sin(c.t * 0.9) * 0.03; surf.position.x = -0.2 + sin(c.t * 0.8) * 0.15; k.tick(c, { ly: 0.8, lx: 0.5 });
      const b = c.at(c.near(1.4, -3.95)); pin(bait, b, 0.05, 0.25); bait.rotation.z = sin(c.t * 1.8) * 0.3;
      fish.forEach(({ x, y, d, s, o }, i) => { const a = c.t * (0.4 + i * 0.07) + i * 1.8, X = sin(a) * 2.4 + x - 0.4, dir = cos(a) * d; const scare = c.kick * 1.5; o.position.set(X * d - 0.3, y + sin(c.t * 1.5 + i) * 0.14 + scare * sin(i * 3), -0.35 + (i % 2) * 0.9); o.rotation.y = damp(o.rotation.y, dir > 0 ? 0.25 : PI - 0.25, 5, c.dt); o.rotation.z = sin(c.t * 7 + i) * 0.05; o.scale.setScalar(s); });
      weeds.forEach((w, i) => { w.rotation.z = sin(c.t * 1.1 + i) * 0.16; }); bubs.forEach((o, i) => { const u = frac(c.t * 0.16 + i * 0.143); o.position.set(-2 + ((i * 1.7) % 4.4) + sin(u * 12 + i) * 0.15, -5 + u * 7.6, 0.4); });
    } };
  },

  city() {
    const tower = (x, z, w, h, c, lit) => { const out = [part(box(w, h, w), c, { p: [x, -2.45 + h / 2, z] }), part(box(w + 0.1, 0.12, w + 0.1), C.white, { p: [x, -2.45 + h, z] })]; const n = floor(w / 0.3), m = floor(h / 0.42); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) out.push(part(box(0.14, 0.2, 0.04), (i * 7 + j * 3 + lit) % 4 ? C.yolk : C.navy, { p: [x - w / 2 + (i + 0.5) * (w / n), -2.2 + j * 0.42, z + w / 2], gloss: 2 })); return out; };
    const town = ink([part(rbox(9.4, 0.3, 3.4, 0.1), C.nori, { p: [0, -2.55, 0] }), ...[[-4, -0.2, 0.9, 2.3, C.blue], [-2.45, 0, 0.95, 3.3, C.chilli], [-1.35, 0.35, 0.8, 1.5, C.sky], [1.35, 0.35, 0.8, 1.7, C.pink], [2.45, 0, 0.95, 3.1, C.blue], [3.9, -0.2, 0.9, 2.5, C.orange], [-3.3, -1.3, 0.8, 3, C.sky], [3.3, -1.3, 0.8, 3.3, C.white], [0, 0.5, 0.7, 1.1, C.leaf]].flatMap((a, i) => tower(a[0], a[1], a[2], a[3], a[4], i))]);
    const k = cat({ p: [0, 0.6, -1.9], s: 1.55, look: 0.8 });
    const paws = [-1, 1].map((s) => ink(G.pawGeo(), { p: [1.42 * s, -0.9, -0.2], s: 1.35 }));
    const heli = grp({}, ink([part(ball(20), C.leaf, { s: [0.36, 0.24, 0.22], gloss: 0.7 }), part(cap(0.045, 0.5), C.leaf, { p: [-0.5, 0.06, 0], r: [0, 0, PI / 2] }), part(box(0.05, 0.24, 0.05), C.leaf, { p: [-0.8, 0.12, 0] }), part(ball(14), C.sky, { p: [0.18, 0.05, 0.05], s: [0.18, 0.15, 0.18], gloss: 1 })])), rot = ink([part(box(1.1, 0.03, 0.09), C.nori)], { p: [0, 0.3, 0] }); heli.add(rot);
    const beam = grp({}, heli);
    return { g: grp({}, k.g, town, ...paws, beam), tick(c) {
      const st = abs(sin(c.t * 1.1)); k.g.position.y = 0.6 + st * 0.12 + c.kick * 0.5; k.g.rotation.z = sin(c.t * 1.1) * 0.05; town.position.y = c.kick * abs(sin(c.t * 18)) * 0.12; k.tick(c, { open: c.kick > 0.05 ? 1 : 0.35 + 0.15 * sin(c.t * 3), lx: sin(c.t * 0.6) * 0.8, ly: -0.2 });
      paws.forEach((p, i) => { p.position.y = -0.9 + max(0, sin(c.t * 1.1 + i * PI)) * 0.18; }); heli.position.set(sin(c.t * 0.6) * 2.4, 1.75 + sin(c.t * 1.7) * 0.12, 0.5 + cos(c.t * 0.6) * 0.6); heli.rotation.y = cos(c.t * 0.6) > 0 ? 0 : PI; rot.rotation.y = c.t * 24;
    } };
  },

  helter() {
    const H = 7, seg = 8, R = (t) => 2.05 - t * 1.25;
    const tower = ink([...range(seg, (i) => part(cyl(R((i + 1) / seg), R(i / seg), H / seg, 44), i % 2 ? C.white : C.chilli, { p: [0, -4.3 + (i + 0.5) * (H / seg), 0] })), part(cyl(1.15, 1.15, 0.2, 40), C.yolk, { p: [0, 2.8, 0] }), part(cyl(2.3, 2.5, 0.4, 44), C.blue, { p: [0, -4.5, 0] }), ...range(4, (i) => part(cyl(0.07, 0.07, 1.3, 10), C.white, { p: [cos(i * 1.57 + 0.78) * 0.9, 3.4, sin(i * 1.57 + 0.78) * 0.9] })), part(new THREE.ConeGeometry(1.4, 1.1, 40), C.chilli, { p: [0, 4.55, 0] })]);
    const k = cat({ p: [0, 3.35, 0.15], s: 0.44 }), flag = grp({ p: [0, 5.05, 0] }, ink([part(cyl(0.035, 0.035, 0.8, 8), C.nori, { p: [0, 0.35, 0] }), part(slab([[0, 0.7], [0.75, 0.5], [0, 0.28]], 0.05, 0.02), C.yolk)]));
    const eggs = range(4, (i) => { const o = grp({}, ink([part(cyl(0.62, 0.62, 0.12, 26), [C.pink, C.leaf, C.blue, C.yolk][i], { p: [0, -0.32, 0] })]), ink(G.eggGeo(), { s: 0.5 }), ink(eyesGeo(), { p: [0, 0.16, 0.3], s: 0.5 })); return o; });
    return { g: grp({}, tower, k.g, flag, ...eggs), tick(c) { k.tick(c, { open: 0.6 }); flag.rotation.y = sin(c.t * 2) * 0.4; eggs.forEach((o, i) => { const u = frac(c.t * 0.085 + i / 4 + (c.kicks || 0) * 0.13), p = c.go(0.1 + u * 0.82); pin(o, p, 0.62); size(o, min(1, u * 14, (1 - u) * 14) * 0.82); o.rotation.z = sin(c.t * 6 + i) * 0.14; o.rotation.y = p[0] * -0.3; }); } };
  },

  hypno() {
    const n = grp({ p: [0, 0, 0.35] }, ink(G.narutoGeo(), { s: 1.22 })), eyes = ink(eyesGeo(), { p: [0, 0.05, 0.7], s: 1.15 });
    return { g: grp({}, n, eyes), tick(c) { n.rotation.z = -c.t * 1.6 - (c.kicks || 0) * 3; const s = 1 + sin(c.t * 2.2) * 0.06 + c.kick * 0.35; n.scale.setScalar(s); eyes.scale.set(1.15 * s, 1.15 * s * (frac(c.t * 0.21) > 0.96 ? 0.12 : 1), 1.15); eyes.position.x = S.mx * 0.14; eyes.position.y = 0.05 - S.my * 0.12; } };
  },

  kite() {
    const kite = grp({ p: [-0.8, 3.1, 0] }, ink([part(slab([[0, 1.7], [-1.15, 0.25], [0, 0.25]], 0.1, 0.04), C.chilli), part(slab([[0, 1.7], [0, 0.25], [1.15, 0.25]], 0.1, 0.04), C.yolk), part(slab([[-1.15, 0.25], [0, -1.5], [0, 0.25]], 0.1, 0.04), C.blue), part(slab([[1.15, 0.25], [0, 0.25], [0, -1.5]], 0.1, 0.04), C.pink), part(cap(0.05, 3.1), C.wood, { p: [0, 0.1, 0.1] }), part(cap(0.05, 2.2), C.wood, { p: [0, 0.25, 0.1], r: [0, 0, PI / 2] })])); kite.add(ink(eyesGeo(), { p: [0, 0.55, 0.2], s: 0.8 }), ink(G.smileGeo(), { p: [0, 0, 0.2], s: 1.2, line: false }));
    const bows = range(4, (i) => ({ k: 0.72 + i * 0.055, o: ink([part(slab([[0, 0], [0.34, 0.22], [0.34, -0.22]], 0.08, 0.03), [C.chilli, C.yolk, C.blue, C.pink][i]), part(slab([[0, 0], [-0.34, -0.22], [-0.34, 0.22]], 0.08, 0.03), [C.chilli, C.yolk, C.blue, C.pink][i])]) }));
    const k = cat({ s: 0.8, body: C.blue, tail: true }), clouds = [[-3, 4.1, 0.7], [2.7, 3.9, 0.95], [-3.2, -1.2, 0.6]].map(([x, y, s]) => ({ x, o: ink(cloudGeo(), { p: [x, y, -1.4], s }) }));
    return { g: grp({}, ...clouds.map((c) => c.o), kite, ...bows.map((b) => b.o), k.g), tick(c) {
      const p = c.at(c.near(-0.8, 3.05)); pin(kite, p, 0.1, 0.1); kite.rotation.z = 0.45 + sin(c.t * 1.1) * 0.22 + c.kick * 6.28 * (1 - c.kick) ; kite.rotation.y = sin(c.t * 0.8) * 0.4;
      bows.forEach((b, i) => { const q = c.go(b.k); pin(b.o, q, 0, 0.12); b.o.rotation.z = q.a + PI / 2 + sin(c.t * 4 + i) * 0.3; });
      const h = c.at(c.near(1.75, -2.5)), lift = max(0, sin(c.t * 0.9)) * 0.7 + c.kick * 0.8; k.g.position.set(2.75 + sin(c.t * 0.9) * 0.12, h[1] - 0.45 + lift * 0.35, 0.3); k.g.rotation.z = 0.12 + sin(c.t * 1.8) * 0.1 * (0.5 + lift); k.arms.forEach((a) => { a.rotation.x = -0.9 + sin(c.t * 1.8) * 0.15; }); k.tick(c, { lx: -0.6, ly: -0.9, open: lift > 0.55 ? 0.7 : 0 });
      clouds.forEach(({ x, o }, i) => { o.position.x = x + sin(c.t * 0.25 + i) * 0.5; });
    } };
  },

  heart() {
    const prop = grp({ p: [0.62, 0, 0] }, ink([part(box(0.05, 1, 0.12), C.woodDark), part(ball(12), C.yolk, { s: 0.11 })])), k = cat({ p: [0.02, 0.32, 0], s: 0.3, look: 0.5 });
    k.head.add(ink([part(ball(26), C.woodDark, { s: [1.3, 0.75, 1.14], p: [0, 0.45, -0.08] }), ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.34, 0.1, 10, 26), C.yolk, { p: [0.42 * s, 0.72, 0.92], r: [-0.4, 0, 0] }))]));
    const plane = grp({}, ink([part(cap(0.27, 0.72), C.chilli, { r: [0, 0, PI / 2], gloss: 0.6 }), part(slab([[-0.62, 0.05], [-0.95, 0.55], [-0.7, 0.55], [-0.42, 0.1]], 0.08, 0.03), C.chilli), part(rbox(0.5, 0.08, 2.1, 0.03), C.yolk, { p: [0.08, 0.34, 0], r: [0.0, 0, 0] }), part(rbox(0.5, 0.08, 2.1, 0.03), C.yolk, { p: [0.08, -0.24, 0] }), part(cyl(0.13, 0.13, 0.4, 14), C.nori, { p: [0.05, -0.42, 0.2], r: FLAT })]), k.g, prop);
    const clouds = [[-3.4, 1.4, 0.55], [3.3, 1.5, 0.6], [-3.1, -0.5, 0.4], [3.1, -0.4, 0.42]].map(([x, y, s]) => ({ x, o: ink(cloudGeo(), { p: [x, y, -1.2], s }) })), hearts = range(5, () => ink([part(slab([[0, -0.95], [0.55, -0.42], [0.95, 0.15], [0.86, 0.62], [0.45, 0.78], [0, 0.42], [-0.45, 0.78], [-0.86, 0.62], [-0.95, 0.15], [-0.55, -0.42]], 0.3, 0.12, true), C.pink, { gloss: 1 })]));
    const ch = grp({ p: [0, 0.05, 0] }, ink(G.chashuGeo(), { s: 0.72 }), ink(eyesGeo(), { p: [0, 0.12, 0.3], s: 0.7 }));
    return { g: grp({}, ...clouds.map((c) => c.o), ch, plane, ...hearts), tick(c) {
      const p = c.go(0.02 + frac(c.t * 0.1) * 0.96); plane.position.set(p[0], p[1], p[2] + 0.6); plane.rotation.z = p.a; plane.rotation.x = 0.35 + sin(c.t * 2) * 0.1; prop.rotation.x = c.t * 30; k.tick(c);
      ch.position.y = 0.05 + sin(c.t * 1.6) * 0.08; ch.rotation.z = sin(c.t * 1.2) * 0.12; ch.scale.setScalar(1 + c.kick * 0.3); clouds.forEach(({ x, o }, i) => { o.position.x = x + sin(c.t * 0.3 + i) * 0.3; });
      hearts.forEach((h, i) => { const u = frac(c.t * 0.3 + i / 5); h.position.set((i - 2) * 0.4 + sin(u * 6 + i) * 0.2, 0.5 + u * 1.6, 0.6); size(h, sin(u * PI) * (0.1 + c.kick * 0.2)); });
    } };
  },

  dna() {
    const rungs = range(13, (i) => { const y = 4 - i * 0.63, a = ((4.2 - y) / 8.1) * TAU * 1.75, cs = [[C.leaf, C.pink], [C.yolk, C.blue], [C.pink, C.yolk]][i % 3]; return { y, a, o: ink([part(cap(0.13, 1.2), cs[0], { p: [0.75, 0, 0], r: [0, 0, PI / 2] }), part(cap(0.13, 1.2), cs[1], { p: [-0.75, 0, 0], r: [0, 0, PI / 2] })]) }; });
    const fam = [cat({ p: [-3.3, -3, 0.5], s: 0.85, look: 1.2 }), cat({ p: [3.2, -3.3, 0.5], s: 0.62, look: 1.2 })];
    fam[1].head.add(ink([part(new THREE.TorusGeometry(0.2, 0.08, 8, 20), C.yolk, { p: [0, -0.46, 1.2] }), part(cyl(0.2, 0.2, 0.08, 20), C.blue, { p: [0, -0.46, 1.1], r: FLAT })])); fam[0].head.add(ink([part(slab([[0, 0], [0.5, 0.34], [0.5, -0.34]], 0.16, 0.06), C.blue), part(slab([[0, 0], [-0.5, -0.34], [-0.5, 0.34]], 0.16, 0.06), C.blue), part(ball(12), C.blue, { s: 0.17 })], { p: [0, -1.05, 0.75] }));
    return { g: grp({}, ...rungs.map((r) => r.o), ...fam.map((f) => f.g)), init(c) { c.spin = 0; }, tick(c) {
      c.spin = S.reduced ? 0 : sin(c.t * 0.45) * 2.2 + c.kick * 1.5;
      rungs.forEach(({ y, a, o }) => { o.position.y = y; o.rotation.y = -(a + c.spin * twist(y)); });
      fam.forEach((f, i) => { f.tick(c); f.g.position.y = [-3, -3.3][i] + abs(sin(c.t * 1.8 + i)) * 0.14 + c.kick * 0.4; });
    } };
  },

  storm() {
    const house = ink([part(box(1, 0.8, 0.9), C.white), part(new THREE.ConeGeometry(0.92, 0.62, 4), C.chilli, { p: [0, 0.7, 0], r: [0, PI / 4, 0] }), part(box(0.26, 0.42, 0.06), C.blue, { p: [0, -0.18, 0.46] })]);
    const chair = ink([part(box(0.8, 0.12, 0.8), C.wood), part(box(0.8, 0.9, 0.12), C.wood, { p: [0, 0.45, -0.36] }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(box(0.1, 0.7, 0.1), C.woodDark, { p: [0.33 * x, -0.38, 0.33 * z] }))]);
    const k = cat({ s: 0.62, body: C.blue }), stuff = [house, ink(TOPS.egg(), { s: 0.55 }), k.g, chair, ink(fishGeo(C.pink)), ink(G.bowlGeo(C.chilli, C.white), { s: 0.42 }), ink(TOPS.nori(), { s: 0.5 })].map((o, i) => ({ o, y: [2.2, 0.2, 1.3, -0.9, -1.8, 2.7, 0.9][i], a: i * 2.3 }));
    const dust = range(5, (i) => ink(cloudGeo(), { p: [(i - 2) * 0.85, -3.55 - (i % 2) * 0.15, 0.6 - (i % 2)], s: 0.55 }));
    const clouds = [ink(cloudGeo(), { p: [-2.6, 3.15, -1.5], s: 1.1 }), ink(cloudGeo(), { p: [2.5, 3.2, -1.8], s: 1.2 })], bolt = ink([part(slab([[0.1, 1], [-0.5, -0.1], [-0.05, -0.1], [-0.3, -1.1], [0.5, 0.2], [0.05, 0.2], [0.45, 1]], 0.14, 0.05), C.yolk, { gloss: 2 })], { p: [-3.6, 1.7, 0.5] });
    return { g: grp({}, ...stuff.map((s) => s.o), ...dust, ...clouds, bolt), tick(c) {
      c.sp = (c.sp || 0) + c.dt * (1.7 + c.kick * 6) * (S.reduced ? 0.2 : 1);
      stuff.forEach(({ o, y, a }, i) => { const Y = y + sin(c.t * 0.8 + i) * 0.4, R = 0.9 + ((Y + 3.4) / 6.4) * 3.1, q = a + c.sp * (1.2 - y * 0.1); o.position.set(cos(q) * R + sin(c.t * 2.2 + Y * 0.9) * 0.4, Y, sin(q) * R * 0.8); o.rotation.set(sin(c.t * 1.3 + i) * 0.5, -q, c.t * (0.7 + (i % 3) * 0.3)); }); k.g.rotation.set(0, sin(c.t) * 0.4, sin(c.t * 1.4) * 0.8); k.tick(c, { open: 0.9, lx: 0, ly: 0 });
      dust.forEach((d, i) => { d.scale.setScalar(0.5 + abs(sin(c.t * 3 + i)) * 0.16); d.position.x = (i - 2) * 0.85 + sin(c.t * 2 + i) * 0.15; }); const f = max(c.kick, frac(c.t * 0.3) < 0.07 ? 1 : 0); bolt.visible = f > 0.15;
    } };
  },

  stairs() {
    const st = [[-3.1, 1.35, 3], [-1.4, 0.55, 1.7], [0.3, -0.25, 1.7], [2, -1.05, 1.7], [4, -1.85, 2.3]];
    const stairs = ink([...st.map(([x, y, w], i) => part(box(i === 0 ? 3.2 : w, y + 2.75 - 0.55, 2.2), i % 2 ? C.white : C.yolk, { p: [i === 0 ? -3.85 : x, (y - 0.55 - 2.75) / 2, -0.1] })), ...st.map(([x, y, w], i) => part(box((i === 0 ? 3.2 : w) + 0.08, 0.14, 2.36), C.chilli, { p: [i === 0 ? -3.85 : x, y - 0.55, -0.1] }))]);
    const k = cat({ s: 0.36, body: C.chilli, tail: true }), sign = ink([part(rbox(1.15, 1.5, 0.14, 0.12), C.nori), part(slab([[0, 0.35], [0.35, -0.1], [-0.35, -0.1]], 0.1, 0.03), C.white, { p: [0, 0.28, 0.08] }), part(slab([[0, -0.35], [0.35, 0.1], [-0.35, 0.1]], 0.1, 0.03), C.white, { p: [0, -0.3, 0.08] })], { p: [2.4, 1.35, -0.8] });
    return { g: grp({}, stairs, k.g, sign), tick(c) {
      const u = frac(c.t * 0.11) * 4, i = min(3, floor(u)), f = u - i, a = st[i], b = st[i + 1], h = clamp((f - 0.45) / 0.55, 0, 1); k.g.position.set((i ? a[0] : -3.1) + ((i === 3 ? 3.4 : b[0]) - (i ? a[0] : -3.1)) * h, a[1] + (b[1] - a[1]) * h + sin(h * PI) * 0.75 + 0.13 + c.kick * 0.5, 1.15); k.g.scale.y = 0.36 * (1 - 0.12 * sin(clamp(f / 0.4, 0, 1) * PI)); k.g.rotation.y = 0.5; k.arms.forEach((m) => { m.rotation.x = -0.4 - sin(h * PI) * 1.2; }); k.tick(c); sign.rotation.z = sin(c.t * 1.3) * 0.05;
    } };
  },

  wires() {
    const pole = (x) => [part(cyl(0.12, 0.15, 4.4, 16), C.woodDark, { p: [x, -0.65, -0.25] }), part(box(1.5, 0.15, 0.15), C.woodDark, { p: [x, 0.95, -0.25] }), part(box(1.1, 0.13, 0.13), C.woodDark, { p: [x, 0.5, -0.25] }), ...[-0.6, 0, 0.6].map((d) => part(cyl(0.07, 0.09, 0.2, 12), C.white, { p: [x + d, 1.1, -0.25] }))];
    const poles = ink([...pole(-2.9), ...pole(2.9)]), wire2 = ink([part(tube([[-6, 0.9, -0.4], [-2.9, 1.2, -0.4], [0, 0.55, -0.6], [2.9, 1.2, -0.4], [6, 0.9, -0.4]], 0.025, 60), C.nori)], { line: false });
    const bird = (c) => { const w = [-1, 1].map((s) => grp({ p: [0.24 * s, 0.1, 0] }, ink([part(ball(14), c, { p: [0.12 * s, -0.08, 0], s: [0.2, 0.14, 0.16] })]))); return { w, o: grp({}, ink([part(ball(24), c, { s: [0.33, 0.35, 0.31] }), part(ball(18), C.white, { p: [0, -0.1, 0.12], s: [0.23, 0.22, 0.22] }), part(new THREE.ConeGeometry(0.08, 0.2, 12), C.orange, { p: [0, 0.04, 0.36], r: [PI / 2, 0, 0] }), part(box(0.16, 0.28, 0.06), c, { p: [0, -0.3, -0.22], r: [0.5, 0, 0] })]), ink(eyesGeo(), { p: [0, 0.14, 0.24], s: 0.38 }), ...w) }; };
    const cols = [C.chilli, C.yolk, C.pink, C.leaf, C.sky, C.orange, C.white], birds = [-2.2, -1.55, -0.95, 0.1, 0.72, 1.35, 2.2].map((x, i) => ({ x, i, h: 0, v: 0, ...bird(cols[i]) }));
    const k = cat({ p: [-0.3, -1.45, 0.8], s: 0.46, body: C.chilli });
    return { g: grp({}, wire2, poles, ...birds.map((b) => b.o), k.g), tick(c) {
      const spook = c.kick > 0.25 || S.grabbing || abs(S.vel) > 60;
      birds.forEach((b) => { const p = c.on(b.x), go = spook ? 1 : 0; b.h = damp(b.h, go, go ? 3.2 + (b.i % 3) : 1.1 + (b.i % 3) * 0.3, c.dt); const f = b.h, s = b.i % 2 ? 1 : -1; b.o.position.set(p[0] + s * f * (1 + b.i * 0.3) + sin(c.t * 5 + b.i) * 0.2 * f, p[1] + 0.42 + f * (1.6 + (b.i % 3) * 0.5) + (f < 0.05 ? max(0, sin(c.t * 1.3 + b.i * 2) - 0.92) * 2 : 0), p[2] + f * 0.6); b.o.rotation.y = f < 0.1 ? sin(c.t * 0.7 + b.i * 1.9) * 0.6 : s * 0.8; b.o.rotation.z = sin(c.t * 2 + b.i) * 0.06; b.w.forEach((w, j) => { w.rotation.z = (j ? 1 : -1) * f * (0.4 + sin(c.t * 38 + b.i) * 0.9); }); });
      k.g.position.y = -1.45 + abs(sin(c.t * 1.4)) * 0.12; k.tick(c, { ly: -1, lx: sin(c.t * 0.5) * 0.6, open: spook ? 0.8 : 0 });
    } };
  },

  lasso() {
    const k = cat({ p: [-0.15, -1.1, 0], s: 1.05, body: C.chilli, look: 0.7, tail: true });
    k.head.add(ink([part(lathe([[0, 1.02], [0.45, 1.12], [0.78, 0.95], [0.92, 0.1], [1.3, 0.02], [1.75, 0.22], [1.8, 0.14], [1.3, -0.1], [0, -0.1]], 44), C.wood, { s: [1.1, 1, 0.9] }), part(cyl(0.94, 0.97, 0.2, 40), C.chilli, { p: [0, 0.22, 0], s: [1.1, 1, 0.9] }), part(starGeo().clone(), C.yolk, { p: [0, 0.32, 0.92], s: 0.22 })], { p: [0, 0.82, 0], r: [-0.14, 0, 0.07] }));
    const cactus = (h, c = '#3F8A4C') => ink([part(cap(0.36, h), c), part(cap(0.21, 0.5), c, { p: [0.62, 0.2, 0], r: [0, 0, PI / 2] }), part(cap(0.21, 0.6), c, { p: [0.85, 0.55, 0] }), part(cap(0.19, 0.4), c, { p: [-0.55, -0.15, 0], r: [0, 0, PI / 2] }), part(cap(0.19, 0.5), c, { p: [-0.75, 0.15, 0] }), part(ball(12), C.pink, { p: [0, h / 2 + 0.4, 0], s: 0.18 })]);
    const cs = [cactus(1.9), cactus(1.3)]; cs[0].position.set(3.2, -2, -0.5); cs[1].position.set(-3.6, -2.2, -0.9); cs[0].add(ink(eyesGeo(), { p: [0, 0.4, 0.33], s: 0.7 }));
    const ground = ink([part(ball(40), C.sand, { s: [4.8, 0.7, 2], p: [0, -3.35, -0.3] })]), tumble = ink(range(4, (i) => part(new THREE.TorusGeometry(0.4, 0.05, 6, 24), C.woodDark, { r: [i * 0.8, i * 1.1, 0] })));
    return { g: grp({}, ground, k.g, ...cs, tumble), tick(c) {
      k.g.rotation.z = sin(c.t * 5) * 0.04; k.arms[0].rotation.x = -1.7 + sin(c.t * 5) * 0.22; k.arms[0].rotation.z = -0.35; k.arms[1].rotation.x = -0.1 + sin(c.t * 2) * 0.06; k.tick(c); k.g.position.y = -1.1 + abs(sin(c.t * 2.5)) * 0.06 + c.kick * abs(sin(c.t * 9)) * 0.9;
      const u = frac(c.t * 0.12); tumble.position.set(-5 + u * 10, -2.45 + abs(sin(u * 22)) * 0.35, 1.4); tumble.rotation.z = -u * 26; cs.forEach((o, i) => { o.rotation.z = sin(c.t * 5 + i) * 0.03 + sin(c.t * 20) * 0.1 * c.kick; });
    } };
  },

  hat() {
    const k = cat({ p: [-0.15, 0, -0.35], s: 0.82, ear: 'bunny' });
    const hat = ink([part(lathe([[0, -1.6], [1.3, -1.6], [1.45, 0.9], [2.3, 0.95], [2.36, 1.12], [1.35, 1.12], [1.2, 0.6]], 50), C.nori, { gloss: 0.7 }), part(cyl(1.44, 1.49, 0.5, 50), C.chilli, { p: [0, 0.3, 0] })], { p: [0, -2.25, 0] });
    const table = ink([part(cyl(3.1, 3.1, 0.25, 50), C.blue, { p: [0, -4, 0] }), ...range(12, (i) => part(cyl(0.3, 0.12, 0.5, 14), i % 2 ? C.yolk : C.blue, { p: [cos((i / 12) * TAU) * 2.85, -4.3, sin((i / 12) * TAU) * 2.85] }))]);
    const wand = grp({ p: [-3.2, -1.2, 1] }, ink([part(cyl(0.1, 0.1, 2.3, 14), C.nori), part(cyl(0.11, 0.11, 0.4, 14), C.white, { p: [0, 1.1, 0] })])), sp = range(8, () => ink(sparkGeo(), { line: false }));
    const doves = [-1, 1].map((s) => { const w = [-1, 1].map((q) => grp({ p: [0, 0.1, 0.1 * q] }, ink([part(slab([[-0.25, 0], [0.3, 0], [-0.3, 0.75]], 0.06, 0.03), C.white)]))); return { s, w, o: grp({}, ink([part(ball(20), C.white, { s: [0.42, 0.26, 0.24] }), part(ball(16), C.white, { p: [0.36, 0.18, 0], s: 0.19 }), part(new THREE.ConeGeometry(0.06, 0.18, 10), C.orange, { p: [0.6, 0.17, 0], r: [0, 0, -PI / 2] }), part(ball(8), C.nori, { p: [0.42, 0.22, 0.16], s: 0.035 }), part(slab([[0, 0.12], [-0.5, 0.22], [-0.5, -0.18], [0, -0.1]], 0.05, 0.02), C.white, { p: [-0.32, 0, 0] })]), ...w) }; });
    return { g: grp({}, table, k.g, hat, wand, ...sp, ...doves.map((d) => d.o)), tick(c) {
      const up = 0.5 + 0.5 * sin(c.t * 0.9), y = -0.75 + min(1, up * 1.5) * 0.85 - (c.kick > 0.75 ? 1 : 0); k.g.position.y = damp(k.g.position.y, y, 9, c.dt); k.tick(c, { lx: S.mx || sin(c.t * 0.7) }); wand.rotation.z = 0.5 + sin(c.t * 2.2) * 0.25; hat.rotation.z = sin(c.t * 24) * 0.05 * c.kick;
      sp.forEach((s, i) => { const u = frac(c.t * 0.5 + i / 8), a = i * 2.4; s.position.set(-2.7 + cos(a) * u * 1.3 + (c.kick > 0.05 ? cos(a) * c.kick * 2 : 0), -0.2 + sin(a) * u * 1.3 + u * 0.4, 1.3); size(s, sin(u * PI) * 0.2); s.rotation.z = c.t + i; });
      doves.forEach(({ s, w, o }) => { const a = c.t * 0.7 + s; o.position.set(2.9 * s + sin(a) * 0.5, s > 0 ? 0.7 + cos(a * 1.3) * 0.3 : 3.9 + cos(a) * 0.2, 0.8); o.scale.set(-s, 1, 1); w.forEach((q, j) => { q.rotation.x = (j ? -1 : 1) * (0.5 + sin(c.t * 11 + s) * 0.7); }); });
    } };
  },

  knot() {
    const face = grp({ p: [0, 0.2, 1.4] }, ink(eyesGeo(), { s: 1.35 }), ink([-1, 1].map((s) => part(cap(0.07, 0.42), C.nori, { p: [0.36 * s, 0.62, 0.05], r: [0, 0, PI / 2 + 0.32 * s] })), { line: false }));
    const qm = merge(part(tube([[-0.42, 0.55, 0], [-0.3, 0.95, 0], [0.12, 1.08, 0], [0.45, 0.78, 0], [0.32, 0.35, 0], [0, 0.1, 0], [0, -0.22, 0]], 0.15, 40), C.yolk, { gloss: 0.6 }), part(ball(14), C.yolk, { p: [0, -0.62, 0], s: 0.19 })), qs = [[-3.5, 2.4], [3.5, 2.7], [-3.4, -2.6], [3.6, -2.4]].map(([x, y], i) => ({ x, y, o: ink(qm, { s: 0.7 + (i % 2) * 0.25 }) }));
    return { g: grp({}, face, ...qs.map((q) => q.o)), tick(c) { face.position.x = S.mx * 0.25; face.position.y = 0.2 - S.my * 0.2; face.scale.set(1, frac(c.t * 0.23) > 0.96 ? 0.15 : 1, 1); face.rotation.z = sin(c.t * 0.9) * 0.08; qs.forEach(({ x, y, o }, i) => { o.position.set(x, y + sin(c.t * 1.2 + i * 1.6) * 0.25, 0.4); o.rotation.z = sin(c.t * 0.9 + i) * 0.25; o.rotation.y = sin(c.t * 0.7 + i) * 0.6 + c.kick * 6.28; }); } };
  },

  rope() {
    const cliff = (s) => [part(box(3, 3, 2), C.stone, { p: [5.4 * s, -1.35, 0] }), part(box(3.1, 0.3, 2.1), C.leaf, { p: [5.4 * s, 0.1, 0] })];
    const cliffs = ink([...cliff(-1), ...cliff(1)]), clouds = [[-2.2, -1.75, 0.75, 0.6], [0.6, -1.95, 1, -0.6], [2.7, -1.6, 0.6, 0.8], [-3.3, 1.4, 0.5, -2]].map(([x, y, s, z]) => ({ x, o: ink(cloudGeo(), { p: [x, y, z], s }) }));
    const wheel = grp({}, ink([part(new THREE.TorusGeometry(0.36, 0.07, 10, 36), C.nori), ...range(3, (i) => part(cyl(0.022, 0.022, 0.7, 6), C.grey, { r: [0, 0, (i * PI) / 3] }))]));
    const k = cat({ p: [0, 1.62, 0], s: 0.52, body: C.pink });
    const brolly = grp({ p: [0.72, 1.75, 0.35] }, ink([part(cyl(0.03, 0.03, 1.7, 8), C.woodDark, { p: [0, 0.55, 0] }), ...range(8, (i) => part(new THREE.SphereGeometry(0.85, 10, 10, (i / 8) * TAU, TAU / 8, 0, PI / 2.3), i % 2 ? C.white : C.chilli, { p: [0, 0.72, 0] }))]));
    const rig = grp({ s: 0.7 }, wheel, ink([part(box(0.09, 0.55, 0.09), C.chilli, { p: [0, 0.3, 0] }), part(rbox(0.6, 0.12, 0.32, 0.05), C.chilli, { p: [0, 0.6, 0] })]), k.g, brolly);
    return { g: grp({}, cliffs, ...clouds.map((c) => c.o), rig), init(c) { c.catX = 0; }, tick(c) {
      const o = c.catX; c.catX = S.reduced ? 0 : sin(c.t * 0.42) * 2.1; const p = c.on(c.catX), w = sin(c.t * 1.9) * 0.09 + sin(c.t * 3.1) * 0.04 + sin(c.t * 11) * 0.28 * c.kick;
      rig.position.set(c.catX, p[1] + 0.4, p[2]); rig.rotation.z = w; wheel.rotation.z -= (c.catX - o) / 0.4; brolly.rotation.z = -w * 3.2 - 0.12; k.arms.forEach((a, i) => { a.rotation.x = -0.9 + sin(c.t * 3 + i * PI) * 0.3; a.rotation.z = (i ? 1 : -1) * 0.5; }); k.tick(c, { ly: 0.7, lx: Math.sign(c.catX - o) * 0.6, open: c.kick > 0.05 ? 0.9 : 0 });
      clouds.forEach(({ x, o: q }, i) => { q.position.x = x + sin(c.t * 0.3 + i * 1.7) * 0.5; });
    } };
  },
};

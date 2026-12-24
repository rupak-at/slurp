import * as THREE from 'three';
import { part, merge, PAL } from './toon.jsx';

export const V3 = (a) => new THREE.Vector3(...a);
export const ball = (d = 28) => new THREE.SphereGeometry(1, d, Math.round(d * 0.7));
export const tube = (pts, r, seg = 40, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3), closed), seg, r, 10, closed);
// Profiles may be drawn in either direction; the outside always ends up facing out
export const lathe = (pts, seg = 56) => {
  let area = 0;
  pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; area += x * v - u * y; });
  return new THREE.LatheGeometry((area < 0 ? [...pts].reverse() : pts).map((p) => new THREE.Vector2(...p)), seg);
};
export const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 16);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a, b, h, s = 40) => new THREE.CylinderGeometry(a, b, h, s);
export const spiral = (r0, r1, turns, y, t, n = 60) => tube(Array.from({ length: n }, (_, i) => {
  const k = i / (n - 1), a = k * turns * Math.PI * 2, r = r0 + (r1 - r0) * k;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}), t, n * 2);

export const once = (fn) => { let v; return () => (v ||= fn()); };

/* ---------- Toppings (each about 2 units wide, facing +z) ---------- */
export const FLAT = [Math.PI / 2, 0, 0]; // lay a disc towards the viewer

function wavyDisc(r, depth, waves, amp) {
  const sh = new THREE.Shape();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2, q = r + Math.cos(a * waves) * amp;
    i ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(q, 0);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export const eggGeo = once(() => {
  const half = new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  return merge(
    part(half, '#F3C58E', { r: [-Math.PI / 2, 0, 0], s: [0.78, 0.7, 1] , gloss: 0.6 }),
    part(new THREE.CircleGeometry(1, 48), PAL.white, { s: [0.78, 1, 1] }),
    part(ball(), PAL.orange, { p: [0, -0.12, -0.05], s: [0.47, 0.49, 0.24], gloss: 1 }),
  );
});
export const narutoGeo = once(() => merge(
  part(wavyDisc(0.86, 0.3, 12, 0.07), PAL.white),
  part(spiral(0.08, 0.6, 2.1, 0, 0.075), PAL.pink, { r: FLAT, p: [0, 0, 0.21] }),
  part(spiral(0.08, 0.6, 2.1, 0, 0.075), PAL.pink, { r: [-Math.PI / 2, 0, 0], p: [0, 0, -0.21] }),
));
export const chashuGeo = once(() => merge(
  part(cyl(0.92, 0.92, 0.3, 48), '#C46A45', { r: FLAT, s: [1, 1, 0.92] }),
  part(cyl(0.84, 0.84, 0.34, 48), PAL.pork, { r: FLAT, s: [1, 1, 0.92] }),
  part(spiral(0.12, 0.7, 1.7, 0, 0.1), PAL.porkFat, { r: FLAT, p: [0, 0, 0.14], s: [1, 0.6, 0.92], gloss: 0.5 }),
  part(spiral(0.12, 0.7, 1.7, 0, 0.1), PAL.porkFat, { r: [-Math.PI / 2, 0, 0], p: [0, 0, -0.14], s: [1, 0.6, 0.92] }),
));
export const noriGeo = once(() => {
  const sheet = (dx, dz, rz) => {
    const g = new THREE.BoxGeometry(1.25, 1.6, 0.05, 14, 14, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 2.1 + dx) * 0.12 + Math.cos(p.getY(i) * 1.7) * 0.08);
    g.computeVertexNormals();
    return part(g, dx ? '#2F6B4A' : '#23523A', { p: [dx, dx * 0.2, dz], r: [0, 0, rz] });
  };
  return merge(sheet(0, 0.12, 0.12), sheet(0.26, -0.16, -0.14));
});
export const scallionGeo = once(() => {
  const out = [];
  [[0, 0, 0.2, 1, 0], [-0.62, 0.42, -0.1, 0.72, 0.7], [0.6, 0.46, -0.1, 0.66, -0.6], [-0.5, -0.52, 0.05, 0.62, -0.5], [0.58, -0.45, 0.1, 0.74, 0.5]].forEach(([x, y, z, s, a]) => {
    const p = [x, y, z], r = [1.2 + a * 0.5, a, 0];
    out.push(part(cyl(0.4, 0.4, 0.34, 30).toNonIndexed(), PAL.leaf, { p, r, s }));
    out.push(part(new THREE.TorusGeometry(0.3, 0.075, 10, 30), PAL.leafPale, { p, r: [r[0] - Math.PI / 2, r[1], 0], s: [s, s, s * 2.6] }));
  });
  return merge(out);
});
export const chilliGeo = once(() => {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.75, 0.42, 0], [-0.35, 0.34, 0], [0.2, 0.05, 0], [0.62, -0.42, 0], [0.78, -0.86, 0]].map(V3)), 50, 1, 20);
  const p = g.attributes.position, pc = g.parameters.path;
  for (let i = 0; i <= 50; i++) {
    const c = pc.getPointAt(i / 50), t = i / 50, r = 0.29 * Math.sqrt(Math.min(1, t * 12 + 0.12)) * (1 - t) ** 0.55 + 0.012;
    for (let j = 0; j <= 20; j++) { const k = i * 21 + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r); }
  }
  g.computeVertexNormals();
  return merge(
    part(g, PAL.chilli, { gloss: 1 }),
    part(ball(), PAL.leaf, { p: [-0.76, 0.42, 0], s: [0.15, 0.3, 0.3], r: [0, 0, -0.1] }),
    part(tube([[-0.8, 0.43, 0], [-1.02, 0.52, 0], [-1.14, 0.76, 0]], 0.07, 16), PAL.leaf),
  );
});

/* ---------- Bowl: rim radius 1.6, base at y = -1.25 ---------- */
export const bowlGeo = (color, trim) => {
  const out = [
    part(lathe([[0, -1.25], [0.72, -1.25], [0.74, -1.02], [0.95, -0.92], [1.36, -0.5], [1.58, 0.05], [1.66, 0.42], [1.7, 0.46], [1.62, 0.5], [1.54, 0.4], [1.46, 0.0], [1.2, -0.45], [0.6, -0.8], [0, -0.85]]), color, { gloss: 0.8 }),
    part(lathe([[1.605, 0.12], [1.655, 0.32], [1.675, 0.32], [1.625, 0.12]]), trim),
  ];
  // Key-pattern blocks round the belly
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    out.push(part(box(0.2, 0.2, 0.05), trim, { p: [Math.sin(a) * 1.475, -0.2, Math.cos(a) * 1.475], r: [0.42, a, 0, 'YXZ'], s: 1 }));
  }
  return merge(out);
};
export const discGeo = once(() => { const g = new THREE.CircleGeometry(1.52, 56); g.rotateX(-Math.PI / 2); return g; });
export const stickGeo = once(() => merge(
  part(cyl(0.075, 0.045, 4.2, 14), '#7A2A1C', { gloss: 0.8 }),
  part(cyl(0.078, 0.075, 0.5, 14), PAL.yolk, { p: [0, 1.7, 0] }),
));
export const cubeNoodles = once(() => {
  const out = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.35 + (i % 4) * 0.24;
    const g = tube(Array.from({ length: 9 }, (_, k) => { const t = a + k * 0.42; return [Math.cos(t) * r, 0.03 + Math.sin(k * 1.4 + i) * 0.05, Math.sin(t) * r]; }), 0.085, 30);
    out.push(part(g, PAL.noodle));
  }
  return merge(out);
});

/* ---------- The chef (original character). Head radius ~1.2 ---------- */
export const headGeo = once(() => {
  const out = [
    part(ball(48), PAL.fur, { s: [1.24, 1.02, 1.06] }),
    part(ball(), PAL.fur, { p: [-0.62, -0.38, 0.42], s: [0.62, 0.52, 0.56] }),
    part(ball(), PAL.fur, { p: [0.62, -0.38, 0.42], s: [0.62, 0.52, 0.56] }),
    // calico patches sit just proud of the skull
    part(new THREE.SphereGeometry(1, 30, 14, 0, Math.PI * 2, 0, 0.62), PAL.orange, { s: [1.255, 1.035, 1.075], r: [0.35, 0, -0.75] }),
    part(new THREE.SphereGeometry(1, 30, 14, 0, Math.PI * 2, 0, 0.5), '#4A3A3A', { s: [1.255, 1.035, 1.075], r: [-0.5, 0, 0.8] }),
    part(ball(16), PAL.pink, { p: [0, -0.2, 1.1], s: [0.095, 0.065, 0.06], gloss: 1 }),
  ];
  for (const s of [-1, 1]) {
    out.push(part(ball(16), '#FFB3BE', { p: [0.8 * s, -0.27, 0.82], s: [0.2, 0.12, 0.08], r: [0, 0.7 * s, 0] }));
    for (const k of [0, 1]) out.push(part(cap(0.006, 0.72), PAL.nori, { p: [1.36 * s, -0.2 - k * 0.2, 0.6], r: [0, 0, Math.PI / 2 + s * (0.16 - k * 0.34)] }));
  }
  return merge(out);
});
export const earGeo = (dark) => merge(
  part(new THREE.ConeGeometry(0.44, 0.86, 28, 6), dark, { s: [1, 1, 0.55] }),
  part(new THREE.ConeGeometry(0.27, 0.56, 24, 4), PAL.pink, { p: [0, -0.08, 0.14], s: [1, 1, 0.5] }),
);
export const bandGeo = once(() => {
  const ring = new THREE.TorusGeometry(1, 0.1, 12, 60); ring.rotateX(Math.PI / 2);
  return merge(
    part(ring, PAL.chilli, { s: [1.13, 1.2, 0.97], p: [0, 0.44, 0] }),
    part(ball(16), PAL.chilli, { p: [1.05, 0.5, 0.5], s: 0.16 }),
    part(cap(0.09, 0.4), PAL.chilli, { p: [1.28, 0.66, 0.5], r: [0, 0, -0.9] }),
    part(cap(0.09, 0.36), PAL.chilli, { p: [1.26, 0.32, 0.5], r: [0, 0, -2.1] }),
  );
});
export const eyeGeo = once(() => merge(
  part(ball(24), '#1B1320', { s: [0.19, 0.26, 0.09], gloss: 0 }),
  part(ball(16), '#C2611F', { p: [0, -0.1, 0.05], s: [0.13, 0.12, 0.055], gloss: 2 }),
  part(ball(12), '#FFFFFF', { p: [-0.06, 0.11, 0.075], s: [0.075, 0.085, 0.03], gloss: 2 }),
  part(ball(12), '#FFFFFF', { p: [0.075, -0.09, 0.08], s: [0.036, 0.04, 0.03], gloss: 2 }),
));
// Squeezed-shut eye, the ">" of >_<
export const squintGeo = once(() => part(tube([[-0.18, 0.16, 0], [0.12, 0.01, 0.05], [-0.18, -0.15, 0]], 0.045, 24), '#1B1320', { gloss: 2 }));
export const smileGeo = once(() => merge(
  part(new THREE.TorusGeometry(0.12, 0.028, 8, 20, Math.PI), '#1B1320', { p: [-0.12, 0, 0], r: [0, 0, Math.PI], gloss: 2 }),
  part(new THREE.TorusGeometry(0.12, 0.028, 8, 20, Math.PI), '#1B1320', { p: [0.12, 0, 0], r: [0, 0, Math.PI], gloss: 2 }),
));
export const mouthGeo = once(() => merge(
  part(ball(24), '#5A1420', { s: [0.24, 0.2, 0.09], gloss: 2 }),
  part(ball(16), PAL.pink, { p: [0, -0.1, 0.03], s: [0.15, 0.08, 0.07], gloss: 2 }),
));
export const coatOf = (color, trim = PAL.white) => merge(
  part(lathe([[0, 0.3], [0.5, 0.24], [0.82, -0.1], [1.05, -0.75], [1.16, -1.5], [1.1, -1.66], [0, -1.7]]), color),
  part(lathe([[1.075, -1.18], [1.14, -1.38], [1.165, -1.38], [1.1, -1.18]]), trim),
  part(tube([[-0.34, 0.22, 0.42], [-0.2, -0.3, 0.88], [-0.06, -0.8, 1.05], [-0.04, -1.6, 1.13]], 0.085, 30), trim),
  part(tube([[0.34, 0.22, 0.42], [0.2, -0.3, 0.88], [0.06, -0.8, 1.05], [0.04, -1.6, 1.13]], 0.085, 30), trim),
  part(ball(20), PAL.fur, { p: [-0.5, -1.72, 0.6], s: [0.4, 0.22, 0.52] }),
  part(ball(20), PAL.fur, { p: [0.5, -1.72, 0.6], s: [0.4, 0.22, 0.52] }),
);
export const coatGeo = once(() => coatOf('#24507A'));
export const armOf = (color) => merge( // hangs from the shoulder at the origin, reaching forward
  part(cap(0.27, 0.62), color, { p: [0.08, -0.3, 0.32], r: [-0.85, 0, 0.25] }),
  part(ball(20), PAL.fur, { p: [-0.02, -0.58, 0.76], s: [0.27, 0.25, 0.27] }),
);
export const armGeo = once(() => armOf('#24507A'));
export const pawGeo = once(() => merge(
  part(ball(20), PAL.fur, { s: [0.34, 0.24, 0.3] }),
  part(cap(0.02, 0.1), PAL.nori, { p: [-0.1, -0.02, 0.295], gloss: 2 }),
  part(cap(0.02, 0.1), PAL.nori, { p: [0.1, -0.02, 0.295], gloss: 2 }),
));
export const tailGeo = once(() => merge(
  part(tube([[0, 0, 0], [0.7, -0.1, -0.2], [1.15, 0.35, -0.2], [1.0, 0.95, -0.1], [1.25, 1.4, 0]], 0.19, 40), PAL.fur),
  part(ball(20), PAL.orange, { p: [1.25, 1.4, 0], s: 0.26 }),
));

/* ---------- Night stall, about 7 x 5.6 ---------- */
export const stallGeo = once(() => {
  const out = [];
  const roof = new THREE.Shape([[-3.7, 0], [3.7, 0], [3.0, 1.05], [-3.0, 1.05]].map((p) => new THREE.Vector2(...p)));
  const rg = new THREE.ExtrudeGeometry(roof, { depth: 2.6, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  out.push(part(rg, PAL.chilli, { p: [0, 1.55, -1.3] }));
  for (let i = -6; i <= 6; i++) out.push(part(cap(0.07, 0.98), '#B92312', { p: [i * 0.535, 2.08, 1.42], r: [0, 0, i * 0.052] }));
  out.push(part(cap(0.13, 6.3), PAL.yolk, { p: [0, 2.72, 0], r: [0, 0, Math.PI / 2] }));
  for (const x of [-3.05, 3.05]) {
    out.push(part(box(0.24, 4.3, 0.24), PAL.woodDark, { p: [x, -0.5, 0.95] }));
    out.push(part(box(0.24, 4.3, 0.24), PAL.woodDark, { p: [x, -0.5, -0.95] }));
  }
  out.push(part(box(6.2, 1.5, 1.9), PAL.wood, { p: [0, -1.65, 0] }));
  for (let i = -5; i <= 5; i++) out.push(part(box(0.05, 1.36, 0.04), PAL.woodDark, { p: [i * 0.55, -1.68, 0.96] }));
  out.push(part(box(6.7, 0.2, 2.5), '#F3BE78', { p: [0, -0.82, 0.2] }));
  out.push(part(box(5.9, 2.2, 0.1), '#FFCF6B', { p: [0, 0.5, -1.0], gloss: 2 }));      // lit interior
  out.push(part(box(5.9, 0.1, 0.5), PAL.woodDark, { p: [0, 0.62, -0.75] }));
  [-2.3, -1.85, -1.4, 1.5, 1.95, 2.4].forEach((x, i) => out.push(part(cyl(0.14, 0.14, 0.5, 16), [PAL.leaf, PAL.ice, PAL.chilli][i % 3], { p: [x, 0.92, -0.7] })));
  for (const x of [-1.9, 0, 1.9]) {
    out.push(part(cyl(0.46, 0.46, 0.18, 28), PAL.chilli, { p: [x, -1.75, 2.0] }));
    out.push(part(cyl(0.09, 0.2, 0.9, 12), PAL.woodDark, { p: [x, -2.25, 2.0] }));
  }
  for (const x of [-2.3, 2.3]) {
    out.push(part(new THREE.TorusGeometry(0.44, 0.1, 10, 32), PAL.woodDark, { p: [x, -2.36, 1.12] }));
    for (let k = 0; k < 4; k++) out.push(part(box(0.84, 0.07, 0.07), PAL.yolk, { p: [x, -2.36, 1.12], r: [0, 0, (k * Math.PI) / 4] }));
  }
  return merge(out);
});
export const norenGeo = (() => { const c = {}; return (color) => (c[color] ||= (() => {
  const g = new THREE.BoxGeometry(1.08, 0.8, 0.05, 8, 6, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 6) * 0.05 * (0.5 - p.getY(i)));
  g.translate(0, -0.4, 0); g.computeVertexNormals();
  return merge(part(g, color), part(spiral(0.03, 0.27, 1.8, 0, 0.035, 40), color === PAL.white ? PAL.chilli : PAL.white, { r: FLAT, p: [0, -0.42, 0.075] }));
})()); })();
export const lanternGeo = once(() => {
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([Math.sin(t * Math.PI) ** 0.5 * 0.5 * (1 + 0.025 * (i % 2)) + 0.12, -0.6 + t * 1.2]); }
  return merge(
    part(lathe(pts, 36), '#FF5A35', { gloss: 0.4 }),
    part(lathe([[0.605, -0.13], [0.632, 0], [0.605, 0.13]], 36), PAL.yolk, { gloss: 2 }),
    part(cyl(0.24, 0.24, 0.12, 24), PAL.yolk, { p: [0, 0.64, 0] }), part(cyl(0.24, 0.24, 0.12, 24), PAL.yolk, { p: [0, -0.64, 0] }),
    part(cyl(0.025, 0.025, 0.5, 8), PAL.yolk, { p: [0, 0.9, 0] }),
    part(cap(0.05, 0.3), PAL.chilli, { p: [0, -0.9, 0] }),
  );
});
export const puffGeo = once(() => merge(
  part(ball(20), PAL.white, { s: 0.5 }), part(ball(18), PAL.white, { p: [0.4, -0.08, 0], s: 0.34 }), part(ball(18), PAL.white, { p: [-0.38, -0.1, 0.05], s: 0.3 }),
));

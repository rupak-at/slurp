import { S, UNIT, clamp } from '../store.js';
import { SLURP } from './script.js';
import { POSES } from './poses.js';
import { GROUPS } from '../stops.js';

/*
 * The noodle is one curve that repeats every loop: P(end) = P(start) - loopHeight.
 * Every waypoint comes from a measured DOM slot, in document pixels, so the
 * curve re-routes itself whenever the layout changes.
 */
export function buildPath() {
  const { slots: q, w: W, loop: L } = S;
  const small = W < 760;
  const r0 = clamp(W / 9000 + 0.035, 0.078, 0.175);
  const pts = [];
  // x, y in px; z and r in world units; text 0..1 = printed section
  const P = (x, y, z = 0, o = {}) =>
    pts.push({ x: (x - W / 2) / UNIT, y: -y / UNIT, z, r: o.r ?? r0, text: o.text ?? 0, fine: o.fine ?? 0 });
  const mark = {}, acts = {};
  // `cur` is the side of the screen the noodle last left by. Between sections it
  // runs down just off that side, or swoops across the seam between two sections.
  let cur = 'R', lastY = 0;
  const edge = (side, d = 60) => (side === 'R' ? W + d : -d);
  const leave = (side, y, r = r0, text = 0) => { P(edge(side), y, 0, { r, text }); cur = side; lastY = y; };
  const enter = (side, y, seam, r = r0, text = 0) => {
    if (cur !== side) {
      const s0 = Math.max(lastY + 40, seam - (small ? 34 : 60)), s1 = seam + (small ? 26 : 44), d = side === 'R' ? 1 : -1;
      if (s0 - lastY > 300) { P(edge(cur, 130), lastY + 60, 0, { r: 0 }); P(edge(cur, 130), s0 - 60, 0, { r: 0 }); }
      P(edge(cur), s0, 0);
      P(W * (0.5 - 0.27 * d), s0 + (s1 - s0) * 0.12, 0.1); P(W * (0.5 + 0.27 * d), s0 + (s1 - s0) * 0.88, 0.1);
      P(edge(side), s1, 0); lastY = s1;
    }
    if (y - lastY > 260) { P(edge(side, 130), lastY + 60, 0, { r: 0 }); P(edge(side, 130), y - 60, 0, { r: 0 }); }
    P(edge(side), y, 0, { r, text });
    cur = side;
  };
  const stops = (list) => list.forEach((s) => {
    const box = q[`st-${s.id}`], pose = POSES[s.id], k = box.w / 10;
    // A pose works in either direction, so start from whichever end is nearer
    const rev = s.ends[0] !== cur && s.ends[1] === cur;
    const [first, last] = rev ? [s.ends[1], s.ends[0]] : s.ends;
    const [rx, ry] = s.tilt || [0, 0], place = tilted(rx, ry);
    const list = pose.pts.map(([x, y, z = 0, m = 1, text = 0]) => { const v = place(x, y, z); return { x: box.cx + v[0] * k, y: box.cy - v[1] * k, z: (v[2] * k) / UNIT, r: (pose.r * m * k) / UNIT, text }; });
    if (rev) list.reverse();
    const seam = q[`sec-${s.id}`].y, { r, text } = list[0];
    enter(first, list[0].y, seam, r, text);
    const a = pts.length;
    // Outer pose points only matter when the scene is narrower than the screen
    list.forEach((p) => { if (p.x > -50 && p.x < W + 50) P(p.x, p.y, p.z, { r: p.r, text: p.text, fine: pose.fine }); });
    acts[s.id] = { a, b: pts.length - 1, rev, k: k / UNIT, cx: (box.cx - W / 2) / UNIT, cy: -box.cy / UNIT, rx, ry, text: pose.pts.some((p) => p[4]) };
    leave(last, list[list.length - 1].y, r, text);
  });

  // 1. Hero: write the word
  const word = q.word, sc = word.w / 7.6, sy = word.h / 3.45;
  const X = (u) => word.x + u * sc, Y = (v) => word.y + (2.35 - v) * sy;
  const rs = clamp((0.132 * Math.min(sc, sy)) / UNIT, 0.05, 0.24);
  P(X(3.0), 0, -0.4, { r: rs });
  P(X(2.45), Math.max(word.y * 0.55, Y(2.95)), -0.5, { r: rs });
  SLURP.forEach(([u, v], i) => {
    const t = i / (SLURP.length - 1);
    if (u < 7.7) P(X(u), Y(v), (-0.62 + 1.1 * t) * (sc / 150), { r: rs, fine: 1 });
  });
  mark.wordEnd = pts.length;
  const gut = small ? 20 : clamp(W * 0.035, 30, 70);
  const hero = q.hero;
  P(W - gut * 1.1, Y(-0.62), 0.2, { r: rs });
  P(W - gut * 0.7, (Y(-1.1) + hero.y1) / 2, 0.1);
  P(W - gut * 1.3, hero.y1 - 20, 0);

  // 2. Manifesto: leaves the screen, comes back fat enough to print on
  const rT = clamp(W / 3400, 0.17, 0.4);
  const A = q.strandA, B = q.strandB, off = 260;
  P(W + 60, (hero.y1 + A.y) / 2, 0);
  P(W + off, A.cy - 60, -0.4, { r: 0 });
  P(-off - 40, A.cy - 30, -0.4, { r: 0 });
  P(-off, A.cy, 0, { r: rT, text: 1 });
  P(W * 0.16, A.cy + A.h * 0.28, 0.2, { r: rT, text: 1 });
  P(W * 0.5, A.cy - A.h * 0.2, 0.4, { r: rT, text: 1 });
  P(W * 0.82, A.cy + A.h * 0.26, 0.2, { r: rT, text: 1 });
  P(W + off, A.cy - 20, 0, { r: rT, text: 1 });
  P(W + off + 40, A.cy + 60, -0.4, { r: 0 });
  P(-off - 40, B.cy - 40, -0.4, { r: 0 });
  P(-off, B.cy + B.h * 0.18, 0, { r: rT, text: 1 });
  const lr = B.h * 0.36, lx = W * (small ? 0.52 : 0.6);
  P(W * 0.14, B.cy + B.h * 0.36, 0, { r: rT, text: 1 });
  P(lx - lr * 0.6, B.cy + B.h * 0.42, 0.1, { r: rT, text: 1 });
  P(lx + lr * 0.75, B.cy + B.h * 0.16, 0.35, { r: rT, text: 1 });
  P(lx + lr * 0.7, B.cy - B.h * 0.28, 0.7, { r: rT, text: 1 });
  P(lx, B.cy - B.h * 0.44, 1.0, { r: rT, text: 1 });
  P(lx - lr * 0.72, B.cy - B.h * 0.24, 1.25, { r: rT, text: 1 });
  P(lx - lr * 0.55, B.cy + B.h * 0.12, 1.4, { r: rT, text: 1 });
  P(lx + lr * 0.5, B.cy + B.h * 0.4, 1.2, { r: rT, text: 1 });
  P(W + off * 0.6, B.cy + B.h * 0.05, 0.4, { r: rT, text: 1 });
  P(W + off, B.cy + B.h * 0.5, 0, { r: rT * 0.8 });
  cur = 'R'; lastY = B.cy + B.h * 0.5;
  stops(GROUPS.A);

  // 3. Toppings: hoop round each one, rows alternating direction
  const items = Object.keys(q).filter((k) => k.startsWith('top-')).map((k) => q[k]).sort((a, b) => a.y - b.y);
  const rows = [];
  items.forEach((it) => {
    const row = rows.find((r) => Math.abs(r[0].cy - it.cy) < it.h * 0.75);
    row ? row.push(it) : rows.push([it]);
  });
  let dir = cur === 'R' ? -1 : 1;
  enter(cur, rows[0][0].cy - rows[0][0].h * 0.55, q.toppings.y);
  rows.forEach((row, ri) => {
    row.sort((a, b) => (a.cx - b.cx) * dir);
    row.forEach((it) => {
      const R = it.w * 0.56, Rz = (it.w * 0.52) / UNIT;
      for (let k = 0; k <= 12; k++) { // behind, round the front once, behind again
        const a = Math.PI - (k / 12) * Math.PI * 3;
        const drift = (k / 12 - 0.5) * r0 * UNIT * 5;
        P(it.cx + dir * R * Math.cos(a), it.cy + it.h * 0.06 - R * 0.36 * Math.sin(a) + drift, -Rz * Math.sin(a));
      }
    });
    const last = row[row.length - 1], next = rows[ri + 1];
    if (next) {
      const ex = dir > 0 ? W + (small ? 30 : 60) : -(small ? 30 : 60);
      P(ex, last.cy + (next[0].cy - last.cy) * 0.35, 0);
      P(ex, last.cy + (next[0].cy - last.cy) * 0.72, 0);
      dir *= -1;
    }
  });

  // 4. Menu: straight through the bottomless bowl
  leave(dir > 0 ? 'R' : 'L', items[items.length - 1].cy + items[0].h * 0.3);
  stops(GROUPS.B);
  const b = q.bowl;
  const stacked = Math.abs(b.cx - W / 2) < W * 0.12; // one-column layout: hug the edge past the list
  enter('R', b.y - b.h * 0.3, q.menu.y);
  P((W + b.cx) / 2, b.y - b.h * 0.16, 0.2);
  P(b.cx + b.w * 0.05, b.y + b.h * 0.02, 0.2);
  P(b.cx - b.w * 0.05, b.cy - b.h * 0.12, 0.15);
  P(b.cx, b.cy + b.h * 0.1, 0);
  P(b.cx, b.cy + b.h * 0.42, 0);
  P(b.cx + b.w * (stacked ? -0.03 : 0.1), b.y1 + b.h * (stacked ? 0.0 : 0.08), 0);
  const cat = q.cat, cs = cat.w / 4.4;
  const cx = (u) => cat.cx + u * cs, cy = (v) => cat.cy - v * cs, k = cs / UNIT;
  // Slip down the gutter the bowl is nearest to, clear of the copy
  const side = stacked ? (small ? 7 : 15) : b.cx > W / 2 ? W - gut * 0.8 : gut * 0.8;
  if (!stacked) P((b.cx + W) / 2, b.y1 + b.h * 0.12, 0);
  else { P(W * 0.3, b.y1 + 34, 0); P(side, b.y1 + 90, 0); P(side, b.y1 + 150, 0); }
  leave(stacked ? 'L' : 'R', stacked ? b.y1 + 210 : b.y1 + b.h * 0.16);
  stops(GROUPS.C);
  enter(cur, cat.cy - 2.7 * cs, q.chef.y);

  // 5. Chef: into the mouth, out again, down through his bowl
  const sgn = cur === 'R' ? 1 : -1;
  const lim = (x) => clamp(x, 14, W - 14);
  P(lim(cx(2.5 * sgn)), cy(2.1), 0.4 * k);
  P(lim(cx(2.2 * sgn)), cy(0.7), 1.5 * k);
  P(cx(1.35 * sgn), cy(-0.05), 2.2 * k);
  P(cx(0.5 * sgn), cy(0.2), 2.0 * k);
  mark.mouthA = pts.length;
  P(cx(0.04 * sgn), cy(0.4), 1.2 * k);
  P(cx(0), cy(0.5), 0.6 * k);
  P(cx(-0.06 * sgn), cy(0.38), 1.2 * k);
  mark.mouthB = pts.length;
  P(cx(-0.2 * sgn), cy(-0.05), 1.75 * k);
  P(cx(-0.1 * sgn), cy(-0.6), 1.6 * k);
  P(cx(0), cy(-1.1), 1.35 * k);
  P(cx(0), cy(-1.75), 1.35 * k);
  P(cx(-0.1), cy(-2.3), 1.0 * k);

  // 6. Visit: strung up as a lantern line, then back to the top
  const g = q.string;
  leave('L', (cat.y1 + q.chef.y1) / 2 + 40);
  stops(GROUPS.D);
  enter('L', g.y, q.visit.y);
  lanternXs(W).forEach((t, i, arr) => {
    const prev = i ? arr[i - 1] : -0.06;
    P(W * ((prev + t) / 2), g.y + g.h * 0.04, 0);
    P(W * t, g.y + g.h * 0.26, 0.05);
  });
  P(W * 0.97, g.y + g.h * 0.04, 0);
  P(W + 70, g.y1 + 60, 0);
  const vis = q.visit;
  P(W + 60, vis.y1 - (vis.h * 0.3), 0);
  P(W - gut * 2, q.foot.y1 + (vis.y1 - q.foot.y1) * 0.36, 0, { r: (r0 + rs) / 2 });
  P(X(3.6), L - (small ? 58 : 66), -0.3, { r: rs });

  const path = sample(pts, L / UNIT);
  for (const id in acts) { const a = acts[id]; a.i0 = path.indexOf(a.a); a.i1 = path.indexOf(a.b); a.j0 = path.indexOf(a.a - 1); a.j1 = path.indexOf(a.b + 1); }
  return { ...path, mark, acts };
}

/** Rotation shared by a tilted scene's models and its stretch of noodle: x, then y. */
export function tilted(rx, ry) {
  if (!rx && !ry) return (x, y, z) => [x, y, z];
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
  // Matches THREE's 'XYZ' Euler order: Rx * Ry
  return (x, y, z) => { const X = x * cy + z * sy, Z = z * cy - x * sy; return [X, y * cx - Z * sx, y * sx + Z * cx]; };
}
export const lanternXs = (W) => (W < 760 ? [0.18, 0.5, 0.82] : [0.12, 0.31, 0.5, 0.69, 0.88]);

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

// Centripetal Catmull-Rom through periodic waypoints, resampled so thin,
// tight sections (the lettering) get more samples than fat straight ones.
function sample(pts, L) {
  const n = pts.length;
  const at = (i) => {
    const k = Math.floor(i / n), p = pts[i - k * n];
    return k ? { ...p, y: p.y - k * L } : p;
  };
  const dense = [], owner = [];
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const t01 = Math.max(1e-4, Math.sqrt(dist(p0, p1))), t12 = Math.max(1e-4, Math.sqrt(dist(p1, p2))), t23 = Math.max(1e-4, Math.sqrt(dist(p2, p3)));
    const steps = p1.r < 0.01 && p2.r < 0.01 ? 8 : clamp(Math.ceil(dist(p1, p2) / 0.03), 8, 160);
    owner.push(dense.length);
    for (let j = 0; j < steps; j++) {
      const t = j / steps, o = { x: 0, y: 0, z: 0, r: p1.r + (p2.r - p1.r) * (t * t * (3 - 2 * t)), text: Math.min(p1.text, p2.text), fine: p1.fine };
      for (const c of ['x', 'y', 'z']) {
        const m1 = t12 * ((p1[c] - p0[c]) / t01 - (p2[c] - p0[c]) / (t01 + t12) + (p2[c] - p1[c]) / t12);
        const m2 = t12 * ((p2[c] - p1[c]) / t12 - (p3[c] - p1[c]) / (t12 + t23) + (p3[c] - p2[c]) / t23);
        const a = 2 * (p1[c] - p2[c]) + m1 + m2, b = -3 * (p1[c] - p2[c]) - 2 * m1 - m2;
        o[c] = a * t * t * t + b * t * t + m1 * t + p1[c];
      }
      dense.push(o);
    }
  }
  const first = dense[0];
  dense.push({ ...first, y: first.y - L });
  const out = [], idx = new Array(dense.length).fill(0);
  let need = 0, s = 0;
  for (let i = 0; i < dense.length - 1; i++) {
    const a = dense[i], b = dense[i + 1], d = dist(a, b);
    idx[i] = out.length;
    const hidden = a.r < 0.01 && b.r < 0.01;
    const step = hidden ? 0.6 : clamp((a.fine ? 0.17 : 0.36) * Math.max(a.r, 0.05), 0.011, 0.09);
    while (need < d) {
      const t = d ? need / d : 0;
      out.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t, a.r + (b.r - a.r) * t, s + need, a.text]);
      need += step;
    }
    need -= d; s += d;
  }
  const N = out.length;
  const rest = new Float32Array(N * 3), rad = new Float32Array(N), len = new Float32Array(N), text = new Float32Array(N);
  out.forEach((o, i) => { rest.set(o.slice(0, 3), i * 3); rad[i] = o[3]; len[i] = o[4]; text[i] = o[5]; });
  return { N, rest, rad, len, text, L, total: s, indexOf: (w) => idx[owner[w]] };
}

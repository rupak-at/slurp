import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { S, UNIT, on, emit, clamp, damp, wx, wy } from '../store.js';
import { shared, toonChunk, PAL } from './toon.jsx';
import { sound } from '../sound.js';
import { POSES } from './poses.js';
import { tilted } from './path.js';

// Only the stretch of noodle on screen exists on the GPU: a window of WIN samples
// that slides along the path. The page can be any length for the same cost.
const TW = 1024, RING = 14, WIN = 6144;

function printTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.textBaseline = 'middle';
  const t = 'ONE NOODLE   NO ENDS   BOTTOMLESS   KEEP GOING   ';
  x.font = '100px "Bagel Fat One"';
  x.font = `${(100 * 2048) / x.measureText(t).width}px "Bagel Fat One"`;
  x.fillText(t, 0, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

const vertex = /* glsl */ `
  attribute float aI, aA;
  uniform highp sampler2D uPos, uAlong; // x y z radius | length, printed 0..1, print size
  uniform float uShift, uReveal, uOut;
  varying vec3 vN, vV, vTan; varying float vS, vT, vR, vP;
  // Slot 0 holds the sample before the window, so neighbours always exist
  ivec2 slot(float i) { int j = int(i + 1.5); return ivec2(j % ${TW}, j / ${TW}); }
  vec4 at(float i) { return texelFetch(uPos, slot(i), 0); }
  void main() {
    float i = min(aI, uReveal);
    vec4 p = at(i), a = at(i - 1.0), b = at(i + 1.0);
    vec3 t = normalize(b.xyz - a.xyz + vec3(1e-6, 0.0, 0.0));
    vec3 n1 = normalize(cross(t, vec3(0.0, 0.0, 1.0)) + vec3(0.0, 1e-5, 0.0));
    vec3 n2 = cross(t, n1);
    vec3 n = n1 * cos(aA) + n2 * sin(aA);
    float tip = sqrt(clamp((uReveal - aI) / 7.0, 0.0, 1.0));
    float r = p.w * tip;
    vec3 q = p.xyz + n * (r > 0.004 ? r + uOut : 0.0);
    q.y += uShift;
    vec4 mv = modelViewMatrix * vec4(q, 1.0);
    vN = normalMatrix * n; vV = -mv.xyz; vTan = normalMatrix * t;
    vec4 al = texelFetch(uAlong, slot(i), 0); vS = al.x; vT = al.y; vP = al.z; vR = p.w;
    gl_Position = projectionMatrix * mv;
  }`;

const fragment = /* glsl */ `
  ${toonChunk}
  uniform vec3 uCol, uInk; uniform float uFlow, uTextR; uniform sampler2D uPrint;
  varying vec3 vN, vV, vTan; varying float vS, vT, vR, vP;
  float hash(float n) { return fract(sin(n * 91.7) * 4375.5); }
  void main() {
    if (vR < 0.02) discard;
    vec3 n = normalize(vN), v = normalize(vV), t = normalize(vTan);
    vec3 c = toon(uCol, n, v, 0.0);
    // Broken highlight that travels with the noodle
    float s = (vS - uFlow) / (uTextR * 4.2), id = floor(s), f = fract(s);
    float dash = step(0.08, f) * step(f, 0.45 + 0.45 * hash(id));
    float spec = dot(n, normalize(uLight + v));
    c = mix(c, vec3(1.0), smoothstep(0.93, 0.945, spec) * dash * step(vT, 0.01));
    if (vT > 0.01) {
      float side = dot(n, normalize(cross(v, t)));
      vec2 uv = vec2((vS - uFlow) / (vP * 2.0 * 14.5), clamp(sign(vP) * side / 1.5 + 0.5, 0.0, 1.0));
      float ink = texture2D(uPrint, uv).a;
      float w = fwidth(ink) + 0.02;
      c = mix(c, uInk, smoothstep(0.5 - w, 0.5 + w, ink) * smoothstep(0.4, 0.9, vT));
    }
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const inkFragment = /* glsl */ `
  uniform vec3 uInk; varying float vR;
  void main() {
    if (vR < 0.02) discard;
    gl_FragColor = vec4(uInk, 1.0);
    #include <colorspace_fragment>
  }`;

export const noodle = { path: null, off: null, vel: null, live: null, grab: -1 };

function tube() {
  const V = WIN * (RING + 1), aI = new Float32Array(V), aA = new Float32Array(V), idx = new Uint32Array((WIN - 1) * RING * 6);
  let v = 0, k = 0;
  for (let i = 0; i < WIN; i++) for (let j = 0; j <= RING; j++) { aI[v] = i; aA[v++] = (j / RING) * Math.PI * 2; }
  for (let i = 0; i < WIN - 1; i++) for (let j = 0; j < RING; j++) {
    const a = i * (RING + 1) + j, b = a + RING + 1;
    idx.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6;
  }
  const attrs = { position: new THREE.BufferAttribute(new Float32Array(V * 3), 3), aI: new THREE.BufferAttribute(aI, 1), aA: new THREE.BufferAttribute(aA, 1) };
  const index = new THREE.BufferAttribute(idx, 1);
  return () => { const g = new THREE.BufferGeometry(); for (const n in attrs) g.setAttribute(n, attrs[n]); g.setIndex(index); g.setDrawRange(0, 0); return g; };
}

export function Noodle() {
  const copies = useRef([]);
  const sim = useMemo(() => {
    const rows = Math.ceil((WIN + 2) / TW), newGeo = tube();
    const base = {
      uFlow: { value: 0 }, uTextR: { value: 0.3 }, uPrint: { value: null },
      uCol: { value: new THREE.Color(PAL.noodle) }, uInk: shared.uInk, uLight: shared.uLight, uDot: shared.uDot,
    };
    const mk = () => { // the noodle itself, and the copy that shows across the loop
      const data = new Float32Array(TW * rows * 4), along = new Float32Array(TW * rows * 4);
      const mkTex = (d) => new THREE.DataTexture(d, TW, rows, THREE.RGBAFormat, THREE.FloatType);
      const tex = mkTex(data), atex = mkTex(along), shift = { value: 0 }, reveal = { value: 0 };
      const u = { ...base, uPos: { value: tex }, uAlong: { value: atex }, uShift: shift, uReveal: reveal };
      return {
        data, along, tex, atex, shift, reveal, geo: newGeo(), a: 0, n: 0,
        fill: new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...u, uOut: { value: 0 } } }),
        ink: new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: inkFragment, side: THREE.BackSide, uniforms: { ...u, uOut: { value: 0.028 } } }),
      };
    };
    return { base, sets: [mk(), mk()], lastPx: 0, lastPy: 0 };
  }, []);

  useEffect(() => {
    const rebuild = (path) => {
      const N = path.N;
      noodle.path = path; noodle.grab = -1; S.grabbing = false;
      noodle.off = new Float32Array(N * 3); noodle.vel = new Float32Array(N * 3); noodle.live = path.rest.slice();
      sim.acts = Object.entries(path.acts).map(([id, a]) => {
        const fwd = tilted(a.rx, a.ry), cx = Math.cos(a.rx), sx = Math.sin(a.rx), cy = Math.cos(a.ry), sy = Math.sin(a.ry);
        // Scene-space position of every sample, once per layout
        const n = a.i1 - a.i0 + 1, at = new Float32Array(n * 3);
        for (let j = 0; j < n; j++) {
          const o = (a.i0 + j) * 3, X = (path.rest[o] - a.cx) / a.k, Y = (path.rest[o + 1] - a.cy) / a.k, Z = path.rest[o + 2] / a.k;
          const z1 = Z * cx - Y * sx;
          at[j * 3] = X * cy - z1 * sy; at[j * 3 + 1] = Y * cx + Z * sx; at[j * 3 + 2] = X * sy + z1 * cy;
        }
        a.at = at; a.n = n;
        return { ...a, id, fwd, fn: POSES[id].live };
      });
      sim.base.uTextR.value = Math.max(...path.rad.filter((_, i) => i < path.acts.laundry.i0));
      // Printed letters are sized by the noodle they sit on
      path.print = new Float32Array(N).fill(sim.base.uTextR.value);
      for (const a of Object.values(path.acts)) if (a.text) path.print.fill(path.rad[(a.i0 + a.i1) >> 1] * (a.rev ? -1 : 1), a.j0, a.j1); // negative: runs right to left, so turn the letters round
      sim.base.uPrint.value ||= printTexture();
    };
    const off = on('path', rebuild);
    if (noodle.path) rebuild(noodle.path);
    return off;
  }, [sim]);

  // Grabbing
  useEffect(() => {
    const hit = (cx, cy, pad) => {
      const p = noodle.path; if (!p) return -1;
      let best = -1, bd = 1e9;
      for (const set of sim.sets) {
        if (!set.n) continue;
        for (let i = set.a; i < set.a + set.n; i += 2) {
          const j = i % p.N, r = p.rad[j];
          if (r < 0.02) continue;
          const sx = noodle.live[j * 3] * UNIT + S.w / 2;
          const sy = -(noodle.live[j * 3 + 1] + set.shift.value) * UNIT - S.scroll;
          const d = Math.hypot(sx - cx, sy - cy) - r * UNIT;
          if (d < pad && d < bd) { bd = d; best = j; sim.grabShift = set.shift.value; }
        }
      }
      return best;
    };
    sim.hit = hit;
    let wait = null, timer;
    const seize = (g, x, y) => {
      wait = null; clearTimeout(timer);
      noodle.grab = g; S.grabbing = true; S.px = x; S.py = y;
      document.documentElement.classList.add('is-grabbing');
      sound.pluck(x / S.w);
      emit('grab');
    };
    const down = (e) => {
      if (e.button || e.target.closest('a,button,input,[role=dialog]')) return;
      const touch = e.pointerType === 'touch', x = e.clientX, y = e.clientY;
      const g = hit(x, y, touch ? 18 : 12);
      if (g < 0) return;
      if (!touch) { e.preventDefault(); return seize(g, x, y); }
      // There is noodle everywhere, so on touch a swipe must still scroll: pull
      // sideways or press for a moment to take hold. The "pull it" strands grab at once.
      if (g < p0()) return seize(g, x, y);
      wait = { g, x, y }; clearTimeout(timer);
      timer = setTimeout(() => wait && seize(wait.g, wait.x, wait.y), 170);
    };
    const p0 = () => noodle.path.acts.laundry.i0;
    const moved = (e) => {
      if (!wait) return;
      const dx = Math.abs(e.clientX - wait.x), dy = Math.abs(e.clientY - wait.y);
      if (dx > 9 && dx > dy * 1.4) seize(wait.g, e.clientX, e.clientY);
      else if (dy > 7) { wait = null; clearTimeout(timer); }
    };
    const up = () => { wait = null; clearTimeout(timer); release(false); };
    const block = (e) => { if (S.grabbing && e.cancelable) e.preventDefault(); };
    window.addEventListener('pointermove', moved);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    window.addEventListener('touchmove', block, { passive: false });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointermove', moved);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('blur', up);
      window.removeEventListener('touchmove', block);
    };
  }, [sim]);

  useFrame(() => {
    const p = noodle.path; if (!p) return;
    const { dt } = S, H = S.h / UNIT, camY = wy(S.scroll) - H / 2, L = p.L;
    const reach = H / 2 + 1.6;

    // Which stretch of noodle is on screen, for the real copy and the wrapped one
    const alt = S.scroll > S.loop / 2 ? -L : L;
    sim.sets.forEach((set, c) => {
      set.shift.value = c ? alt : 0;
      let a = -1, z = -1;
      for (let i = 0; i < p.N; i += 6) {
        if (Math.abs(p.rest[i * 3 + 1] + set.shift.value - camY) < reach) { if (a < 0) a = i; z = i; }
      }
      set.a = a < 0 ? 0 : Math.max(0, a - 6);
      // One sample past the end closes the join between two laps
      set.n = a < 0 ? 0 : Math.min(WIN - 1, Math.min(p.N, z + 6) - set.a);
      set.geo.setDrawRange(0, set.n * RING * 6);
      const m = copies.current[c];
      if (m) m.visible = set.n > 0;
    });

    // Pointer in world space, and its speed
    const pwx = wx(S.px), pwy = wy(S.py + S.scroll);
    const cvx = clamp((S.px - sim.lastPx) / UNIT / dt, -25, 25), cvy = clamp(-(S.py - sim.lastPy) / UNIT / dt, -25, 25);
    sim.lastPx = S.px; sim.lastPy = S.py;
    const speed = Math.hypot(cvx, cvy);

    let gx = 0, gy = 0, gs = 0, gw = 1;
    const g = noodle.grab;
    if (g >= 0) {
      const dx = pwx - p.rest[g * 3], dy = pwy - sim.grabShift - p.rest[g * 3 + 1], d = Math.hypot(dx, dy) || 1e-4;
      const m = 5 * Math.tanh(d / 5);
      gx = (dx / d) * m; gy = (dy / d) * m; gs = p.len[g]; gw = 0.55 + m * 0.42;
      sim.stretch = d;
      if (d > 5.2) release(true);
    }

    // Every wave completes a whole number of cycles per lap, or the seam would show
    const wave = (f) => (Math.round((f * p.total) / (2 * Math.PI)) * 2 * Math.PI) / p.total;
    const f1 = wave(0.55), f2 = wave(0.7), f3 = wave(1.15), f4 = wave(5), f5 = wave(3.2);
    const sway = S.reduced ? 0 : 1;
    const whip = S.reduced ? 0 : clamp(S.vel / 26, -3, 3);
    const mouthS = p.len[p.indexOf(p.mark.mouthA + 1)];
    const pulse = S.power;
    const hot = !S.touch || S.grabbing;

    for (const set of sim.sets) {
      if (!set.n) continue;
      const steps = 2, h = Math.min(dt, 0.033) / steps;
      for (let st = 0; st < steps; st++) {
        for (let i = set.a; i < set.a + set.n; i++) {
          const o = i * 3, l = ((i - 1 + p.N) % p.N) * 3, r = ((i + 1) % p.N) * 3;
          const { off, vel, rest } = noodle.off ? { off: noodle.off, vel: noodle.vel, rest: p.rest } : {};
          let tx = 0, ty = 0, k = 95;
          if (noodle.grab >= 0) {
            const q = Math.abs(p.len[i] - gs) / gw, w = 1 / (1 + q * q * (1 + q));
            tx = gx * w; ty = gy * w; k = 95 + 900 * w;
          }
          let ax = (tx - off[o]) * k, ay = (ty - off[o + 1]) * k, az = -off[o + 2] * 95;
          const T = 2600;
          ax += (off[l] + off[r] - 2 * off[o]) * T; ay += (off[l + 1] + off[r + 1] - 2 * off[o + 1]) * T; az += (off[l + 2] + off[r + 2] - 2 * off[o + 2]) * T;
          if (hot && noodle.grab < 0 && speed > 0.5) {
            const ex = rest[o] + off[o] - pwx, ey = rest[o + 1] + off[o + 1] + set.shift.value - pwy, e = ex * ex + ey * ey;
            if (e < 0.5) { const f = Math.exp(-e * 9) * 16; ax += cvx * f; ay += cvy * f; }
          }
          if (whip) {
            const f = Math.sin(p.len[i] * f3 + S.time * 9) * whip * 9 * (p.rad[i] / 0.17);
            ax += f; ay += whip * 7 + f * 0.4;
          }
          const c = noodle.grab >= 0 ? 14 : 5.2;
          vel[o] += (ax - vel[o] * c) * h; vel[o + 1] += (ay - vel[o + 1] * c) * h; vel[o + 2] += (az - vel[o + 2] * c) * h;
        }
        for (let i = set.a * 3; i < (set.a + set.n) * 3; i++) noodle.off[i] = clamp(noodle.off[i] + noodle.vel[i] * h, -7, 7);
      }
      const live = noodle.live, end = set.a + set.n;
      for (let i = set.a; i < end; i++) {
        const s = p.len[i], rr = p.rad[i], amp = sway * Math.min(rr, 0.2) * 0.32, o = i * 3;
        let x = noodle.off[o] + Math.sin(s * f1 + S.time * 1.3) * amp;
        let y = noodle.off[o + 1] + Math.cos(s * f2 + S.time * 1.05) * amp, z = noodle.off[o + 2];
        if (S.mouth) {
          const q = (s - mouthS) / (0.75 * S.mouth.k), w = Math.exp(-q * q);
          if (w > 0.002) { x += S.mouth.x * w; y += S.mouth.y * w; z += S.mouth.z * w; }
        }
        if (pulse > 0.01) x += Math.sin(s * f4 - S.time * 40) * pulse * 0.03;
        live[o] = p.rest[o] + x; live[o + 1] = p.rest[o + 1] + y; live[o + 2] = p.rest[o + 2] + z;
      }
      // Whatever this stretch of noodle is pretending to be
      if (!S.reduced) for (const act of sim.acts) {
        if (!act.fn || act.i1 < set.a || act.i0 >= end) continue;
        const c = S.acts[act.id] ||= { kick: 0 }, m = act.n - 1;
        for (let i = Math.max(act.i0, set.a); i <= act.i1 && i < end; i++) {
          const j = (i - act.i0) * 3, o = i * 3;
          D[0] = D[1] = D[2] = 0;
          const u = j / 3 / m, w = act.k * Math.min(1, u * 25, (1 - u) * 25); // eases in, or the join would crease
          act.fn(act.at[j], act.at[j + 1], act.at[j + 2], act.rev ? 1 - u : u, S.time, D, c);
          const v = act.fwd(D[0], D[1], D[2]);
          live[o] += v[0] * w; live[o + 1] += v[1] * w; live[o + 2] += v[2] * w;
        }
      }
      for (let w = -1; w <= set.n; w++) { // w is the slot in the window, wrapped onto the path
        const i = set.a + w, j = (i + p.N) % p.N, lap = Math.floor(i / p.N), o = (w + 1) * 4;
        let rad = p.rad[j];
        if (pulse > 0.01) rad *= 1 + pulse * 0.55 * Math.pow(0.5 + 0.5 * Math.sin((p.len[j] - S.flow) * f5), 3);
        set.data[o] = live[j * 3]; set.data[o + 1] = live[j * 3 + 1] - lap * L; set.data[o + 2] = live[j * 3 + 2]; set.data[o + 3] = rad;
        set.along[o] = p.len[j] + lap * p.total; set.along[o + 1] = p.text[j]; set.along[o + 2] = p.print[j];
      }
      set.tex.needsUpdate = set.atex.needsUpdate = true;
    }
    sim.base.uFlow.value = S.flow;
    for (const set of sim.sets) set.reveal.value = S.reveal >= 1 ? 1e7 : S.reveal * p.indexOf(p.mark.wordEnd) * 1.12 - set.a;

    // Cursor feedback, a few times a second is plenty
    if (!S.touch && !S.grabbing && (sim.tick = (sim.tick || 0) + 1) % 5 === 0) {
      document.documentElement.classList.toggle('can-grab', sim.hit?.(S.px, S.py, 12) >= 0);
    }
    // Brushing past strums it. Checked against the pointer's whole path this frame.
    if (sound.enabled && noodle.grab < 0 && speed > 1.2 && S.px > -999 && sim.hit?.(S.px - cvx * dt * UNIT * 0.5, S.py + cvy * dt * UNIT * 0.5, 6 + Math.min(40, speed * dt * UNIT * 0.5)) >= 0) sound.brush(S.px / S.w, speed);
  }, -8);

  return sim.sets.map((set, i) => (
    <group key={i} ref={(el) => { copies.current[i] = el; }}>
      <mesh geometry={set.geo} material={set.fill} frustumCulled={false} />
      <mesh geometry={set.geo} material={set.ink} frustumCulled={false} />
    </group>
  ));
}

const D = [0, 0, 0];

function release(snapped) {
  if (noodle.grab < 0) return;
  noodle.grab = -1; S.grabbing = false;
  document.documentElement.classList.remove('is-grabbing');
  sound.boing(snapped ? 1 : 0.6);
  emit('release', snapped);
}

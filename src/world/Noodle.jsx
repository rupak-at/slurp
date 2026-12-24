import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { S, UNIT, on, emit, clamp, damp, wx, wy } from '../store.js';
import { shared, toonChunk, PAL } from './toon.jsx';
import { sound } from '../sound.js';

const TW = 1024, RING = 14, MAX = 16384;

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
  attribute float aI, aA, aS, aT;
  uniform highp sampler2D uPos;
  uniform float uN, uL, uShift, uReveal, uOut;
  varying vec3 vN, vV, vTan; varying float vS, vT, vR;
  vec4 at(float i) {
    float k = floor((i + 0.5) / uN);
    int j = int(i - k * uN + 0.5);
    vec4 p = texelFetch(uPos, ivec2(j % ${TW}, j / ${TW}), 0);
    p.y -= k * uL;
    return p;
  }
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
    vS = aS; vT = aT; vR = p.w;
    gl_Position = projectionMatrix * mv;
  }`;

const fragment = /* glsl */ `
  ${toonChunk}
  uniform vec3 uCol, uInk; uniform float uFlow, uTextR; uniform sampler2D uPrint;
  varying vec3 vN, vV, vTan; varying float vS, vT, vR;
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
      vec2 uv = vec2((vS - uFlow) / (uTextR * 2.0 * 14.5), clamp(side / 1.5 + 0.5, 0.0, 1.0));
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

export const noodle = { path: null, off: null, vel: null, grab: -1 };

export function Noodle() {
  const copies = useRef([]);
  const sim = useMemo(() => {
    const data = new Float32Array(TW * (MAX / TW) * 4);
    const tex = new THREE.DataTexture(data, TW, MAX / TW, THREE.RGBAFormat, THREE.FloatType);
    const base = {
      uPos: { value: tex }, uN: { value: 1 }, uL: { value: 1 }, uReveal: { value: 0 },
      uFlow: { value: 0 }, uTextR: { value: 0.3 }, uPrint: { value: null },
      uCol: { value: new THREE.Color(PAL.noodle) }, uInk: shared.uInk, uLight: shared.uLight, uDot: shared.uDot,
    };
    const mk = (shift) => ({
      fill: new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { ...base, uShift: shift, uOut: { value: 0 } } }),
      ink: new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: inkFragment, side: THREE.BackSide, uniforms: { ...base, uShift: shift, uOut: { value: 0.028 } } }),
      shift, geo: new THREE.BufferGeometry(),
    });
    return { data, tex, base, sets: [mk({ value: 0 }), mk({ value: 0 })], lastPx: 0, lastPy: 0 };
  }, []);

  useEffect(() => {
    const rebuild = (path) => {
      const N = Math.min(path.N, MAX);
      noodle.path = path; noodle.grab = -1; S.grabbing = false;
      noodle.off = new Float32Array(N * 3); noodle.vel = new Float32Array(N * 3);
      const V = (N + 1) * (RING + 1);
      const aI = new Float32Array(V), aA = new Float32Array(V), aS = new Float32Array(V), aT = new Float32Array(V);
      const idx = new Uint32Array(N * RING * 6);
      let v = 0, k = 0;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= RING; j++) {
        aI[v] = i; aA[v] = (j / RING) * Math.PI * 2;
        aS[v] = i < N ? path.len[i] : path.total; aT[v] = path.text[i % N]; v++;
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < RING; j++) {
        const a = i * (RING + 1) + j, b = a + RING + 1;
        idx.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6;
      }
      const attrs = { aI, aA, aS, aT };
      const shd = Object.fromEntries(Object.entries(attrs).map(([n, arr]) => [n, new THREE.BufferAttribute(arr, 1)]));
      shd.position = new THREE.BufferAttribute(new Float32Array(V * 3), 3);
      const index = new THREE.BufferAttribute(idx, 1);
      sim.sets.forEach((set) => {
        set.geo.dispose();
        for (const n in shd) set.geo.setAttribute(n, shd[n]);
        set.geo.setIndex(index);
        set.geo.setDrawRange(0, 0);
      });
      sim.base.uN.value = N; sim.base.uL.value = path.L;
      sim.base.uTextR.value = Math.max(...path.rad);
      for (let i = 0; i < N; i++) write(sim.data, path, i, 0, 0, 0, path.rad[i]);
      sim.tex.needsUpdate = true;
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
          const sx = (p.rest[j * 3] + noodle.off[j * 3]) * UNIT + S.w / 2;
          const sy = -(p.rest[j * 3 + 1] + noodle.off[j * 3 + 1] + set.shift.value) * UNIT - S.scroll;
          const d = Math.hypot(sx - cx, sy - cy) - r * UNIT;
          if (d < pad && d < bd) { bd = d; best = j; sim.grabShift = set.shift.value; }
        }
      }
      return best;
    };
    sim.hit = hit;
    const down = (e) => {
      if (e.button || e.target.closest('a,button,input,[role=dialog]')) return;
      const g = hit(e.clientX, e.clientY, e.pointerType === 'touch' ? 18 : 12);
      if (g < 0) return;
      noodle.grab = g; S.grabbing = true;
      S.px = e.clientX; S.py = e.clientY;
      document.documentElement.classList.add('is-grabbing');
      sound.pluck(0.7);
      emit('grab');
      if (e.pointerType !== 'touch') e.preventDefault();
    };
    const up = () => release(false);
    const block = (e) => { if (S.grabbing && e.cancelable) e.preventDefault(); };
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('blur', up);
    window.addEventListener('touchmove', block, { passive: false });
    return () => {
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
      set.n = a < 0 ? 0 : Math.min(p.N, z + 6) - set.a;
      set.geo.setDrawRange(set.a * RING * 6, set.n * RING * 6);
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
      for (let i = set.a; i < set.a + set.n; i++) {
        const s = p.len[i], rr = p.rad[i], amp = sway * Math.min(rr, 0.2) * 0.32;
        let x = noodle.off[i * 3] + Math.sin(s * f1 + S.time * 1.3) * amp;
        let y = noodle.off[i * 3 + 1] + Math.cos(s * f2 + S.time * 1.05) * amp, z = noodle.off[i * 3 + 2], rad = rr;
        if (S.mouth) {
          const q = (s - mouthS) / (0.75 * S.mouth.k), w = Math.exp(-q * q);
          if (w > 0.002) { x += S.mouth.x * w; y += S.mouth.y * w; z += S.mouth.z * w; }
        }
        if (pulse > 0.01) {
          rad *= 1 + pulse * 0.55 * Math.pow(0.5 + 0.5 * Math.sin((s - S.flow) * f5), 3);
          x += Math.sin(s * f4 - S.time * 40) * pulse * 0.03;
        }
        write(sim.data, p, i, x, y, z, rad);
      }
    }
    sim.tex.needsUpdate = true;
    sim.base.uFlow.value = S.flow;
    sim.base.uReveal.value = S.reveal >= 1 ? 1e7 : S.reveal * p.indexOf(p.mark.wordEnd) * 1.12;

    // Cursor feedback, a few times a second is plenty
    if (!S.touch && !S.grabbing && (sim.tick = (sim.tick || 0) + 1) % 5 === 0) {
      document.documentElement.classList.toggle('can-grab', sim.hit?.(S.px, S.py, 12) >= 0);
    }
  });

  return sim.sets.map((set, i) => (
    <group key={i} ref={(el) => { copies.current[i] = el; }}>
      <mesh geometry={set.geo} material={set.fill} frustumCulled={false} />
      <mesh geometry={set.geo} material={set.ink} frustumCulled={false} />
    </group>
  ));
}

function release(snapped) {
  if (noodle.grab < 0) return;
  noodle.grab = -1; S.grabbing = false;
  document.documentElement.classList.remove('is-grabbing');
  sound.boing(snapped ? 1 : 0.6);
  emit('release', snapped);
}

function write(data, p, i, x, y, z, r) {
  const o = i * 4, k = i * 3;
  data[o] = p.rest[k] + x; data[o + 1] = p.rest[k + 1] + y; data[o + 2] = p.rest[k + 2] + z; data[o + 3] = r;
}

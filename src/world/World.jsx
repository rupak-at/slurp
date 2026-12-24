import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { S, UNIT, clamp, damp, on, wx, wy } from '../store.js';
import { Ink, PAL, shared, toonChunk } from './toon.jsx';
import { Noodle } from './Noodle.jsx';
import { lanternXs } from './path.js';
import * as G from './geo.js';
import { Stops } from './Stops.jsx';
import { spring } from './place.js';

const FOV = Math.tan((30 * Math.PI) / 360);
const { sin, cos, abs, PI } = Math;

/*
 * Off-axis camera: the z = 0 plane always matches the page pixel for pixel, while
 * the eye slides with the pointer. Depth gets real parallax and nothing in the
 * DOM ever drifts out of line.
 */
function Rig() {
  const { camera, gl, size } = useThree();
  if (window.__slurp) window.__slurp.camera = camera; // for the tests
  useFrame(() => {
    const H = S.h / UNIT, W = S.w / UNIT, D = H / 2 / FOV, near = 0.5;
    const ox = S.reduced ? 0 : S.mx * 1.5, oy = S.reduced ? 0 : -S.my * 0.9 - clamp(S.vel * 0.02, -1.4, 1.4);
    camera.position.set(ox, wy(S.scroll) - H / 2 + oy, D);
    const k = near / D;
    camera.projectionMatrix.makePerspective((-W / 2 - ox) * k, (W / 2 - ox) * k, (H / 2 - oy) * k, (-H / 2 - oy) * k, near, D + 60);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const dpr = gl.getPixelRatio();
    shared.uRes.value.set(size.width, size.height);
    shared.uLine.value = S.w < 760 ? 1.9 : 2.6;
    shared.uDot.value = (S.w < 760 ? 4.2 : 6) * dpr;
  }, -10);
  return null;
}

/** Pins a model to a DOM slot: position and scale follow the measured box. */
function Slot({ name, design, children, margin = 1.4, onTick }) {
  const ref = useRef(), st = useRef({ pop: 0, v: 0 }).current;
  useFrame(() => {
    const s = S.slots[name], g = ref.current;
    if (!s) { g.visible = false; return; }
    const L = S.loop, mid = S.scroll + S.h / 2;
    let y = s.cy;                                   // nearest wrapped copy
    if (mid - y > L / 2) y += L; else if (y - mid > L / 2) y -= L;
    const d = (y - mid) / S.h, reach = 0.5 + ((s.h / 2) * margin + 120) / S.h;
    g.visible = Math.abs(d) < reach;
    const inside = Math.abs(d) < 0.5 + s.h / 2 / S.h - 0.09 * Math.min(1, s.h / 300);
    if (!spring(st, inside)) g.visible = false;
    if (!g.visible) return;
    g.position.set(wx(s.cx), wy(y), 0);
    g.scale.setScalar((s.w / UNIT / design) * Math.max(0.001, st.pop));
    onTick?.(g, d, s, st);
  }, -5);
  return <group ref={ref} visible={false}>{children}</group>;
}

function Steam({ n = 4, spread = 1, y = 0, z = 0, size = 0.5 }) {
  const refs = useRef([]);
  useFrame(() => refs.current.forEach((g, i) => {
    if (!g) return;
    const t = (S.time * 0.32 + i / n) % 1;
    g.position.set(sin(i * 2.4 + t * 3) * spread * (0.4 + t * 0.7), y + t * 1.9, z);
    g.scale.setScalar(size * sin(t * PI) ** 0.7 + 0.001);
    g.rotation.z = t * 1.5 + i;
  }));
  return Array.from({ length: n }, (_, i) => <Ink key={i} ref={(e) => { refs.current[i] = e; }} geo={G.puffGeo()} />);
}

const brothMat = () => new THREE.ShaderMaterial({
  uniforms: { uA: { value: new THREE.Color(PAL.broth) }, uT: { value: 0 }, uInk: shared.uInk },
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: /* glsl */ `
    uniform vec3 uA, uInk; uniform float uT; varying vec2 vP;
    float blob(vec2 p, vec2 c, float r){ return length(p-c)-r; }
    void main(){
      float r = length(vP), a = atan(vP.y, vP.x);
      float wob = sin(a*5.+uT*1.4)*.03 + sin(a*3.-uT)*.04;
      vec3 c = mix(uA*1.25+.06, uA, step(r+wob, 1.22));
      c = mix(c, uA*.8, step(r+wob*1.5, .7));
      // droplets of oil
      for (int i=0;i<7;i++){ float f=float(i); vec2 p=vec2(cos(f*2.4+uT*.12),sin(f*2.4+uT*.12))*(.45+mod(f*.37,.85));
        float d=blob(vP,p,.07+.05*mod(f,3.)); c=mix(c,vec3(1.,.93,.7),step(abs(d),.014)); c=mix(c,uA*1.5+.12,step(d,-.014)*.55); }
      c = mix(c, uInk, step(1.48, r));
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`,
});

function Bowl({ geo, color = PAL.broth, colorRef, children, ...p }) {
  const mat = useMemo(brothMat, []);
  useMemo(() => mat.uniforms.uA.value.set(color), [mat, color]);
  const tgt = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    mat.uniforms.uT.value = S.time;
    if (colorRef) mat.uniforms.uA.value.lerp(tgt.set(colorRef.current), 1 - Math.exp(-6 * S.dt));
  });
  return (
    <group {...p}>
      <Ink geo={geo} />
      <mesh geometry={G.discGeo()} material={mat} position-y={0.2} />
      {children}
    </group>
  );
}

/** The cat's head, with everything that moves on it. `mood` is read each frame. */
function Head({ mood, look = 1, band, pet, ...p }) {
  const root = useRef(), eyes = useRef([]), squint = useRef([]), ears = useRef([]), mouth = useRef(), smile = useRef();
  const st = useRef({ blink: 0, next: 2, twitch: 0 }).current;
  useFrame(() => {
    const m = mood?.() || { power: 0, open: 0 };
    if ((st.next -= S.dt) < 0) { st.blink = 1; st.next = 1.6 + Math.random() * 3.4; if (Math.random() < 0.5) st.twitch = 1; }
    st.blink = Math.max(0, st.blink - S.dt * 7); st.twitch = Math.max(0, st.twitch - S.dt * 2.6);
    const cosy = pet && S.petting === pet ? S.pet : 0, shut = m.power > 0.28 || cosy > 0.4, sy = shut ? 0 : Math.max(0.08, 1 - sin(st.blink * PI));
    const g = root.current;
    const tx = S.mx * 0.3 * look * (1 - m.power * 0.8), ty = S.my * 0.16 * look * (1 - m.power * 0.8);
    g.rotation.y = damp(g.rotation.y, tx, 7, S.dt);
    g.rotation.x = damp(g.rotation.x, ty + m.power * 0.05, 7, S.dt);
    g.rotation.z = sin(S.time * 1.1) * 0.025 + sin(S.time * 46) * 0.022 * m.power + sin(S.time * 3) * 0.09 * cosy;
    const puff = 1 + m.power * (0.09 + 0.035 * sin(S.time * 30)) + cosy * (0.03 + 0.008 * sin(S.time * 40));
    g.scale.set(puff, 2 - puff, puff);
    eyes.current.forEach((e, i) => { e.visible = !shut; e.scale.set(1, sy, 1); e.position.x = (i ? 0.47 : -0.47) + S.mx * 0.035 * look; e.position.y = 0.05 - S.my * 0.03 * look; });
    squint.current.forEach((e) => { e.visible = shut; });
    ears.current.forEach((e, i) => { e.rotation.z = (i ? -0.42 : 0.42) + (i ? -1 : 1) * (m.power * 0.35 + sin(st.twitch * 20) * st.twitch * 0.13 * (i ? 1 : 0.3)); });
    mouth.current.visible = m.open > 0.02; smile.current.visible = !mouth.current.visible;
    mouth.current.scale.setScalar(Math.max(0.01, m.open * (1 + 0.14 * sin(S.time * 34) * m.power)));
  });
  return (
    <group {...p}>
      <group ref={root}>
        <Ink geo={G.headGeo()} />
        {[-1, 1].map((s, i) => (
          <group key={s}>
            <group ref={(e) => { ears.current[i] = e; }} position={[0.7 * s, 0.98, -0.05]} rotation-y={0.18 * s}><Ink geo={i ? darkEar() : orangeEar()} /></group>
            <group ref={(e) => { eyes.current[i] = e; }} position={[0.47 * s, 0.05, 0.94]} rotation-y={0.34 * s}><Ink geo={G.eyeGeo()} outline={false} /></group>
            <group ref={(e) => { squint.current[i] = e; }} position={[0.48 * s, 0.02, 1.0]} rotation-y={0.34 * s} scale-x={-s} visible={false}><Ink geo={G.squintGeo()} outline={false} /></group>
          </group>
        ))}
        <group ref={smile} position={[0, -0.32, 1.08]}><Ink geo={G.smileGeo()} outline={false} /></group>
        <group ref={mouth} position={[0, -0.46, 1.03]}><Ink geo={G.mouthGeo()} outline={false} /></group>
        {band}
      </group>
    </group>
  );
}
const memo = (fn) => { let v; return () => (v ||= fn()); };
const orangeEar = memo(() => G.earGeo(PAL.orange)), darkEar = memo(() => G.earGeo('#4A3A3A'));
const redBowl = memo(() => G.bowlGeo(PAL.chilli, PAL.white)), blueBowl = memo(() => G.bowlGeo('#24507A', PAL.white)), whiteBowl = memo(() => G.bowlGeo(PAL.white, PAL.chilli));

/* 1. Hero: the chef taking a ramen bath */
function Onsen() {
  const cat = useRef();
  return (
    <Slot name="onsen" design={3.9} onTick={(g) => { g.rotation.z = sin(S.time * 0.9) * 0.025; g.position.y += sin(S.time * 1.4) * 0.05; cat.current.position.y = 0.92 + sin(S.time * 1.4 + 1) * 0.05; }}>
      <group position={[0, -0.35, -1.2]} rotation-x={0.2}>
        <Bowl geo={redBowl()}>
          <group ref={cat} position={[0, 0.92, -0.15]}>
            <Head pet="onsen" look={1.2} rotation-x={-0.16} scale={0.88} band={<Ink geo={G.narutoGeo()} position={[0.1, 1.12, 0.12]} rotation={[-1.2, 0.05, 0.2]} scale={0.62} />} />
          </group>
          <Ink geo={G.pawGeo()} position={[-0.82, 0.5, 1.38]} rotation={[0.35, -0.5, 0]} />
          <Ink geo={G.pawGeo()} position={[0.82, 0.5, 1.38]} rotation={[0.35, 0.5, 0]} />
          <group position={[-1.12, 0.35, 0.25]} rotation={[-0.5, 0.5, 0.35]} scale={0.42}><Ink geo={G.eggGeo()} /></group>
          <group position={[1.18, 0.62, -0.25]} rotation={[0.1, -0.5, -0.28]} scale={0.62}><Ink geo={G.noriGeo()} /></group>
        </Bowl>
        <Steam n={5} spread={1.5} y={1.1} z={-1.1} size={0.62} />
      </group>
    </Slot>
  );
}

/* 3. Toppings */
const TOPS = [['egg', G.eggGeo, 0.25], ['naruto', G.narutoGeo, 0.3], ['chashu', G.chashuGeo, 0.3], ['nori', G.noriGeo, 0.35], ['scallion', G.scallionGeo, 0.35], ['chilli', G.chilliGeo, 0.2]];
function Topping({ id, geo, tilt, i }) {
  const m = useRef(), st = useRef({ spin: 0, v: 0, near: 0 }).current;
  useMemo(() => on(`top:${id}`, () => { st.v += 15; }), [id, st]);
  return (
    <Slot name={`top-${id}`} design={2.9} onTick={(g, d, s) => {
      const nx = S.px - s.cx, ny = S.py + S.scroll - s.cy, near = !S.touch && Math.hypot(nx, ny) < s.w * 0.5 ? 1 : 0;
      st.near = damp(st.near, near, 9, S.dt); st.v *= Math.exp(-2.1 * S.dt); st.spin += st.v * S.dt;
      // Settle face-on after a spin
      if (Math.abs(st.v) < 1.2) st.spin = damp(st.spin, Math.round(st.spin / (2 * PI)) * 2 * PI, 3, S.dt);
      const o = m.current;
      o.rotation.set(-tilt * 0.4 + d * 0.9 + sin(S.time * 0.9 + i) * 0.1, tilt + st.spin + sin(S.time * 0.7 + i * 2) * 0.3 - d * 0.7, sin(S.time * 0.5 + i) * 0.12);
      o.position.y = sin(S.time * 1.2 + i * 1.7) * 0.07;
      o.scale.setScalar(1 + st.near * 0.16 + Math.min(0.2, Math.abs(st.v) * 0.012));
    }}>
      <group ref={m}><Ink geo={geo()} /></group>
    </Slot>
  );
}

/* 4. Menu bowl: toppings swap when a different ramen is picked */
export const MENU_3D = [
  { broth: '#D9822B', set: ['egg', 'naruto', 'nori', 'scallion'] },
  { broth: '#F2D9B0', set: ['chashu', 'egg', 'scallion', 'nori'] },
  { broth: '#D63A1E', set: ['chilli', 'chashu', 'egg', 'scallion'] },
  { broth: '#7DB35B', set: ['scallion', 'nori', 'naruto', 'chilli'] },
];
const SPOTS = [[-0.92, 0.42, 0.35, -0.75, 0.3, 0.2], [0.88, 0.42, 0.42, -0.7, -0.35, -0.1], [-0.5, 0.62, -0.92, -0.25, 0.2, 0.15], [0.72, 0.55, -0.8, -0.4, -0.2, -0.2]];
const BY = Object.fromEntries(TOPS.map(([k, g]) => [k, g]));
function MenuBowl() {
  const spin = useRef(), color = useRef(MENU_3D[0].broth), drops = useRef([]);
  const st = useRef({ sel: 0, t: 1, kick: 0 }).current;
  return (
    <Slot name="bowl" design={4.1} onTick={(g, d) => {
      if (st.sel !== S.bowl) { st.sel = S.bowl; st.t = 0; st.kick = 1; color.current = MENU_3D[S.bowl].broth; }
      st.t = Math.min(1.6, st.t + S.dt * 1.5); st.kick = damp(st.kick, 0, 5, S.dt);
      g.rotation.x = 0.62 + clamp(d, -1, 1) * 0.35; g.rotation.y = S.mx * 0.2;
      g.position.y += sin(S.time * 1.2) * 0.05 - st.kick * 0.18 * sin(S.time * 40);
      spin.current.rotation.y = sin(S.time * 0.4) * 0.22 + st.kick * 1.1;
      drops.current.forEach((o, i) => {
        if (!o) return;
        const [mi, k] = o.userData.at, onNow = mi === st.sel;
        o.visible = onNow; if (!onNow) return;
        const t = clamp((st.t - k * 0.12) * 1.9, 0, 1), b = 1 - (1 - t) ** 3, sp = SPOTS[k];
        o.position.set(sp[0], sp[1] + (1 - b) * 3.4 + sin(t * PI * 2) * 0.1 * (t > 0.6), sp[2]);
        o.rotation.set(sp[3] + (1 - b) * 3, sp[4], sp[5] + (1 - b) * 2);
        o.scale.setScalar(0.52 * (t > 0 ? 1 : 0.001));
      });
    }}>
      <group ref={spin} position-y={0.15}>
        <Bowl geo={redBowl()} colorRef={color}>
          <Ink geo={G.cubeNoodles()} position-y={0.22} scale={1.15} />
          {MENU_3D.map((m, mi) => m.set.map((id, k) => (
            <group key={`${mi}${k}`} ref={(e) => { if (e) { e.userData.at = [mi, k]; drops.current[mi * 4 + k] = e; } }}><Ink geo={BY[id]()} /></group>
          )))}
          <group position={[0.95, 0.72, 0.1]} rotation={[0.1, 0.3, -0.72]}><Ink geo={G.stickGeo()} scale={0.85} /><Ink geo={G.stickGeo()} position={[0.16, 0.12, 0.2]} rotation-z={0.09} scale={0.85} /></group>
        </Bowl>
      </group>
    </Slot>
  );
}

/* 5. The chef */
function Chef() {
  const arms = useRef([]), tail = useRef(), body = useRef(), v = useMemo(() => new THREE.Vector3(), []);
  return (
    <Slot name="cat" design={4.4} onTick={(g, d, s, st) => {
      const p = S.power, k = (s.w / UNIT / 4.4);
      g.position.y += sin(S.time * 1.5) * 0.03 * k;
      if (!S.reduced) { g.position.x += sin(S.time * 61) * 0.05 * p * k; g.position.y += sin(S.time * 53) * 0.05 * p * k; }
      body.current.scale.set(1 + p * 0.1, 1 - p * 0.03 + sin(S.time * 1.5) * 0.008, 1 + p * 0.1);
      arms.current.forEach((a, i) => { a.rotation.x = sin(S.time * 1.5) * 0.03 - p * 0.12; a.rotation.z = (i ? 1 : -1) * p * 0.12; });
      S.bite = damp(S.bite, 0, 3, S.dt); g.position.y += abs(sin(S.time * 14)) * 0.12 * S.bite * k;
      tail.current.rotation.z = sin(S.time * 2.1) * 0.16 + sin(S.time * 24) * 0.12 * p;
      // Tell the noodle where the mouth went
      v.set(S.mx * 0.3 * (1 - p * 0.8) * 0.9, -S.my * 0.12 * (1 - p), 0).multiplyScalar(k);
      S.mouth = { x: v.x + (g.position.x - wx(s.cx)), y: v.y, z: 0, k };
    }}>
      <group position={[0, 0, 0]}>
        <group ref={tail} position={[0.6, -1.2, -0.6]}><Ink geo={G.tailGeo()} /></group>
        <group ref={body} position={[0, -0.25, 0]}><Ink geo={G.coatGeo()} /></group>
        <Head pet="cat" look={0.9} position={[0, 0.95, 0.1]} scale={1.1} band={<Ink geo={G.bandGeo()} />} mood={() => ({ power: S.power, open: 0.72 + S.power * 0.5 + S.bite * 0.35 * sin(S.time * 30) })} />
        <Bowl geo={blueBowl()} position={[0, -1.02, 1.42]} rotation-x={0.12} scale={0.52} />
        {[-1, 1].map((sg, i) => (
          <group key={sg} ref={(e) => { arms.current[i] = e; }} position={[0.86 * sg, -0.42, 0.25]} scale-x={sg}><Ink geo={G.armGeo()} rotation-y={-0.1} /></group>
        ))}
      </group>
    </Slot>
  );
}

/* 6. Night stall and its lanterns */
function Stall() {
  const cloth = useRef([]);
  return (
    <Slot name="stall" design={8} onTick={(g) => { g.rotation.y = -0.24 + S.mx * 0.1; g.rotation.x = 0.07; }}>
      <Ink geo={G.stallGeo()} />
      {[-2.24, -1.12, 0, 1.12, 2.24].map((x, i) => (
        <group key={x} ref={(e) => { cloth.current[i] = e; }} position={[x, 1.55, 1.2]}><Cloth i={i} /></group>
      ))}
      <Head pet="stall" position={[-0.5, -0.1, 0]} scale={0.6} look={1.4} band={<Ink geo={G.bandGeo()} />} />
      <Bowl geo={whiteBowl()} position={[1.5, -0.32, 0.55]} rotation-x={0.14} scale={0.38}><Ink geo={G.cubeNoodles()} position-y={0.22} /><Ink geo={G.eggGeo()} position={[0.5, 0.5, 0.4]} rotation={[-0.8, 0, 0.2]} scale={0.5} /></Bowl>
      <group position={[1.5, 0.2, 0.4]} scale={0.7}><Steam n={3} spread={0.35} size={0.42} /></group>
      <Lantern x={-3.45} /><Lantern x={3.45} />
    </Slot>
  );
}
function Cloth({ i }) {
  const r = useRef();
  useFrame(() => { r.current.rotation.x = -0.05 + sin(S.time * 1.5 + i * 0.7) * 0.09 - clamp(S.vel * 0.012, -0.5, 0.5); });
  return <Ink ref={r} geo={G.norenGeo(i % 2 ? PAL.white : '#24507A')} />;
}
function Lantern({ x }) {
  const r = useRef();
  useFrame(() => { r.current.rotation.z = sin(S.time * 1.3 + x) * 0.07; });
  return <group ref={r} position={[x, 1.62, 1.3]}><Ink geo={G.lanternGeo()} position-y={-1.05} scale={0.85} /></group>;
}
function LanternLine() {
  const refs = useRef([]), sw = useRef([0, 0, 0, 0, 0]).current;
  useFrame(() => {
    const s = S.slots.string; if (!s) return;
    const xs = lanternXs(S.w), k = clamp(S.w / 1500, 0.52, 0.95);
    refs.current.forEach((g, i) => {
      if (!g) return;
      const near = Math.abs(s.cy - S.scroll - S.h / 2) < S.h / 2 + s.h;
      g.visible = i < xs.length && near;
      if (!g.visible) return;
      sw[i] = damp(sw[i], clamp(S.vel * 0.02, -0.5, 0.5), 4, S.dt);
      g.position.set(wx(S.w * xs[i]), wy(s.y + s.h * 0.26), 0.1);
      g.rotation.z = sin(S.time * 1.5 + i * 1.3) * 0.08 + sw[i];
      g.scale.setScalar(k);
    });
  });
  return [0, 1, 2, 3, 4].map((i) => <group key={i} ref={(e) => { refs.current[i] = e; }}><Ink geo={G.lanternGeo()} position-y={-1.12} /></group>);
}

/* Manga speed lines: vertical when you scroll fast, radial while slurping */
function SpeedLines() {
  const ref = useRef();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uV: { value: 0 }, uP: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Vector2() }, uAsp: { value: 1 } },
    vertexShader: 'varying vec2 vU; void main(){ vU = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 vU; uniform float uV, uP, uT, uAsp; uniform vec2 uC;
      float h(float n){ return fract(sin(n*127.1)*43758.5); }
      void main(){
        float tick = floor(uT*18.), x = vU.x*uAsp*26., id = floor(x);
        float vert = step(.72, h(id+tick*.13)) * step(abs(fract(x)-.5), .22*h(id*3.)) * step(h(id*7.+tick), .5+.5*abs(vU.y+h(id)*.6)) * smoothstep(.35,.95,abs(vU.x));
        vec2 q = (vU-uC)*vec2(uAsp,1.); float a = atan(q.y,q.x)*22., ia = floor(a), l = length(q);
        float rad = step(.45, h(ia+tick*.31)) * step(abs(fract(a)-.5), .5*(l-.75-.5*h(ia+tick))*.6);
        float k = max(vert*uV, rad*uP);
        if (k < .02) discard;
        gl_FragColor = vec4(vec3(1.), k*.85);
      }`,
  }), []);
  useFrame(() => {
    const u = mat.uniforms, v = S.reduced ? 0 : clamp((Math.abs(S.vel) - 34) / 60, 0, 1);
    u.uV.value = damp(u.uV.value, v, 9, S.dt); u.uP.value = S.reduced ? 0 : S.power; u.uT.value = S.time; u.uAsp.value = S.w / S.h;
    const c = S.slots.cat;
    if (c) u.uC.value.set(((c.cx / S.w) * 2 - 1), 1 - ((c.cy - S.scroll) / S.h) * 2);
    ref.current.visible = u.uV.value > 0.02 || u.uP.value > 0.02;
  });
  return <mesh ref={ref} material={mat} frustumCulled={false} renderOrder={99}><planeGeometry args={[2, 2]} /></mesh>;
}

export default function World() {
  return (
    <>
      <Rig />
      <Noodle />
      <Onsen />
      {TOPS.map(([id, geo, tilt], i) => <Topping key={id} {...{ id, geo, tilt, i }} />)}
      <MenuBowl />
      <Chef />
      <Stops />
      <Stall />
      <LanternLine />
      <SpeedLines />
    </>
  );
}

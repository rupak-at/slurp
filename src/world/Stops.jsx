import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { S, on, wx, wy, clamp } from '../store.js';
import { STOPS } from '../stops.js';
import { ACTS } from './acts.js';
import { noodle } from './Noodle.jsx';
import { spring } from './place.js';

/** What a scene is handed each frame: time, pokes, and live points on its noodle. */
function context(id) {
  const c = S.acts[id] ||= { kick: 0 }, near = new Map();
  let ver = -1;
  const act = () => { if (ver !== S.version) { near.clear(); ver = S.version; } return noodle.path.acts[id]; };
  c.kick = 0; c.kicks = 0;
  c.at = (j) => { // live world position of sample j, in untilted scene units
    const a = act(), o = (a.i0 + clamp(j, 0, a.n - 1)) * 3, l = noodle.live;
    const X = (l[o] - a.cx) / a.k, Y = (l[o + 1] - a.cy) / a.k, Z = l[o + 2] / a.k;
    const cx = Math.cos(a.rx), sx = Math.sin(a.rx), cy = Math.cos(a.ry), sy = Math.sin(a.ry), z1 = Z * cx - Y * sx;
    return [X * cy - z1 * sy, Y * cx + Z * sx, X * sy + z1 * cy];
  };
  c.near = (x, y) => { // sample whose resting place is closest to a point
    const a = act(), key = `${x},${y}`;
    if (!near.has(key)) { let b = 0, d = 1e9; for (let j = 0; j < a.n; j++) { const e = (a.at[j * 3] - x) ** 2 + (y == null ? 0 : (a.at[j * 3 + 1] - y) ** 2); if (e < d) { d = e; b = j; } } near.set(key, b); }
    return near.get(key);
  };
  c.on = (x) => {
    const r = Math.round(x * 20) / 20; if (r === x) return c.at(c.near(x));
    const lo = Math.floor(x * 20) / 20, p = c.at(c.near(lo)), q = c.at(c.near(lo + 0.05)), f = (x - lo) * 20;
    return p.map((v, i) => v + (q[i] - v) * f);
  };
  c.go = (k) => {
    const a = act(), m = a.n - 1, f = (a.rev ? 1 - k : k) * m, i = Math.floor(f), t = f - i, p = c.at(i), q = c.at(i + 1), d = a.rev ? -1 : 1;
    const u = c.at(i - 2), v = c.at(i + 3), out = p.map((w, j) => w + (q[j] - w) * t);
    out.a = Math.atan2((v[1] - u[1]) * d, (v[0] - u[0]) * d);
    return out;
  };
  return c;
}

/**
 * All the stops. Scenes are built one at a time while the browser is idle, or on
 * the spot if you get there first, and cost nothing while they are off screen.
 */
export function Stops() {
  const root = useRef();
  const list = useMemo(() => STOPS.map((s) => ({ ...s, pop: { pop: 0, v: 0 }, group: null })), []);
  const build = (s) => {
    const t0 = performance.now(), c = s.c = context(s.id), a = ACTS[s.id]();
    a.init?.(c);
    s.act = a; s.group = new THREE.Group(); s.group.visible = false;
    if (s.tilt) a.g.rotation.set(s.tilt[0], s.tilt[1], 0);
    s.group.add(a.g); 
    s.ms = performance.now() - t0;
  };
  useEffect(() => {
    if (window.__slurp) window.__slurp.stops = list; // for the tests
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60)), stop = window.cancelIdleCallback || clearTimeout;
    let id;
    const next = () => { const s = S.reveal >= 1 && list.find((x) => !x.group); if (s) build(s); if (!s && S.reveal >= 1) return; id = idle(next, { timeout: 400 }); };
    id = idle(next);
    const off = on('poke', (k) => { const s = list.find((x) => x.id === k); if (s?.c) { s.c.kick = 1; s.c.kicks++; } });
    return () => { stop(id); off(); };
  }, [list]);
  useFrame(() => {
    if (!noodle.path) return;
    const mid = S.scroll + S.h / 2;
    for (const s of list) {
      const box = S.slots[`st-${s.id}`]; if (!box) continue;
      const d = (box.cy - mid) / S.h, far = Math.abs(d) - (box.h / 2 + 140) / S.h;
      if (!s.group && far < 1) build(s);
      if (!s.group) continue;
      s.group.visible = far < 0.5 && spring(s.pop, Math.abs(d) < 0.5 + box.h / 2 / S.h - 0.1);
      // Off stage means out of the scene graph, so 34 hidden worlds cost nothing
      if (s.group.visible !== !!s.group.parent) s.group.visible ? root.current.add(s.group) : root.current.remove(s.group);
      if (!s.group.visible) continue;
      const c = s.c;
      c.t = S.time; c.dt = S.dt; c.kick = c.kick < 0.02 ? 0 : c.kick * Math.exp(-2.6 * S.dt);
      s.group.position.set(wx(box.cx), wy(box.cy), 0);
      s.group.scale.setScalar((box.w / 1000) * Math.max(0.001, s.pop.pop));
      s.act.tick(c, d);
    }
  }, -5);
  return <group ref={root} />;
}

import { Component, useEffect, useRef, useState } from 'react';
import { Canvas, advance } from '@react-three/fiber';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import World from './world/World.jsx';
import { buildPath } from './world/path.js';
import { noodle } from './world/Noodle.jsx';
import { S, on, emit, clamp, damp } from './store.js';
import { sound } from './sound.js';
import { Header, Hero, Manifesto, Toppings, Menu, Chef, Visit, Stops } from './sections.jsx';
import { GROUPS, ORDER } from './stops.js';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

const canWebGL = () => {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};
class Guard extends Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e) { console.error(e); this.props.onFail(); }
  render() { return this.state.bad ? null : this.props.children; }
}

let tops = [0]; // where each stop starts, in page order
// Cats you can stroke: slot, and the head's centre and radius as fractions of it
const CATS = [['onsen', 0.5, 0.36, 0.27], ['cat', 0.5, 0.33, 0.3], ['stall', 0.44, 0.5, 0.11]];

/** Read every [data-slot] box once, in document pixels, then re-route the noodle. */
function measure(stage) {
  const root = document.documentElement;
  root.style.setProperty('--vh', `${root.clientHeight}px`);
  S.w = root.clientWidth; S.h = stage.clientHeight; // the box, never the canvas in it: that is 150px tall until R3F gets round to it
  const top = window.scrollY, slots = {};
  document.querySelectorAll('[data-slot]').forEach((el) => {
    const r = el.getBoundingClientRect(), y = r.top + top;
    slots[el.dataset.slot] = { x: r.left, y, w: r.width, h: r.height, x1: r.right, y1: y + r.height, cx: r.left + r.width / 2, cy: y + r.height / 2 };
  });
  S.slots = slots;
  S.loop = document.getElementById('lap').offsetTop; // the repeated hero starts here
  noodle.path = buildPath();
  tops = ORDER.map((id) => (id === 'hero' ? 0 : (slots[`sec-${id}`] || slots[id]).y));
  S.version++;
  emit('path', noodle.path);
}

export default function App() {
  const main = useRef(), wrap = useRef(), lenisRef = useRef();
  const [gl, setGl] = useState(canWebGL);
  const [ready, setReady] = useState(false);

  // Engine: one GSAP ticker drives scroll, simulation and rendering, in that order
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    S.reduced = mq.matches; S.touch = window.matchMedia('(hover: none)').matches;
    const onMq = () => { S.reduced = mq.matches; };
    mq.addEventListener('change', onMq);
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    const lenis = new Lenis({
      autoRaf: false, infinite: true, syncTouch: true, smoothKeyboard: true, lerp: 0.1,
      prevent: (n) => n.getAttribute?.('role') === 'dialog',
      virtualScroll: () => !S.grabbing,
    });
    lenisRef.current = lenis;
    if (import.meta.env.DEV || location.search.includes('qa')) window.__slurp = { S, lenis, noodle, sound };
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.lagSmoothing(0);

    let last = 0, prev = 0, laps = 1, alive = false, t0 = 0, slow = 0, dpr = 0;
    // Every other lap wears different colours. The seam only ever shows the hero, so nobody sees the change.
    // Repainted a section per frame, nearest first, so the join never costs a dropped frame.
    let paint = [];
    const wrapped = (dir) => { paint = [...main.current.querySelectorAll('main > section')]; if (dir < 0) paint.reverse(); };
    const tick = (time) => {
      lenis.raf(time * 1000);
      const dt = clamp(time - last, 0.001, 0.05); last = time;
      S.dt = dt; S.time += dt * (S.reduced ? 0.35 : 1);
      S.scroll = window.scrollY;
      let d = S.scroll - prev; prev = S.scroll;
      if (Math.abs(d) > S.loop / 2) {
        d -= Math.sign(d) * S.loop;
        laps = Math.max(1, laps + Math.sign(d)); S.lap = laps; wrapped(Math.sign(d));
      }
      // Dragging the scrollbar or a native jump can park on the seam: step over it
      if (S.scroll >= S.loop - 1 && lenis.isScrolling !== 'smooth') lenis.scrollTo(0, { immediate: true, force: true });
      paint.shift()?.classList.toggle('lap-b', laps % 2 === 0);
      S.vel = damp(S.vel, clamp((d / dt) / 60, -140, 140), 9, dt);
      const tx = S.touch && !S.grabbing ? 0 : clamp((S.px / S.w) * 2 - 1, -1, 1), ty = S.touch && !S.grabbing ? 0 : clamp((S.py / S.h) * 2 - 1, -1, 1);
      S.mx = damp(S.mx, S.px < -999 ? 0 : tx, 4, dt); S.my = damp(S.my, S.py < -999 ? 0 : ty, 4, dt);
      // Which stop is in the middle of the screen. The count never goes back to 1.
      const mid = S.scroll + S.h * 0.5; let n = tops.length - 1; while (n > 0 && tops[n] > mid) n--;
      if (S.scroll > S.loop - S.h * 0.5) n = tops.length;
      n += (laps - 1) * tops.length + 1;
      if (n !== S.stop) { S.stop = n; emit('stop', n); if (alive && Math.abs(S.vel) < 60) sound.arrive(n); }
      // Stroking a cat
      let cat = null;
      if (!S.touch && !S.grabbing && !S.holding) for (const [id, x, y, r] of CATS) { const q = S.slots[id]; if (q && Math.hypot(S.px - q.x - q.w * x, S.py + S.scroll - q.y - q.h * y) < q.w * r) cat = id; }
      if (cat && S.petting !== cat) S.petting = cat;
      S.pet = damp(S.pet, cat ? 1 : 0, cat ? 5 : 2.5, dt);
      sound.frame();
      const target = S.holding ? 1 : 0;
      S.power = Math.abs(S.power - target) < 0.004 ? target : damp(S.power, target, S.holding ? 3.4 : 6, dt);
      if (S.power > 0) { S.metres += S.power * dt * 7; emit('power', S.power); if (S.power < 0.01) S.power = 0; }
      S.flow += dt * ((S.reduced ? 0.08 : 0.32) + Math.abs(S.vel) * 0.02 + S.power * 13);
      if (noodle.path) advance(S.time, false);

      // Step the resolution down if this machine can't hold the frame rate
      if (alive && !document.hidden) {
        t0 += dt; slow += dt > 0.0245 ? 1 : -0.6; slow = Math.max(0, slow);
        if (t0 > 2 && slow > 45 && dpr < 2) { slow = 0; dpr++; emit('quality', dpr); }
      }
    };
    const start = () => {
      measure(wrap.current);
      prev = window.scrollY;
      gsap.ticker.add(tick);
      ScrollTrigger.refresh();
      setReady(true);
      const go = () => { alive = true; };
      if (S.reduced || !canWebGL()) { S.reveal = 1; go(); }
      else gsap.to(S, { reveal: 0.93, duration: 2.5, delay: 0.25, ease: 'power1.inOut', onComplete: () => { S.reveal = 1; go(); } });
    };
    // The noodle prints text along itself, so fonts have to be there first
    let dead = false, timer;
    const fonts = Promise.all([document.fonts.load('40px "Bagel Fat One"'), document.fonts.load('16px "Instrument Sans Variable"')]);
    Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).then(() => { if (!dead) requestAnimationFrame(start); });

    let w = document.documentElement.clientWidth, h = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const nw = document.documentElement.clientWidth, nh = document.body.scrollHeight;
        if (!noodle.path || (nw === w && Math.abs(nh - h) < 2)) return;
        const at = S.scroll / S.loop; const wide = nw !== w; w = nw; h = nh;
        measure(wrap.current);
        lenis.resize();
        if (wide) { lenis.scrollTo(at * S.loop, { immediate: true, force: true }); prev = window.scrollY; }
        ScrollTrigger.refresh();
      }, 140);
    });
    ro.observe(document.body);

    const move = (e) => { S.px = e.clientX; S.py = e.clientY; };
    const leave = () => { if (!S.grabbing) S.px = S.py = -9999; };
    const end = (e) => { if (e.pointerType === 'touch') leave(); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', end);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      dead = true; clearTimeout(timer); ro.disconnect(); gsap.ticker.remove(tick); lenis.destroy(); mq.removeEventListener('change', onMq);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end);
      document.documentElement.removeEventListener('pointerleave', leave);
    };
  }, []);

  // Headlines bounce in letter by letter; other copy slides up. Both replay each lap.
  useGSAP(() => {
    if (!ready) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray('[data-pop]').forEach((el) => {
        SplitText.create(el, {
          type: 'words,chars', autoSplit: true,
          onSplit: (self) => gsap.from(self.chars, {
            yPercent: 90, scaleY: 0.2, scaleX: 1.25, rotation: () => gsap.utils.random(-14, 14), autoAlpha: 0,
            transformOrigin: '50% 100%', duration: 0.95, ease: 'elastic.out(1, 0.55)', stagger: 0.022,
            scrollTrigger: { trigger: el, start: 'top 86%', toggleActions: 'play none none reset' },
          }),
        });
      });
      gsap.utils.toArray('[data-rise]').forEach((el) => {
        gsap.from(el.children.length > 1 && el.dataset.rise === 'kids' ? el.children : el, {
          y: 34, autoAlpha: 0, duration: 0.7, ease: 'back.out(1.6)', stagger: 0.07,
          scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none reset' },
        });
      });
      gsap.from('.hero-live .hero-foot > *', { y: 40, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.7)', stagger: 0.1, delay: 1.9 });
      gsap.from('.bar > *', { y: -60, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.5)', stagger: 0.07, delay: 1.5, clearProps: 'all' });
    });
    return () => mm.revert();
  }, { scope: main, dependencies: [ready] });

  const go = (id) => {
    const el = document.getElementById(id); if (!el) return;
    let y = el.getBoundingClientRect().top + window.scrollY - (id === 'top' ? 0 : -24);
    if (id === 'top') y = 0;
    // Long hops take a little longer, and get speed lines
    const far = Math.abs(y - window.scrollY) / S.h;
    lenisRef.current.scrollTo(y, { duration: S.reduced ? 0 : Math.min(3.4, 1.3 + far * 0.06), easing: (t) => 1 - (1 - t) ** 4 });
  };

  return (
    <div ref={main} className={`${gl ? 'has-gl' : 'no-gl'} ${ready ? 'is-ready' : ''}`}>
      <Header go={go} />
      <main>
        <Hero go={go} />
        <Manifesto />
        <Stops list={GROUPS.A} then="yolk" />
        <Toppings />
        <Stops list={GROUPS.B} then="ice" />
        <Menu />
        <Stops list={GROUPS.C} then="chilli" />
        <Chef />
        <Stops list={GROUPS.D} then="nori" />
        <Visit go={go} />
        <div id="lap" className="lap" aria-hidden="true" inert><Hero clone /></div>
      </main>
      <div ref={wrap} className="stage" aria-hidden="true">
        {gl && <Guard onFail={() => setGl(false)}><Stage /></Guard>}
      </div>
    </div>
  );
}

function Stage() {
  const max = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 2 : 1.75);
  const [q, setQ] = useState(0);
  useEffect(() => on('quality', setQ), []);
  return (
    <Canvas flat frameloop="never" dpr={[max, Math.max(1, max * 0.72), Math.max(0.75, max * 0.5)][q]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ manual: true }} style={{ pointerEvents: 'none' }}
      onCreated={({ gl }) => gl.setClearColor(0, 0)}>
      <World />
    </Canvas>
  );
}

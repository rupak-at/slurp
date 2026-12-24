/*
 * Every sound is synthesised, so there is nothing to download. On by default: browsers keep a
 * page silent until its first click, tap or key, so it starts there. Muting is remembered.
 * Everything pitched sits in C major pentatonic over four slow chords, which is why
 * strumming the noodle, scrolling and poking things always sound good together.
 */
import { S, emit } from './store.js';

let ctx, dry, wet, meter, noise, beds, timer, step = 0, nextAt = 0;
let want = true, enabled = false, lastBrush = 0, lastNote = -1;

const PENTA = [0, 2, 4, 7, 9];
const hz = (n) => 261.63 * 2 ** (n / 12);
const deg = (i) => PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
const CHORDS = [[-24, -8, -5, -1, 2], [-27, -12, -8, -5, -1], [-19, -7, -3, 0, 4], [-17, -10, -5, -3, 2]]; // Cmaj9 Am9 Fmaj9 G6
const rnd = (a, b) => a + Math.random() * (b - a);

function init() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.release.value = 0.2;
  meter = ctx.createAnalyser(); meter.fftSize = 2048;
  dry = ctx.createGain(); dry.gain.value = 0.5;
  // A small wooden room, made of decaying noise
  const len = ctx.sampleRate * 1.7, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * (1 - i / len) ** 3.2; } }
  const verb = ctx.createConvolver(); verb.buffer = ir;
  wet = ctx.createGain(); wet.gain.value = 0.55;
  wet.connect(verb).connect(out); dry.connect(out); out.connect(meter).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

const send = (node, pan = 0, room = 0.35) => {
  const p = ctx.createStereoPanner(), w = ctx.createGain(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); w.gain.value = room;
  node.connect(p); p.connect(dry); p.connect(w).connect(wet);
};
const env = (vol, t, dur, attack = 0.006) => {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); return g;
};
function tone({ type = 'triangle', from, to = from, dur, vol = 0.4, wobble = 0, rate = 17, pan = 0, at = 0, attack, cut = 0, room }) {
  if (!enabled) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = env(vol, t, dur, attack);
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  if (wobble) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = rate; lg.gain.setValueAtTime(wobble, t); lg.gain.linearRampToValueAtTime(0, t + dur);
    l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur);
  }
  let n = o; if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); n = f; }
  n.connect(g); send(g, pan, room); o.start(t); o.stop(t + dur + 0.05);
}
function hiss({ type = 'bandpass', from, to = from, q = 1, dur, vol = 0.3, pan = 0, at = 0, attack = 0.01, room }) {
  if (!enabled) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = env(vol, t, dur, attack);
  s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  s.connect(f).connect(g); send(g, pan, room); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
// Thumb-piano note: soft sine body, a quick octave-and-a-bit "tick" on top
function note(n, { vol = 0.3, pan = 0, at = 0, dur = 1.5 } = {}) {
  const f = hz(n);
  tone({ type: 'sine', from: f, dur, vol, pan, at, room: 0.6 });
  tone({ type: 'sine', from: f * 3.01, dur: 0.16, vol: vol * 0.28, pan, at, room: 0.3 });
  tone({ type: 'triangle', from: f / 2, dur: dur * 0.6, vol: vol * 0.22, pan, at, cut: 900, room: 0.2 });
}
const bubble = (at = 0, vol = 0.1) => { const f = rnd(190, 520); tone({ type: 'sine', from: f, to: f * rnd(1.7, 2.6), dur: rnd(0.05, 0.11), vol, pan: rnd(-0.6, 0.6), at, room: 0.2 }); };

// Always-on layers whose volume follows what you are doing
function layer(freq, q, type = 'bandpass') {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
  s.connect(f).connect(g).connect(dry); s.start(0, Math.random()); return { f, g };
}
function makeBeds() {
  const lfo = (rate, amt, target) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = rate; g.gain.value = amt; o.connect(g).connect(target); o.start(); return o; };
  beds = { room: layer(240, 0.4, 'lowpass'), wind: layer(500, 0.8), slurp: layer(900, 7), purr: layer(150, 0.9, 'lowpass') };
  lfo(23, 380, beds.slurp.f.frequency);
  // Purring is low noise chopped 24 times a second, breathing in and out
  const chop = ctx.createGain(); chop.gain.value = 0.5; beds.purr.g.disconnect(); beds.purr.g.connect(chop).connect(dry);
  lfo(24, 0.5, chop.gain); lfo(0.42, 45, beds.purr.f.frequency);
}
const follow = (bed, vol, f, k = 0.08) => { bed.g.gain.setTargetAtTime(vol, ctx.currentTime, k); if (f) bed.f.frequency.setTargetAtTime(f, ctx.currentTime, k); };

// The bar's radio: slow warm chords, a wandering thumb piano, broth on the boil
function radio() {
  if (!enabled || document.hidden) return;
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.1;
  while (nextAt < ctx.currentTime + 0.6) {
    const at = nextAt - ctx.currentTime, beat = step % 8, ch = CHORDS[Math.floor(step / 8) % 4];
    if (beat === 0) ch.forEach((n, i) => tone({ type: i ? 'triangle' : 'sine', from: hz(n), dur: 5.4, vol: i ? 0.05 : 0.13, attack: 0.5 + i * 0.06, cut: 760, pan: (i - 2) * 0.22, at, room: 0.7 }));
    if (beat === 4) tone({ type: 'sine', from: hz(ch[0]), dur: 1.6, vol: 0.08, at, attack: 0.03 });
    if (beat % 2 === 0) hiss({ type: 'highpass', from: 6500, dur: 0.05, vol: 0.012, at, pan: 0.2 });
    if (Math.random() < [0.75, 0.2, 0.4, 0.3, 0.5, 0.25, 0.45, 0.15][beat]) note(ch[1 + ((Math.random() * 4) | 0)] + 12, { vol: 0.055, at: at + (beat % 2 ? 0.05 : 0), pan: rnd(-0.5, 0.5), dur: 1.8 });
    if (Math.random() < 0.35) bubble(at + rnd(0, 0.5), rnd(0.02, 0.05));
    step++; nextAt += 0.62;
  }
}

const mew = (hi = 1, at = 0, vol = 0.22) => {
  tone({ type: 'triangle', from: 560 * hi, to: 900 * hi, dur: 0.13, vol, at, attack: 0.03, cut: 2300 });
  tone({ type: 'triangle', from: 900 * hi, to: 520 * hi, dur: 0.3, vol: vol * 0.9, at: at + 0.1, attack: 0.03, cut: 2000, wobble: 14, rate: 9 });
};
const run = (ns, gap = 0.08, vol = 0.22, dur = 1.1) => ns.forEach((n, i) => note(deg(n), { at: i * gap, vol, pan: (i / ns.length - 0.5) * 0.8, dur }));
const boing = (v = 0.4, at = 0) => tone({ type: 'sine', from: 340, to: 120, dur: 0.7, vol: v, wobble: 90, at });
const tap = (f = 200, at = 0, vol = 0.3) => { tone({ type: 'sine', from: f, to: f * 0.6, dur: 0.09, vol, at }); hiss({ from: 1800, dur: 0.03, vol: vol * 0.25, at }); };
const chirp = (at, f = 2300) => { tone({ type: 'sine', from: f, to: f * 1.35, dur: 0.07, vol: 0.09, at, pan: rnd(-0.6, 0.6) }); tone({ type: 'sine', from: f * 1.3, to: f, dur: 0.08, vol: 0.09, at: at + 0.09 }); };

// What each stop says when you poke it
const SAY = {
  laundry: () => { hiss({ from: 700, to: 300, dur: 0.5, vol: 0.2, attack: 0.15 }); mew(1.1, 0.2, 0.14); },
  phone: () => { for (let i = 0; i < 14; i++) tone({ type: 'sine', from: i % 2 ? 1180 : 940, dur: 0.12, vol: 0.13, at: i * 0.045 + (i > 6 ? 0.18 : 0), cut: 3000 }); },
  skip: () => [0, 0.16, 0.32].forEach((t) => tap(260 + t * 300, t)),
  snake: () => [4, 5, 4, 3, 2].forEach((n, i) => tone({ type: 'triangle', from: hz(deg(n)), dur: 0.3, vol: 0.15, at: i * 0.17, attack: 0.05, wobble: 9, rate: 6 })),
  coaster: () => { hiss({ from: 400, to: 1900, dur: 0.9, vol: 0.18, attack: 0.3 }); [0, 0.12, 0.26].forEach((t, i) => tone({ type: 'triangle', from: 640 + i * 90, to: 1150 + i * 90, dur: 0.5, vol: 0.08, at: 0.15 + t, wobble: 30, attack: 0.08 })); },
  pulse: () => [0, 0.17, 0.75, 0.92].forEach((t, i) => tone({ type: 'sine', from: i % 2 ? 78 : 92, to: 46, dur: 0.24, vol: 0.55, at: t })),
  shoe: () => { hiss({ from: 900, to: 2300, dur: 0.12, vol: 0.2 }); hiss({ from: 900, to: 2300, dur: 0.12, vol: 0.2, at: 0.16 }); tap(150, 0.34); },
  loch: () => { for (let i = 0; i < 7; i++) bubble(i * 0.07, 0.16); tone({ type: 'triangle', from: 170, to: 250, dur: 0.8, vol: 0.2, attack: 0.15, at: 0.25, wobble: 12, rate: 5, cut: 900 }); },
  tree: () => run([10, 9, 10, 12, 14], 0.11, 0.13, 1.6),
  planet: () => { tone({ type: 'sine', from: 330, to: 660, dur: 1.4, vol: 0.14, wobble: 24, rate: 5, attack: 0.3, room: 1 }); run([5, 8, 11], 0.2, 0.1, 2); },
  clef: () => run([0, 2, 3, 5, 7, 8, 10], 0.09),
  bridge: () => { tone({ type: 'triangle', from: 310, dur: 0.16, vol: 0.13, cut: 1100 }); tone({ type: 'triangle', from: 390, dur: 0.16, vol: 0.13, cut: 1100 }); tone({ type: 'triangle', from: 310, dur: 0.34, vol: 0.13, at: 0.24, cut: 1100 }); },
  boxing: () => { [0, 0.13, 0.26].forEach((t) => { tone({ type: 'sine', from: 1240, dur: 0.9, vol: 0.13, at: t }); tone({ type: 'sine', from: 1870, dur: 0.6, vol: 0.05, at: t }); }); tap(110, 0.5, 0.5); },
  bean: () => run([0, 1, 2, 3, 4, 5, 6, 7], 0.055, 0.14, 0.7),
  spy: () => { [0, 0, 2, 0].forEach((n, i) => tone({ type: 'triangle', from: hz(deg(n) - 12), dur: 0.22, vol: 0.2, at: i * 0.17, cut: 800 })); mew(0.75, 0.75, 0.15); },
  spring: () => { boing(0.35); boing(0.2, 0.3); },
  metro: () => { run([7, 5, 3], 0.24, 0.2, 1.3); hiss({ from: 260, to: 700, dur: 1, vol: 0.12, attack: 0.4, at: 0.4 }); },
  mummy: () => { tone({ type: 'triangle', from: 150, to: 105, dur: 1, vol: 0.28, wobble: 10, rate: 5, attack: 0.2, cut: 600 }); mew(0.7, 0.6, 0.13); },
  more: () => run([2, 3, 5, 7], 0.12),
  hammock: () => { tone({ type: 'triangle', from: 120, to: 85, dur: 0.8, vol: 0.2, attack: 0.3, wobble: 18, rate: 22, cut: 500 }); tone({ type: 'sine', from: 700, to: 1100, dur: 0.6, vol: 0.05, at: 0.9, attack: 0.3 }); },
  fishing: () => { hiss({ from: 1200, to: 500, dur: 0.3, vol: 0.2 }); for (let i = 0; i < 5; i++) bubble(0.1 + i * 0.09, 0.18); },
  city: () => { tap(70, 0, 0.6); tap(70, 0.35, 0.6); mew(0.55, 0.6, 0.25); },
  helter: () => tone({ type: 'sine', from: 1050, to: 330, dur: 0.95, vol: 0.18, wobble: 40, rate: 8, attack: 0.05 }),
  hypno: () => tone({ type: 'sine', from: 260, to: 390, dur: 1.9, vol: 0.2, wobble: 55, rate: 3, attack: 0.4, room: 1 }),
  kite: () => { hiss({ from: 380, to: 1100, dur: 1.1, vol: 0.2, attack: 0.5 }); mew(1.25, 0.4, 0.14); },
  heart: () => run([5, 7, 9, 12], 0.13, 0.18, 1.8),
  dna: () => [0, 3, 1, 4, 2, 5].forEach((n, i) => note(deg(n + 3), { at: i * 0.075, vol: 0.15, pan: i % 2 ? 0.7 : -0.7, dur: 0.8 })),
  storm: () => { hiss({ from: 260, to: 900, dur: 1.4, vol: 0.3, attack: 0.6 }); tone({ type: 'sine', from: 64, to: 42, dur: 1.3, vol: 0.4, at: 0.35, attack: 0.05 }); },
  stairs: () => [7, 6, 5, 4, 3, 2].forEach((n, i) => { note(deg(n), { at: i * 0.12, vol: 0.14, dur: 0.6 }); tap(180, i * 0.12, 0.1); }),
  wires: () => { for (let i = 0; i < 5; i++) chirp(i * 0.12 + rnd(0, 0.05), rnd(1900, 2900)); hiss({ from: 1400, dur: 0.4, vol: 0.1, attack: 0.08, at: 0.1 }); },
  lasso: () => { hiss({ from: 500, to: 1500, dur: 0.3, vol: 0.2, attack: 0.12 }); hiss({ from: 500, to: 1500, dur: 0.3, vol: 0.2, attack: 0.12, at: 0.3 }); run([4, 7, 4], 0.14, 0.16, 0.9); },
  hat: () => { run([3, 5, 6, 8, 10, 13], 0.05, 0.13, 1.4); tap(300, 0.02); },
  knot: () => { [0, 0.18, 0.36].forEach((t, i) => tone({ type: 'sawtooth', from: 95 + i * 16, to: 120 + i * 20, dur: 0.16, vol: 0.09, at: t, cut: 600, wobble: 20, rate: 30 })); },
  rope: () => { mew(1.3, 0, 0.2); tone({ type: 'sine', from: 500, to: 900, dur: 0.4, vol: 0.08, at: 0.25, wobble: 40, rate: 9 }); },
};

const KEY = 'slurp-sound'; // storage can be blocked, for example inside some frames
try { want = localStorage.getItem(KEY) !== 'off'; } catch { /* keep the default */ }

const mode = () => (!want ? 'off' : enabled ? 'on' : 'wait');
function begin() {
  if (enabled || !want) return;
  enabled = true; nextAt = 0; step = 0; run([0, 2, 4, 7], 0.09, 0.2);
  clearInterval(timer); timer = setInterval(radio, 200); emit('sound', mode());
}
function start() {
  if (!ctx) { init(); makeBeds(); ctx.addEventListener('statechange', () => ctx.state === 'running' && begin()); }
  ctx.resume();
  // Inside a real gesture the browser will say yes, so the thing just clicked can already be heard
  if (ctx.state === 'running' || navigator.userActivation?.isActive) begin();
}
function stop() {
  enabled = false; clearInterval(timer);
  if (beds) Object.values(beds).forEach((b) => follow(b, 0));
}
const wake = (e) => {
  if (!want || (enabled && ctx.state === 'running') || e.target.closest?.('.snd')) return;
  if (navigator.userActivation && !navigator.userActivation.isActive) return; // a scroll, not a tap
  start();
};

export const sound = {
  get enabled() { return enabled; },
  get mode() { return mode(); },
  /** Listen for the first gesture, and try straight away for browsers that already trust the site. */
  arm() {
    ['mousedown', 'pointerup', 'touchend', 'keydown', 'click'].forEach((n) => addEventListener(n, wake, { capture: true, passive: true }));
    if (want) start();
  },
  toggle() {
    if (mode() === 'wait') start();
    else {
      want = !want; if (want) start(); else stop();
      try { localStorage.setItem(KEY, want ? 'on' : 'off'); } catch { /* not remembered, still works */ }
    }
    emit('sound', mode());
  },
  /** The noodle is strung like a harp: left is low, right is high. */
  brush(x, speed) {
    if (!enabled) return;
    const now = ctx.currentTime, n = Math.round(-2 + x * 11);
    if (now - lastBrush < (n === lastNote ? 0.16 : 0.055)) return;
    lastBrush = now; lastNote = n;
    note(deg(n), { vol: Math.min(0.26, 0.07 + speed * 0.012), pan: x * 1.4 - 0.7, dur: 1.7 });
  },
  pluck(x = 0.5) { if (!enabled) return; const n = Math.round(-4 + x * 9); note(deg(n), { vol: 0.34, dur: 2 }); note(deg(n + 2), { vol: 0.12, at: 0.03, dur: 1.6 }); },
  boing(v = 0.6) { boing(v * 0.6); if (enabled) note(deg(1), { vol: 0.12, at: 0.05 }); },
  pop(i = 0) { tone({ type: 'sine', from: 260 + i * 60, to: 620 + i * 80, dur: 0.12, vol: 0.3 }); if (enabled) note(deg(i + 2), { vol: 0.14, at: 0.05 }); },
  mew,
  munch() { [0, 0.13, 0.27].forEach((t) => { hiss({ from: rnd(700, 1100), to: 420, q: 2, dur: 0.08, vol: 0.32, at: t }); tap(rnd(120, 170), t, 0.2); }); mew(1.15, 0.42, 0.13); },
  poke(id) { if (enabled) SAY[id]?.(); },
  /** Each stop you reach is the next note of an endless tune. */
  arrive(i) { if (!enabled) return; const m = [0, 2, 4, 3, 5, 4, 2, 1][i % 8] + (i % 16 > 7 ? 2 : 0); note(deg(m + 3), { vol: 0.1, dur: 2.2 }); note(deg(m), { vol: 0.07, at: 0.12, dur: 2 }); },
  /** Once per frame: wind while scrolling, purring while petted, slurping while held. */
  frame() {
    if (!enabled) return;
    const v = Math.min(1, Math.abs(S.vel) / 70);
    follow(beds.room, 0.05); follow(beds.wind, v * v * 0.16, 320 + v * 900, 0.12);
    follow(beds.purr, S.pet * 1.1, 0, 0.15);
    follow(beds.slurp, S.power * 0.9, 700 + S.power * 1900, 0.05);
  },
  /** Loudest sample in the last 46 ms, for the tests. */
  peak() { if (!meter) return 0; const b = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(b); return Math.max(...b.map(Math.abs)); },
  state: () => ({ ids: Object.keys(SAY), running: ctx?.state }),
};
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : want && ctx.resume(); });

// Every sound is synthesised, so there is nothing to download. Off until asked for.
let ctx, out, slurpNode;
let enabled = false;

function init() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  out = ctx.createGain(); out.gain.value = 0.35; out.connect(ctx.destination);
}
function tone({ type = 'triangle', from, to, dur, vol = 0.5, wobble = 0 }) {
  if (!enabled) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  if (wobble) {
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = 17; lg.gain.setValueAtTime(wobble, t); lg.gain.linearRampToValueAtTime(0, t + dur);
    l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur);
  }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
const SCALE = [0, 3, 5, 7, 10, 12];

export const sound = {
  get enabled() { return enabled; },
  toggle() {
    if (!ctx) init();
    enabled = !enabled;
    ctx.resume();
    if (enabled) sound.pop(2); else sound.slurp(0);
    return enabled;
  },
  pluck(v = 0.5) { const n = SCALE[(Math.random() * SCALE.length) | 0]; tone({ from: 196 * 2 ** (n / 12), to: 190 * 2 ** (n / 12), dur: 0.5, vol: v }); },
  boing(v = 0.6) { tone({ type: 'sine', from: 340, to: 120, dur: 0.7, vol: v, wobble: 90 }); },
  pop(i = 0) { tone({ type: 'sine', from: 260 + i * 60, to: 620 + i * 80, dur: 0.12, vol: 0.5 }); },
  slurp(p) {
    if (!ctx || (!enabled && !slurpNode)) return;
    if (!slurpNode && p > 0.02) {
      const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = b; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 7;
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 23; lg.gain.value = 380; l.connect(lg).connect(f.frequency);
      const g = ctx.createGain(); g.gain.value = 0;
      src.connect(f).connect(g).connect(out); src.start(); l.start();
      slurpNode = { src, f, g, l };
    }
    if (!slurpNode) return;
    const t = ctx.currentTime, on = enabled ? p : 0;
    slurpNode.g.gain.setTargetAtTime(on * 1.5, t, 0.04);
    slurpNode.f.frequency.setTargetAtTime(700 + p * 1900, t, 0.08);
    if (on < 0.02) { const n = slurpNode; slurpNode = null; n.src.stop(t + 0.3); n.l.stop(t + 0.3); }
  },
};

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { S, on, emit } from './store.js';
import { sound } from './sound.js';
import { GROUPS, TONES } from './stops.js';

// `to` is a colour for each lap: the background of whatever section comes next
const Wave = ({ to }) => (
  <svg className="wave" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" style={{ '--a': TONES[[to].flat()[0]][0], '--b': TONES[[to].flat().at(-1)][0] }}>
    <path fill="currentColor" d="M0 62C70 62 96 18 168 18s92 58 170 58 96-44 176-44 88 66 178 66 92-78 180-78 104 56 182 56 100-40 178-40 118 34 208 34V121H0z" />
  </svg>
);

export function Header({ go }) {
  const [snd, setSnd] = useState(sound.mode), [stop, setStop] = useState(1);
  useEffect(() => on('stop', setStop), []);
  useEffect(() => { setSnd(sound.mode); return on('sound', setSnd); }, []);
  const link = (id, label) => <a href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>{label}</a>;
  return (
    <header className="bar">
      <a className="pill brand" href="#top" onClick={(e) => { e.preventDefault(); go('top'); }}>Slurp</a>
      <nav className="pill links" aria-label="Main">{link('toppings', 'Toppings')}{link('menu', 'Menu')}{link('visit', 'Find us')}</nav>
      <span className="pill lapno">Stop {stop}</span>
      <button className="pill snd" type="button" aria-pressed={snd === 'on'} onClick={() => sound.toggle()}>{{ on: 'Sound on', off: 'Sound off', wait: 'Tap for sound' }[snd]}</button>
    </header>
  );
}

export function Hero({ clone, go }) {
  const slot = (n) => (clone ? {} : { 'data-slot': n });
  const Tag = clone ? 'div' : 'section';
  return (
    <Tag id={clone ? undefined : 'top'} className={`sec hero ${clone ? '' : 'hero-live'}`} {...slot('hero')}>
      <div className="dots" />
      {clone ? <p className="word" /> : <h1 className="word" data-slot="word"><span>Slurp</span></h1>}
      <div className="hero-foot front">
        <p className="lead">The bottomless ramen bar.</p>
        <p className="hero-hours">Open 9 pm until the noodle ends.<br />It has not ended yet.</p>
      </div>
      <div className="onsen" {...slot('onsen')} onClick={() => sound.mew()} />
      <Wave to="nori" />
    </Tag>
  );
}

export function Manifesto() {
  const [msg, setMsg] = useState('Go on, pull it.');
  useEffect(() => {
    let n = 0;
    const lines = ['Stretchy.', 'It likes that.', 'Again.', 'Still one noodle.', 'You are playing with your food.'];
    const a = on('grab', () => setMsg('Now let go.'));
    const b = on('release', (snap) => setMsg(snap ? 'Too far. It got away.' : lines[n++ % lines.length]));
    return () => { a(); b(); };
  }, []);
  return (
    <section className="sec manifesto" data-slot="manifesto">
      <h2 className="huge" data-pop>One noodle.</h2>
      <div className="strand" data-slot="strandA" />
      <div className="cols">
        <p className="big front" data-rise>Every bowl we serve is the same noodle. We started rolling it in a basement and never found a reason to cut it. It gets bored, so it has other jobs.</p>
        <p className="hint front" data-rise aria-live="polite"><span>{msg}</span></p>
      </div>
      <div className="strand tall" data-slot="strandB" />
      <h2 className="huge right" data-pop>No ends.</h2>
      <Wave to={GROUPS.A[0].bg} />
    </section>
  );
}

/* One of the noodle's other jobs. Tapping the scene pokes it. */
function Stop({ s, next }) {
  const poke = () => { emit('poke', s.id); sound.poke(s.id); };
  const [a, b] = s.bg.map((t) => TONES[t]);
  return (
    <section id={s.id} className={`sec stop ${s.kind}`} data-slot={`sec-${s.id}`} style={{ '--bg-a': a[0], '--fg-a': a[1], '--bg-b': b[0], '--fg-b': b[1], '--asp': s.asp, '--over': s.over }}>
      <div className="stop-copy">
        <h2 className={s.id === 'more' ? 'sr' : 'huge'} {...(s.id === 'more' ? {} : { 'data-pop': '' })}>{s.title}</h2>
        <p className="stop-line front" data-rise>{s.line}</p>
      </div>
      <div className="stop-stage" data-slot={`st-${s.id}`} onClick={poke} />
      <Wave to={next} />
    </section>
  );
}
export const Stops = ({ list, then }) => list.map((s, i) => <Stop key={s.id} s={s} next={list[i + 1]?.bg || then} />);

const TOPPINGS = [
  ['egg', 'Soft egg', 'Six and a half minutes, then a night in soy.'],
  ['naruto', 'Naruto', 'A fish cake with a whirlpool in it. Tide not included.'],
  ['chashu', 'Chashu', 'Pork belly, rolled, tied and left alone until it gives up.'],
  ['nori', 'Nori', 'Crisp for about nine seconds. Be quick.'],
  ['scallion', 'Scallion', 'Cut to order, because it sulks if you cut it early.'],
  ['chilli', 'Chilli', 'One is a warm hug. Two is a phone call home.'],
];
export function Toppings() {
  return (
    <section id="toppings" className="sec toppings" data-slot="toppings">
      <h2 className="huge" data-pop>Things that fell in</h2>
      <ul className="tops">
        {TOPPINGS.map(([id, name, line], i) => (
          <li key={id}>
            <button type="button" className="top front" onClick={() => { emit(`top:${id}`); sound.pop(i); }} aria-label={`Spin the ${name.toLowerCase()}`}><span data-slot={`top-${id}`} /></button>
            <div className="front" data-rise><h3>{name}</h3><p>{line}</p></div>
          </li>
        ))}
      </ul>
      <Wave to={GROUPS.B[0].bg} />
    </section>
  );
}

const MENU = [
  ['Midnight shoyu', 14, 'Dark soy, chicken broth, soft egg. The one to start with.'],
  ['Slow pork', 16, 'Eighteen-hour bones, double chashu, no hurry at all.'],
  ['Red alert', 15, 'Chilli miso. We hand you the water before the bowl.'],
  ['Green noise', 14, 'Scallion, seaweed and a loud amount of garlic. No meat.'],
];
export function Menu() {
  const [sel, setSel] = useState(0);
  const pick = (i) => { if (i === S.bowl) return; S.bowl = i; setSel(i); sound.pop(i); };
  return (
    <section id="menu" className="sec menu" data-slot="menu">
      <div className="menu-copy">
        <h2 className="huge" data-pop>Pick a pool</h2>
        <ul className="dishes front" data-rise="kids">
          {MENU.map(([name, price, line], i) => (
            <li key={name}>
              <button type="button" className="dish" aria-pressed={sel === i} onClick={() => pick(i)} onFocus={(e) => e.target.matches(':focus-visible') && pick(i)} onPointerEnter={(e) => e.pointerType === 'mouse' && pick(i)}>
                <span className="dish-name">{name}</span><span className="dish-price">${price}</span>
                <span className="dish-line">{line}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="note front">Refills are free. So far nobody has needed one.</p>
      </div>
      <div className="bowl" data-slot="bowl" />
      <Wave to={GROUPS.C[0].bg} />
    </section>
  );
}

export function Chef() {
  const word = useRef(), num = useRef(), btn = useRef();
  useEffect(() => {
    let shown = 1;
    const off = on('power', (p) => {
      const n = 1 + Math.round(p * 9);
      if (n !== shown) { shown = n; word.current.textContent = `Sl${'u'.repeat(n)}rp`; fit(); }
      num.current.textContent = S.metres.toFixed(1);
    });
    // Keep the growing word inside the screen
    const fit = () => {
      const el = word.current; el.style.transform = 'none';
      const k = Math.min(1, (document.documentElement.clientWidth * 0.96) / el.scrollWidth);
      el.style.transform = `scale(${k}, ${Math.min(1.35, 0.55 + k * 0.45 + (shown - 1) * 0.05)})`;
    };
    const stop = () => { S.holding = false; btn.current?.classList.remove('on'); };
    const evs = ['pointerup', 'pointercancel', 'blur'];
    evs.forEach((e) => window.addEventListener(e, stop));
    const vis = () => document.hidden && stop();
    document.addEventListener('visibilitychange', vis);
    fit(); window.addEventListener('resize', fit); document.fonts.ready.then(fit);
    return () => { off(); evs.forEach((e) => window.removeEventListener(e, stop)); document.removeEventListener('visibilitychange', vis); window.removeEventListener('resize', fit); };
  }, []);
  const hold = () => { S.holding = true; btn.current.classList.add('on'); };
  const drop = () => { S.holding = false; btn.current.classList.remove('on'); };
  return (
    <section className="sec chef" data-slot="chef">
      <div className="burst" aria-hidden="true"><i /></div>
      <h2 className="sr">Hold to slurp</h2>
      <div className="slurpword" aria-hidden="true"><span ref={word}>Slurp</span></div>
      <div className="cat" data-slot="cat" onClick={() => { S.bite = 1; sound.munch(); }} />
      <div className="chef-ui front">
        <button ref={btn} type="button" className="hold" onPointerDown={hold} onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) hold(); } }} onKeyUp={drop} onBlur={drop}>Hold to slurp</button>
        <p className="metres"><b ref={num}>0.0</b> metres eaten.<br />Remaining: all of it.</p>
      </div>
      <Wave to={GROUPS.D[0].bg} />
    </section>
  );
}

export function Visit({ go }) {
  const [ticket, setTicket] = useState(0);
  const card = useRef();
  const take = () => {
    const n = ticket ? ticket + 1 : 41 + Math.floor(Math.random() * 40);
    setTicket(n); sound.pop(3);
  };
  useEffect(() => {
    if (!ticket || S.reduced) return;
    const tw = gsap.fromTo(card.current, { yPercent: -70, rotation: -9, scaleY: 0.3, autoAlpha: 0 }, { yPercent: 0, rotation: gsap.utils.random(-4, 4), scaleY: 1, autoAlpha: 1, duration: 0.9, ease: 'elastic.out(1, 0.6)', transformOrigin: '50% 0%' });
    return () => tw.progress(1).kill();
  }, [ticket]);
  return (
    <section id="visit" className="sec visit" data-slot="visit">
      <div className="string" data-slot="string" />
      <div className="visit-grid">
        <div className="visit-copy">
          <h2 className="huge" data-pop>Follow the noodle</h2>
          <dl className="front" data-rise="kids">
            <div><dt>Where</dt><dd>Downstairs, under the laundromat. If it smells like soap, go one door further.</dd></div>
            <div><dt>When</dt><dd>Every night, 9 pm until the noodle ends.</dd></div>
            <div><dt>Booking</dt><dd>We don’t. Take a number like everyone else.</dd></div>
          </dl>
          <div className="queue front">
            <button type="button" className="cta" onClick={take}>{ticket ? 'Take another' : 'Take a number'}</button>
            <div className="ticket-spot" aria-live="polite">
              {ticket > 0 && <div ref={card} className="ticket"><small>Your number</small><b>{ticket}</b><small>Now serving 7</small></div>}
            </div>
          </div>
        </div>
        <div className="stall" data-slot="stall" />
      </div>
      <footer className="front" data-slot="foot">
        <p>Slurp is a fictional bar. The noodle is real, in a sense.</p>
        <a href="#top" onClick={(e) => { e.preventDefault(); go('top'); }}>Skip back to the start</a>
      </footer>
      <Wave to="ice" />
    </section>
  );
}

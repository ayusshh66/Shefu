// Adapted from Kedhareswer Naidu's Food Menu Scroll Carousel (MIT). See THIRD_PARTY.md.
import { Clock3 } from 'lucide-react';
import './orbit.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
function wrapIndex(i, n) {
  if (n <= 0) return 0;
  return ((Math.round(i) % n) + n) % n;
}
function stepDirection(from, to, n) {
  if (n <= 0) return 1;
  const fwd = (((to - from) % n) + n) % n;
  return fwd <= n - fwd ? 1 : -1;
}
function scrollSteps(n, loop) {
  return Math.max(0, loop ? n : n - 1);
}
function segmentFor(i, current, n, loop) {
  return loop && i === 0 && current > n / 2 ? n : i;
}
function stripStart(index, n, visible) {
  if (n <= visible) return 0;
  return Math.max(0, Math.min(index - 1, n - visible));
}
function fitSize(chars, max, width, em) {
  return Math.min(max, width / (Math.max(1, chars) * em));
}
function arcPath(a0, a1, cx, cy, r, w, steps = 48) {
  const outer = [];
  const inner = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = ((a0 + (a1 - a0) * t) * Math.PI) / 180;
    const h = (w / 2) * Math.pow(Math.sin(Math.PI * t), 0.45);
    const c = Math.cos(a);
    const s = Math.sin(a);
    outer.push((cx + c * (r + h)).toFixed(1) + ' ' + (cy + s * (r + h)).toFixed(1));
    inner.push((cx + c * (r - h)).toFixed(1) + ' ' + (cy + s * (r - h)).toFixed(1));
  }
  return 'M' + outer.join('L') + 'L' + inner.reverse().join('L') + 'Z';
}
const ARC_REST = [
  [50, 98],
  [46, 124],
  [60, 126],
  [40, 100],
];
function arcRest(index) {
  return ARC_REST[((index % ARC_REST.length) + ARC_REST.length) % ARC_REST.length];
}
const ARC_SWEEP = [38, 146];
const ORBIT_X = 299;
const ORBIT_Y = -450;
const ORBIT_R = 650;
const SCROLL_PER_DISH = 0.7;
const SWING = 50;
const ITEM = 118;
const VISIBLE = 4;
const HIDE_1 = 'inset(0% 0% 0% 100%)';
const HIDE_2 = 'inset(0% 100% 0% 0%)';
const SHOW = 'inset(0% 0% 0% 0%)';
export function DishOrbitCarousel({
  dishes,
  scroll = false,
  actions,
  tools,
  initialIndex = 0,
  onChange,
  className,
}) {
  const n = dishes.length;
  const [index, setIndex] = useState(initialIndex);
  const [tab, setTab] = useState('overview');
  const [pin, setPin] = useState(false);
  useLayoutEffect(() => {
    const mq = matchMedia(
      '(min-width: 800px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)',
    );
    const sync = () => setPin(scroll && mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [scroll]);
  const loop = false;
  const backdrop = '/kitchen/room.webp';
  const height = pin ? 'calc(100svh - var(--mast-height))' : 'clamp(450px, 54vw, 720px)';
  const trackRef = useRef(null);
  const rootRef = useRef(null);
  const stRef = useRef(null);
  const segRef = useRef(0);
  const indexRef = useRef(initialIndex);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const orbits = useRef([]);
  const heads = useRef([]);
  const bodies = useRef([]);
  const arcRef = useRef(null);
  const arc = useRef({ a0: 0, a1: 0 });
  const shown = useRef(-1);
  const dirRef = useRef(1);
  const tlRef = useRef(null);
  const reducedRef = useRef(false);
  const swipe = useRef(null);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      el.toggleAttribute('data-compact', w <= 700);
      const h = el.clientHeight;
      el.style.setProperty('--dsh-s', String(Math.min(w / 960, h / 520, 1.6)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => {
      reducedRef.current = mq.matches;
      if (mq.matches) tlRef.current?.progress(1);
    };
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useLayoutEffect(() => {
    const from = shown.current;
    const to = index;
    const parts = (i) => {
      const head = heads.current[i];
      return {
        orbit: orbits.current[i],
        head,
        eye: head && head.querySelector('.dsh-eye'),
        t1: head && head.querySelector('.dsh-t1'),
        t2: head && head.querySelector('.dsh-t2'),
        body: bodies.current[i],
      };
    };
    const drawArc = () =>
      arcRef.current?.setAttribute(
        'd',
        arcPath(arc.current.a0, arc.current.a1, ORBIT_X, ORBIT_Y, ORBIT_R, 118),
      );
    const rest = arcRest(to);
    const tint = dishes[to] ? dishes[to].accent : 'transparent';
    if (tlRef.current) tlRef.current.progress(1).kill();
    const b = parts(to);
    if (from === -1 || from === to || reducedRef.current) {
      for (let i = 0; i < n; i++)
        if (i !== to) {
          const p = parts(i);
          gsap.set([p.orbit, p.head, p.body], { autoAlpha: 0 });
        }
      gsap.set(b.head, { autoAlpha: 1 });
      gsap.set([b.orbit, b.body, b.eye], { autoAlpha: 1, rotation: 0, y: 0 });
      gsap.set(b.t1, { clipPath: SHOW });
      gsap.set(b.t2, { clipPath: SHOW });
      arc.current.a0 = rest[0];
      arc.current.a1 = rest[1];
      drawArc();
      if (arcRef.current) gsap.set(arcRef.current, { fill: tint });
      shown.current = to;
      return;
    }
    const a = parts(from);
    const d = dirRef.current;
    // Original 50° swing, opposing title wipes, staggered card and arc sweep.
    const tl = gsap.timeline({
      onComplete: () => {
        tlRef.current = null;
      },
    });
    tlRef.current = tl;
    tl.to(a.orbit, { rotation: SWING * d, duration: 0.62, ease: 'power2.in' }, 0)
      .set(a.orbit, { autoAlpha: 0, rotation: 0 }, 0.62)
      .fromTo(
        b.orbit,
        { autoAlpha: 1, rotation: -SWING * d },
        { rotation: 0, duration: 0.95, ease: 'power3.out' },
        0.3,
      );
    tl.to(a.t1, { clipPath: HIDE_1, duration: 0.42, ease: 'power2.in' }, 0)
      .to(a.t2, { clipPath: HIDE_2, duration: 0.42, ease: 'power2.in' }, 0.06)
      .to(a.eye, { autoAlpha: 0, duration: 0.25 }, 0)
      .set(a.head, { autoAlpha: 0 }, 0.5)
      .set(b.head, { autoAlpha: 1 }, 0.5)
      .fromTo(
        b.eye,
        { autoAlpha: 0, y: 6 },
        { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power2.out' },
        0.55,
      )
      .fromTo(b.t1, { clipPath: HIDE_1 }, { clipPath: SHOW, duration: 0.7, ease: 'power3.out' }, 0.55)
      .fromTo(b.t2, { clipPath: HIDE_2 }, { clipPath: SHOW, duration: 0.7, ease: 'power3.out' }, 0.62);
    tl.to(a.body, { autoAlpha: 0, y: -6, duration: 0.3, ease: 'power1.in' }, 0.05).set(
      b.body,
      { autoAlpha: 1, y: 0 },
      0.4,
    );
    if (b.body)
      tl.fromTo(
        b.body.children,
        { autoAlpha: 0, y: 10 },
        { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power2.out' },
        0.4,
      );
    tl.to(
      arc.current,
      { a0: ARC_SWEEP[0], a1: ARC_SWEEP[1], duration: 0.6, ease: 'power2.inOut', onUpdate: drawArc },
      0,
    ).to(
      arc.current,
      { a0: rest[0], a1: rest[1], duration: 0.85, ease: 'power3.out', onUpdate: drawArc },
      0.6,
    );
    if (arcRef.current) tl.to(arcRef.current, { fill: tint, duration: 1.1, ease: 'power1.inOut' }, 0.1);
    shown.current = to;
  }, [index, n, dishes]);
  useEffect(
    () => () => {
      tlRef.current?.kill();
    },
    [],
  );
  const select = (next, dir) => {
    if (next === indexRef.current) return;
    dirRef.current = dir;
    indexRef.current = next;
    setIndex(next);
    onChangeRef.current?.(next);
  };
  const steps = pin ? scrollSteps(n, loop) : 0;
  useEffect(() => {
    const track = trackRef.current;
    if (!track || steps < 1) return;
    const trigger = ScrollTrigger.create({
      trigger: track,
      start: () => 'top top+=' + document.querySelector('.mast').offsetHeight,
      end: 'bottom bottom',
      snap: { snapTo: 1 / steps, duration: { min: 0.3, max: 0.8 }, delay: 0.08, ease: 'power2.inOut' },
      onUpdate: (self) => {
        const seg = Math.round(self.progress * steps);
        if (seg === segRef.current) return;
        const dir = seg > segRef.current ? 1 : -1;
        segRef.current = seg;
        select(wrapIndex(seg, n), dir);
      },
    });
    stRef.current = trigger;
    return () => {
      trigger.kill();
      stRef.current = null;
    };
  }, [steps, loop, n]);
  const go = (to, dir) => {
    if (n < 2) return;
    const next = wrapIndex(to, n);
    if (next === index) return;
    const st = stRef.current;
    const y = st ? st.scroll() : 0;
    if (st && y >= st.start - 1 && y <= st.end + 1) {
      const seg = segmentFor(next, segRef.current, n, loop);
      segRef.current = seg;
      st.scroll(st.start + ((st.end - st.start) * seg) / steps);
    }
    select(next, dir ?? stepDirection(index, next, n));
  };
  const step = (d) => go(index + d, d);
  const onKeyDown = (e) => {
    if (e.target.closest('.dsh-tabs')) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const buttons = e.target.closest('.dsh-tabs').querySelectorAll('button');
        const next = buttons[tab === 'overview' ? 1 : 0];
        next.click();
        next.focus();
      }
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };
  const onPointerDown = (e) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.4) step(dx < 0 ? 1 : -1);
  };
  // Keep the selected thumbnail visible in the narrow, touch-scrollable strip.
  useLayoutEffect(() => {
    const strip = rootRef.current?.querySelector('.dsh-win');
    const active = strip?.querySelector('[aria-current]');
    if (!active || rootRef.current.clientWidth > 700) return;
    strip.scrollLeft = active.parentElement.offsetLeft - strip.clientWidth / 3;
  }, [index]);
  const start = stripStart(index, n, VISIBLE);
  const dish = dishes[index];
  return (
    <div
      ref={trackRef}
      className={'dsh-trk' + (className ? ' ' + className : '')}
      data-pinned={pin}
      style={{
        height: pin ? 'calc(' + height + ' * ' + (1 + steps * SCROLL_PER_DISH) + ')' : undefined,
      }}
    >
      <div
        ref={rootRef}
        className="dsh-root"
        style={{ height }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Recipes"
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        {backdrop ? <img className="dsh-bd" src={backdrop} alt="" width={1200} height={900} /> : null}
        {backdrop ? <div className="dsh-dim" /> : null}
        {backdrop ? <div className="dsh-wash" /> : null}

        <div className="dsh-canvas">
          <svg className="dsh-arc" viewBox="0 0 960 520" aria-hidden="true">
            <path ref={arcRef} style={{ opacity: 0.34 }} />
          </svg>

          <div className="dsh-top">{tools}</div>

          <div className="dsh-pager" role="tablist" aria-label="Choose a dish">
            {dishes.map((d, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                className="dsh-btn dsh-dot"
                aria-selected={i === index}
                aria-current={i === index ? 'true' : void 0}
                aria-label={d.title + ' ' + d.subtitle}
                onClick={() => go(i)}
              >
                <i />
              </button>
            ))}
          </div>

          <div
            className="dsh-plates"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipe.current = null)}
          >
            {dishes.map((d, i) => (
              <div
                key={i}
                ref={(el) => {
                  orbits.current[i] = el;
                }}
                className="dsh-orbit"
                aria-hidden={i !== index}
              >
                <img
                  src={d.image}
                  onError={(e) => {
                    if (d.fallback && !e.currentTarget.src.endsWith(d.fallback))
                      e.currentTarget.src = d.fallback;
                  }}
                  alt={d.alt ?? d.title + ' ' + d.subtitle}
                  width={245}
                  height={245}
                  draggable={false}
                />
              </div>
            ))}
          </div>

          <div className="dsh-head" aria-live="polite">
            {dishes.map((d, i) => (
              <div
                key={i}
                ref={(el) => {
                  heads.current[i] = el;
                }}
                className="dsh-hd"
                aria-hidden={i !== index}
              >
                <p className="dsh-eye">{d.eyebrow + ' · ' + (i + 1) + ' / ' + n}</p>
                <h2 style={{ margin: 0, font: 'inherit' }}>
                  <span
                    className="dsh-t1"
                    style={{ fontSize: fitSize(d.title.length, 56, 330, 0.56) + 'px' }}
                  >
                    {d.title}
                  </span>
                  <span
                    className="dsh-t2"
                    style={{ fontSize: fitSize(d.subtitle.length, 62, 320, 0.64) + 'px' }}
                  >
                    {d.subtitle}
                  </span>
                </h2>
              </div>
            ))}
          </div>

          <div className="dsh-acts">{actions?.(dish, index)}</div>

          <div className="dsh-card">
            <div className="dsh-tabs" role="tablist" aria-label="Dish details">
              {['overview', 'ingredients'].map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  className="dsh-btn dsh-tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                >
                  {t === 'overview' ? 'Overview' : 'Ingredients'}
                </button>
              ))}
            </div>
            <div className="dsh-bodies">
              {dishes.map((d, i) => (
                <div
                  key={i}
                  ref={(el) => {
                    bodies.current[i] = el;
                  }}
                  className="dsh-body"
                  aria-hidden={i !== index}
                >
                  <div className="dsh-rate">
                    <div className="dsh-badge" style={{ background: d.accent }}>
                      <Clock3 />
                    </div>
                    <span className="dsh-num">
                      {d.minutes ? d.minutes + ' min' : d.difficulty || 'Recipe'}
                    </span>
                  </div>
                  <p className="dsh-chef">{d.cuisine || 'Recipe details'}</p>
                  <p className="dsh-kit">
                    {[d.difficulty, d.servings && d.servings + ' servings'].filter(Boolean).join(' · ')}
                  </p>
                  {tab === 'overview' || !d.ingredients?.length ? (
                    <p className="dsh-desc">{d.description}</p>
                  ) : (
                    <ul className="dsh-ing">
                      {d.ingredients.map((x, j) => (
                        <li key={j}>{x}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="dsh-strip" hidden={n < 2}>
            <button
              type="button"
              className="dsh-btn dsh-arrow"
              aria-label="Previous dish"
              onClick={() => step(-1)}
            >
              <svg viewBox="0 0 12 16" aria-hidden="true">
                <path d="M11 0v16L0 8z" />
              </svg>
            </button>
            <div className="dsh-win" style={{ width: Math.min(n, VISIBLE) * ITEM }}>
              <div className="dsh-track" style={{ transform: 'translateX(' + -start * ITEM + 'px)' }}>
                {dishes.map((d, i) => (
                  <div key={i} className="dsh-th">
                    <button
                      type="button"
                      className="dsh-btn"
                      tabIndex={i >= start && i < start + VISIBLE ? 0 : -1}
                      aria-current={i === index ? 'true' : void 0}
                      onClick={() => go(i)}
                    >
                      <img
                        src={d.image}
                        onError={(e) => {
                          if (d.fallback && !e.currentTarget.src.endsWith(d.fallback))
                            e.currentTarget.src = d.fallback;
                        }}
                        alt=""
                        width={56}
                        height={56}
                        draggable={false}
                      />
                      <span>{d.label ?? d.title + ' ' + d.subtitle}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="dsh-btn dsh-arrow"
              aria-label="Next dish"
              onClick={() => step(1)}
            >
              <svg viewBox="0 0 12 16" aria-hidden="true">
                <path d="M1 0v16l11-8z" />
              </svg>
            </button>
          </div>
        </div>
        <p className="dsh-sr" aria-live="polite">
          {dish ? 'Dish ' + (index + 1) + ' of ' + n + ': ' + dish.title + ' ' + dish.subtitle : ''}
        </p>
      </div>
    </div>
  );
}
export default DishOrbitCarousel;

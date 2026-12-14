const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) window.scrollTo(0, 0);

let lenis = null;
if (hasGSAP) {
  gsap.registerPlugin(ScrollTrigger);
  if (!reduceMotion && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}

$$('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const target = id === '#launch' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.6 });
    else if (target === 0) window.scrollTo({ top: 0 });
    else target.scrollIntoView();
  });
});

const scrollVelocity = () => (lenis ? lenis.velocity : 0);

const starfield = (() => {
  const canvas = $('#starfield');
  const ctx = canvas.getContext('2d');
  const stars = [];
  const COUNT = window.innerWidth < 760 ? 320 : 650;
  let w, h, dpr;
  const state = { warp: 0 };

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = window.innerWidth * dpr;
    h = canvas.height = window.innerHeight * dpr;
  }
  function spawn(s, fresh) {
    s.x = (Math.random() * 2 - 1);
    s.y = (Math.random() * 2 - 1);
    s.z = fresh ? Math.random() : 1;
    s.pz = s.z;
    s.tint = Math.random();
  }
  for (let i = 0; i < COUNT; i++) { const s = {}; spawn(s, true); stars.push(s); }

  function frame() {
    const v = Math.abs(scrollVelocity());
    const speed = (reduceMotion ? 0.0002 : 0.0007) + Math.min(v * 0.00045, 0.03) + state.warp;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, f = Math.max(w, h) * 0.5;

    for (const s of stars) {
      s.pz = s.z;
      s.z -= speed;
      if (s.z <= 0.02) { spawn(s, false); continue; }
      const x = cx + (s.x / s.z) * f, y = cy + (s.y / s.z) * f;
      const px = cx + (s.x / s.pz) * f, py = cy + (s.y / s.pz) * f;
      if (x < 0 || x > w || y < 0 || y > h) { spawn(s, false); continue; }
      const a = Math.min(1, (1 - s.z) * 1.4);
      const col = s.tint > 0.85 ? `rgba(255,200,150,${a})` : s.tint > 0.7 ? `rgba(170,200,255,${a})` : `rgba(236,230,218,${a})`;
      const size = (1 - s.z) * 1.8 * dpr + 0.3;
      if (speed > 0.004) {
        ctx.strokeStyle = col; ctx.lineWidth = size;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      } else {
        ctx.fillStyle = col; ctx.fillRect(x, y, size, size);
      }
    }
    requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
  return state;
})();

const blackhole = (() => {
  const canvas = $('#blackhole');
  const ctx = canvas.getContext('2d');
  const state = { zoom: 1, alpha: 1, mx: 0, my: 0 };
  const TILT = 0.17;          // how edge-on the disk is
  const IN = 1.5, SPAN = 3.1; // disk inner radius and width, in shadow radii
  const BANDS = 34;
  const N = window.innerWidth < 760 ? 260 : 520;
  const parts = Array.from({ length: N }, () => {
    const r = IN + Math.pow(Math.random(), 1.8) * SPAN;
    return { r, a: Math.random() * Math.PI * 2, s: 1 / Math.pow(r, 1.5) };
  });
  let w, h, dpr, visible = true, t = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = canvas.clientWidth * dpr;
    h = canvas.height = canvas.clientHeight * dpr;
  }

  function bandStyle(cx, r, a) {
    const g = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
    g.addColorStop(0, `rgba(255,236,205,${Math.min(1, a * 1.7)})`);
    g.addColorStop(0.45, `rgba(255,178,96,${a})`);
    g.addColorStop(1, `rgba(190,70,25,${a * 0.45})`);
    return g;
  }

  function bands(cx, cy, R, kind) {
    const lw = (SPAN * R / BANDS) * 1.9;
    for (let k = 0; k < BANDS; k++) {
      const f = k / (BANDS - 1);
      const heat = Math.pow(1 - f, 1.4);
      const shimmer = 0.85 + 0.15 * Math.sin(t * 1.3 + k * 1.7);
      let a = (0.025 + heat * 0.16) * shimmer;
      ctx.lineWidth = lw;
      ctx.beginPath();
      if (kind === 'back' || kind === 'front') {
        const r = R * (IN + f * SPAN);
        ctx.strokeStyle = bandStyle(cx, r, a);
        if (kind === 'back') ctx.ellipse(cx, cy, r, r * TILT, 0, Math.PI, Math.PI * 2);
        else {
          ctx.strokeStyle = bandStyle(cx, r, a * 1.5);
          ctx.ellipse(cx, cy, r, r * TILT, 0, 0, Math.PI);
        }
      } else if (kind === 'lensUp') {
        // the far side of the disk, bent up and over the shadow
        const r = R * (1.1 + f * 0.85);
        a *= 1.9;
        ctx.lineWidth = lw * 0.45;
        ctx.strokeStyle = bandStyle(cx, r, a);
        ctx.ellipse(cx, cy, r, r * 0.97, 0, Math.PI, Math.PI * 2);
      } else {
        if (f > 0.35) break;
        const r = R * (1.05 + f * 0.35);
        ctx.lineWidth = lw * 0.3;
        ctx.strokeStyle = bandStyle(cx, r, a * 0.8);
        ctx.ellipse(cx, cy, r, r * 0.97, 0, 0, Math.PI);
      }
      ctx.stroke();
    }
  }

  let last = performance.now(), mxs = 0, mys = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 16.67, 3); last = now;
    requestAnimationFrame(frame);
    if (!visible) return;
    t += 0.016 * dt;
    mxs += (state.mx - mxs) * 0.04; mys += (state.my - mys) * 0.04;
    ctx.clearRect(0, 0, w, h);
    if (state.alpha <= 0) return;
    ctx.globalAlpha = state.alpha;
    const R = Math.min(w, h) * 0.12 * state.zoom;
    const cx = w / 2 + mxs * 26 * dpr, cy = h / 2 + mys * 18 * dpr;

    const g = ctx.createRadialGradient(cx, cy, R, cx, cy, R * 7);
    g.addColorStop(0, 'rgba(255,160,80,0.22)');
    g.addColorStop(0.3, 'rgba(255,110,40,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';
    bands(cx, cy, R, 'lensUp');
    bands(cx, cy, R, 'lensDown');
    bands(cx, cy, R, 'back');

    const speedMul = reduceMotion ? 0.15 : 1;
    const backP = new Path2D(), frontP = new Path2D();
    for (const p of parts) {
      p.a += p.s * 0.01 * dt * speedMul;
      const a0 = p.a - Math.max(p.s * 0.16, 0.03);
      const rr = p.r * R;
      const path = Math.sin(p.a) < 0 ? backP : frontP;
      path.moveTo(cx + rr * Math.cos(a0), cy + rr * Math.sin(a0) * TILT);
      path.lineTo(cx + rr * Math.cos(p.a), cy + rr * Math.sin(p.a) * TILT);
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.9 * dpr;
    ctx.strokeStyle = 'rgba(255,225,185,0.35)';
    ctx.stroke(backP);
    ctx.globalCompositeOperation = 'source-over';

    ctx.shadowColor = 'rgba(255,200,140,0.95)';
    ctx.shadowBlur = 30 * dpr;
    ctx.strokeStyle = 'rgba(255,232,195,0.95)';
    ctx.lineWidth = 1.8 * dpr;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.03, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    bands(cx, cy, R, 'front');
    ctx.lineWidth = 0.9 * dpr;
    ctx.strokeStyle = 'rgba(255,225,185,0.45)';
    ctx.stroke(frontP);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  resize();
  window.addEventListener('resize', resize);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  window.addEventListener('pointermove', (e) => {
    state.mx = e.clientX / window.innerWidth - 0.5;
    state.my = e.clientY / window.innerHeight - 0.5;
  });
  requestAnimationFrame(frame);
  return state;
})();

const EARTH_RATIO = (7 * 365.25 * 86400) / 3600; // one hour here = seven years there
const startTime = Date.now();
const pad = (n) => String(n).padStart(2, '0');
function earthString(sec) {
  const days = (sec * EARTH_RATIO) / 86400;
  if (days < 1) return `${Math.floor(days * 24)} hours`;
  if (days < 365) return `${Math.floor(days)} days`;
  const y = Math.floor(days / 365.25);
  return `${y} yr${y > 1 ? 's' : ''} ${Math.floor(days - y * 365.25)} days`;
}
function tick() {
  const s = Math.floor((Date.now() - startTime) / 1000);
  $('#missionTime').textContent = `T+ ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  $('#earthTime').textContent = earthString(s);
  const here = s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
  $('#dilation').textContent = `You've been here ${here}. On Earth, that's ${earthString(s)}.`;
}
tick();
setInterval(tick, 1000);
$('#year').textContent = new Date().getFullYear();

(() => {
  const c = $('.cursor');
  if (!hasGSAP || window.matchMedia('(hover: none)').matches) return;
  const xTo = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { c.style.opacity = 1; xTo(e.clientX); yTo(e.clientY); });
  document.addEventListener('pointerover', (e) => c.classList.toggle('is-hover', !!e.target.closest('a, button')));
})();

const orbit = (() => {
  const system = $('.system');
  const spin = $('.system-spin');
  const ringsEl = $('.rings');
  const cards = $$('.card');
  const sizes = [26, 20, 18, 24, 19, 22];
  const orbs = cards.map((card, i) => {
    const o = document.createElement('div');
    o.className = 'orb';
    o.style.setProperty('--c', card.dataset.color);
    o.style.setProperty('--s', `${sizes[i]}px`);
    o.innerHTML = `<span class="orb-label">${card.dataset.label}</span>`;
    spin.appendChild(o);
    const ring = document.createElement('i');
    ringsEl.appendChild(ring);
    return { el: o, ring, base: (i * 360) / cards.length };
  });
  let active = -1;

  function layout(rot) {
    const W = system.clientWidth;
    orbs.forEach((o, i) => {
      const rx = W * (0.16 + i * 0.058);
      const ry = rx * 0.38;
      o.el.style.setProperty('--s', `${Math.round(sizes[i] * Math.max(0.8, Math.min(W / 520, 1.7)))}px`);
      o.ring.style.width = `${rx * 2}px`;
      o.ring.style.height = `${ry * 2}px`;
      const ang = ((o.base + rot) * Math.PI) / 180;
      const x = Math.cos(ang) * rx, y = Math.sin(ang) * ry;
      const depth = (Math.sin(ang) + 1) / 2;            // 0 = far, 1 = near
      o.el.style.transform = `translate(${x}px, ${y}px) scale(${0.65 + depth * 0.55})`;
      o.el.style.zIndex = depth > 0.5 ? 3 : 1;
      o.el.style.opacity = 0.45 + depth * 0.55;
    });
  }
  function setActive(i) {
    if (i === active) return;
    active = i;
    cards.forEach((c, j) => c.classList.toggle('is-active', j === i));
    orbs.forEach((o, j) => o.el.classList.toggle('is-active', j === i));
  }
  const HOLD = 0.15;
  function settle(f) {
    const i = Math.floor(f), t = f - i;
    const u = Math.min(1, Math.max(0, (t - HOLD) / (1 - 2 * HOLD)));
    return i + u * u * (3 - 2 * u); // smoothstep between the holds
  }
  function update(p) {
    const step = 360 / cards.length;
    const f = settle(p * (cards.length - 1));
    layout(90 - f * step);
    setActive(Math.round(f));
  }
  update(0);
  window.addEventListener('resize', () => update(lastP));
  let lastP = 0;
  return { update: (p) => { lastP = p; update(p); }, count: cards.length };
})();

(() => {
  const fig = $('.viz-quote');
  if (!fig) return;
  const quotes = [
    ['But what is grief, if not love persevering?', 'Vision'],
    ["I'll do you one better… why is Gamora?", 'Drax'],
    ['No amount of money ever bought a second of time.', 'Tony Stark'],
  ];
  let i = 0;
  setInterval(() => {
    fig.classList.add('is-swapping');
    setTimeout(() => {
      i = (i + 1) % quotes.length;
      $('.quote-text', fig).textContent = quotes[i][0];
      $('.quote-by', fig).textContent = quotes[i][1];
      fig.classList.remove('is-swapping');
    }, 500);
  }, 5000);
})();

if (hasGSAP && !reduceMotion) {
  /* --- 00 Launch: name gets pulled into the black hole --- */
  const title = $('.launch-title');
  $$('.line', title).forEach((line) => {
    line.innerHTML = [...line.textContent].map((ch) => `<span class="char">${ch}</span>`).join('');
  });
  const chars = $$('.char', title);

  gsap.from(chars, { yPercent: 110, opacity: 0, rotateX: -80, duration: 1.4, ease: 'expo.out', stagger: 0.04, delay: 0.2 });
  const intro = [
    gsap.from('.launch-sub, .launch-meta, .launch-scroll', { opacity: 0, y: 20, duration: 1.2, delay: 0.9, stagger: 0.1 }),
    gsap.from(blackhole, { zoom: 0.2, duration: 2.4, ease: 'expo.out' }),
  ];

  const launchTl = gsap.timeline({
    scrollTrigger: {
      trigger: '.launch', start: 'top top', end: 'bottom bottom', scrub: 1,
      onUpdate: (self) => {
        if (self.progress > 0 && intro.some((t) => t.isActive())) {
          intro.forEach((t) => t.progress(1).kill());
          const p = launchTl.progress();
          launchTl.progress(0).progress(p);
        }
      },
    },
  });
  launchTl
    .fromTo('.launch-sub, .launch-meta, .launch-scroll', { opacity: 1, y: 0 }, { opacity: 0, y: -30, duration: 0.1, immediateRender: false }, 0)
    .fromTo(blackhole, { zoom: 1 }, { zoom: 4.2, duration: 0.5, ease: 'power2.in', immediateRender: false }, 0)
    .to(blackhole, { zoom: 14, duration: 0.1, ease: 'power2.in' }, 0.5)
    .to(chars, {
      x: (i, el) => {
        const r = el.getBoundingClientRect();
        return window.innerWidth / 2 - (r.left + r.width / 2);
      },
      y: (i, el) => {
        const r = el.getBoundingClientRect();
        return window.innerHeight / 2 - (r.top + r.height / 2);
      },
      scale: 0,
      rotation: () => gsap.utils.random(-260, 260),
      filter: 'blur(6px)',
      ease: 'power3.in',
      duration: 0.32,
      stagger: { each: 0.015, from: 'random' },
    }, 0.03)
    .set('.launch-title', { opacity: 0 }, 0.56)
    .to(blackhole, { alpha: 0, duration: 0.08 }, 0.58)
    .to(starfield, { warp: 0.045, duration: 0.12, ease: 'power2.in' }, 0.52)
    .fromTo('.launch-horizon', { opacity: 0, letterSpacing: '1.1em', scale: 0.92 },
      { opacity: 1, letterSpacing: '0.42em', scale: 1, duration: 0.1, ease: 'power2.out', immediateRender: false }, 0.56)
    .fromTo('.launch-horizon-sub', { opacity: 0 }, { opacity: 1, duration: 0.06, immediateRender: false }, 0.64)
    .to('.launch-horizon', { scale: 1.06, duration: 0.2, ease: 'none' }, 0.66)
    .to('.launch-flash', { opacity: 1, duration: 0.05 }, 0.86)
    .to('.launch-horizon', { opacity: 0, duration: 0.03 }, 0.9)
    .to('.launch-flash', { opacity: 0, duration: 0.09 }, 0.91)
    .to(starfield, { warp: 0, duration: 0.09 }, 0.91);

  $$('.reveal-line > span').forEach((el) => {
    gsap.from(el, {
      yPercent: 115, rotate: 4, duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: el.closest('.chapter-head, .transmission') || el, start: 'top 85%' },
    });
  });

  const statement = $('.crew-statement');
  statement.innerHTML = statement.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(' ');
  gsap.to($$('.word', statement), {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: statement, start: 'top 80%', end: 'bottom 40%', scrub: true },
  });

  $$('[data-count]').forEach((el) => {
    const target = +el.dataset.count;
    const obj = { v: 0 };
    gsap.to(obj, {
      v: target, duration: 2, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%' },
      onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('en-GB'); },
    });
  });
  if ($('.stats')) gsap.from('.stat', { y: 40, opacity: 0, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 85%' } });

  gsap.fromTo('.timeline-draw', { scaleY: 0 }, {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.timeline', start: 'top 65%', end: 'bottom 65%', scrub: true },
  });
  $$('.stop').forEach((stop) => {
    ScrollTrigger.create({ trigger: stop, start: 'top 65%', toggleClass: 'is-lit' });
    gsap.from(stop, { x: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: stop, start: 'top 85%' } });
  });

  const track = $('.track');
  const distance = () => track.scrollWidth - window.innerWidth;
  const hTween = gsap.to(track, {
    x: () => -distance(), ease: 'none',
    scrollTrigger: {
      trigger: '.expeditions', pin: true, start: 'top top',
      end: () => `+=${distance()}`, scrub: 1, invalidateOnRefresh: true,
    },
  });
  $$('.world').forEach((world) => {
    gsap.from(world, {
      scale: 0.82, opacity: 0.25, rotateY: -18, transformPerspective: 1200,
      ease: 'none',
      scrollTrigger: { trigger: world, containerAnimation: hTween, start: 'left right', end: 'left 55%', scrub: true },
    });
    const planet = $('.planet', world);
    if (planet) {
      gsap.fromTo(planet, { rotate: -25, x: 60 }, {
        rotate: 25, x: -60, ease: 'none',
        scrollTrigger: { trigger: world, containerAnimation: hTween, start: 'left right', end: 'right left', scrub: true },
      });
    }
  });

  const orbitProxy = { p: 0 };
  gsap.to(orbitProxy, {
    p: 1, ease: 'none',
    onUpdate: () => orbit.update(orbitProxy.p),
    scrollTrigger: {
      trigger: '.orbit', pin: true, start: 'top top',
      end: () => `+=${window.innerHeight * 0.8 * orbit.count}`,
      scrub: 0.9,
    },
  });

  $$('.marquee').forEach((m) => {
    const inner = $('.marquee-inner', m);
    inner.innerHTML += inner.innerHTML; // duplicate for a seamless loop
    const dir = +m.dataset.dir;
    let x = 0;
    gsap.ticker.add(() => {
      const half = inner.scrollWidth / 2;
      x -= (0.6 + Math.min(Math.abs(scrollVelocity()) * 0.25, 12)) * dir;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      inner.style.transform = `translate3d(${x}px,0,0)`;
    });
  });
  gsap.from('.marquee', { xPercent: (i) => (i % 2 ? 30 : -30), opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.toolkit', start: 'top 75%' } });

  gsap.from('.transmission-sub, .transmission-mail, .socials', {
    y: 30, opacity: 0, duration: 1, stagger: 0.12, ease: 'power3.out',
    scrollTrigger: { trigger: '.transmission-title', start: 'top 75%' },
  });
} else {
  $$('.card').forEach((c) => c.classList.add('is-active'));
  $('.timeline-draw').style.transform = 'none';
}

if (hasGSAP) {
  const navLinks = $$('.nav a');
  const chapters = $$('[data-chapter]');
  let current = null;
  function trackChapter() {
    const mid = window.innerHeight / 2;
    const sec = chapters.find((c) => {
      const r = (c.parentElement.classList.contains('pin-spacer') ? c.parentElement : c).getBoundingClientRect();
      return r.top <= mid && r.bottom > mid;
    });
    if (!sec || sec === current) return;
    current = sec;
    $('#chapterNum').textContent = sec.dataset.chapter;
    $('#chapterName').textContent = sec.dataset.name;
    navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === `#${sec.id}`));
  }
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      $('#hudProgress').style.transform = `scaleX(${self.progress})`;
      trackChapter();
    },
  });
  ScrollTrigger.addEventListener('refresh', trackChapter);
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
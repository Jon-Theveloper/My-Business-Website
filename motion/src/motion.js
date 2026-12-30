// Webco motion layer: scroll progress bar, moving word band, heading lines,
// process timeline, hero parallax, 3D card tilt, and the lazy hero 3D scene.
// Everything here is decoration. With JavaScript off, or with reduced motion
// turned on, the page shows its normal finished state.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

const progressBar = () => {
  const bar = document.querySelector('.scroll-bar');
  if (!bar) return;
  gsap.fromTo(bar, { scaleX: 0 }, {
    scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 },
  });
};

// The word band drifts on its own and speeds up with scroll speed.
const ticker = () => {
  const track = document.querySelector('.ticker-track');
  if (!track) return;
  // A second copy of the words makes the loop seamless; it is added here so
  // the page's HTML holds each phrase only once.
  Array.from(track.children).forEach((n) => track.appendChild(n.cloneNode(true)));
  const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
  let boost = gsap.to({}, {});
  ScrollTrigger.create({
    onUpdate: (self) => {
      const speed = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 4);
      boost.kill();
      loop.timeScale(speed * (self.direction < 0 ? -1 : 1));
      boost = gsap.to(loop, { timeScale: self.direction < 0 ? -1 : 1, duration: 0.9, ease: 'power2.out' });
    },
  });
};

const headingLines = () => {
  gsap.utils.toArray('main section:not(.legal) h2').forEach((h) => {
    gsap.fromTo(h, { '--ln': 0 }, {
      '--ln': 1, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: h, start: 'top 85%', once: true },
    });
  });
};

const timeline = () => {
  const steps = document.querySelector('#process .steps');
  if (!steps) return;
  gsap.fromTo(steps, { '--p': 0 }, {
    '--p': 1, ease: 'none',
    scrollTrigger: { trigger: steps, start: 'top 80%', end: 'bottom 55%', scrub: 0.4 },
  });
  gsap.utils.toArray('#process .steps li').forEach((li) => {
    ScrollTrigger.create({ trigger: li, start: 'top 72%', onEnter: () => li.classList.add('lit'), onLeaveBack: () => li.classList.remove('lit') });
  });
};

const heroParallax = () => {
  const copy = document.querySelector('.hero .wrap > div:first-child');
  const art = document.querySelector('.hero-art');
  const hero = document.querySelector('.hero');
  if (!copy || !hero) return;
  const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.5 };
  gsap.to(copy, { yPercent: 12, opacity: 0.35, ease: 'none', scrollTrigger: st });
  if (art) gsap.to(art, { yPercent: -8, ease: 'none', scrollTrigger: { ...st } });
};

// Cards lean toward the mouse. Skipped while a card is still fading in,
// so it doesn't fight the page's own reveal animation.
const tilt = () => {
  if (!finePointer.matches) return;
  document.querySelectorAll('.pkg, .proj, #services .card, #security .card').forEach((el) => {
    let on = false;
    el.addEventListener('pointermove', (e) => {
      if (el.classList.contains('reveal')) return;
      if (!on) { el.style.transition = 'border-color .2s, box-shadow .2s'; on = true; }
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
      el.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
      gsap.to(el, { rotationY: px * 9, rotationX: -py * 9, y: -4, transformPerspective: 900, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
    });
    el.addEventListener('pointerleave', () => {
      if (!on) return;
      gsap.to(el, { rotationY: 0, rotationX: 0, y: 0, duration: 0.6, ease: 'power3.out', overwrite: 'auto', onComplete: () => { gsap.set(el, { clearProps: 'transform' }); el.style.transition = ''; on = false; } });
    });
  });
};

const canUseWebGL = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) {
    return false;
  }
};

// The 3D scene loads after the page has finished loading, so it never slows
// down the first paint or the text Google reads.
const hero3D = () => {
  const host = document.querySelector('.hero-3d');
  const hero = document.querySelector('.hero');
  if (!host || !hero) return;
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;
  if ((navigator.hardwareConcurrency || 4) < 3 || (navigator.deviceMemory || 4) < 2) return;
  if (!canUseWebGL()) return;
  const go = () => import('./hero3d.js').then((m) => m.mountHero3D(host, hero)).catch(() => {});
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 300));
  const whenLoaded = () => idle(go, { timeout: 2500 });
  if (document.readyState === 'complete') whenLoaded();
  else addEventListener('load', whenLoaded, { once: true });
};

const init = () => {
  if (reduced.matches) return;
  document.documentElement.classList.add('motion');
  progressBar();
  ticker();
  headingLines();
  timeline();
  heroParallax();
  tilt();
  hero3D();
  // Pages that change height (FAQ answers, the projects list) need fresh positions.
  document.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', () => ScrollTrigger.refresh()));
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
};

init();

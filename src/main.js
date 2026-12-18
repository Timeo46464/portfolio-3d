import './style.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createScene } from './scene.js';
import { initTagSphere } from './sphere.js';

gsap.registerPlugin(ScrollTrigger);

const isTouch = matchMedia('(hover: none)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- WebGL
let scene = null;
try {
  scene = createScene(document.getElementById('webgl'));
} catch (err) {
  console.warn('WebGL indisponible, fond statique utilisé.', err);
  document.body.classList.add('no-webgl');
}

// ---------------------------------------------------------- Smooth scroll
const lenis = new Lenis({ lerp: 0.085, smoothWheel: !reduced });
lenis.stop();
lenis.on('scroll', (e) => {
  ScrollTrigger.update();
  if (scene) {
    scene.setProgress(e.progress || 0);
    scene.setVelocity(e.velocity || 0);
  }
});
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (e) => {
    const target = a.getAttribute('href');
    if (target.length < 2 && target !== '#') return;
    e.preventDefault();
    lenis.scrollTo(target === '#top' || target === '#' ? 0 : target, { duration: 1.6 });
  });
});

// ------------------------------------------------------------- Split text
document.querySelectorAll('[data-split]').forEach((el) => {
  const text = el.textContent;
  el.textContent = '';
  el.setAttribute('aria-label', text);
  [...text].forEach((ch) => {
    const s = document.createElement('span');
    s.className = 'char';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch === ' ' ? '\u00a0' : ch;
    el.appendChild(s);
  });
});

document.querySelectorAll('[data-words]').forEach((el) => {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(' ');
});

// --------------------------------------------------------------- Loader
const countEl = document.getElementById('loader-count');
const barEl = document.getElementById('loader-bar');
const counter = { v: 0 };
const loaderTl = gsap.timeline({ onComplete: () => document.body.classList.remove('is-loading') });
loaderTl
  .to(counter, {
    v: 100,
    duration: reduced ? 0.4 : 2.2,
    ease: 'power2.inOut',
    onUpdate: () => {
      const v = Math.round(counter.v);
      countEl.textContent = v;
      barEl.style.transform = `scaleX(${v / 100})`;
    },
  })
  .to('.loader__inner', { opacity: 0, y: -20, duration: 0.4 })
  .to('.loader__top', { yPercent: -100, duration: 1.1, ease: 'expo.inOut' }, '<0.1')
  .to('.loader__bottom', { yPercent: 100, duration: 1.1, ease: 'expo.inOut' }, '<')
  .add(() => lenis.start(), '<')
  .to({ v: 0 }, {
    v: 1,
    duration: 2.4,
    ease: 'expo.out',
    onUpdate() {
      if (scene) scene.setIntro(this.targets()[0].v);
    },
  }, '<')
  .from('.hero .char', { yPercent: 120, rotate: 8, duration: 1.3, stagger: 0.045, ease: 'expo.out' }, '<0.2')
  .from('.hero__meta > *, .nav > *', { y: -20, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, '<0.3')
  .from('.hero__lead, .hero__scroll', { y: 30, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out' }, '<0.2')
  .add(() => document.querySelector('.loader').remove());

// ---------------------------------------------------------- Scroll reveals
// Hero parallax out
gsap.to('.hero__title', {
  yPercent: -35,
  opacity: 0.15,
  ease: 'none',
  scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
});

// Marquee speed reacts to scroll direction
const marquee = gsap.to('.marquee__track', { xPercent: -50, duration: 22, ease: 'none', repeat: -1 });
lenis.on('scroll', (e) => {
  const dir = e.direction || 1;
  gsap.to(marquee, { timeScale: dir * (1 + Math.min(Math.abs(e.velocity), 40) / 8), duration: 0.3, overwrite: true });
});

// About word-by-word highlight
gsap.to('.about__text .w', {
  opacity: 1,
  stagger: 0.05,
  ease: 'none',
  scrollTrigger: { trigger: '.about__text', start: 'top 80%', end: 'bottom 45%', scrub: true },
});

gsap.from('.about__photo', {
  clipPath: 'inset(100% 0% 0% 0%)',
  duration: 1.4,
  ease: 'expo.out',
  scrollTrigger: { trigger: '.about__grid', start: 'top 75%' },
});

document.querySelectorAll('[data-count]').forEach((el) => {
  const end = +el.dataset.count;
  const o = { v: end > 1000 ? end - 40 : 0 };
  gsap.to(o, {
    v: end,
    duration: 2,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%' },
    onUpdate: () => (el.textContent = Math.round(o.v)),
  });
});

gsap.utils.toArray('.stat, .chip').forEach((el, i) => {
  gsap.from(el, {
    y: 40,
    opacity: 0,
    duration: 1,
    delay: (i % 4) * 0.08,
    ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 90%' },
  });
});

gsap.utils.toArray('.big-title').forEach((el) => {
  gsap.from(el, {
    yPercent: 60,
    opacity: 0,
    skewY: 6,
    duration: 1.3,
    ease: 'expo.out',
    scrollTrigger: { trigger: el, start: 'top 88%' },
  });
});

// 3D object position per section
const anchors = {
  '.hero': { x: 1.7, y: 0.1, s: 1.05 },
  '.about': { x: 2.5, y: -0.2, s: 0.8 },
  '.work': { x: 0, y: -0.2, s: 0.75 },
  '.skills': { x: -1.9, y: 0, s: 0.95 },
  '.path': { x: -2.4, y: -0.6, s: 0.75 },
  '.contact': { x: 2.3, y: 0.4, s: 0.85 },
};
Object.entries(anchors).forEach(([sel, a]) => {
  ScrollTrigger.create({
    trigger: sel,
    start: 'top 55%',
    end: 'bottom 55%',
    onToggle: (self) => self.isActive && scene && scene.setAnchor(a),
  });
});

// Horizontal projects
const mm = gsap.matchMedia();
mm.add('(min-width: 900px)', () => {
  const track = document.querySelector('.work__track');
  const distance = () => track.scrollWidth - window.innerWidth + 80;
  const tween = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: '.work',
      pin: '.work__pin',
      start: 'top top',
      end: () => '+=' + distance(),
      scrub: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => gsap.set('.work__progress span', { scaleX: self.progress }),
    },
  });
  gsap.utils.toArray('.card').forEach((card) => {
    gsap.from(card.querySelector('.card__media img') || card, {
      scale: 1.35,
      ease: 'none',
      scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
    });
  });
});
mm.add('(max-width: 899px)', () => {
  gsap.utils.toArray('.card').forEach((card) => {
    gsap.from(card, { y: 80, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 90%' } });
  });
});

// Skill bars
gsap.utils.toArray('.skill').forEach((el) => {
  ScrollTrigger.create({ trigger: el, start: 'top 92%', onEnter: () => el.classList.add('is-in') });
});

// Timeline line draw + items
gsap.to('.timeline__line span', {
  scaleY: 1,
  ease: 'none',
  scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: true },
});
gsap.utils.toArray('.tl-item').forEach((el) => {
  gsap.from(el, {
    x: 60,
    opacity: 0,
    duration: 1.1,
    ease: 'expo.out',
    scrollTrigger: { trigger: el, start: 'top 82%', onEnter: () => el.classList.add('is-active') },
  });
});

// Contact title
gsap.from('.contact .char', {
  yPercent: 110,
  duration: 1.2,
  stagger: 0.03,
  ease: 'expo.out',
  scrollTrigger: { trigger: '.contact__title', start: 'top 85%' },
});

// --------------------------------------------------------------- Cursor
if (!isTouch) {
  const cursor = document.querySelector('.cursor');
  const dot = cursor.querySelector('.cursor__dot');
  const ring = cursor.querySelector('.cursor__ring');
  const label = cursor.querySelector('.cursor__label');
  const pos = { x: innerWidth / 2, y: innerHeight / 2 };
  const ringPos = { ...pos };
  window.addEventListener('pointermove', (e) => {
    pos.x = e.clientX;
    pos.y = e.clientY;
    dot.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  });
  gsap.ticker.add(() => {
    ringPos.x += (pos.x - ringPos.x) * 0.16;
    ringPos.y += (pos.y - ringPos.y) * 0.16;
    ring.style.transform = `translate(${ringPos.x}px, ${ringPos.y}px)`;
  });
  const labels = { view: 'Voir', drag: 'Drag', mail: 'Écrire' };
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('a, button, [data-cursor]');
    cursor.className = 'cursor';
    label.textContent = '';
    if (!t) return;
    const type = t.dataset.cursor || 'hover';
    cursor.classList.add('is-' + (labels[type] ? 'label' : 'hover'));
    label.textContent = labels[type] || '';
  });
  document.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
  document.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
} else {
  document.querySelector('.cursor').remove();
}

// ------------------------------------------------------------- Magnetic
if (!isTouch) {
  document.querySelectorAll('.magnetic').forEach((el) => {
    const inner = el.querySelector('span');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      gsap.to(el, { x: x * 0.35, y: y * 0.45, duration: 0.6, ease: 'power3.out' });
      if (inner) gsap.to(inner, { x: x * 0.15, y: y * 0.2, duration: 0.6, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => {
      gsap.to([el, inner].filter(Boolean), { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.35)' });
    });
  });

  // 3D tilt + glare
  document.querySelectorAll('.tilt').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      gsap.to(el, { rotateY: (px - 0.5) * 14, rotateX: (0.5 - py) * 14, duration: 0.5, ease: 'power2.out', transformPerspective: 900 });
      el.style.setProperty('--gx', px * 100 + '%');
      el.style.setProperty('--gy', py * 100 + '%');
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'power3.out' }));
  });
}

// -------------------------------------------------------- Text scramble
const GLYPHS = '!<>-_\\/[]{}—=+*^?#ABCDEFX01';
document.querySelectorAll('[data-scramble]').forEach((el) => {
  const original = el.textContent;
  let raf;
  el.addEventListener('pointerenter', () => {
    let frame = 0;
    cancelAnimationFrame(raf);
    const total = original.length * 2.2;
    const step = () => {
      el.textContent = [...original]
        .map((c, i) => (c === ' ' || i < frame / 2.2 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
        .join('');
      if (frame++ < total) raf = requestAnimationFrame(step);
      else el.textContent = original;
    };
    step();
  });
});

// ------------------------------------------------------------ Tag sphere
initTagSphere(document.getElementById('sphere'), [
  'HTML5', 'CSS3', 'JavaScript', 'PHP', 'SQL', 'Python', 'Figma', 'Photoshop',
  'Illustrator', 'Premiere Pro', 'VS Code', 'GitHub', 'phpMyAdmin', 'MySQL',
  'Flexbox', 'Grid', 'Responsive', 'UI Design', 'DOM', 'Accessibilité', 'Git', 'Three.js', 'GSAP', 'WebGL',
]);

// ------------------------------------------------------------- Misc UI
const clock = document.getElementById('clock');
const tick = () => {
  clock.textContent = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date());
};
tick();
setInterval(tick, 10000);
document.getElementById('year').textContent = new Date().getFullYear();

const toast = document.getElementById('toast');
document.getElementById('copy-mail').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('timeosteeg@gmail.com');
    toast.textContent = 'Email copié ✓';
  } catch {
    toast.textContent = 'timeosteeg@gmail.com';
  }
  toast.classList.add('is-visible');
  setTimeout(() => toast.classList.remove('is-visible'), 2200);
});

window.addEventListener('load', () => ScrollTrigger.refresh());

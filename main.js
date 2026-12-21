import { getTheme, applyTheme, loadReviews, sendEnquiry } from './site-logic.js';
import { startHeroBackground } from './hero-gpu.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="M10 1.5l2.5 5.6 6.1.6-4.6 4.1 1.4 6-5.4-3.1-5.4 3.1 1.4-6L1.4 7.7l6.1-.6z"/></svg>';

document.documentElement.classList.add('js');
const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

/* ---- theme ---- */
const themeBtn = $('#theme-btn');
function paintTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#theme-label').textContent = dark ? 'Light mode' : 'Dark mode';
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}
themeBtn.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); paintTheme();
});
paintTheme();

/* ---- menu (hamburger turns into a purple web) ---- */
const menuBtn = $('#menu-btn'), menu = $('#menu');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.classList.toggle('menu-open', open);
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

/* ---- scroll reveal ---- */
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: 0.12 });
  $$('.reveal, section:not(.hero) h2').forEach((el, i) => {
    el.classList.add('reveal'); el.style.setProperty('--d', `${(i % 3) * 0.08}s`); io.observe(el);
  });
}

/* ---- hero background (WebGPU, with fallback) ---- */
const canvas = $('#hero-bg');
if (canvas) {
  startHeroBackground(canvas).then((bg) => {
    if (!bg || bg.reduced) return;
    const t = $('#fx-toggle'); t.hidden = false;
    t.addEventListener('click', () => {
      if (bg.isPlaying()) { bg.pause(); t.textContent = 'Play background'; t.setAttribute('aria-pressed', 'true'); }
      else { bg.play(); t.textContent = 'Pause background'; t.setAttribute('aria-pressed', 'false'); }
    });
  }).catch(() => {});
}

/* ---- live Google reviews ---- */
const reviewsSection = $('#reviews');
if (reviewsSection) {
  loadReviews().then((d) => {
    if (!d) return;
    const mkStars = (n) => { const w = document.createElement('span'); w.className = 'stars'; w.setAttribute('role', 'img'); w.setAttribute('aria-label', `${n} out of 5 stars`);
      for (let i = 1; i <= 5; i++) { const s = document.createElement('span'); s.innerHTML = STAR; if (i > Math.round(n)) s.className = 'off'; w.appendChild(s); } return w; };
    const rating = $('#rating');
    if (d.rating) {
      const strong = document.createElement('strong'); strong.textContent = d.rating.toFixed(1);
      const count = document.createElement('span'); count.textContent = `${d.count} Google review${d.count === 1 ? '' : 's'}`;
      rating.append(strong, mkStars(d.rating), count);
    }
    const list = $('#review-list');
    d.reviews.forEach((v) => {
      const card = document.createElement('article'); card.className = 'card review';
      card.appendChild(mkStars(v.rating));
      const q = document.createElement('blockquote'); q.textContent = v.text; card.appendChild(q);
      const f = document.createElement('footer');
      if (v.photo) { const im = document.createElement('img'); im.src = v.photo; im.alt = ''; im.width = 40; im.height = 40; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; f.appendChild(im); }
      const who = document.createElement('div');
      const name = document.createElement(v.authorUrl ? 'a' : 'span'); name.className = 'who'; name.textContent = v.author;
      if (v.authorUrl) { name.href = v.authorUrl; name.target = '_blank'; name.rel = 'noopener'; }
      const when = document.createElement('span'); when.className = 'when'; when.textContent = v.when;
      who.append(name, when); f.appendChild(who); card.appendChild(f); list.appendChild(card);
    });
    $('#review-write').href = d.writeUrl || '#';
    if (d.mapsUrl) $('#review-all').href = d.mapsUrl; else $('#review-all').remove();
    reviewsSection.hidden = false;
    $$('[data-needs-reviews]').forEach((a) => { a.hidden = false; });
  });
}

/* ---- contact form ---- */
const form = $('#enquiry');
if (form) {
  const status = $('#form-status');
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const clear = () => { $$('.field-err', form).forEach((n) => n.remove()); $$('[aria-invalid]', form).forEach((n) => n.removeAttribute('aria-invalid')); status.textContent = ''; status.className = 'form-status'; };
  const fail = (el, msg) => { el.setAttribute('aria-invalid', 'true'); const s = document.createElement('span'); s.className = 'field-err'; s.textContent = msg; (el.closest('label') || el).appendChild(s); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); clear();
    const f = form.elements; let bad = null;
    if (!f.name.value.trim()) { fail(f.name, 'Please enter your name.'); bad = bad || f.name; }
    if (!EMAIL.test(f.email.value.trim())) { fail(f.email, 'Please enter a valid email address.'); bad = bad || f.email; }
    if (!f.message.value.trim()) { fail(f.message, 'Please tell us a little about your project.'); bad = bad || f.message; }
    if (!f.consent.checked) { fail(f.consent, 'Please tick the box so we can reply to you.'); bad = bad || f.consent; }
    if (bad) { bad.focus(); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true; status.textContent = 'Sending…';
    try {
      await sendEnquiry({ name: f.name.value, email: f.email.value, type: f.type.value, message: f.message.value, consent: true, 'bot-field': f['bot-field'].value });
      form.reset(); status.textContent = 'Thanks! We’ll get back to you soon.'; status.className = 'form-status ok';
    } catch (err) {
      status.className = 'form-status err';
      status.textContent = err.code === 429 ? 'You’ve sent a few messages already. Please message us on WhatsApp instead.' : 'We couldn’t send that right now. Please message us on WhatsApp or email jontheveloper@gmail.com.';
    } finally { btn.disabled = false; }
  });
}

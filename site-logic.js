// Small browser helpers shared by the HTML and React versions.
const KEY = 'webco-theme';

export function getTheme() {
  try { const s = localStorage.getItem(KEY); if (s === 'dark' || s === 'light') return s; } catch (e) { /* storage blocked */ }
  return 'light'; // light mode by default
}
export function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem(KEY, t); } catch (e) { /* storage blocked */ }
}

// Live Google reviews, served by /api/reviews. Returns null when there is nothing to show.
export async function loadReviews() {
  try {
    const r = await fetch('/api/reviews', { headers: { Accept: 'application/json' } });
    if (!r.ok) return null;
    const d = await r.json();
    if (!d || !d.configured || d.error || !Array.isArray(d.reviews) || !d.reviews.length) return null;
    return d;
  } catch (e) { return null; }
}

export async function sendEnquiry(payload) {
  const r = await fetch('/api/contact', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.ok) { const e = new Error(d.error || 'send_failed'); e.code = r.status; throw e; }
  return d;
}


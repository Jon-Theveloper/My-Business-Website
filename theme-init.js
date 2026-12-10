// Runs before first paint: restores dark mode if the visitor chose it,
// and starts Vercel Web Analytics (cookie-free). No-op if blocked.
(function () {
  try { if (localStorage.getItem('webco-theme') === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); } catch (e) {}
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  var s = document.createElement('script'); s.defer = true; s.src = '/_vercel/insights/script.js'; document.head.appendChild(s);
})();

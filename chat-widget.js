// "Ask Nansi" chat widget (Nansi is Webco's spider mascot): opens the chat, sends questions to /api/chat,
// and lets visitors move and resize both the chat button and the chat window.
// Kept in its own file so the site's Content-Security-Policy allows it without a hash.
(function () {
  "use strict";
  var open = document.getElementById("chat-open"),
    panel = document.getElementById("chat-panel"),
    close = document.getElementById("chat-close"),
    head = document.getElementById("chat-head"),
    grip = document.getElementById("chat-move"),
    sizer = document.getElementById("chat-size"),
    log = document.getElementById("chat-log"),
    form = document.getElementById("chat-form"),
    input = document.getElementById("chat-in"),
    send = document.getElementById("chat-send"),
    chips = document.getElementById("chat-chips"),
    history = [],
    busy = false;
  if (!open || !panel) return;
  // The page fades sections in as they scroll into view; the chat's own form shouldn't wait for that.
  if (form) form.classList.remove("reveal");

  var EDGE = 8; // keep this many pixels between the widget and the screen edge
  var MIN_W = 280, MIN_H = 320, DRAG_START = 5;
  var KEY = "webco-chat-layout";
  var layout = {}; // {fab:{x,y}, panel:{x,y,w,h}} in CSS pixels, saved for this browser tab only
  try { layout = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { layout = {}; }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(layout)); } catch (e) {} }

  function vw() { return document.documentElement.clientWidth; }
  function vh() { return window.innerHeight; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // ---- Chat button ----
  function placeFab(x, y) {
    var w = open.offsetWidth, h = open.offsetHeight;
    x = clamp(x, EDGE, vw() - w - EDGE);
    y = clamp(y, EDGE, vh() - h - EDGE);
    open.style.left = x + "px"; open.style.top = y + "px";
    open.style.right = "auto"; open.style.bottom = "auto";
    layout.fab = { x: x, y: y };
  }
  function fabRect() { return open.getBoundingClientRect(); }

  // ---- Chat window ----
  function maxW() { return vw() - EDGE * 2; }
  function maxH() { return vh() - EDGE * 2; }
  function placePanel(x, y, w, h) {
    w = clamp(w, Math.min(MIN_W, maxW()), maxW());
    h = clamp(h, Math.min(MIN_H, maxH()), maxH());
    x = clamp(x, EDGE, vw() - w - EDGE);
    y = clamp(y, EDGE, vh() - h - EDGE);
    panel.style.left = x + "px"; panel.style.top = y + "px";
    panel.style.width = w + "px"; panel.style.height = h + "px";
    panel.style.right = "auto"; panel.style.bottom = "auto";
    layout.panel = { x: x, y: y, w: w, h: h };
  }
  // First time it opens: a comfortable size next to the button, above it if there's room.
  function defaultPanel() {
    var f = fabRect();
    var w = Math.min(370, maxW()), h = Math.min(520, maxH() - 80);
    var x = f.right - w;
    var y = f.top - h - 12;
    if (y < EDGE) y = f.bottom + 12;
    if (y + h > vh() - EDGE) y = vh() - h - EDGE;
    if (x < EDGE) x = f.left;
    placePanel(x, y, w, h);
  }
  function showPanelLayout() {
    var p = layout.panel;
    if (p) placePanel(p.x, p.y, p.w, p.h); else defaultPanel();
  }

  // Keep everything on screen when the window or phone rotates.
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (layout.fab) placeFab(layout.fab.x, layout.fab.y);
      if (layout.panel && !panel.hidden) placePanel(layout.panel.x, layout.panel.y, layout.panel.w, layout.panel.h);
      save();
    }, 100);
  });
  if (layout.fab) placeFab(layout.fab.x, layout.fab.y);

  // ---- Pointer dragging (mouse, pen and touch) ----
  // onMove gets the pointer's distance from where it started; returns nothing.
  function drag(el, onStart, onMove, onEnd) {
    el.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      if (e.target.closest && e.target.closest("[data-nodrag]")) return;
      var sx = e.clientX, sy = e.clientY, moved = false, start = onStart();
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      function move(ev) {
        var dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.abs(dx) + Math.abs(dy) < DRAG_START) return;
        moved = true;
        el.classList.add("dragging");
        onMove(start, dx, dy);
        ev.preventDefault();
      }
      function up() {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        el.classList.remove("dragging");
        if (moved) { save(); el.dataset.dragged = "1"; }
        if (onEnd) onEnd(moved);
      }
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    });
  }

  drag(open,
    function () { var r = fabRect(); return { x: r.left, y: r.top }; },
    function (s, dx, dy) { placeFab(s.x + dx, s.y + dy); });

  function panelStart() { return { x: layout.panel.x, y: layout.panel.y, w: layout.panel.w, h: layout.panel.h }; }
  drag(head, panelStart, function (s, dx, dy) { placePanel(s.x + dx, s.y + dy, s.w, s.h); });
  drag(sizer, panelStart, function (s, dx, dy) { placePanel(s.x, s.y, s.w + dx, s.h + dy); });

  // ---- Keyboard: arrow keys move or resize (Shift = bigger steps) ----
  function arrows(el, fn) {
    el.addEventListener("keydown", function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      var step = e.shiftKey ? 50 : 10;
      fn(d[0] * step, d[1] * step);
      save();
    });
  }
  arrows(open, function (dx, dy) { var r = fabRect(); placeFab(r.left + dx, r.top + dy); });
  arrows(grip, function (dx, dy) { var p = layout.panel; placePanel(p.x + dx, p.y + dy, p.w, p.h); });
  arrows(sizer, function (dx, dy) { var p = layout.panel; placePanel(p.x, p.y, p.w + dx, p.h + dy); });

  // ---- Open and close ----
  function show(v) {
    if (v) { panel.hidden = false; showPanelLayout(); save(); }
    else panel.hidden = true;
    open.setAttribute("aria-expanded", v ? "true" : "false");
    if (v) input.focus(); else open.focus();
  }
  open.addEventListener("click", function () {
    // A drag ends with a click event; don't treat it as a tap.
    if (open.dataset.dragged) { delete open.dataset.dragged; return; }
    show(panel.hidden);
  });
  close.addEventListener("click", function () { show(false); });
  // Any button marked data-open-chat (like "Ask Nansi a question") opens the chat.
  Array.prototype.forEach.call(document.querySelectorAll("[data-open-chat]"), function (b) {
    b.addEventListener("click", function () { if (panel.hidden) show(true); else input.focus(); });
  });
  // Visitors who ask for less motion see Nansi's logo animation as a still picture.
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function calm() {
    Array.prototype.forEach.call(document.querySelectorAll("video.nansi-logo"), function (v) {
      if (mq && mq.matches) { v.pause(); v.removeAttribute("autoplay"); } else if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    });
  }
  calm(); if (mq && mq.addEventListener) mq.addEventListener("change", calm);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) show(false); });
  document.getElementById("chat-form-link").addEventListener("click", function () {
    panel.hidden = true; open.setAttribute("aria-expanded", "false");
  });

  // ---- Messages ----
  function add(text, who) {
    var d = document.createElement("div");
    d.className = "chat-msg " + who; d.textContent = text;
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  function ask(q) {
    q = q.trim(); if (!q || busy) return;
    if (chips) { chips.remove(); chips = null; }
    busy = true; send.disabled = true; add(q, "me");
    history.push({ role: "user", content: q.slice(0, 800) }); input.value = "";
    var t = add("Nansi is spinning a reply…", "bot typing");
    var ctl = "AbortController" in window ? new AbortController() : null;
    var timer = ctl && setTimeout(function () { ctl.abort(); }, 30000);
    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-12) }),
      signal: ctl ? ctl.signal : undefined
    })
      .then(function (r) { if (r.status === 429) throw 429; if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { t.className = "chat-msg bot"; t.textContent = d.reply; history.push({ role: "assistant", content: d.reply }); })
      .catch(function (e) {
        history.pop(); t.className = "chat-msg bot";
        t.textContent = e === 429
          ? "You’ve sent a lot of messages. Please message Jon-Marc on WhatsApp at +1 (876) 839-5690."
          : "Sorry, I can’t answer right now. Please message Jon-Marc on WhatsApp at +1 (876) 839-5690 or use the enquiry form.";
      })
      .then(function () {
        clearTimeout(timer); busy = false; send.disabled = false;
        log.scrollTop = log.scrollHeight; if (!panel.hidden) input.focus();
      });
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input.value); } });
  if (chips) chips.addEventListener("click", function (e) { if (e.target.tagName === "BUTTON") ask(e.target.textContent); });
})();

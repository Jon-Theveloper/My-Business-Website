/* Lessons from saved reels (Dec 30, 2026): hero type reveal, small animations,
   cards that open into the project view, endless gallery. No libraries. */
(function(){
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* 1. Bold typography reveal on the hero headline. */
  function heroReveal(){
    var h = document.querySelector(".hero h1");
    if(!h || h.dataset.split) return;
    h.dataset.split = "1";
    var words = h.textContent.trim().split(/\s+/);
    var label = h.textContent.trim();
    h.setAttribute("aria-label", label);
    h.textContent = "";
    var highlight = /^(answers|bookings|found)/i;
    words.forEach(function(word, i){
      var outer = document.createElement("span");
      outer.className = "w" + (highlight.test(word) ? " hl" : "");
      outer.setAttribute("aria-hidden", "true");
      var inner = document.createElement("span");
      inner.style.setProperty("--i", i);
      inner.textContent = word;
      outer.appendChild(inner);
      h.appendChild(outer);
      if(i < words.length - 1) h.appendChild(document.createTextNode(" "));
    });
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ h.classList.add("revealed"); }); });
  }

  /* 2a. Magnetic main buttons: they lean toward the mouse a little. */
  function magnets(){
    if(reduce || !finePointer) return;
    document.querySelectorAll(".btn.cta,.btn.pri").forEach(function(b){
      b.classList.add("magnet");
      b.addEventListener("mousemove", function(e){
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.18;
        var y = (e.clientY - r.top - r.height / 2) * 0.3;
        b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      });
      b.addEventListener("mouseleave", function(){ b.style.transform = ""; });
    });
  }

  /* 2b. Package prices count up the first time they scroll into view. */
  function counters(){
    var prices = Array.prototype.filter.call(document.querySelectorAll(".pkg .price"), function(p){
      return /^J\$[\d,]+$/.test(p.textContent.trim());
    });
    if(!prices.length || reduce || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target, final = el.textContent.trim();
        var target = parseInt(final.replace(/\D/g, ""), 10), start = null, dur = 1100;
        el.dataset.count = "1";
        function step(t){
          if(start === null) start = t;
          var k = Math.min(1, (t - start) / dur);
          var eased = 1 - Math.pow(1 - k, 3);
          el.textContent = "J$" + Math.round(target * eased).toLocaleString("en-US");
          if(k < 1) requestAnimationFrame(step); else el.textContent = final;
        }
        requestAnimationFrame(step);
      });
    }, {threshold: 0.6});
    prices.forEach(function(p){ io.observe(p); });
  }

  /* 3. Tap a project picture and the card opens into a full view. */
  function openingCards(){
    var overlay = document.createElement("div");
    overlay.className = "proj-open";
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Project details");
    document.body.appendChild(overlay);
    var lastThumb = null;

    function swap(fn){
      if(document.startViewTransition && !reduce) document.startViewTransition(fn);
      else fn();
    }
    function close(){
      if(overlay.hidden) return;
      var big = overlay.querySelector(".thumb");
      swap(function(){
        if(big) big.style.viewTransitionName = "";
        overlay.hidden = true;
        overlay.innerHTML = "";
        if(lastThumb){ lastThumb.style.viewTransitionName = "proj-thumb"; }
      });
      setTimeout(function(){
        if(lastThumb){ lastThumb.style.viewTransitionName = ""; lastThumb.focus({preventScroll:true}); }
      }, 500);
    }
    function open(card){
      var thumb = card.querySelector(".thumb");
      lastThumb = thumb;
      thumb.style.viewTransitionName = "proj-thumb";
      swap(function(){
        thumb.style.viewTransitionName = "";
        var sheet = document.createElement("div");
        sheet.className = "sheet";
        var big = thumb.cloneNode(true);
        big.removeAttribute("tabindex"); big.removeAttribute("role"); big.removeAttribute("aria-label");
        big.style.viewTransitionName = "proj-thumb";
        var body = card.querySelector(".body").cloneNode(true);
        var x = document.createElement("button");
        x.type = "button"; x.className = "ibtn x"; x.setAttribute("aria-label", "Close project");
        x.textContent = "\u2715";
        x.addEventListener("click", close);
        sheet.appendChild(big); sheet.appendChild(body);
        overlay.innerHTML = ""; overlay.appendChild(sheet); overlay.appendChild(x);
        overlay.hidden = false;
        x.focus({preventScroll:true});
      });
    }
    overlay.addEventListener("click", function(e){ if(e.target === overlay) close(); });
    document.addEventListener("keydown", function(e){ if(e.key === "Escape") close(); });

    function wire(card){
      var thumb = card.querySelector(".thumb");
      if(!thumb || thumb.dataset.opens) return;
      thumb.dataset.opens = "1";
      thumb.setAttribute("role", "button");
      thumb.setAttribute("tabindex", "0");
      var name = (card.querySelector("h3") || {}).textContent || "project";
      thumb.setAttribute("aria-label", "Open " + name + " details");
      thumb.addEventListener("click", function(){ open(card); });
      thumb.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); open(card); } });
    }
    document.querySelectorAll(".proj").forEach(wire);
    /* The full catalog is filled in by the page's own script, so wire its cards as they appear. */
    var cat = document.querySelector("#catalog .projects");
    if(cat && "MutationObserver" in window){
      new MutationObserver(function(){ cat.querySelectorAll(".proj").forEach(wire); }).observe(cat, {childList:true});
    }
  }

  /* 4. Endless gallery built from the real project screenshots already on the page. */
  function loopGallery(){
    var work = document.querySelector("#work .projects");
    if(!work) return;
    var items = [];
    work.querySelectorAll(".proj").forEach(function(card){
      var thumb = card.querySelector(".thumb"), img = card.querySelector(".thumb img"), link = card.querySelector("a.view");
      var name = ((card.querySelector("h3") || {}).textContent || "").trim();
      if(!link || !thumb) return;
      /* Cards without a screenshot become a coloured tile with the project name. */
      items.push(img
        ? {src: img.getAttribute("src"), alt: img.getAttribute("alt"), href: link.href, name: name, bg: thumb.style.background, photo: thumb.classList.contains("photo")}
        : {text: thumb.textContent.trim() || name, cls: thumb.className.replace(/\bthumb\b/, "").trim(), href: link.href, name: name});
    });
    if(items.length < 3) return;
    var wrap = document.createElement("div");
    wrap.className = "loop-gallery";
    wrap.setAttribute("aria-label", "Project screenshots");
    var track = document.createElement("div");
    track.className = "track";
    [0, 1].forEach(function(copy){
      items.forEach(function(it){
        var a = document.createElement("a");
        a.href = it.href; a.target = "_blank"; a.rel = "noopener";
        if(copy){ a.setAttribute("aria-hidden", "true"); a.tabIndex = -1; }
        if(it.src){
          var im = document.createElement("img");
          im.src = it.src; im.alt = copy ? "" : it.alt; im.loading = "lazy"; im.width = 220; im.height = 220;
          if(it.bg) a.style.background = it.bg;
          if(it.photo) a.className = "photo";
          a.appendChild(im);
        } else {
          var tile = document.createElement("span");
          tile.className = "tile " + it.cls;
          tile.textContent = it.text;
          a.appendChild(tile);
          if(!copy) a.setAttribute("aria-label", it.name + " website");
        }
        if(it.src){
          var cap = document.createElement("span");
          cap.className = "cap";
          cap.textContent = it.name;
          cap.setAttribute("aria-hidden", "true");
          a.appendChild(cap);
        }
        track.appendChild(a);
      });
    });
    wrap.appendChild(track);
    work.insertAdjacentElement("afterend", wrap);
  }

  function start(){ document.addEventListener("touchstart", function(){}, {passive: true}); /* lets phones show the button press */ heroReveal(); counters(); openingCards(); loopGallery(); }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();

// Rihem Messai — portfolio interactions. GSAP + ScrollTrigger + Lenis (all free), with
// graceful fallbacks: without JavaScript or with "reduce motion", the content is fully visible and static.
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var hasGsap = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  var NAV_OFFSET = 76;

  /* ---------- Smooth scrolling (Lenis) ---------- */
  var lenis = null;
  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({ duration: 1.05, smoothWheel: true, anchors: false });
    if (hasGsap) {
      lenis.on("scroll", window.ScrollTrigger.update);
      window.gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
  }
  // Move keyboard focus to the target of in-page links (accessibility with smooth scroll).
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href^='#']");
    if (!a) return;
    var id = a.getAttribute("href").slice(1);
    var target = id ? document.getElementById(id) : null;
    if (!target) return;
    if (!lenis) return; // native smooth scroll + scroll-padding handle it
    e.preventDefault();
    lenis.scrollTo(id === "top" ? 0 : target);
    if (history.replaceState) history.replaceState(null, "", "#" + id);
    var focusable = target.matches("section, main") ? target : target.closest("section") || target;
    if (!focusable.hasAttribute("tabindex")) focusable.setAttribute("tabindex", "-1");
    focusable.focus({ preventScroll: true });
  });

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  function closeMenu() { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Open menu"); }
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open && hasGsap && !reduce) window.gsap.from(links.querySelectorAll("li"), { y: -8, opacity: 0, duration: .25, stagger: .03, ease: "power2.out" });
    });
    links.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && links.classList.contains("open")) { closeMenu(); toggle.focus(); } });
  }

  /* ---------- Nav state, progress bar, back to top ---------- */
  var nav = document.querySelector(".nav");
  var toTop = document.querySelector(".to-top");
  var progress = document.querySelector(".scroll-progress");
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
    if (nav) nav.classList.toggle("scrolled", y > 8);
    if (toTop) toTop.classList.toggle("show", y > 700);
    if (progress) progress.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Active section in the nav ---------- */
  var navAnchors = Array.prototype.slice.call(document.querySelectorAll(".nav-links a[href^='#']"));
  if ("IntersectionObserver" in window && navAnchors.length) {
    var map = {};
    navAnchors.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var clear = function () { navAnchors.forEach(function (a) { a.classList.remove("active"); a.removeAttribute("aria-current"); }); };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        clear();
        if (map[en.target.id]) { map[en.target.id].classList.add("active"); map[en.target.id].setAttribute("aria-current", "true"); }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(map).concat("top").forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  }

  /* ---------- Hero: animated name, rotating role ---------- */
  var words = ["Applied AI", "Machine Learning", "Data Analytics & BI", "Deep Learning"];
  var rot = document.querySelector(".rotator-word");
  if (hasGsap && !reduce) {
    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);
    gsap.from(".hero h1 .wi", { yPercent: 105, duration: .9, ease: "power4.out", stagger: .12, delay: .1 });
    gsap.from(".hero .eyebrow, .hero .role, .hero .lead, .hero-actions .btn, .hero-meta li", { y: 18, opacity: 0, duration: .7, ease: "power2.out", stagger: .05, delay: .35 });
    gsap.from(".portrait", { scale: .94, opacity: 0, duration: 1, ease: "power3.out", delay: .2 });
    if (rot) {
      var wi = 0;
      setInterval(function () {
        if (document.hidden) return;
        wi = (wi + 1) % words.length;
        gsap.to(rot, { yPercent: -60, opacity: 0, duration: .3, ease: "power2.in", onComplete: function () {
          rot.textContent = words[wi];
          gsap.fromTo(rot, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .4, ease: "power2.out" });
        } });
      }, 2600);
    }
    // Hero parallax
    gsap.to(".portrait", { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------- Section reveals and transitions ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if (hasGsap && !reduce) {
    window.gsap.set(reveals, { opacity: 0, y: 26 });
    window.ScrollTrigger.batch(reveals, {
      start: "top 88%", once: true,
      onEnter: function (els) { window.gsap.to(els, { opacity: 1, y: 0, duration: .7, ease: "power2.out", stagger: .08, overwrite: true, onComplete: function () { els.forEach(function (el) { el.classList.add("in"); }); } }); }
    });
    document.querySelectorAll(".timeline").forEach(function (tl) {
      window.gsap.fromTo(tl, { "--tl": 0 }, { "--tl": 1, ease: "none", scrollTrigger: { trigger: tl, start: "top 75%", end: "bottom 60%", scrub: true } });
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); el.style.opacity = 1; });
  }

  /* ---------- Animated statistics (real values only) ---------- */
  var counters = document.querySelectorAll("[data-count]");
  if (hasGsap && !reduce) {
    counters.forEach(function (el) {
      var end = parseFloat(el.getAttribute("data-count")), dec = parseInt(el.getAttribute("data-decimals") || "0", 10), o = { v: 0 };
      el.textContent = (0).toFixed(dec);
      window.gsap.to(o, { v: end, duration: 1.6, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 92%", once: true },
        onUpdate: function () { el.textContent = o.v.toFixed(dec); }, onComplete: function () { el.textContent = end.toFixed(dec); } });
    });
  }

  /* ---------- Subtle 3D tilt on project screenshots (mouse only) ---------- */
  if (hasGsap && !reduce && finePointer) {
    document.querySelectorAll(".project-media").forEach(function (card) {
      var rx = window.gsap.quickTo(card, "rotationX", { duration: .5, ease: "power3" });
      var ry = window.gsap.quickTo(card, "rotationY", { duration: .5, ease: "power3" });
      window.gsap.set(card, { transformPerspective: 1100 });
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 5);
        rx(-((e.clientY - r.top) / r.height - .5) * 5);
      });
      card.addEventListener("pointerleave", function () { rx(0); ry(0); });
    });
  }

  /* ---------- Hero background: lightweight neural-network canvas ---------- */
  var canvas = document.querySelector(".hero-canvas");
  if (canvas && !reduce && canvas.getContext) {
    var ctx = canvas.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, nodes = [], mouse = { x: -999, y: -999 }, running = false, raf = 0;
    function resize() {
      var r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, Math.max(24, W * H / 18000)));
      nodes = [];
      for (var i = 0; i < n; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() * 1.6 + .8 });
    }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      var LINK = 130;
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > W) a.vx *= -1;
        if (a.y < 0 || a.y > H) a.vy *= -1;
        var dxm = a.x - mouse.x, dym = a.y - mouse.y, dm = Math.sqrt(dxm * dxm + dym * dym);
        if (dm < 140) { a.x += dxm / dm * .6; a.y += dym / dm * .6; }
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
          if (d < LINK * LINK) {
            ctx.strokeStyle = "rgba(45,212,191," + (0.22 * (1 - Math.sqrt(d) / LINK)).toFixed(3) + ")";
            ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = "rgba(94,234,212,.7)"; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }
    function stop() { running = false; cancelAnimationFrame(raf); }
    resize();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 200); });
    var hero = document.querySelector(".hero");
    hero.addEventListener("pointermove", function (e) { var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { en[0].isIntersecting && !document.hidden ? start() : stop(); }).observe(hero);
    else start();
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  }

  /* ---------- Accessible tabs inside project cards ---------- */
  document.querySelectorAll(".tabs").forEach(function (tabs, ti) {
    var buttons = Array.prototype.slice.call(tabs.querySelectorAll("[role='tab']"));
    var panels = Array.prototype.slice.call(tabs.querySelectorAll("[role='tabpanel']"));
    buttons.forEach(function (btn, i) {
      var pid = "t" + ti + "-p" + i, bid = "t" + ti + "-b" + i;
      btn.id = bid; btn.setAttribute("aria-controls", pid);
      panels[i].id = pid; panels[i].setAttribute("aria-labelledby", bid); panels[i].tabIndex = 0;
    });
    function select(i, focus) {
      buttons.forEach(function (b, j) { var on = i === j; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; panels[j].hidden = !on; });
      if (focus) buttons[i].focus();
      if (hasGsap && !reduce) window.gsap.fromTo(panels[i], { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .3, ease: "power2.out" });
      if (hasGsap) window.ScrollTrigger.refresh();
    }
    buttons.forEach(function (btn, i) {
      btn.addEventListener("click", function () { select(i, false); });
      btn.addEventListener("keydown", function (e) {
        var n = buttons.length, k = null;
        if (e.key === "ArrowRight") k = (i + 1) % n; else if (e.key === "ArrowLeft") k = (i - 1 + n) % n;
        else if (e.key === "Home") k = 0; else if (e.key === "End") k = n - 1;
        if (k !== null) { e.preventDefault(); select(k, true); }
      });
    });
    buttons.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === 0)); b.tabIndex = j === 0 ? 0 : -1; panels[j].hidden = j !== 0; });
  });

  /* ---------- Skills filter by project ---------- */
  var filter = document.querySelector(".skill-filter");
  var skillsGrid = document.querySelector("#skills .grid-3");
  if (filter && skillsGrid) {
    filter.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-proj]"); if (!b) return;
      filter.querySelectorAll("button").forEach(function (x) { var on = x === b; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
      var p = b.getAttribute("data-proj");
      skillsGrid.classList.toggle("skills-filtered", p !== "all");
      var hits = [];
      skillsGrid.querySelectorAll(".chips li").forEach(function (li) {
        var hit = p !== "all" && (" " + (li.getAttribute("data-p") || "") + " ").indexOf(" " + p + " ") > -1;
        li.classList.toggle("hit", hit); if (hit) hits.push(li);
      });
      if (hasGsap && !reduce && hits.length) window.gsap.fromTo(hits, { scale: .9 }, { scale: 1, duration: .35, ease: "back.out(2)", stagger: .02 });
    });
  }

  /* ---------- Lightbox for screenshots ---------- */
  var lb = document.querySelector(".lightbox");
  if (lb) {
    var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("p"), lbClose = lb.querySelector(".lightbox-close"), opener = null;
    function close() { lb.classList.remove("open"); document.body.style.overflow = ""; if (lenis) lenis.start(); if (opener) opener.focus(); }
    document.querySelectorAll(".shot").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var img = btn.querySelector("img");
        opener = btn;
        lbImg.src = btn.getAttribute("data-full") || img.currentSrc || img.src;
        lbImg.alt = img.alt; lbCap.textContent = img.alt;
        lb.classList.add("open"); document.body.style.overflow = "hidden"; if (lenis) lenis.stop();
        lbClose.focus();
        if (hasGsap && !reduce) window.gsap.fromTo(lbImg, { scale: .96, opacity: 0 }, { scale: 1, opacity: 1, duration: .3, ease: "power2.out" });
      });
    });
    lbClose.addEventListener("click", close);
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); lbClose.focus(); }
    });
  }

  window.portfolio = { lenis: lenis, reduce: reduce, hasGsap: hasGsap };
  var yr = document.getElementById("year");
  if (yr) yr.textContent = new Date().getFullYear();
})();

/* Macedev: tema, menu, animações de entrada, abas e formulário. Sem dependências. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- tema claro/escuro ---------- */
  var themeBtn = document.getElementById("theme");
  function labelTheme() {
    if (!themeBtn) return;
    var light = root.dataset.theme === "light";
    themeBtn.setAttribute("aria-label", light ? themeBtn.dataset.toDark : themeBtn.dataset.toLight);
  }
  labelTheme();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.dataset.theme === "light" ? "dark" : "light";
      root.dataset.theme = next;
      try { localStorage.setItem("macedev-theme", next); } catch (e) {}
      labelTheme();
      window.dispatchEvent(new Event("macedev:theme"));
    });
  }
  // acompanha o sistema enquanto a pessoa não escolheu manualmente
  try {
    var mq = matchMedia("(prefers-color-scheme: light)");
    var follow = function (e) {
      var saved = null;
      try { saved = localStorage.getItem("macedev-theme"); } catch (x) {}
      if (saved === "light" || saved === "dark") return;
      root.dataset.theme = e.matches ? "light" : "dark";
      labelTheme();
      window.dispatchEvent(new Event("macedev:theme"));
    };
    if (mq.addEventListener) mq.addEventListener("change", follow);
  } catch (e) {}

  /* ---------- menu mobile ---------- */
  var toggle = document.querySelector(".nav__toggle");
  var menu = document.getElementById("menu");
  function setMenu(open) {
    if (!toggle || !menu) return;
    menu.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? toggle.dataset.close : toggle.dataset.open);
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
    menu.querySelectorAll(".nav__links a, .nav__tools .btn").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    document.addEventListener("click", function (e) {
      if (menu.classList.contains("open") && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
    });
  }

  /* ---------- entrada ao rolar ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- seção ativa no menu ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav__links a"));
  var map = links.map(function (a) { return { a: a, el: document.getElementById(a.getAttribute("href").slice(1)) }; }).filter(function (x) { return x.el; });
  if ("IntersectionObserver" in window && map.length) {
    var current = null;
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) current = en.target;
      });
      map.forEach(function (x) { x.a.classList.toggle("on", x.el === current); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    map.forEach(function (x) { spy.observe(x.el); });
  }

  /* ---------- abas (cliente / quem é da área) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      var p = document.getElementById(t.getAttribute("aria-controls"));
      if (p) p.hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { selectTab(t); });
    t.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") n = tabs[0];
      else if (e.key === "End") n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ---------- vídeo da seção "Como trabalho" ---------- */
  (function () {
    var fig = document.getElementById("film"), vid = document.getElementById("film-video"), btn = document.getElementById("film-btn");
    if (!fig || !vid || !btn) return;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var userPaused = reduce, inView = false;
    btn.hidden = false;
    function label() {
      var playing = !vid.paused;
      btn.setAttribute("aria-label", playing ? fig.dataset.pause : fig.dataset.play);
      btn.firstChild.textContent = playing ? "||" : "\u25B6";
    }
    function play() { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
    function sync() { if (inView && !userPaused && !document.hidden) play(); else vid.pause(); }
    vid.addEventListener("play", label); vid.addEventListener("pause", label);
    btn.addEventListener("click", function () { userPaused = !vid.paused; if (userPaused) vid.pause(); else play(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) vid.preload = "auto"; sync(); }, { threshold: 0.35 }).observe(fig);
    }
    document.addEventListener("visibilitychange", sync);
    label();
  })();
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());

  /* ---------- formulário -> WhatsApp ---------- */
  var form = document.getElementById("form");
  var err = document.getElementById("form-err");
  var cfgEl = document.getElementById("cfg");
  var cfg = {};
  try { cfg = JSON.parse(cfgEl.textContent); } catch (e) {}
  if (form && cfg.whatsapp) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var nome = String(d.get("nome") || "").trim();
      var tipo = String(d.get("tipo") || "").trim();
      var msg = String(d.get("msg") || "").trim();
      if (!nome || !tipo) {
        err.hidden = false;
        (nome ? form.elements.tipo : form.elements.nome).focus();
        return;
      }
      err.hidden = true;
      var text = cfg.hello.replace("{name}", nome) + "\n" + cfg.need.replace("{type}", tipo) + (msg ? "\n\n" + msg : "");
      window.open("https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent(text), "_blank", "noopener");
    });
  }
})();

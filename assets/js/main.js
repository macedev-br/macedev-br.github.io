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

  /* ---------- entrada ao rolar v4 ---------- */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- texto dividido em palavras, sem quebrar leitores de tela ---------- */
  function splitWords(el, state) {
    if (el.getAttribute("aria-label") === null) {
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    }
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var parts = n.nodeValue.split(/(\s+)/), f = document.createDocumentFragment();
        parts.forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { f.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement("span");
          w.className = "w";
          w.setAttribute("aria-hidden", "true");
          var i = document.createElement("i");
          i.style.setProperty("--i", state.n++);
          i.textContent = part;
          w.appendChild(i);
          f.appendChild(w);
        });
        n.parentNode.replaceChild(f, n);
      } else if (n.nodeType === 1 && !n.classList.contains("w")) {
        splitWords(n, state);
      }
    });
  }
  var h1 = document.querySelector(".hero h1");
  if (h1 && !reduce) splitWords(h1, { n: 0 });

  var sp = document.querySelector(".statement p"), sw = [];
  if (sp && !reduce) {
    sp.setAttribute("aria-label", sp.textContent.replace(/\s+/g, " ").trim());
    var dark = root.dataset.theme === "dark";
    var toneOf = function (n) {
      var c = n;
      while (c && c !== sp) {
        if (c.tagName === "EM") return "em";
        if (c.tagName === "SPAN") return "span";
        c = c.parentNode;
      }
      return "ink";
    };
    var colorFor = function (tone) {
      if (dark) return tone === "em" ? "#7FE3A4" : tone === "span" ? "#93AB9D" : "#E6F2EA";
      return tone === "em" ? "#0E3B2B" : tone === "span" ? "#5E6A61" : "#15241B";
    };
    var walk = function (el) {
      [].slice.call(el.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var f = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { f.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span");
            w.className = "w2";
            w.setAttribute("aria-hidden", "true");
            w.dataset.tone = toneOf(n);
            w.textContent = part;
            w.style.setProperty("--c", colorFor(w.dataset.tone));
            sw.push(w);
            f.appendChild(w);
          });
          n.parentNode.replaceChild(f, n);
        } else if (n.nodeType === 1) {
          walk(n);
        }
      });
    };
    walk(sp);
    window.addEventListener("macedev:theme", function () {
      dark = root.dataset.theme === "dark";
      sw.forEach(function (w) { w.style.setProperty("--c", colorFor(w.dataset.tone)); });
    });
  }

  /* ---------- um único laço de rolagem: progresso, palco, faixa, frase, scrollspy e ganchos ---------- */
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var pbar = document.getElementById("prog"), nav = document.querySelector(".nav");
  var stage = document.getElementById("stage");
  var marq = [].slice.call(document.querySelectorAll(".marq__row"));
  var links = [].slice.call(document.querySelectorAll(".nav__links a"));
  var secs = links.map(function (a) {
    var id = (a.getAttribute("href") || "").split("#")[1];
    return id ? document.getElementById(id) : null;
  });
  var scrollHooks = [];
  window.macedevScroll = { add: function (fn) { scrollHooks.push(fn); } };
  var tick = 0;
  function onScroll() {
    tick = 0;
    var vh = window.innerHeight, sy = window.scrollY;
    if (pbar) pbar.style.setProperty("--pg", (sy / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4));
    if (nav) nav.classList.toggle("is-scrolled", sy > 10);
    if (stage) {
      var r = stage.getBoundingClientRect();
      stage.style.transform = "scale(" + (0.92 + 0.08 * clamp((vh - r.top) / (vh * 0.7), 0, 1)).toFixed(3) + ")";
      stage.style.setProperty("--sp", reduce ? 0 : clamp((vh - r.top) / (vh + r.height) - 0.5, -0.5, 0.5).toFixed(3));
    }
    if (!reduce) {
      marq.forEach(function (m) {
        var rr = m.getBoundingClientRect(), d = +m.dataset.dir;
        m.style.transform = "translate3d(" + ((rr.top - vh * 0.5) * d * 0.35 - (d < 0 ? 0 : 260)).toFixed(1) + "px,0,0)";
      });
      if (sw.length) {
        var q = sp.getBoundingClientRect();
        var p = clamp((vh * 0.82 - q.top) / (q.height + vh * 0.28), 0, 1) * 1.12;
        sw.forEach(function (w, i) { w.classList.toggle("on", (i + 1) / sw.length <= p); });
      }
    }
    var cur = null;
    secs.forEach(function (el, i) { if (el && el.getBoundingClientRect().top <= vh * 0.42) cur = i; });
    links.forEach(function (a, i) {
      if (i === cur) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    scrollHooks.forEach(function (fn) { fn(); });
  }
  window.addEventListener("scroll", function () { if (!tick) tick = requestAnimationFrame(onScroll); }, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- o Lumos olha para o ponteiro ---------- */
  var eyesOn = [].slice.call(document.querySelectorAll("svg[data-track]"));
  document.querySelectorAll(".mascot-hero,.mascot").forEach(function (e) { eyesOn.push(e); });
  if (!reduce && matchMedia("(hover:hover)").matches) {
    var pt = null, pr = 0;
    window.addEventListener("pointermove", function (e) {
      pt = e;
      if (!pr) pr = requestAnimationFrame(function () {
        pr = 0;
        eyesOn.forEach(function (m) {
          var b = m.getBoundingClientRect();
          if (b.bottom < 0 || b.top > window.innerHeight) return;
          var dx = pt.clientX - (b.left + b.width / 2), dy = pt.clientY - (b.top + b.height * 0.55), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260);
          m.style.setProperty("--px", (dx / d * k * 6).toFixed(2) + "px");
          m.style.setProperty("--py", (dy / d * k * 6).toFixed(2) + "px");
        });
      });
    }, { passive: true });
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

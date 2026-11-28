/* Crachá do hero: física de corda (verlet) + cartão em CSS 3D. Sem bibliotecas.
   Arraste para balançar, clique (ou Enter/Espaço) para virar. */
(function () {
  "use strict";
  var stage = document.getElementById("badge-stage");
  var card = document.getElementById("badge");
  var canvas = document.getElementById("strap");
  var hint = document.getElementById("badge-hint");
  if (!stage || !card || !canvas || !canvas.getContext) return;
  var inner = card.querySelector(".badge__inner");
  var g2 = canvas.getContext("2d");
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var HOLE = 16;            // distância do furo ao topo do cartão (px)
  var N = 7;                // segmentos da corda
  var W = 0, H = 0, dpr = 1, bw = 0, bh = 0, ax = 0, ay = -8, segLen = 0, D = 0;
  var nodes = [], hole, bot;
  var flipped = false, flipAngle = 0, flipVel = 0, sway = 0;
  var dragging = false, target = { x: 0, y: 0 }, grab = { x: 0, y: 0 }, down = null, moved = false;
  var running = false, raf = 0, lastT = 0, acc = 0, still = 0, visible = true, ready = false;
  var STRETCH = 0.25;       // maciez da fita: 1 = rígida, menor = cede mais quando puxada
  var MAX_STRETCH = 0.16;   // limite: a fita nunca passa de 16% além do comprimento normal
  var col = { green: "#2CE46B", deep: "#17A34A", bg: "#070A08" };

  function readColors() {
    var cs = getComputedStyle(root);
    col.green = cs.getPropertyValue("--green").trim() || col.green;
    col.deep = cs.getPropertyValue("--green-deep").trim() || col.deep;
    col.bg = cs.getPropertyValue("--bg").trim() || col.bg;
  }

  function node(x, y, w) { return { x: x, y: y, px: x, py: y, w: w }; }

  function setup() {
    var r = stage.getBoundingClientRect();
    W = Math.round(r.width); H = Math.round(r.height);
    bw = card.offsetWidth; bh = card.offsetHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ax = W / 2;
    var L = Math.max(54, Math.min(130, H * 0.2));
    segLen = L / N;
    D = bh - HOLE;
    nodes = [];
    for (var i = 0; i <= N; i++) nodes.push(node(ax, ay + segLen * i, i === 0 ? 0 : 1));
    hole = nodes[N];
    bot = node(ax, hole.y + D, 0.35);
    readColors();
  }

  function sat(a, b, len, soft) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
    var diff = (dist - len) / dist;
    if (soft && diff > 0) {               // só cede quando esticada; encolher continua firme
      var lim = len * (1 + MAX_STRETCH);
      diff = dist > lim ? (diff * soft + ((dist - lim) / dist) * (1 - soft)) : diff * soft;
    }
    var ws = a.w + b.w;
    if (!ws) return;
    var ka = a.w / ws, kb = b.w / ws;
    a.x += dx * diff * ka; a.y += dy * diff * ka;
    b.x -= dx * diff * kb; b.y -= dy * diff * kb;
  }

  function clampV(v) { return v > 18 ? 18 : v < -18 ? -18 : v; }

  function step() {
    var gravity = 0.62, damp = 0.994, i, n;
    for (i = 1; i <= N; i++) {
      n = nodes[i];
      var vx = clampV((n.x - n.px) * damp), vy = clampV((n.y - n.py) * damp);
      n.px = n.x; n.py = n.y; n.x += vx; n.y += vy + gravity;
    }
    var vbx = clampV((bot.x - bot.px) * damp), vby = clampV((bot.y - bot.py) * damp);
    bot.px = bot.x; bot.py = bot.y; bot.x += vbx; bot.y += vby + gravity;

    if (dragging) {
      var mx = hole.x + (bot.x - hole.x) * 0.5, my = hole.y + (bot.y - hole.y) * 0.5;
      var dx = target.x - mx, dy = target.y - my;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > 60) { dx = dx / len * 60; dy = dy / len * 60; }
      hole.x += dx * 0.34; hole.y += dy * 0.34; bot.x += dx * 0.34; bot.y += dy * 0.34;
    }
    for (var it = 0; it < 12; it++) {
      nodes[0].x = ax; nodes[0].y = ay;
      for (i = 0; i < N; i++) sat(nodes[i], nodes[i + 1], segLen, STRETCH);
      sat(hole, bot, D);
    }
    // limites do palco
    var half = bw / 2 + 6;
    if (hole.x < half) hole.x = half;
    if (hole.x > W - half) hole.x = W - half;
    if (bot.y > H - 4) bot.y = H - 4;
    if (bot.x < 6) bot.x = 6;
    if (bot.x > W - 6) bot.x = W - 6;

    // giro (mola) + leve virada pela velocidade lateral
    var tgt = flipped ? 180 : 0;
    flipVel += (tgt - flipAngle) * 0.13;
    flipVel *= 0.8;
    flipAngle += flipVel;
    var s = Math.max(-16, Math.min(16, (hole.x - hole.px) * 2.4));
    sway += (s - sway) * 0.12;
  }

  function energy() {
    var e = 0;
    for (var i = 1; i <= N; i++) e += Math.abs(nodes[i].x - nodes[i].px) + Math.abs(nodes[i].y - nodes[i].py);
    e += Math.abs(bot.x - bot.px) + Math.abs(bot.y - bot.py);
    return e;
  }

  /* --- desenho --- */
  function curve() {
    // pontos da corda + um ponto acima do palco, suavizados (Catmull-Rom)
    var P = [{ x: ax, y: ay - 60 }];
    for (var i = 0; i <= N; i++) P.push({ x: nodes[i].x, y: nodes[i].y });
    var out = [];
    for (var k = 0; k < P.length - 1; k++) {
      var p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)];
      for (var t = 0; t < 1; t += 0.125) {
        var t2 = t * t, t3 = t2 * t;
        out.push({
          x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
        });
      }
    }
    out.push({ x: P[P.length - 1].x, y: P[P.length - 1].y });
    return out;
  }

  function drawMark(x, y, ang) {
    g2.save();
    g2.translate(x, y); g2.rotate(ang);
    g2.scale(0.19, 0.19); g2.translate(-38, -32);
    g2.fillStyle = col.bg; g2.strokeStyle = col.bg; g2.lineWidth = 6; g2.lineJoin = "miter";
    g2.beginPath();
    var pts = [[0, 64], [0, 0], [13, 0], [29, 22], [45, 0], [58, 0], [58, 36], [46, 36], [46, 16], [29, 40], [12, 16], [12, 64]];
    g2.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g2.lineTo(pts[i][0], pts[i][1]);
    g2.closePath(); g2.fill();
    g2.beginPath(); g2.moveTo(50, 43); g2.lineTo(60, 51); g2.lineTo(50, 59); g2.stroke();
    g2.beginPath(); g2.moveTo(64, 61); g2.lineTo(76, 61); g2.stroke();
    g2.restore();
  }

  function drawStrap() {
    g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    g2.clearRect(0, 0, W, H);
    var poly = curve();
    g2.lineJoin = "round"; g2.lineCap = "butt";
    g2.beginPath();
    poly.forEach(function (p, i) { if (i) g2.lineTo(p.x, p.y); else g2.moveTo(p.x, p.y); });
    g2.strokeStyle = col.deep; g2.lineWidth = 24; g2.stroke();
    g2.strokeStyle = col.green; g2.lineWidth = 20; g2.stroke();
    // marca repetida ao longo da fita
    var acc2 = 0, next = 30;
    for (var i = 1; i < poly.length; i++) {
      var a = poly[i - 1], b = poly[i];
      var seg = Math.hypot(b.x - a.x, b.y - a.y);
      while (acc2 + seg >= next) {
        var t = (next - acc2) / seg;
        var x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        if (y > 6) drawMark(x, y, Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
        next += 58;
      }
      acc2 += seg;
    }
    // argola no furo do cartão
    g2.beginPath(); g2.arc(hole.x, hole.y, 8.5, 0, Math.PI * 2);
    g2.lineWidth = 3; g2.strokeStyle = "#5d8a72"; g2.stroke();
  }

  function applyTransform() {
    var deg = Math.atan2(-(bot.x - hole.x), bot.y - hole.y) * 180 / Math.PI;
    card.style.transform = "translate3d(" + (hole.x - bw / 2).toFixed(2) + "px," + (hole.y - HOLE).toFixed(2) + "px,0) perspective(1100px) rotateZ(" + deg.toFixed(2) + "deg)";
    inner.style.transform = "rotateY(" + (flipAngle + sway).toFixed(2) + "deg)";
  }

  function frame(t) {
    raf = 0;
    if (!running) return;
    if (!lastT) lastT = t;
    acc += Math.min(64, t - lastT); lastT = t;
    var steps = 0;
    try {
      while (acc >= 16.667 && steps < 4) { step(); acc -= 16.667; steps++; }
      applyTransform(); drawStrap();
    } catch (err) { running = false; lastT = 0; return; }
    var settled = !dragging && energy() < 0.04 && Math.abs((flipped ? 180 : 0) - flipAngle) < 0.2 && Math.abs(flipVel) < 0.05 && Math.abs(sway) < 0.2;
    still = settled ? still + 1 : 0;
    if (still > 90) { running = false; lastT = 0; return; }
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (!ready) return;               // antes do init não há corda para simular
    if (reduce) { applyStatic(); return; }
    still = 0;
    if (running || !visible) return;
    running = true; lastT = 0; acc = 0;
    raf = requestAnimationFrame(frame);
  }

  function applyStatic() {
    flipAngle = flipped ? 180 : 0; sway = 0;
    applyTransform(); drawStrap();
  }

  /* --- interação --- */
  function local(e) {
    var r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function flip() {
    flipped = !flipped;
    card.setAttribute("aria-pressed", String(flipped));
    var front = card.querySelector(".badge__front"), back = card.querySelector(".badge__back");
    if (front) front.setAttribute("aria-hidden", String(flipped));
    if (back) back.setAttribute("aria-hidden", String(!flipped));
    if (reduce) applyStatic(); else { flipVel += flipped ? 6 : -6; start(); }
  }
  function noHint() { if (hint) hint.classList.add("done"); var vh = document.getElementById("pano-hint"); }

  card.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = !reduce; moved = false;
    var p = local(e);
    var mx = hole.x + (bot.x - hole.x) * 0.5, my = hole.y + (bot.y - hole.y) * 0.5;
    grab = { x: mx - p.x, y: my - p.y };
    target = { x: p.x + grab.x, y: p.y + grab.y };
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
    try { card.setPointerCapture(e.pointerId); } catch (x) {}
    noHint(); start();
  });
  card.addEventListener("pointermove", function (e) {
    if (!down) return;
    var p = local(e);
    target = { x: p.x + grab.x, y: p.y + grab.y };
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) moved = true;
  });
  function end(e, cancelled) {
    if (!down) return;
    var quick = performance.now() - down.t < 600;
    var wasMoved = moved;
    dragging = false; down = null;
    try { card.releasePointerCapture(e.pointerId); } catch (x) {}
    if (!cancelled && !wasMoved && quick) flip();
    start();
  }
  card.addEventListener("pointerup", function (e) { end(e, false); });
  card.addEventListener("pointercancel", function (e) { end(e, true); });
  card.addEventListener("lostpointercapture", function () { dragging = false; });
  card.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); noHint(); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      if (reduce) return;
      var k = e.key === "ArrowLeft" ? -1 : 1;
      bot.px -= k * 3; start(); noHint();
    }
  });
  card.addEventListener("dragstart", function (e) { e.preventDefault(); });

  /* --- ciclo de vida --- */
  var inited = false;
  function init() {
    if (inited) return;
    inited = true;
    setup();
    ready = true;
    applyTransform(); drawStrap();
    card.classList.add("ready");
    if (!reduce) {
      setTimeout(function () { bot.x += 70; bot.px += 70; start(); }, 450);
    }
  }
  var rt = 0, lastW = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!ready) return;
      var w = stage.getBoundingClientRect().width;
      if (Math.abs(w - lastW) < 2 && Math.abs(bh - card.offsetHeight) < 2) return;
      lastW = w; setup(); applyTransform(); drawStrap(); start();
    }, 120);
  });
  window.addEventListener("macedev:theme", function () { if (!ready) return; readColors(); drawStrap(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) start(); else { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    }, { threshold: 0 }).observe(stage);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; } else start();
  });

  var begin = function () { if (inited) return; lastW = stage.getBoundingClientRect().width; init(); };
  // espera as fontes, mas no máximo 1,2 s (primeira visita, rede lenta ou fonte bloqueada)
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(begin, begin); setTimeout(begin, 1200); } else begin();
})();

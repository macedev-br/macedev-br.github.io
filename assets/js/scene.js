/* Macedev: cena 3D guiada pelo scroll. WebGL puro, sem dependências.
   Uma nuvem de pontos muda de forma a cada seção (grade, símbolo, globo 360, celular, cubos, escada, anéis, símbolo).
   Parte dos pontos também "conversa" com a página: contorna ou sublinha o elemento sob o mouse, circunda o tour, o painel
   Sobre e o formulário, foge do cursor e reage ao clique. O conteúdo continua todo em HTML: sem WebGL ou com
   "reduzir movimento" ligado, nada disso carrega. */
(function () {
  "use strict";
  var canvas = document.getElementById("scene");
  if (!canvas) return;
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  var gl = null;
  try { gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" }); } catch (e) {}
  if (!gl) return;

  /* ---------- aparelho: quantos pontos e que resolução ---------- */
  var weak = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  var small = Math.min(window.innerWidth, window.innerHeight) < 600;
  var N = weak || small ? 1200 : 2400;
  var dprCap = weak ? 1 : 1.75;
  var dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  var drawFrac = 1;
  var fine = !!(window.matchMedia && matchMedia("(pointer: fine)").matches);

  /* ---------- shaders ---------- */
  var VS = [
    "attribute vec4 aA; attribute vec4 aB; attribute vec2 aR;",
    "uniform float uMix, uTime, uYaw, uPitch, uScale, uAspect, uPx, uAlpha, uAlphaFr, uVel, uFr, uUl, uPulse, uMs;",
    "uniform vec2 uOff, uMouse;",
    "uniform vec4 uRect;",
    "uniform vec4 uBr[3]; uniform vec3 uBs[3]; uniform float uBf;",
    "varying float vA;",
    "float rate(float c){ if (c < 0.5) return 0.0; if (c < 1.5) return 0.35; if (c < 2.5) return 1.1; return -0.8; }",
    "vec3 spin(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }",
    "void main(){",
    // pesos e giro próprio de cada parte (anéis, globo) vêm codificados em w: w + 2 * código
    "  float ca = floor(aA.w * 0.5 + 0.0001), cb = floor(aB.w * 0.5 + 0.0001);",
    "  float wa = aA.w - 2.0 * ca, wb = aB.w - 2.0 * cb;",
    "  vec3 p = mix(spin(aA.xyz, uTime * rate(ca)), spin(aB.xyz, uTime * rate(cb)), uMix);",
    "  float w0 = mix(wa, wb, uMix);",
    "  float burst = uMix * (1.0 - uMix) * 4.0;",
    "  vec3 dir = vec3(sin(aR.x * 12.9), cos(aR.x * 7.3), sin(aR.x * 5.1));",
    "  p += dir * burst * 0.75 * aR.y;",
    "  float f = 0.9 + aR.y * 1.6;",
    "  p += 0.038 * vec3(sin(uTime * f + aR.x * 30.0), cos(uTime * f * 0.85 + aR.x * 20.0), sin(uTime * f * 0.7 + aR.x * 10.0));",
    "  float ang = sin(uTime * 0.9 + p.y * 2.4) * 0.07;",
    "  p.xz = vec2(cos(ang) * p.x - sin(ang) * p.z, sin(ang) * p.x + cos(ang) * p.z);",
    "  p += dir * uVel * 0.32 * (0.4 + aR.y);",
    "  float sweep = pow(max(0.0, sin(p.y * 2.6 - uTime * 1.7 + p.x * 0.8)), 7.0);",
    "  p *= uScale * (1.0 + 0.025 * sin(uTime * 1.3));",
    "  float cy = cos(uYaw), sy = sin(uYaw);",
    "  p = vec3(cy * p.x + sy * p.z, p.y, -sy * p.x + cy * p.z);",
    "  float cp = cos(uPitch), sp = sin(uPitch);",
    "  p = vec3(p.x, cp * p.y - sp * p.z, sp * p.y + cp * p.z);",
    "  p.xy += uOff;",
    // parte dos pontos migra para o contorno (ou o sublinhado) do elemento escolhido
    "  float sel = fract(sin(aR.x * 91.7) * 437.58);",
    "  float fw = clamp((uFr - sel) * 10.0, 0.0, 1.0);",
    "  float u = aR.x * 0.15915;",
    "  float hw = uRect.z, hh = uRect.w, per = 4.0 * (hw + hh), s = u * per;",
    "  vec2 fr;",
    "  if (s < 2.0 * hw) fr = vec2(-hw + s, hh);",
    "  else if (s < 2.0 * hw + 2.0 * hh) fr = vec2(hw, hh - (s - 2.0 * hw));",
    "  else if (s < 4.0 * hw + 2.0 * hh) fr = vec2(hw - (s - 2.0 * hw - 2.0 * hh), -hh);",
    "  else fr = vec2(-hw, -hh + (s - 4.0 * hw - 2.0 * hh));",
    "  vec2 ul = vec2(-hw + u * 2.0 * hw, -hh - 0.035);",
    "  vec2 fp = mix(fr, ul, uUl) + uRect.xy;",
    "  fp += 0.007 * vec2(sin(uTime * 3.0 + aR.x * 40.0), cos(uTime * 2.6 + aR.x * 33.0));",
    "  float head = fract(uTime * 0.16);",
    "  float comet = max(exp(-fract(head - u) * 10.0), exp(-fract(head + 0.5 - u) * 10.0));",
    "  p = mix(p, vec3(fp, 0.0), fw);",
    "  float wq = mix(w0, 0.55, fw);",
    // montagem: contorno que se desenha, linha de varredura e partículas de preenchimento sobre o elemento que está surgindo
    "  int bi = int(floor(fract(aR.x * 3.171) * 3.0));",
    "  vec4 br = uBr[bi]; vec3 bs = uBs[bi];",
    "  float rk = fract(aR.x * 11.3), bw = br.z, bh = br.w, bstr = 0.0;",
    "  vec2 bp = br.xy;",
    "  if (rk < 0.62) {",
    "    float s2 = u * 4.0 * (bw + bh); vec2 o;",
    "    if (s2 < 2.0 * bw) o = vec2(-bw + s2, bh);",
    "    else if (s2 < 2.0 * bw + 2.0 * bh) o = vec2(bw, bh - (s2 - 2.0 * bw));",
    "    else if (s2 < 4.0 * bw + 2.0 * bh) o = vec2(bw - (s2 - 2.0 * bw - 2.0 * bh), -bh);",
    "    else o = vec2(-bw, -bh + (s2 - 4.0 * bw - 2.0 * bh));",
    "    bp = br.xy + o; bstr = step(u, bs.x) * bs.z;",
    "  } else if (rk < 0.8) {",
    "    bp = vec2(br.x - bw + u * 2.0 * bw, br.y + bh - bs.y * 2.0 * bh);",
    "    bstr = step(0.001, bs.y) * step(bs.y, 0.999) * bs.z;",
    "  } else {",
    "    bp = vec2(br.x - bw + fract(aR.x * 5.7) * 2.0 * bw, br.y + bh - fract(aR.x * 9.1) * bs.y * 2.0 * bh);",
    "    bstr = step(0.001, bs.y) * (1.0 - bs.y * 0.65) * bs.z;",
    "  }",
    "  bstr *= step(fract(aR.x * 7.77), uBf) * step(0.0001, bw);",
    "  bp += 0.006 * vec2(sin(uTime * 3.1 + aR.x * 41.0), cos(uTime * 2.7 + aR.x * 29.0));",
    "  p = mix(p, vec3(bp, (aR.y - 0.5) * 0.08), bstr);",
    "  wq = mix(wq, 0.8, bstr);",
    "  vec2 dm = p.xy - uMouse; float dist = length(dm);",
    "  float fm = exp(-dist * dist / 0.022) * uMs * (1.0 - fw * 0.9) * (1.0 - bstr);",
    "  vec2 nd = dm / (dist + 0.001);",
    "  p.xy += nd * fm * (0.16 + aR.y * 0.34) + vec2(-nd.y, nd.x) * fm * 0.14;",
    "  p.z += fm * (aR.y - 0.5) * 0.7;",
    "  float rr = (1.0 - uPulse) * 1.7, wv = exp(-pow((dist - rr) * 3.2, 2.0)) * uPulse;",
    "  p.xy += nd * wv * 0.5; p.z += wv * (aR.y - 0.5) * 0.5;",
    "  float w = 3.2 - p.z;",
    "  gl_Position = vec4(p.x * 2.5 / uAspect, p.y * 2.5, 0.0, w);",
    "  gl_PointSize = max(1.0, uPx * (0.85 + aR.y * 0.7 + wq * 0.9 + sweep * 1.1 * (1.0 - fw) + comet * fw * 2.4 + bstr * (0.5 + step(0.62, rk) * step(rk, 0.8) * 1.2)) * (3.2 / w));",
    "  float depth = clamp(0.5 + (p.z + 1.0) * 0.28, 0.25, 1.0);",
    "  float al = mix(mix(uAlpha, uAlphaFr, fw), uAlphaFr, bstr);",
    "  vA = al * depth * (0.5 + 0.5 * wq + sweep * 0.5 * (1.0 - fw) + comet * fw * 0.9 + bstr * 0.4) * (0.78 + 0.22 * sin(uTime * 2.3 + aR.x * 20.0)) * (1.0 - burst * 0.35);",
    "}"
  ].join("\n");
  var FS = [
    "precision mediump float;",
    "uniform vec3 uCol; varying float vA;",
    "void main(){",
    "  vec2 d = gl_PointCoord - 0.5;",
    "  float r = dot(d, d) * 4.0;",
    "  float a = pow(clamp(1.0 - r, 0.0, 1.0), 1.4) * vA;",
    "  gl_FragColor = vec4(uCol * a, a);",
    "}"
  ].join("\n");

  function sh(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  var prog = null, loc = {}, bufs = [], rbuf = null, T = null;
  var UNIFORMS = ["uMix", "uTime", "uYaw", "uPitch", "uScale", "uAspect", "uPx", "uAlpha", "uAlphaFr", "uVel", "uFr", "uUl", "uPulse", "uMs", "uOff", "uMouse", "uRect", "uCol", "uBr", "uBs", "uBf"];
  function setupGL() {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    loc = { aA: gl.getAttribLocation(prog, "aA"), aB: gl.getAttribLocation(prog, "aB"), aR: gl.getAttribLocation(prog, "aR") };
    UNIFORMS.forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    bufs = T.map(function (d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; });
    rbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.bufferData(gl.ARRAY_BUFFER, rr, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc.aA); gl.enableVertexAttribArray(loc.aB); gl.enableVertexAttribArray(loc.aR);
    gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.vertexAttribPointer(loc.aR, 2, gl.FLOAT, false, 0, 0);
    bound = -1; boundNext = -1;
  }

  /* ---------- formas (cada uma devolve N pontos: x, y, z, peso + 2 * código de giro) ---------- */
  var seed = 20260;
  function rnd() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function Shape() { this.p = []; }
  Shape.prototype.add = function (x, y, z, w) { this.p.push(x, y, z, w); };
  // pontos ao longo de segmentos 3D [x1,y1,z1,x2,y2,z2]; w pode levar o código de giro (w + 2 * c)
  Shape.prototype.segs = function (list, n, w, jit) {
    var cum = [], tot = 0, i;
    for (i = 0; i < list.length; i++) { var s = list[i]; tot += Math.hypot(s[3] - s[0], s[4] - s[1], s[5] - s[2]) + 1e-6; cum.push(tot); }
    jit = jit || 0;
    for (i = 0; i < n; i++) {
      var r = rnd() * tot, lo = 0, hi = cum.length - 1;
      while (lo < hi) { var m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
      var sg = list[lo], t = rnd();
      this.add(sg[0] + (sg[3] - sg[0]) * t + (rnd() - 0.5) * jit, sg[1] + (sg[4] - sg[1]) * t + (rnd() - 0.5) * jit, sg[2] + (sg[5] - sg[2]) * t + (rnd() - 0.5) * jit, w);
    }
  };
  Shape.prototype.finish = function () {
    var a = this.p, cnt = a.length / 4, out = new Float32Array(N * 4), i, j;
    var idx = [];
    for (i = 0; i < N; i++) idx.push(i % cnt);
    for (i = N - 1; i > 0; i--) { j = (rnd() * (i + 1)) | 0; var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
    for (i = 0; i < N; i++) { var s = idx[i] * 4; out[i * 4] = a[s]; out[i * 4 + 1] = a[s + 1]; out[i * 4 + 2] = a[s + 2]; out[i * 4 + 3] = a[s + 3]; }
    return out;
  };
  function polySegs(poly, z, closed) {
    var o = [], n = poly.length;
    for (var i = 0; i < (closed ? n : n - 1); i++) { var a = poly[i], b = poly[(i + 1) % n]; o.push([a[0], a[1], z, b[0], b[1], z]); }
    return o;
  }
  function inPoly(x, y, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  function boxSegs(cx, cy, cz, hx, hy, hz) {
    var c = [], o = [], i, k;
    for (i = 0; i < 8; i++) c.push([cx + (i & 1 ? hx : -hx), cy + (i & 2 ? hy : -hy), cz + (i & 4 ? hz : -hz)]);
    for (i = 0; i < 8; i++) for (k = 0; k < 3; k++) { var j = i ^ (1 << k); if (j > i) o.push([c[i][0], c[i][1], c[i][2], c[j][0], c[j][1], c[j][2]]); }
    return o;
  }
  function circleSegs(r, tiltX, tiltZ, steps) {
    var o = [], prev = null;
    for (var i = 0; i <= steps; i++) {
      var a = i / steps * Math.PI * 2, x = Math.cos(a) * r, y = 0, z = Math.sin(a) * r;
      var y1 = y * Math.cos(tiltX) - z * Math.sin(tiltX), z1 = y * Math.sin(tiltX) + z * Math.cos(tiltX);
      var x2 = x * Math.cos(tiltZ) - y1 * Math.sin(tiltZ), y2 = x * Math.sin(tiltZ) + y1 * Math.cos(tiltZ);
      var pt = [x2, y2, z1];
      if (prev) o.push([prev[0], prev[1], prev[2], pt[0], pt[1], pt[2]]);
      prev = pt;
    }
    return o;
  }
  function roundRect(hx, hy, r, st) {
    var pts = [], cs = [[hx - r, hy - r, 0], [-hx + r, hy - r, 1], [-hx + r, -hy + r, 2], [hx - r, -hy + r, 3]];
    cs.forEach(function (c) { for (var i = 0; i <= st; i++) { var a = (c[2] + i / st) * Math.PI / 2; pts.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } });
    return pts;
  }

  // 1. topo: grade pontilhada ondulando (a mesma grade do fundo da marca)
  function gridShape() {
    var s = new Shape(), W0 = Math.round(Math.sqrt(N * 1.9)), H0 = Math.ceil(N / W0);
    for (var i = 0; i < N; i++) {
      var cx = i % W0, cz = (i / W0) | 0, x = (cx / (W0 - 1) - 0.5) * 5.4, z = (cz / (H0 - 1) - 0.5) * 3.8;
      s.add(x, 0.1 * Math.sin(x * 1.7) * Math.cos(z * 2.1), z, 0.3 + 0.7 * Math.max(0, Math.sin(x * 2.3 + z * 1.4)) * 0.5);
    }
    return s.finish();
  }
  // 2 e 8. símbolo M>_ extrudado
  function symbolShape() {
    var s = new Shape(), D = 0.14;
    var M = [[0, 64], [0, 0], [13, 0], [29, 22], [45, 0], [58, 0], [58, 36], [46, 36], [46, 16], [29, 40], [12, 16], [12, 64]]
      .map(function (p) { return [(p[0] - 38) / 34, -(p[1] - 32) / 34]; });
    var front = polySegs(M, D, true), back = polySegs(M, -D, true), vert = M.map(function (p) { return [p[0], p[1], -D, p[0], p[1], D]; });
    s.segs(front, N * 0.2, 0.9, 0.012); s.segs(back, N * 0.13, 0.5, 0.012); s.segs(vert, N * 0.05, 0.6, 0.01);
    var k = 0, tries = 0;
    while (k < N * 0.28 && tries++ < N * 40) {
      var x = -1.2 + rnd() * 1.8, y = -1 + rnd() * 2;
      if (inPoly(x, y, M)) { s.add(x, y, (rnd() * 2 - 1) * D, 0.1); k++; }
    }
    var tx = function (x, y) { return [(x - 38) / 34, -(y - 32) / 34]; };
    var a = tx(50, 43), b = tx(60, 51), c = tx(50, 59), u1 = tx(64, 61), u2 = tx(76, 61);
    var chev = [[a[0], a[1], D, b[0], b[1], D], [b[0], b[1], D, c[0], c[1], D], [a[0], a[1], -D, b[0], b[1], -D], [b[0], b[1], -D, c[0], c[1], -D]];
    s.segs(chev, N * 0.1, 1, 0.07);
    s.segs([[u1[0], u1[1], D, u2[0], u2[1], D], [u1[0], u1[1], -D, u2[0], u2[1], -D]], N * 0.07, 1, 0.06);
    return s.finish();
  }
  // 3. globo 360: gira devagar; o anel externo gira ao contrário, mais rápido
  function globeShape() {
    var s = new Shape(), R = 0.85, lines = [], i, j;
    for (i = 0; i < 6; i++) {
      var pts = [];
      for (j = 0; j <= 48; j++) { var a = j / 48 * Math.PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R, ya = i / 6 * Math.PI; pts.push([x * Math.cos(ya), y, x * Math.sin(ya)]); }
      for (j = 0; j < 48; j++) lines.push([pts[j][0], pts[j][1], pts[j][2], pts[j + 1][0], pts[j + 1][1], pts[j + 1][2]]);
    }
    for (i = -2; i <= 2; i++) {
      var lat = i * 0.5, r = Math.cos(lat) * R, y2 = Math.sin(lat) * R, prev = null;
      for (j = 0; j <= 48; j++) { var b = j / 48 * Math.PI * 2, p = [Math.cos(b) * r, y2, Math.sin(b) * r]; if (prev) lines.push([prev[0], prev[1], prev[2], p[0], p[1], p[2]]); prev = p; }
    }
    s.segs(lines, N * 0.62, 0.35 + 2, 0.006);                       // código 1: giro lento
    s.segs(circleSegs(1.15, 0.38, 0.2, 80), N * 0.16, 0.7 + 6, 0.008); // código 3: gira ao contrário
    for (i = 0; i < 7; i++) {
      var la = (rnd() - 0.5) * 2.2, lo = rnd() * Math.PI * 2, cx = Math.cos(la) * Math.cos(lo) * R, cy = Math.sin(la) * R, cz = Math.cos(la) * Math.sin(lo) * R;
      for (j = 0; j < N * 0.22 / 7; j++) s.add(cx + (rnd() - 0.5) * 0.07, cy + (rnd() - 0.5) * 0.07, cz + (rnd() - 0.5) * 0.07, 1 + 2);
    }
    return s.finish();
  }
  // 4. celular com a tela de um app e uma órbita girando em volta
  function phoneShape() {
    var s = new Shape(), hx = 0.4, hy = 0.78, Z = 0.05;
    var body = roundRect(hx, hy, 0.1, 6), scr = roundRect(hx - 0.045, hy - 0.08, 0.06, 5);
    s.segs(polySegs(body, Z, true), N * 0.12, 0.8, 0.006);
    s.segs(polySegs(body, -Z, true), N * 0.07, 0.35, 0.006);
    s.segs(body.map(function (p) { return [p[0], p[1], -Z, p[0], p[1], Z]; }), N * 0.04, 0.4, 0.006);
    s.segs(polySegs(scr, Z + 0.004, true), N * 0.07, 0.6, 0.004);
    var ui = [];
    function rect(x1, y1, x2, y2) { ui = ui.concat(polySegs([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], Z + 0.006, true)); }
    rect(-0.32, 0.6, 0.32, 0.5);
    rect(-0.32, 0.4, 0.32, 0.02);
    rect(-0.32, -0.08, -0.02, -0.4);
    rect(0.02, -0.08, 0.32, -0.4);
    rect(-0.32, -0.48, 0.32, -0.56);
    s.segs(ui, N * 0.27, 1, 0.004);
    s.segs([[-0.12, hy - 0.05, Z + 0.006, 0.12, hy - 0.05, Z + 0.006]], N * 0.015, 0.9, 0.012);
    s.segs(circleSegs(1.0, 1.25, 0.3, 90), N * 0.05, 0.7 + 4, 0.008);   // código 2: órbita rápida
    for (var i = 0; i < N * 0.325; i++) s.add((rnd() * 2 - 1) * (hx - 0.06), (rnd() * 2 - 1) * (hy - 0.1), Z + 0.003, 0.05);
    return s.finish();
  }
  // 5. quatro blocos (princípios)
  function cubesShape() {
    var s = new Shape(), lines = [], i;
    var C = [[-0.42, 0.42, -0.12], [0.42, 0.42, 0.14], [-0.42, -0.42, 0.14], [0.42, -0.42, -0.12]];
    C.forEach(function (c) { lines = lines.concat(boxSegs(c[0], c[1], c[2], 0.27, 0.27, 0.27)); });
    s.segs(lines, N * 0.82, 0.5, 0.006);
    C.forEach(function (c) { for (var q = 0; q < 8; q++) for (i = 0; i < N * 0.18 / 32; i++) s.add(c[0] + (q & 1 ? 0.27 : -0.27) + (rnd() - 0.5) * 0.04, c[1] + (q & 2 ? 0.27 : -0.27) + (rnd() - 0.5) * 0.04, c[2] + (q & 4 ? 0.27 : -0.27) + (rnd() - 0.5) * 0.04, 1); });
    return s.finish();
  }
  // 6. escada de 4 degraus (como funciona)
  function stairsShape() {
    var s = new Shape(), lines = [], path = [], k;
    for (k = 0; k < 4; k++) {
      var cx = -0.78 + k * 0.52, cy = -0.62 + k * 0.42;
      lines = lines.concat(boxSegs(cx, cy, 0, 0.3, 0.05, 0.3));
      if (k) path.push([cx - 0.52, cy - 0.42 + 0.1, 0, cx, cy + 0.1, 0]);
    }
    s.segs(lines, N * 0.6, 0.55, 0.006);
    s.segs(path, N * 0.14, 0.7, 0.012);
    for (k = 0; k < 4; k++) for (var i = 0; i < N * 0.26 / 4; i++) s.add(-0.78 + k * 0.52 + (rnd() * 2 - 1) * 0.3, -0.62 + k * 0.42 + 0.05, (rnd() * 2 - 1) * 0.3, k === 3 ? 0.9 : 0.12);
    return s.finish();
  }
  // 7. três anéis em órbita, cada um girando no seu ritmo, com luas presas a eles
  function ringsShape() {
    var s = new Shape(), i, j, defs = [[0.55, 0.0, 0.2, 90, 0.2, 1], [0.82, 0.9, -0.4, 90, 0.22, 2], [1.1, 1.3, 0.5, 100, 0.22, 3]];
    defs.forEach(function (d) {
      var lst = circleSegs(d[0], d[1], d[2], d[3]);
      s.segs(lst, N * d[4], 0.5 + 2 * d[5], 0.008);
      for (j = 0; j < 3; j++) { var sg = lst[(rnd() * lst.length) | 0]; for (i = 0; i < N * 0.03 / 3; i++) s.add(sg[0] + (rnd() - 0.5) * 0.06, sg[1] + (rnd() - 0.5) * 0.06, sg[2] + (rnd() - 0.5) * 0.06, 1 + 2 * d[5]); }
    });
    for (i = 0; i < N * 0.26; i++) {
      var u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 0.2 * Math.cbrt(rnd()), q = Math.sqrt(1 - u * u);
      s.add(r * q * Math.cos(a), r * u, r * q * Math.sin(a), 0.9);
    }
    return s.finish();
  }

  /* ---------- dados dos buffers (enviados à GPU em setupGL) ---------- */
  T = [gridShape(), symbolShape(), globeShape(), phoneShape(), cubesShape(), stairsShape(), ringsShape()];
  var STAGE = [0, 1, 2, 3, 4, 5, 6, 1];   // seção -> forma (o símbolo volta no contato)
  var rr = new Float32Array(N * 2);
  for (var i0 = 0; i0 < N; i0++) { rr[i0 * 2] = rnd() * 6.28318; rr[i0 * 2 + 1] = rnd(); }
  var bound = -1, boundNext = -1;
  try { setupGL(); } catch (e) { return; }

  /* ---------- poses por seção ---------- */
  // x em fração da meia-largura; y e s em unidades da cena; sp em rad por 1000 px; a = alfa
  var POSE = [
    { x: 0.0,  y: -0.2,  s: 1.35, p: 1.0,  h: 0.0,   sp: 0.0, a: 0.85 },  // topo
    { x: 0.5,  y: 0.26,  s: 0.56, p: 0.1,  h: -0.45, sp: 0.7, a: 0.95 },  // serviços
    { x: 0.5,  y: 0.22,  s: 0.6,  p: 0.28, h: 0.0,   sp: 1.2, a: 0.9 },   // tour (o visor é contornado)
    { x: 0.5,  y: 0.24,  s: 0.68, p: 0.05, h: 0.5,   sp: 0.3, a: 0.95 },  // trabalhos
    { x: 0.5,  y: 0.24,  s: 0.62, p: 0.35, h: 0.6,   sp: 0.6, a: 0.9 },   // princípios
    { x: 0.56, y: 0.3,   s: 0.5,  p: 0.22, h: -0.45, sp: 0.35, a: 0.8 },  // como
    { x: 0.5,  y: 0.22,  s: 0.6,  p: 0.3,  h: 0.0,   sp: 0.9, a: 0.9 },   // sobre (o painel é contornado)
    { x: 0.5,  y: 0.2,   s: 0.6,  p: 0.04, h: 0.0,   sp: 0.0, a: 1.0 }    // contato (o formulário é contornado)
  ];
  // seções em que a maior parte dos pontos migra para o contorno de um elemento da página
  var FR = [null, null, { sel: "#viewer", f: 0.82 }, null, null, null, { sel: ".about__side", f: 0.82 }, { sel: "#form", f: 0.75 }];
  var HOVER_SEL = ".card,.btn,.panel,.viewer,.form,.stat,.film,.trail li,.chips li,.link,.hero h1,.sec__head h2,.class-photos figure,.about__side";
  var UL_SEL = ".btn,.link,.hero h1,.sec__head h2,.chips li";
  var IDS = ["topo", "servicos", "tour", "trabalhos", "principios", "como", "sobre", "contato"];

  /* ---------- cor, tamanho, âncoras ---------- */
  var col = [0.17, 0.89, 0.42];
  function readColor() {
    try {
      var v = getComputedStyle(root).getPropertyValue("--green").trim();
      if (/^#([0-9a-f]{6})$/i.test(v)) col = [parseInt(v.substr(1, 2), 16) / 255, parseInt(v.substr(3, 2), 16) / 255, parseInt(v.substr(5, 2), 16) / 255];
    } catch (e) {}
  }
  readColor();
  window.addEventListener("macedev:theme", readColor);

  var W = 0, H = 0, aspect = 1, narrow = false, bmpW = 0, bmpH = 0;
  function measure() {
    var w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    W = w; H = h; aspect = w / h; narrow = aspect < 0.95 || w < 760;
  }
  function resize(force) {
    measure();
    // só realoca a imagem do canvas em mudança grande; pequenas (barra do navegador) só atualizam as contas
    if (!force && W === bmpW && Math.abs(H - bmpH) < 120) return;
    bmpW = W; bmpH = H;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    anchors();
  }
  var anc = [], frEl = [];
  function anchors() {
    anc = [];
    for (var i = 0; i < IDS.length; i++) {
      var el = document.getElementById(IDS[i]);
      if (!el) { anc.push(i ? anc[i - 1] + 1 : 0); continue; }
      var r = el.getBoundingClientRect(), top = r.top + window.pageYOffset, a = top + Math.min(r.height / 2, 380);
      if (i && a <= anc[i - 1]) a = anc[i - 1] + 1;
      anc.push(a);
    }
    frEl = FR.map(function (d) { return d ? document.querySelector(d.sel) : null; });
  }
  window.addEventListener("resize", function () { resize(false); anchors(); }, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", function () { resize(false); }, { passive: true });
  window.addEventListener("load", function () { anchors(); });
  if (window.ResizeObserver) { try { new ResizeObserver(function () { anchors(); }).observe(document.body); } catch (e) {} }

  /* ---------- mouse e toque ---------- */
  var mx = 0, my = 0, tx = 0, ty = 0;           // paralaxe suave
  var px = -9999, py = -9999, hasPtr = false;   // posição real
  var mwx = 0, mwy = 0, msm = 0, pulse = 0;
  var hoverEl = null, hoverUl = 0, hoverAt = 0;
  window.addEventListener("pointermove", function (e) {
    px = e.clientX; py = e.clientY; hasPtr = e.pointerType !== "touch";
    tx = px / (W || window.innerWidth) - 0.5; ty = py / (H || window.innerHeight) - 0.5;
  }, { passive: true });
  // a onda do clique é só do mouse: no celular a pessoa rola tocando na tela e o efeito atrapalharia
  window.addEventListener("pointerdown", function (e) { if (e.pointerType === "touch" || e.pointerType === "pen") return; px = e.clientX; py = e.clientY; pulse = 1; }, { passive: true });
  document.addEventListener("mouseleave", function () { hasPtr = false; hoverEl = null; });

  /* ---------- laço de desenho ---------- */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function elWorld(el, pad) {
    var r = el.getBoundingClientRect();
    var l = Math.max(r.left - pad, 10), t = Math.max(r.top - pad, 70), rt = Math.min(r.right + pad, W - 10), b = Math.min(r.bottom + pad, H - 10);
    if (rt - l < 24 || b - t < 16) return null;
    return [((l + rt) / 2 / W * 2 - 1) * aspect * 1.28, (1 - (t + b) / 2 / H * 2) * 1.28, (rt - l) / W * aspect * 1.28, (b - t) / H * 1.28];
  }
  /* ---------- montagem: ao descer, títulos, cartões e imagens surgem sendo "construídos" pelos pontos ---------- */
  var SB_SEL = ".sec h2,.card,.case,.class-photos figure,.film";
  var pend = [], queue = [], act = [], slots = [null, null, null], nextStart = 0, sbIO = null, sweepAt = 0;
  var BR = new Float32Array(12), BS = new Float32Array(9);
  function rawWorld(el) {
    var r = el.getBoundingClientRect();
    return [((r.left + r.right) / 2 / W * 2 - 1) * aspect * 1.28, (1 - (r.top + r.bottom) / 2 / H * 2) * 1.28, r.width / W * aspect * 1.28, r.height / H * 1.28];
  }
  function reveal(el) {
    el.classList.remove("sb"); el.style.removeProperty("--p");
    var i = pend.indexOf(el); if (i >= 0) pend.splice(i, 1);
    i = queue.indexOf(el); if (i >= 0) queue.splice(i, 1);
    if (sbIO) sbIO.unobserve(el);
  }
  function finishAll() {
    act.forEach(function (b) { slots[b.slot] = null; });
    act = []; queue = [];
    pend.slice().forEach(reveal);
  }
  function initBuild() {
    if (!("IntersectionObserver" in window)) return;
    var vh = window.innerHeight;
    var els = Array.prototype.slice.call(document.querySelectorAll(SB_SEL)).filter(function (el) {
      return !(el.parentElement && el.parentElement.closest(SB_SEL)) && !el.closest(".hero") && !el.closest(".nav");
    });
    els.forEach(function (el) {
      // só o que está abaixo da primeira tela: o que já aparece ao abrir fica como está
      if (el.getBoundingClientRect().top > vh * 0.92) { el.classList.add("sb"); pend.push(el); }
    });
    if (!pend.length) return;
    sbIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || pend.indexOf(en.target) < 0 || queue.indexOf(en.target) >= 0) return;
        sbIO.unobserve(en.target);
        queue.push(en.target);
      });
      queue.sort(function (a, b) { var A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return (A.top - B.top) || (A.left - B.left); });
    }, { rootMargin: "0px 0px -24% 0px", threshold: 0 });
    pend.forEach(function (el) { sbIO.observe(el); });
  }
  function startBuild(el, now) {
    var slot = slots.indexOf(null);
    if (slot < 0) return false;
    var h = el.getBoundingClientRect().height, fast = queue.length > 3 || vel > 0.55;
    if (vel > 0.8) { reveal(el); return true; }   // rolagem muito rápida: aparece sem animação
    el.classList.add("in");                          // o fade antigo (.reveal) também libera o elemento
    var b = { el: el, slot: slot, t0: now, dur: Math.min(1.5, 0.75 + h / 1500) * (fast ? 0.65 : 1) * 1000 };
    slots[slot] = b; act.push(b);
    return true;
  }
  function updateBuilds(now) {
    var i, b;
    while (queue.length && now >= nextStart && slots.indexOf(null) >= 0) {
      var el = queue.shift();
      if (startBuild(el, now)) nextStart = now + 120;
    }
    BR.fill(0); BS.fill(0);
    for (i = act.length - 1; i >= 0; i--) {
      b = act[i];
      var T = (now - b.t0) / b.dur;
      if (T >= 1 || now - b.t0 > 4000) { slots[b.slot] = null; act.splice(i, 1); reveal(b.el); continue; }
      var d = sstep(0, 0.32, T), sc = sstep(0.2, 0.86, T), str = T < 0.9 ? 1 : (1 - (T - 0.9) / 0.1);
      b.el.style.setProperty("--p", sc.toFixed(3));
      var r = rawWorld(b.el);
      BR[b.slot * 4] = r[0]; BR[b.slot * 4 + 1] = r[1]; BR[b.slot * 4 + 2] = r[2]; BR[b.slot * 4 + 3] = r[3];
      BS[b.slot * 3] = d; BS[b.slot * 3 + 1] = sc; BS[b.slot * 3 + 2] = str;
    }
    // elementos que ficaram para trás (pulo por link do menu, rolagem rápida): aparecem na hora
    if (now - sweepAt > 350 && pend.length) {
      sweepAt = now;
      var vh = H;
      pend.slice().forEach(function (el) {
        var rc = el.getBoundingClientRect();
        if (rc.bottom < -10 && !slots.some(function (x) { return x && x.el === el; })) reveal(el);
        else if (rc.top < vh * 0.5 && queue.indexOf(el) < 0 && !slots.some(function (x) { return x && x.el === el; })) { if (sbIO) sbIO.unobserve(el); queue.push(el); }
      });
    }
    return act.length > 0;
  }

  var cur = [0, 0, 0.5, 0.5], curF = 0, curUl = 0;
  var vel = 0, lastY = window.pageYOffset, sY = window.pageYOffset, last = performance.now(), t0 = last;
  var running = false, frames = 0, acc = 0, adapted = 0;

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var cyY = window.pageYOffset;
    vel += (Math.min(1, Math.abs(cyY - lastY) / Math.max(dt, 0.008) / 2600) - vel) * (1 - Math.exp(-dt * 5)); lastY = cyY;
    sY += (cyY - sY) * (1 - Math.exp(-dt * 9));
    mx += (tx - mx) * (1 - Math.exp(-dt * 4)); my += (ty - my) * (1 - Math.exp(-dt * 4));

    var y = sY + H * 0.45, k = 0, i;
    for (i = 0; i < anc.length; i++) if (y >= anc[i]) k = i;
    var k2 = Math.min(k + 1, anc.length - 1);
    var t = k2 === k ? 0 : sstep(0.2, 0.8, (y - anc[k]) / (anc[k2] - anc[k]));
    var A = POSE[k], B = POSE[k2];
    var ap = lerp(anc[k], anc[k2], k2 === k ? 0 : (y - anc[k]) / (anc[k2] - anc[k]));

    var sa = STAGE[k], sb = STAGE[k2];
    if (sa !== bound || sb !== boundNext) {
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs[sa]); gl.vertexAttribPointer(loc.aA, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufs[sb]); gl.vertexAttribPointer(loc.aB, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.vertexAttribPointer(loc.aR, 2, gl.FLOAT, false, 0, 0);
      bound = sa; boundNext = sb;
    }
    var mixv = sa === sb ? 0 : t;

    var halfW = 1.28 * aspect;
    var x = lerp(A.x, B.x, t), yy = lerp(A.y, B.y, t), s = lerp(A.s, B.s, t), al = lerp(A.a, B.a, t);
    var pitch = lerp(A.p, B.p, t), yaw = lerp(A.h, B.h, t) + lerp(A.sp, B.sp, t) * (y - ap) / 1000;
    if (narrow) { x = 0; yy = yy * 0.5 + 0.12; s *= 0.78; al *= 0.24; }
    yaw += mx * 0.35; pitch += my * 0.14;

    /* --- elemento da página que os pontos contornam: o da seção ou o que está sob o mouse --- */
    var useHover = fine && hasPtr, useFocus = !fine;   // no toque, o elemento na linha de leitura faz o papel do mouse
    if ((useHover || useFocus) && now - hoverAt > (useFocus ? 140 : 90)) {
      hoverAt = now;
      var e = document.elementFromPoint(useFocus ? W / 2 : px, useFocus ? H * 0.58 : py), h = e && e.closest ? e.closest(HOVER_SEL) : null;
      if (h && h.closest(".nav")) h = null;
      hoverEl = h; hoverUl = h && h.matches(UL_SEL) ? 1 : 0;
    }
    var fa = FR[k] ? FR[k].f : 0, fb = FR[k2] ? FR[k2].f : 0;
    var ra = fa && frEl[k] ? elWorld(frEl[k], 8) : null, rb = fb && frEl[k2] ? elWorld(frEl[k2], 8) : null;
    if (!ra) fa = 0; if (!rb) fb = 0;
    var tf = lerp(fa, fb, t), tgt = null, tul = 0;
    if (ra && rb) tgt = [lerp(ra[0], rb[0], t), lerp(ra[1], rb[1], t), lerp(ra[2], rb[2], t), lerp(ra[3], rb[3], t)];
    else tgt = ra || rb;
    if ((useHover || useFocus) && hoverEl && hoverEl !== frEl[k] && hoverEl !== frEl[k2]) {
      var rh = elWorld(hoverEl, 6);
      if (rh) { tgt = rh; tf = Math.max(tf * 0.25, 0.26); tul = hoverUl; }
    }
    if (!fine) tf *= 1 - Math.min(1, vel * 1.6);   // rolando rápido no celular o contorno sumiria atrás do elemento: solta e reaparece
    var kr = 1 - Math.exp(-dt * 8), kf = 1 - Math.exp(-dt * 5);
    if (tgt) { if (curF < 0.03) cur = tgt.slice(); else for (i = 0; i < 4; i++) cur[i] += (tgt[i] - cur[i]) * kr; }
    curF += (tf - curF) * kf; curUl += (tul - curUl) * kr;

    /* --- mouse no espaço da cena --- */
    mwx += ((px / W * 2 - 1) * aspect * 1.28 - mwx) * (1 - Math.exp(-dt * 18));
    mwy += ((1 - py / H * 2) * 1.28 - mwy) * (1 - Math.exp(-dt * 18));
    msm += ((fine && hasPtr ? 1 : 0) - msm) * (1 - Math.exp(-dt * 6));
    pulse = Math.max(0, pulse - dt * 1.3);

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(loc.uMix, mixv); gl.uniform1f(loc.uVel, vel);
    gl.uniform1f(loc.uTime, (now - t0) / 1000);
    gl.uniform1f(loc.uYaw, yaw); gl.uniform1f(loc.uPitch, pitch);
    gl.uniform1f(loc.uScale, s); gl.uniform1f(loc.uAspect, aspect);
    gl.uniform1f(loc.uPx, 2.8 * dpr); gl.uniform1f(loc.uAlpha, al); gl.uniform1f(loc.uAlphaFr, narrow ? 0.6 : 0.95);
    gl.uniform2f(loc.uOff, x * halfW, yy);
    gl.uniform1f(loc.uFr, curF); gl.uniform1f(loc.uUl, curUl); gl.uniform4f(loc.uRect, cur[0], cur[1], cur[2], cur[3]);
    gl.uniform2f(loc.uMouse, mwx, mwy); gl.uniform1f(loc.uMs, msm); gl.uniform1f(loc.uPulse, pulse);
    var building = updateBuilds(now);
    gl.uniform4fv(loc.uBr, BR); gl.uniform3fv(loc.uBs, BS); gl.uniform1f(loc.uBf, building ? 0.85 : 0);
    gl.uniform3f(loc.uCol, col[0], col[1], col[2]);
    gl.drawArrays(gl.POINTS, 0, Math.floor(N * drawFrac));

    // se o aparelho não dá conta, baixa resolução e quantidade de pontos (no máximo duas vezes)
    if (adapted < 2 && ++frames > 20) {
      acc += dt;
      if (frames === 80) {
        if (acc / 60 > 0.026) {
          adapted++;
          if (dpr > 1) { dpr = 1; resize(true); } else drawFrac = 0.6;
        }
        frames = 0; acc = 0;
      }
    }
  }
  function start() { if (running) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function stop() { running = false; }
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); finishAll(); root.classList.remove("has-scene"); });
  canvas.addEventListener("webglcontextrestored", function () {
    try { setupGL(); readColor(); resize(true); root.classList.add("has-scene"); start(); } catch (err) {}
  });

  resize(true);
  root.classList.add("has-scene");
  initBuild();
  start();
})();

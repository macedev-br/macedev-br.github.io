/* Macedev: cena 3D guiada pelo scroll. WebGL puro, sem dependências.
   Uma única nuvem de pontos muda de forma a cada seção (grade, símbolo, globo 360, celular, cubos, escada, anéis, símbolo).
   O conteúdo do site continua todo em HTML: se não houver WebGL ou a pessoa pedir menos movimento, nada disso carrega. */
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
  var N = weak || small ? 2000 : 3800;
  var dprCap = weak ? 1 : 1.75;
  var dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  var drawFrac = 1;

  /* ---------- shaders ---------- */
  var VS = [
    "attribute vec4 aA; attribute vec4 aB; attribute vec2 aR;",
    "uniform float uMix, uTime, uYaw, uPitch, uScale, uAspect, uPx, uAlpha, uVel;",
    "uniform vec2 uOff;",
    "varying float vA;",
    "void main(){",
    "  vec4 q = mix(aA, aB, uMix);",
    "  vec3 p = q.xyz;",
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
    "  float w = 3.2 - p.z;",
    "  gl_Position = vec4(p.x * 2.5 / uAspect, p.y * 2.5, 0.0, w);",
    "  gl_PointSize = max(1.0, uPx * (0.85 + aR.y * 0.7 + q.w * 0.9 + sweep * 1.1) * (3.2 / w));",
    "  float depth = clamp(0.5 + (p.z + 1.0) * 0.28, 0.25, 1.0);",
    "  vA = uAlpha * depth * (0.5 + 0.5 * q.w + sweep * 0.5) * (0.78 + 0.22 * sin(uTime * 2.3 + aR.x * 20.0)) * (1.0 - burst * 0.35);",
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
  var prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) { return; }
  gl.useProgram(prog);
  var loc = {
    aA: gl.getAttribLocation(prog, "aA"), aB: gl.getAttribLocation(prog, "aB"), aR: gl.getAttribLocation(prog, "aR"),
    uMix: gl.getUniformLocation(prog, "uMix"), uTime: gl.getUniformLocation(prog, "uTime"),
    uYaw: gl.getUniformLocation(prog, "uYaw"), uPitch: gl.getUniformLocation(prog, "uPitch"),
    uScale: gl.getUniformLocation(prog, "uScale"), uAspect: gl.getUniformLocation(prog, "uAspect"),
    uPx: gl.getUniformLocation(prog, "uPx"), uAlpha: gl.getUniformLocation(prog, "uAlpha"),
    uVel: gl.getUniformLocation(prog, "uVel"), uOff: gl.getUniformLocation(prog, "uOff"), uCol: gl.getUniformLocation(prog, "uCol")
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* ---------- formas (cada uma devolve N pontos: x, y, z, peso) ---------- */
  var seed = 20260;
  function rnd() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  function Shape() { this.p = []; }
  Shape.prototype.add = function (x, y, z, w) { this.p.push(x, y, z, w); };
  // pontos ao longo de segmentos 3D [x1,y1,z1,x2,y2,z2]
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

  // 1. hero: grade pontilhada ondulando (a mesma grade do fundo da marca)
  function gridShape() {
    var s = new Shape(), W = Math.round(Math.sqrt(N * 1.9)), H = Math.ceil(N / W);
    for (var i = 0; i < N; i++) {
      var cx = i % W, cz = (i / W) | 0, x = (cx / (W - 1) - 0.5) * 5.4, z = (cz / (H - 1) - 0.5) * 3.8;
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
    var minx = -1.2, maxx = 0.6, miny = -1, maxy = 1, k = 0, tries = 0;
    while (k < N * 0.28 && tries++ < N * 40) {
      var x = minx + rnd() * (maxx - minx), y = miny + rnd() * (maxy - miny);
      if (inPoly(x, y, M)) { s.add(x, y, (rnd() * 2 - 1) * D, 0.1); k++; }
    }
    var tx = function (x, y) { return [(x - 38) / 34, -(y - 32) / 34]; };
    var a = tx(50, 43), b = tx(60, 51), c = tx(50, 59), u1 = tx(64, 61), u2 = tx(76, 61);
    var chev = [[a[0], a[1], D, b[0], b[1], D], [b[0], b[1], D, c[0], c[1], D], [a[0], a[1], -D, b[0], b[1], -D], [b[0], b[1], -D, c[0], c[1], -D]];
    s.segs(chev, N * 0.1, 1, 0.07);
    s.segs([[u1[0], u1[1], D, u2[0], u2[1], D], [u1[0], u1[1], -D, u2[0], u2[1], -D]], N * 0.07, 1, 0.06);
    return s.finish();
  }
  // 3. globo 360: meridianos, paralelos, anel e marcadores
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
    s.segs(lines, N * 0.66, 0.35, 0.006);
    s.segs(circleSegs(1.15, 0.38, 0.2, 80), N * 0.16, 0.7, 0.008);
    for (i = 0; i < 7; i++) {
      var la = (rnd() - 0.5) * 2.2, lo = rnd() * Math.PI * 2, cx = Math.cos(la) * Math.cos(lo) * R, cy = Math.sin(la) * R, cz = Math.cos(la) * Math.sin(lo) * R;
      for (j = 0; j < N * 0.18 / 7; j++) s.add(cx + (rnd() - 0.5) * 0.07, cy + (rnd() - 0.5) * 0.07, cz + (rnd() - 0.5) * 0.07, 1);
    }
    return s.finish();
  }
  // 4. celular com a tela de um app
  function phoneShape() {
    var s = new Shape(), hx = 0.4, hy = 0.78, Z = 0.05;
    var body = roundRect(hx, hy, 0.1, 6), scr = roundRect(hx - 0.045, hy - 0.08, 0.06, 5);
    s.segs(polySegs(body, Z, true), N * 0.12, 0.8, 0.006);
    s.segs(polySegs(body, -Z, true), N * 0.07, 0.35, 0.006);
    s.segs(body.map(function (p) { return [p[0], p[1], -Z, p[0], p[1], Z]; }), N * 0.04, 0.4, 0.006);
    s.segs(polySegs(scr, Z + 0.004, true), N * 0.07, 0.6, 0.004);
    var ui = [];
    function rect(x1, y1, x2, y2) { ui = ui.concat(polySegs([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], Z + 0.006, true)); }
    rect(-0.32, 0.6, 0.32, 0.5);      // cabeçalho
    rect(-0.32, 0.4, 0.32, 0.02);     // imagem
    rect(-0.32, -0.08, -0.02, -0.4);  // cartão 1
    rect(0.02, -0.08, 0.32, -0.4);    // cartão 2
    rect(-0.32, -0.48, 0.32, -0.56);  // barra
    s.segs(ui, N * 0.27, 1, 0.004);
    s.segs([[-0.12, hy - 0.05, Z + 0.006, 0.12, hy - 0.05, Z + 0.006]], N * 0.015, 0.9, 0.012);
    for (var i = 0; i < N * 0.37; i++) s.add((rnd() * 2 - 1) * (hx - 0.06), (rnd() * 2 - 1) * (hy - 0.1), Z + 0.003, 0.05);
    return s.finish();
  }
  // 5. quatro blocos (princípios)
  function cubesShape() {
    var s = new Shape(), lines = [], i, corners = [];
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
  // 7. anéis em órbita (sobre)
  function ringsShape() {
    var s = new Shape(), i;
    s.segs(circleSegs(0.55, 0.0, 0.2, 80), N * 0.2, 0.5, 0.008);
    s.segs(circleSegs(0.82, 0.9, -0.4, 90), N * 0.22, 0.5, 0.008);
    s.segs(circleSegs(1.1, 1.3, 0.5, 100), N * 0.22, 0.4, 0.008);
    for (i = 0; i < N * 0.26; i++) {
      var u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 0.2 * Math.cbrt(rnd()), q = Math.sqrt(1 - u * u);
      s.add(r * q * Math.cos(a), r * u, r * q * Math.sin(a), 0.9);
    }
    for (i = 0; i < 3; i++) {
      var an = rnd() * 6.28, rr = [0.55, 0.82, 1.1][i], cx = Math.cos(an) * rr, cz = Math.sin(an) * rr;
      for (var j = 0; j < N * 0.1 / 3; j++) s.add(cx + (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.06, cz + (rnd() - 0.5) * 0.06, 1);
    }
    return s.finish();
  }

  /* ---------- buffers ---------- */
  var T = [gridShape(), symbolShape(), globeShape(), phoneShape(), cubesShape(), stairsShape(), ringsShape()];
  var STAGE = [0, 1, 2, 3, 4, 5, 6, 1];   // seção -> forma (o símbolo volta no contato)
  var bufs = T.map(function (d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; });
  var rr = new Float32Array(N * 2);
  for (var i0 = 0; i0 < N; i0++) { rr[i0 * 2] = rnd() * 6.28; rr[i0 * 2 + 1] = rnd(); }
  var rbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.bufferData(gl.ARRAY_BUFFER, rr, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(loc.aA); gl.enableVertexAttribArray(loc.aB); gl.enableVertexAttribArray(loc.aR);
  gl.bindBuffer(gl.ARRAY_BUFFER, rbuf); gl.vertexAttribPointer(loc.aR, 2, gl.FLOAT, false, 0, 0);

  /* ---------- poses por seção (x em fração da meia-largura, y e s em unidades da cena) ---------- */
  // x, y, s, pitch, yaw, spin (rad por 1000 px), alfa
  var POSE = [
    { x: 0.0,  y: -0.2,  s: 1.35, p: 1.0,  h: 0.0,  sp: 0.0,  a: 0.85 },  // topo
    { x: 0.5,  y: 0.26,  s: 0.56, p: 0.1,  h: -0.45, sp: 0.7, a: 0.95 },  // serviços (sobra espaço à direita do título)
    { x: 0.0,  y: 0.02,  s: 1.0,  p: 0.28, h: 0.0,  sp: 1.2,  a: 0.3 },   // tour (o visor ocupa a direita: globo vira marca d'água)
    { x: 0.5,  y: 0.24,  s: 0.68, p: 0.05, h: 0.5,  sp: 0.3,  a: 0.95 },  // trabalhos
    { x: 0.5,  y: 0.24,  s: 0.62, p: 0.35, h: 0.6,  sp: 0.6,  a: 0.9 },   // princípios
    { x: 0.56, y: 0.3,   s: 0.5,  p: 0.22, h: -0.45, sp: 0.35, a: 0.8 },  // como
    { x: 0.0,  y: 0.02,  s: 1.0,  p: 0.3,  h: 0.0,  sp: 0.9,  a: 0.3 },   // sobre (duas colunas cheias: marca d'água)
    { x: 0.0,  y: 0.02,  s: 0.95, p: 0.04, h: 0.0,  sp: 0.0,  a: 0.34 }   // contato
  ];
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

  var W = 0, H = 0, aspect = 1, narrow = false;
  function resize(force) {
    var w = window.innerWidth, h = window.innerHeight;
    if (!force && w === W && Math.abs(h - H) < 120) return;
    W = w; H = h; aspect = w / h; narrow = aspect < 0.95 || w < 760;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    anchors();
  }
  var anc = [];
  function anchors() {
    anc = [];
    for (var i = 0; i < IDS.length; i++) {
      var el = document.getElementById(IDS[i]);
      if (!el) { anc.push(i ? anc[i - 1] + 1 : 0); continue; }
      var r = el.getBoundingClientRect(), top = r.top + window.pageYOffset, a = top + Math.min(r.height / 2, 380);
      if (i && a <= anc[i - 1]) a = anc[i - 1] + 1;
      anc.push(a);
    }
  }
  window.addEventListener("resize", function () { resize(false); anchors(); }, { passive: true });
  window.addEventListener("load", function () { anchors(); });
  if (window.ResizeObserver) { try { new ResizeObserver(function () { anchors(); }).observe(document.body); } catch (e) {} }

  var mx = 0, my = 0, tx = 0, ty = 0;
  if (window.matchMedia && matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", function (e) { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; }, { passive: true });
  }

  /* ---------- laço de desenho ---------- */
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  var vel = 0, lastY = window.pageYOffset, sY = window.pageYOffset, last = performance.now(), t0 = last, bound = -1, boundNext = -1;
  var running = false, frames = 0, acc = 0, adapted = 0;

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var cy = window.pageYOffset;
    vel += (Math.min(1, Math.abs(cy - lastY) / Math.max(dt, 0.008) / 2600) - vel) * (1 - Math.exp(-dt * 5)); lastY = cy;
    sY += (cy - sY) * (1 - Math.exp(-dt * 9));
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
    // mesma forma nos dois lados (ex.: símbolo -> símbolo) não deve "explodir"
    var mixv = sa === sb ? 0 : t;

    var halfW = 1.28 * aspect;
    var x = lerp(A.x, B.x, t), yy = lerp(A.y, B.y, t), s = lerp(A.s, B.s, t), al = lerp(A.a, B.a, t);
    var pitch = lerp(A.p, B.p, t), yaw = lerp(A.h, B.h, t) + lerp(A.sp, B.sp, t) * (y - ap) / 1000;
    if (narrow) { x = 0; yy = yy * 0.5 + 0.12; s *= 0.78; al *= 0.24; }
    yaw += mx * 0.35; pitch += my * 0.14;

    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(loc.uMix, mixv); gl.uniform1f(loc.uVel, vel);
    gl.uniform1f(loc.uTime, (now - t0) / 1000);
    gl.uniform1f(loc.uYaw, yaw); gl.uniform1f(loc.uPitch, pitch);
    gl.uniform1f(loc.uScale, s); gl.uniform1f(loc.uAspect, aspect);
    gl.uniform1f(loc.uPx, 2.8 * dpr); gl.uniform1f(loc.uAlpha, al);
    gl.uniform2f(loc.uOff, x * halfW, yy);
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
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); stop(); root.classList.remove("has-scene"); });

  resize(true);
  root.classList.add("has-scene");
  start();
})();

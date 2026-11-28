/* Visualizador 360° (WebGL puro, sem bibliotecas). Carrega só quando a seção chega perto da tela. */
(function () {
  "use strict";
  var viewer = document.getElementById("viewer");
  var canvas = document.getElementById("pano");
  if (!viewer || !canvas) return;

  var rooms = [];
  try { rooms = JSON.parse(viewer.dataset.rooms); } catch (e) { return; }
  var base = viewer.dataset.base;
  var nameEl = document.getElementById("pano-name");
  var statusEl = document.getElementById("pano-status");
  var hintEl = document.getElementById("pano-hint");
  var fallback = document.getElementById("pano-fallback");
  var btns = Array.prototype.slice.call(document.querySelectorAll(".room"));
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (nameEl) nameEl.setAttribute("aria-live", "polite");

  var gl = null, prog = null, tex = null, loc = {};
  var yaw = 0, pitch = 0, fov = 78, yawV = 0, pitchV = 0;
  var auto = !reduce, dragging = false, last = null, dirty = true, visible = false, raf = 0;
  var current = null, cache = {}, started = false, token = 0;

  function setHint() { if (hintEl) hintEl.classList.add("done"); auto = false; }

  /* ---------- plano B: sem WebGL, a imagem rola de lado ---------- */
  function useFallback() {
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
    if (statusEl) { statusEl.hidden = false; statusEl.textContent = viewer.dataset.nogl; statusEl.style.maxWidth = "60%"; }
    viewer.style.cursor = "auto";
    viewer.dataset.state = "fallback";
  }

  /* ---------- WebGL ---------- */
  var VS = "attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.0,1.0);}";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH", "precision highp float;", "#else", "precision mediump float;", "#endif",
    "uniform sampler2D t;uniform vec2 rot;uniform float tf;uniform float asp;varying vec2 v;",
    "void main(){",
    "vec3 d=normalize(vec3(v.x*asp*tf,v.y*tf,1.0));",
    "float cp=cos(rot.y),sp=sin(rot.y);",
    "d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);",
    "float cy=cos(rot.x),sy=sin(rot.x);",
    "d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);",
    "float lon=atan(d.x,d.z);float lat=asin(clamp(d.y,-1.0,1.0));",
    "gl_FragColor=texture2D(t,vec2(lon/6.2831853+0.5,0.5-lat/3.1415927));",
    "}"
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function initGL() {
    gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" }) || canvas.getContext("experimental-webgl");
    if (!gl) return false;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(prog);
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var p = gl.getAttribLocation(prog, "p");
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      loc.rot = gl.getUniformLocation(prog, "rot");
      loc.tf = gl.getUniformLocation(prog, "tf");
      loc.asp = gl.getUniformLocation(prog, "asp");
      gl.uniform1i(gl.getUniformLocation(prog, "t"), 0);
      gl.clearColor(0.03, 0.04, 0.03, 1);
      return true;
    } catch (e) { return false; }
  }

  function upload(img) {
    var src = img;
    var max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (img.naturalWidth > max) {
      var c = document.createElement("canvas");
      c.width = max; c.height = Math.round(max / 2);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      src = c;
    }
    if (tex) gl.deleteTexture(tex);
    tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    dirty = true;
  }

  function size() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; if (gl) gl.viewport(0, 0, w, h); dirty = true; }
  }

  function draw() {
    size();
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!tex) return;
    gl.uniform2f(loc.rot, yaw, pitch);
    gl.uniform1f(loc.tf, Math.tan(fov * Math.PI / 360));
    gl.uniform1f(loc.asp, canvas.width / canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function loop() {
    raf = 0;
    if (!visible || !gl) return;
    if (auto && !dragging) { yaw += 0.0016; dirty = true; }
    if (!dragging && (Math.abs(yawV) > 0.00005 || Math.abs(pitchV) > 0.00005)) {
      yaw += yawV; pitch += pitchV; yawV *= 0.94; pitchV *= 0.94; dirty = true;
      pitch = Math.max(-1.45, Math.min(1.45, pitch));
    }
    if (dirty) { dirty = false; draw(); }
    if (auto || dragging || Math.abs(yawV) > 0.00005 || Math.abs(pitchV) > 0.00005 || dirty) raf = requestAnimationFrame(loop);
  }
  function kick() { dirty = true; if (!raf && visible && gl) raf = requestAnimationFrame(loop); }

  /* ---------- carregar ambientes ---------- */
  function setStatus(on, txt) {
    if (!statusEl) return;
    statusEl.hidden = !on;
    if (txt) statusEl.textContent = txt;
  }
  function load(id) {
    var room = rooms.filter(function (r) { return r.id === id; })[0];
    if (!room) return;
    var my = ++token;
    current = id;
    btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.room === id)); });
    if (nameEl) nameEl.textContent = room.name;
    if (!gl) { // plano B
      var fi = fallback && fallback.querySelector("img");
      if (fi) fi.src = base + id + ".webp";
      return;
    }
    viewer.classList.add("is-loading");
    setStatus(true, viewer.dataset.loading);
    var done = function (img) {
      if (my !== token) return;
      try { upload(img); } catch (e) { gl = null; useFallback(); var fi = fallback && fallback.querySelector("img"); if (fi) fi.src = base + id + ".webp"; viewer.classList.remove("is-loading"); return; }
      yaw = 0; pitch = 0; yawV = 0; pitchV = 0;
      viewer.classList.remove("is-loading");
      setStatus(false);
      viewer.dataset.state = "ready";
      viewer.dataset.room = id;
      kick();
    };
    if (cache[id]) { done(cache[id]); return; }
    var img = new Image();
    img.decoding = "async";
    img.onload = function () { cache[id] = img; done(img); };
    img.onerror = function () { if (my === token) { setStatus(true, "erro ao carregar"); viewer.classList.remove("is-loading"); } };
    img.src = base + id + ".webp";
  }

  /* ---------- interação ---------- */
  function radPerPx() { return (fov * Math.PI / 180) / Math.max(1, canvas.clientHeight); }
  viewer.addEventListener("pointerdown", function (e) {
    if (e.target.closest && e.target.closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true; last = { x: e.clientX, y: e.clientY }; yawV = 0; pitchV = 0;
    try { viewer.setPointerCapture(e.pointerId); } catch (x) {}
    setHint(); kick();
  });
  viewer.addEventListener("pointermove", function (e) {
    if (!dragging || !last) return;
    var k = radPerPx();
    var dx = e.clientX - last.x, dy = e.clientY - last.y;
    last = { x: e.clientX, y: e.clientY };
    yaw -= dx * k; pitch += dy * k;
    pitch = Math.max(-1.45, Math.min(1.45, pitch));
    yawV = -dx * k * 0.9; pitchV = dy * k * 0.9;
    kick();
  });
  function endDrag(e) { if (!dragging) return; dragging = false; last = null; try { viewer.releasePointerCapture(e.pointerId); } catch (x) {} kick(); }
  viewer.addEventListener("pointerup", endDrag);
  viewer.addEventListener("pointercancel", endDrag);

  function zoom(d) { fov = Math.max(38, Math.min(100, fov + d)); setHint(); kick(); }
  var zi = document.getElementById("pano-in"), zo = document.getElementById("pano-out");
  if (zi) zi.addEventListener("click", function () { zoom(-9); });
  if (zo) zo.addEventListener("click", function () { zoom(9); });

  viewer.addEventListener("keydown", function (e) {
    var s = 0.09, used = true;
    if (e.key === "ArrowLeft") yaw -= s;
    else if (e.key === "ArrowRight") yaw += s;
    else if (e.key === "ArrowUp") pitch = Math.min(1.45, pitch + s);
    else if (e.key === "ArrowDown") pitch = Math.max(-1.45, pitch - s);
    else if (e.key === "+" || e.key === "=") zoom(-6);
    else if (e.key === "-" || e.key === "_") zoom(6);
    else used = false;
    if (used) { e.preventDefault(); setHint(); kick(); }
  });

  btns.forEach(function (b) { b.addEventListener("click", function () { load(b.dataset.room); }); });

  /* ---------- ciclo de vida ---------- */
  function start() {
    if (started) return;
    started = true;
    if (!initGL()) { useFallback(); load(rooms[0].id); return; }
    canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); gl = null; });
    canvas.addEventListener("webglcontextrestored", function () { if (initGL()) { var c = current; tex = null; load(c); } });
    size();
    load(rooms[0].id);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) { start(); kick(); }
    }, { rootMargin: "300px 0px" }).observe(viewer);
  } else { visible = true; start(); kick(); }
  if ("ResizeObserver" in window) new ResizeObserver(function () { kick(); }).observe(viewer);
  window.addEventListener("resize", kick);
})();

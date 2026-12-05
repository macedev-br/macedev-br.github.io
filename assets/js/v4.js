/* Macedev v4: seletor de negócio, trajetória na home e quiz. Sem dependências. */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- linha da trajetória na home ---------- */
  var track = document.getElementById("track");
  if (track) {
    var nodes = Array.prototype.slice.call(track.querySelectorAll(".tn"));
    function updateTrack() {
      var r = track.getBoundingClientRect(), vh = window.innerHeight, vert = window.innerWidth <= 860;
      var p = vert ? (vh * 0.72 - r.top) / r.height : (vh * 0.82 - r.top) / (vh * 0.38);
      p = Math.min(1, Math.max(0, p));
      track.style.setProperty("--p", p.toFixed(3));
      nodes.forEach(function (n, i) { n.classList.toggle("on", p >= i / (nodes.length - 1) - 0.001); });
    }
    if (window.macedevScroll) window.macedevScroll.add(updateTrack);
    else window.addEventListener("scroll", updateTrack, { passive: true });
    updateTrack();
  }

  /* ---------- seletor de negócio ---------- */
  var biz = document.getElementById("biz");
  var bizEl = document.getElementById("biz-data");
  if (biz && bizEl) {
    var data = JSON.parse(bizEl.textContent);
    biz.addEventListener("click", function (e) {
      var button = e.target.closest("button");
      if (!button) return;
      this.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === button)); });
      var d = data[button.dataset.k];
      if (!d) return;
      [["m-name", "name"], ["m-tag", "tag"], ["ta-text", "text"], ["c-me", "me"], ["c-you", "you"]].forEach(function (pair) {
        var el = document.getElementById(pair[0]);
        if (el) el.textContent = d[pair[1]];
      });
    });
  }

  /* ---------- quiz ---------- */
  var quizEl = document.getElementById("quiz");
  if (!quizEl || !document.getElementById("talk")) return;
  var q = JSON.parse(quizEl.textContent);
  var state = { step: 0, biz: "", need: [], name: "", idea: "" };
  var say = document.getElementById("say");
  var go = document.getElementById("go");
  var back = document.getElementById("back");
  var mascot = document.getElementById("mascot");
  var hat = { Alimentação: "chef", food: "chef", Loja: "cap", shop: "cap", "Beleza e saúde": "bow", beauty: "bow", "Escola ou curso": "grad", school: "grad" };
  var bars = Array.prototype.slice.call(document.querySelectorAll(".prog i"));

  function makeOptions(list, box, multi) {
    box.innerHTML = "";
    list.forEach(function (item) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "opt";
      b.setAttribute("aria-pressed", multi ? "false" : "false");
      b.innerHTML = '<span class="ck" aria-hidden="true">\u2713</span><span>' + item[0] + "<small>" + item[1] + "</small></span>";
      b.addEventListener("click", function () {
        if (multi) {
          var on = b.getAttribute("aria-pressed") !== "true";
          b.setAttribute("aria-pressed", String(on));
          state.need = Array.prototype.slice.call(box.querySelectorAll('[aria-pressed="true"]')).map(function (x) { return x.querySelector("span:last-child").firstChild.textContent; });
        } else {
          box.querySelectorAll(".opt").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
          b.setAttribute("aria-pressed", "true");
          state.biz = item[0];
          if (mascot) mascot.dataset.hat = hat[item[0]] || "";
        }
        update();
      });
      box.appendChild(b);
    });
  }
  makeOptions(q.biz, document.getElementById("o-biz"), false);
  makeOptions(q.need, document.getElementById("o-need"), true);

  function summary() {
    var name = state.name.trim() || q.someone;
    var text = q.hi.replace("{name}", name) + "\n" +
      q.myBiz.replace("{biz}", state.biz || q.unknown) + "\n" +
      q.myNeed.replace("{need}", state.need.length ? state.need.join(", ") : q.noIdea);
    if (state.idea.trim()) text += "\n" + q.idea.replace("{idea}", state.idea.trim());
    return text;
  }
  function update() {
    document.querySelectorAll(".step").forEach(function (el) { el.hidden = Number(el.dataset.s) !== state.step; });
    bars.forEach(function (bar, i) { bar.classList.toggle("on", i <= state.step); });
    if (say) say.textContent = q.messages[state.step];
    if (mascot) mascot.dataset.mood = state.step === 1 ? "think" : state.step === 3 ? "done" : "hello";
    if (back) back.hidden = state.step === 0;
    if (state.step === 2) {
      state.name = document.getElementById("f-name").value;
      state.idea = document.getElementById("f-idea").value;
      go.disabled = !state.name.trim();
      go.textContent = q.review;
    } else if (state.step === 3) {
      document.getElementById("sum").textContent = summary();
      go.disabled = false;
      go.textContent = q.send;
    } else {
      go.disabled = state.step === 0 ? !state.biz : state.step === 1 ? !state.need.length : false;
      go.textContent = q.next;
    }
  }
  ["f-name", "f-idea"].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("input", update);
  });
  go.addEventListener("click", function () {
    if (go.disabled) return;
    if (state.step < 3) { state.step++; update(); return; }
    window.open("https://wa.me/" + q.whatsapp + "?text=" + encodeURIComponent(summary()), "_blank", "noopener");
  });
  back.addEventListener("click", function () { if (state.step > 0) { state.step--; update(); } });
  update();
})();

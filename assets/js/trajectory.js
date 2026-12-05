/* Macedev: animação da linha do tempo da página Trajetória. */
(function () {
  "use strict";
  var timeline = document.querySelector("[data-journey-timeline]");
  var fill = document.querySelector("[data-journey-fill]");
  if (!timeline || !fill) return;

  var items = Array.prototype.slice.call(timeline.querySelectorAll("[data-milestone]"));
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!items.length || reduce) {
    fill.style.transform = "scaleY(1)";
    items.forEach(function (item) { item.classList.add("is-active", "in"); });
    return;
  }

  var frame = 0;
  function update() {
    frame = 0;
    var rect = timeline.getBoundingClientRect();
    var vh = window.innerHeight;
    var progress = Math.max(0, Math.min(1, (vh * 0.66 - rect.top) / (rect.height - vh * 0.34)));
    fill.style.transform = "scaleY(" + progress.toFixed(3) + ")";
    var marker = vh * 0.58;
    items.forEach(function (item) {
      var box = item.getBoundingClientRect();
      item.classList.toggle("is-active", box.top <= marker);
    });
  }
  function requestUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  if (window.macedevScroll) window.macedevScroll.add(update);
  else {
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
  }
  update();
})();

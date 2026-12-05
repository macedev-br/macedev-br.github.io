export function trailV4({ t }) {
  const v = t.trailV4;
  const ms = t.trajectoryPage.milestones;
  const items = ms.map((m, i) => `<li class="tn${i === ms.length - 1 ? " nx" : ""}"><i></i><small>${m.date || v.nextLabel || ""}</small><b>${m.title}</b><span>${m.text}</span></li>`).join("");
  return `<section class="trail-v4" id="trajetoria">
  <div class="wrap">
    <div class="sec-h reveal"><small>${v.eyebrow}</small><h2>${v.title}</h2><p>${v.intro}</p></div>
    <ol class="trail__track" id="track">
      <span class="trail__fill" aria-hidden="true"></span>
      ${items}
    </ol>
    <div class="trail__more reveal"><a class="link" href="trajetoria/">${v.more} <span>›</span></a></div>
  </div>
</section>`;
}

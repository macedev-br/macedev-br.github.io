const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/\"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function trajectorySection({ t, cfg, rel }) {
  const page = t.trajectoryPage;
  const photos = t.about.gallery;
  const milestones = page.milestones.map((item) => {
    const date = item.date
      ? `${item.approx ? `<span class="journey__approx">${esc(page.approxPrefix)}</span> ` : ""}${esc(item.date)}`
      : esc(page.nextLabel);
    const target = item.link === "siteUrl" ? cfg.siteUrl : cfg.links[item.link];
    const link = target
      ? `<a class="link" href="${esc(target)}" target="_blank" rel="noopener">${esc(page.projectLink)}<span class="sr">(${esc(t.ui.external)})</span></a>`
      : "";
    const confirm = item.confirm ? `<span class="journey__confirm">${esc(page.toConfirm)}</span>` : "";
    return `<li class="journey__item reveal" data-milestone>
        <span class="journey__dot" aria-hidden="true"></span>
        <div class="journey__entry">
          <p class="journey__date mono">${date}${confirm}</p>
          <h3>${esc(item.title)}</h3>
          <p class="journey__text">${esc(item.text)}</p>
          ${link}
        </div>
      </li>`;
  }).join("\n      ");
  const formation = t.about.timeline.map((item) => `<li class="journey__formation-item reveal">
      <span class="journey__formation-tag mono">${esc(item.tag)}</span>
      <h3>${esc(item.title)}</h3>
      <p>${esc(item.text)}</p>
    </li>`).join("\n    ");

  return `<section class="journey-hero sec sec--alt" id="topo">
  <div class="wrap">
    <p class="eyebrow mono">${esc(page.eyebrow)}</p>
    <h1>${esc(page.title)}</h1>
    <p class="sec__intro">${esc(page.intro)}</p>
  </div>
</section>
<section class="sec journey" id="linha-do-tempo" aria-labelledby="journey-title">
  <div class="wrap">
    <header class="sec__head">
      <p class="eyebrow mono">${esc(page.timelineEyebrow)}</p>
      <h2 id="journey-title">${esc(page.timelineTitle)}</h2>
    </header>
    <ol class="journey__timeline" data-journey-timeline>
      <span class="journey__track" aria-hidden="true"></span>
      <span class="journey__fill" data-journey-fill aria-hidden="true"></span>
      ${milestones}
    </ol>
  </div>
</section>
<section class="sec sec--alt" id="formacao" aria-labelledby="formation-title">
  <div class="wrap">
    <header class="sec__head">
      <p class="eyebrow mono">${esc(page.formationEyebrow)}</p>
      <h2 id="formation-title">${esc(page.formationTitle)}</h2>
    </header>
    <ol class="journey__formation">${formation}</ol>
    <div class="class-photos journey__photos">
      <h3 class="journey__photos-title">${esc(photos.title)}</h3>
      <figure class="class-photos__wide reveal"><img src="${rel}assets/img/aula-logica.webp" width="1400" height="788" alt="${esc(photos.items[0].alt)}" loading="lazy" decoding="async"><figcaption class="mono">${esc(photos.items[0].cap)}</figcaption></figure>
      <figure class="class-photos__tall reveal"><img src="${rel}assets/img/aula-html.webp" width="960" height="1198" alt="${esc(photos.items[1].alt)}" loading="lazy" decoding="async"><figcaption class="mono">${esc(photos.items[1].cap)}</figcaption></figure>
    </div>
    <div class="journey__actions">
      <a class="btn btn--ghost" href="../">${esc(page.homeCta)}</a>
      <a class="btn" href="../#contato">${esc(page.quoteCta)}</a>
    </div>
  </div>
</section>`;
}

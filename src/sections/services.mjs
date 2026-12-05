const check = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke-width="2"/><path d="m7.8 12.4 3 3 5.4-6"/></svg>`;

export function servicesV4({ t, rel }) {
  const s = t.servicesV4;
  const keys = ["food", "shop", "beauty", "school"];
  const biz = s.biz.map((label, i) => `<button type="button" aria-pressed="${i === 0}" data-k="${keys[i]}">${label}</button>`).join("");
  return `<section id="servicos" class="services-v4">
  <div class="wrap">
    <div class="sec-h reveal"><small>${s.eyebrow}</small><h2>${s.title}</h2><p>${s.intro}</p></div>
    <div class="biz reveal" id="biz" role="group" aria-label="${s.intro}">${biz}</div>
    <div class="bento">
      <article class="reveal scale tile t-a" style="--d:0s">
        <div class="tag">${s.tagSite}</div>
        <h3>${s.titleSite}</h3>
        <p id="ta-text">${t.bizData.food.text}</p>
        <div class="mini"><div class="mini__win"><div class="mini__bar"><i></i><i></i><i></i></div>
          <div class="mini__body"><b id="m-name">${t.bizData.food.name}</b><span id="m-tag">${t.bizData.food.tag}</span><u>${s.miniButton}</u><div class="mini__lines"><i></i><i></i><i></i></div></div></div></div>
      </article>
      <article class="reveal scale tile t-b" style="--d:0.08s">
        <div class="tag">${s.tagOrder}</div>
        <h3>${s.titleOrder}</h3>
        <div class="chat"><div class="bub bub--me" id="c-me">${t.bizData.food.me}</div><div class="bub bub--you" id="c-you">${t.bizData.food.you}</div></div>
      </article>
      <article class="reveal scale tile t-c" id="tour" style="--d:0.16s">
        <img src="${rel}assets/img/tour-card.webp" width="1400" height="700" loading="lazy" alt="${s.altTour}">
        <div class="tag">${s.tagTour}</div>
        <h3>${s.titleTour}</h3>
        <span class="hint">${s.hintTour}</span>
      </article>
      <article class="reveal scale tile t-d" style="--d:0.24s">
        <div class="t-d__txt"><div class="tag">${s.tagApp}</div><h3>${s.titleApp}</h3><p>${s.textApp}</p></div>
        <div class="t-d__ph"><div class="phone"><img src="${rel}assets/img/hero-mapsif-menu.webp" width="420" height="853" alt="" loading="lazy"></div><div class="phone"><img src="${rel}assets/img/hero-mapsif-360.webp" width="420" height="853" alt="" loading="lazy"></div></div>
      </article>
    </div>
  </div>
  <script type="application/json" id="biz-data">${JSON.stringify(t.bizData)}</script>
</section>`;
}

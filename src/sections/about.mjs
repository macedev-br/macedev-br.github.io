import { mascot } from "./base.mjs";

const pin = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
const ok = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke-width="2"/><path d="m7.8 12.4 3 3 5.4-6"/></svg>`;
const phone = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>`;
const mail = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>`;
const insta = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".6"/></svg>`;
const git = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="5.5" r="2.2"/><circle cx="6" cy="18.5" r="2.2"/><circle cx="18" cy="9" r="2.2"/><path d="M6 7.7v8.6M18 11.2c0 4-6 2.5-12 5"/></svg>`;
const flip = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/></svg>`;
const drag = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 15.5a1.6 1.6 0 0 1 2.6-1.8L9 16"/></svg>`;

export function aboutV4({ t, cfg, rel }) {
  const a = t.aboutV4;
  const b = t.badge;
  const c = cfg.contact;
  const photos = t.about.gallery.items;
  const points = a.points.map((p) => `<li>${ok}${p}</li>`).join("");
  return `<section class="about-v4" id="sobre">
  <div class="wrap about__grid">
    <div class="reveal">
      <div class="badge-stage" id="badge-stage">
        <span class="hook" aria-hidden="true"></span>
        <canvas class="strap" id="strap" aria-hidden="true"></canvas>
        <div class="badge" id="badge" role="button" tabindex="0" aria-pressed="false" aria-label="${b.badgeLabel || t.hero.badgeLabel}">
          <div class="badge__inner">
            <div class="badge__face badge__front">
              <div class="badge__top"><span>macedev</span><b>${b.tag}</b></div>
              <figure class="badge__photo"><img src="${rel}assets/img/lucas.webp" width="840" height="923" alt="${a.photoAlt}" draggable="false"></figure>
              <div class="badge__name">${b.name}</div>
              <div class="badge__role">${b.role}</div>
              <div class="badge__row"><span>${pin}${b.place}</span><span>${b.idLabel} <code>${b.idValue}</code></span></div>
              <div class="badge__stat">${ok}${b.status}</div>
              ${mascot("sticker", "data-mood=\"hello\" data-track")}
            </div>
            <div class="badge__face badge__back" aria-hidden="true">
              <div class="badge__top"><span>${b.backTitle}</span><b>${b.tag}</b></div>
              <ul class="badge__list">
                <li><span class="badge__ico">${phone}</span><span>${c.whatsappLabel}</span></li>
                <li><span class="badge__ico">${mail}</span><span>${c.email}</span></li>
                <li><span class="badge__ico">${insta}</span><span>@${c.instagram}</span></li>
                <li><span class="badge__ico">${git}</span><span>github.com/${c.github}</span></li>
              </ul>
              <div class="badge__big" aria-hidden="true">&gt;_</div>
              <div class="badge__flipt">${flip}<span>${b.backHint}</span></div>
            </div>
          </div>
        </div>
      </div>
      <p class="badge-hint" id="badge-hint">${drag}<span>${a.hint}</span></p>
    </div>
    <div class="about__txt reveal">
      <div class="sec-h"><small>${a.eyebrow}</small><h2>${a.title}</h2></div>
      <p>${a.p1}</p>
      <p>${a.p2}</p>
      <ul class="pts">${points}</ul>
      <div class="klass">
        <figure><div class="ph"><img src="${rel}assets/img/aula-logica.webp" width="1400" height="788" alt="${photos[0].alt}" loading="lazy"></div><figcaption>${photos[0].cap}</figcaption></figure>
        <figure><div class="ph"><img src="${rel}assets/img/aula-html.webp" width="960" height="1198" alt="${photos[1].alt}" loading="lazy"></div><figcaption>${photos[1].cap}</figcaption></figure>
      </div>
    </div>
  </div>
</section>`;
}

import { mascot } from "./base.mjs";

const pin = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
const search = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>`;
const chat = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>`;
const globe = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3.2 3 13.8 0 17M12 3.5c-3 3.2-3 13.8 0 17"/></svg>`;
const icons = [search, chat, globe];

export function heroV4({ t, cfg, rel }) {
  const h = t.hero;
  const chips = h.chips.map((label, i) => `<span class="chip chip--${i + 1}">${icons[i] || icons[0]}${label}</span>`).join("");
  return `<section class="hero-v4" id="topo">
  <div class="wrap">
    <span class="eyebrow">${pin}${h.eyebrow}</span>
    <h1>${h.title}</h1>
    <p class="lead">${h.lead}</p>
    <div class="hero__cta">
      <a class="pill pill--dark" href="#conversa">${h.ctaPrimary}</a>
      <a class="link" href="#servicos">${h.ctaSecondary} <span>›</span></a>
    </div>
  </div>
  <div class="stage" id="stage">
    <div class="stage__in">
      <div class="win"><div class="win__bar"><i></i><i></i><i></i><b>${h.windowLabel}</b></div><div class="win__shot"><img src="${rel}assets/img/hero-studay.webp" width="1100" height="773" alt="${h.altStuday}" fetchpriority="high"></div></div>
      <div class="phone phone--b"><img src="${rel}assets/img/hero-mapsif-360.webp" width="420" height="853" alt="" loading="lazy"></div>
      <div class="phone"><img src="${rel}assets/img/hero-mapsif-menu.webp" width="420" height="853" alt="${h.altMapsif}" loading="lazy"></div>
      ${chips}
    </div>
    ${mascot("mascot-hero", "data-mood=\"hello\" data-track")}
  </div>
</section>`;
}

export function marqueeV4({ t }) {
  const row = (items, dir) => `<div class="marq__row" data-dir="${dir}">${items.map((x, i) => `<span class="${i % 3 === 1 ? "s" : i % 3 === 2 ? "o" : ""}">${x}</span><b></b>`).join("")}</div>`;
  return `<section class="marq" aria-hidden="true">${row(t.marquee.row1, -1)}${row(t.marquee.row2, 1)}</section>`;
}

export function statementV4({ t }) {
  return `<section class="statement"><div class="wrap reveal"><p>${t.statement.text}</p></div></section>`;
}

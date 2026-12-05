// Gera o HTML das páginas por idioma. Textos em src/content/*.json.
// Os textos dos JSON são do próprio site, então entram como HTML (permite <em>).

import { trajectorySection } from "./sections/trajectory.mjs";
import { lumosDefs, progressBar } from "./sections/base.mjs";
import { heroV4, marqueeV4, statementV4 } from "./sections/hero.mjs";
import { servicesV4 } from "./sections/services.mjs";
import { aboutV4 } from "./sections/about.mjs";
import { trailV4 } from "./sections/trail.mjs";
import { talkV4 } from "./sections/talk.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* ---------- ícones: traço fino, pontas redondas, se desenham ao carregar ---------- */
const ICONS = {
  site: `<rect class="d" pathLength="1" x="5" y="8" width="38" height="32" rx="4"/><line class="d" pathLength="1" x1="5" y1="17" x2="43" y2="17"/><polyline class="d" pathLength="1" points="13,24 18,28.5 13,33"/><line x1="22" y1="33" x2="30" y2="33"/>`,
  order: `<rect class="d" pathLength="1" x="8" y="17" width="32" height="24" rx="4"/><path class="d" pathLength="1" d="M16 17v-3a8 8 0 0 1 16 0v3"/><polyline class="d" pathLength="1" points="18,26 23,30.5 18,35"/><line x1="26" y1="35" x2="31" y2="35"/>`,
  tour: `<ellipse class="d" pathLength="1" cx="24" cy="25" rx="19" ry="8"/><circle class="d" pathLength="1" cx="24" cy="25" r="6"/><path class="d" pathLength="1" d="M10 15a19 11 0 0 1 28 0"/><polyline class="d" pathLength="1" points="36,10 39,15 33,16"/>`,
  app: `<g class="phone"><rect class="d" pathLength="1" x="13" y="4" width="22" height="40" rx="4"/><line class="d" pathLength="1" x1="21" y1="38" x2="27" y2="38"/><polyline class="d" pathLength="1" points="18,16 22,19.5 18,23"/><line x1="25" y1="23" x2="30" y2="23"/></g>`,
  db: `<ellipse class="d" pathLength="1" cx="24" cy="12" rx="15" ry="5.5"/><path class="d" pathLength="1" d="M9 12v24c0 3 6.7 5.5 15 5.5S39 39 39 36V12"/><path class="d" pathLength="1" d="M9 24c0 3 6.7 5.5 15 5.5S39 27 39 24"/>`,
  brand: `<polyline class="d" pathLength="1" points="6,38 6,10 12,10 24,26 36,10 42,10 42,24"/><polyline class="d" pathLength="1" points="30,31 36,36 30,41"/><line x1="39" y1="41" x2="44" y2="41"/>`,
  mail: `<rect class="d" pathLength="1" x="4" y="10" width="40" height="28" rx="4"/><polyline class="d" pathLength="1" points="5,13 24,28 43,13"/>`,
  chat: `<path class="d" pathLength="1" d="M8 8h32a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H22l-8 7v-7H8a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z"/><polyline class="d" pathLength="1" points="14,16 19,20.5 14,25"/><line x1="23" y1="25" x2="31" y2="25"/>`,
  code: `<polyline class="d" pathLength="1" points="17,13 7,24 17,35"/><polyline class="d" pathLength="1" points="31,13 41,24 31,35"/><line class="d" pathLength="1" x1="27" y1="9" x2="21" y2="39"/>`,
  insta: `<rect class="d" pathLength="1" x="6" y="6" width="36" height="36" rx="10"/><circle class="d" pathLength="1" cx="24" cy="24" r="8"/><line x1="34.5" y1="13.5" x2="34.6" y2="13.5"/>`,
  arrow: `<line class="d" pathLength="1" x1="12" y1="36" x2="36" y2="12"/><polyline class="d" pathLength="1" points="17,12 36,12 36,31"/>`,
  download: `<line class="d" pathLength="1" x1="24" y1="8" x2="24" y2="31"/><polyline class="d" pathLength="1" points="14,22 24,32 34,22"/><line class="d" pathLength="1" x1="9" y1="40" x2="39" y2="40"/>`,
  check: `<polyline class="d" pathLength="1" points="10,25 20,35 38,13"/>`,
  sun: `<circle cx="24" cy="24" r="8"/><line x1="24" y1="4" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="44"/><line x1="4" y1="24" x2="10" y2="24"/><line x1="38" y1="24" x2="44" y2="24"/><line x1="9.9" y1="9.9" x2="14.1" y2="14.1"/><line x1="33.9" y1="33.9" x2="38.1" y2="38.1"/><line x1="9.9" y1="38.1" x2="14.1" y2="33.9"/><line x1="33.9" y1="14.1" x2="38.1" y2="9.9"/>`,
  moon: `<path d="M40 28A17 17 0 1 1 20 8a13 13 0 0 0 20 20z"/>`,
  plus: `<line x1="24" y1="10" x2="24" y2="38"/><line x1="10" y1="24" x2="38" y2="24"/>`,
  minus: `<line x1="10" y1="24" x2="38" y2="24"/>`,
  phone: `<path d="M14 7h6l3 9-4 3a25 25 0 0 0 10 10l3-4 9 3v6a4 4 0 0 1-4 4A32 32 0 0 1 10 11a4 4 0 0 1 4-4z"/>`,
  branch: `<circle cx="14" cy="10" r="4"/><circle cx="14" cy="38" r="4"/><circle cx="35" cy="18" r="4"/><line x1="14" y1="14" x2="14" y2="34"/><path d="M35 22a10 10 0 0 1-10 10H18"/>`,
  flip: `<path d="M8 22a16 16 0 0 1 28-8"/><polyline points="36,6 36,15 27,15"/><path d="M40 26a16 16 0 0 1-28 8"/><polyline points="12,42 12,33 21,33"/>`,
  drag: `<polyline points="14,17 8,24 14,31"/><polyline points="34,17 40,24 34,31"/><line x1="8" y1="24" x2="40" y2="24"/>`
};
const ic = (name, cls = "", size = 24) =>
  `<svg class="ic ${cls}" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

const SYMBOL = (cls = "", w = 38, extra = "") =>
  `<svg class="sym ${cls}" viewBox="0 0 76 64" width="${w}" height="${Math.round((w * 64) / 76)}" aria-hidden="true" focusable="false" ${extra}><polygon points="0,64 0,0 13,0 29,22 45,0 58,0 58,36 46,36 46,16 29,40 12,16 12,64"/><polyline points="50,43 60,51 50,59" fill="none" stroke-width="6"/><line x1="64" y1="61" x2="76" y2="61" stroke-width="6"/></svg>`;

const ext = (t) => `<span class="sr">(${esc(t.ui.external)})</span>`;

/* ---------- peças ---------- */
function head(ctx) {
  const { cfg, t, lang, langs, url, base, hashes, rel, pageMeta = t.meta } = ctx;
  const abs = (p) => cfg.siteUrl + base + p;
  const ogImg = abs("/assets/img/og-cover.png");
  const alt = langs
    .map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${cfg.siteUrl}${base}${ctx.pagePaths?.[l.code] || l.path}">`)
    .join("\n  ");
  const others = langs.filter((l) => l.code !== lang).map((l) => `<meta property="og:locale:alternate" content="${l.ogLocale}">`).join("\n  ");
  const pageUrl = url;
  const schemaUrl = `${cfg.siteUrl}${base}/`;

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${cfg.siteUrl}/#website`,
        url: schemaUrl,
        name: cfg.brand,
        inLanguage: t.htmlLang,
        publisher: { "@id": `${cfg.siteUrl}/#org` }
      },
      {
        "@type": "ProfessionalService",
        "@id": `${cfg.siteUrl}/#org`,
        name: cfg.brand,
        url: schemaUrl,
        logo: abs("/assets/img/icon-512.png"),
        image: ogImg,
        description: t.schema.orgDescription,
        email: cfg.contact.email,
        telephone: "+" + cfg.contact.whatsapp,
        areaServed: [{ "@type": "City", name: cfg.person.city }, { "@type": "AdministrativeArea", name: "Rio Grande do Norte" }, { "@type": "Country", name: "Brasil" }],
        address: { "@type": "PostalAddress", addressLocality: cfg.person.city, addressRegion: cfg.person.region, addressCountry: cfg.person.country },
        sameAs: [`https://github.com/${cfg.contact.github}`, `https://www.instagram.com/${cfg.contact.instagram}/`],
        founder: { "@id": `${cfg.siteUrl}/#person` },
        knowsLanguage: ["pt-BR", "en", "es"],
        makesOffer: t.schema.services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s, provider: { "@id": `${cfg.siteUrl}/#org` } } }))
      },
      {
        "@type": "Person",
        "@id": `${cfg.siteUrl}/#person`,
        name: cfg.person.fullName,
        alternateName: cfg.person.shortName,
        jobTitle: t.meta.jobTitle,
        url: schemaUrl,
        image: abs("/assets/img/lucas.webp"),
        sameAs: [`https://github.com/${cfg.contact.github}`, `https://www.instagram.com/${cfg.contact.instagram}/`],
        worksFor: { "@id": `${cfg.siteUrl}/#org` },
        homeLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: cfg.person.city, addressRegion: cfg.person.region, addressCountry: cfg.person.country } },
        knowsAbout: ["HTML", "CSS", "JavaScript", "PHP", "MySQL", "Java", "Android", "Python", "SEO"]
      }
    ]
  };
  const pageLd = ctx.pageType === "trajectory" ? {
    "@context": "https://schema.org",
    "@graph": [
      ...ld["@graph"],
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: pageMeta.title,
        description: pageMeta.description,
        inLanguage: t.htmlLang,
        isPartOf: { "@id": `${cfg.siteUrl}/#website` },
        about: { "@id": `${cfg.siteUrl}/#person` }
      }
    ]
  } : ld;

  return `<!doctype html>
<html lang="${t.htmlLang}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(pageMeta.title)}</title>
  <meta name="description" content="${esc(pageMeta.description)}">
  <meta name="author" content="${esc(cfg.person.fullName)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="color-scheme" content="dark light">
  <meta name="theme-color" content="${cfg.themeColor.dark}" media="(prefers-color-scheme: dark)">
  <meta name="theme-color" content="${cfg.themeColor.light}" media="(prefers-color-scheme: light)">
  ${cfg.seo.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.seo.googleSiteVerification)}">` : ""}
  ${cfg.seo.bingSiteVerification ? `<meta name="msvalidate.01" content="${esc(cfg.seo.bingSiteVerification)}">` : ""}
  <link rel="canonical" href="${url}">
  ${alt}
  <link rel="alternate" hreflang="x-default" href="${cfg.siteUrl}${base}/">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${esc(cfg.brand)}">
  <meta property="og:title" content="${esc(pageMeta.ogTitle)}">
  <meta property="og:description" content="${esc(pageMeta.ogDescription)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${ogImg}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(t.meta.ogImageAlt)}">
  <meta property="og:locale" content="${t.ogLocale}">
  ${others}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(pageMeta.ogTitle)}">
  <meta name="twitter:description" content="${esc(pageMeta.ogDescription)}">
  <meta name="twitter:image" content="${ogImg}">
  <meta name="twitter:image:alt" content="${esc(t.meta.ogImageAlt)}">

  <link rel="icon" href="${rel}favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="${rel}assets/img/apple-touch-icon.png">
  <link rel="manifest" href="${rel}site.webmanifest">

  <link rel="preload" href="${rel}assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${rel}assets/css/style.css?v=${hashes.css}">
  <script>try{var k=localStorage.getItem("macedev-theme");if(k!=="light"&&k!=="dark"){k="light"}document.documentElement.dataset.theme=k}catch(e){}document.documentElement.classList.add("js")</script>
  <script type="application/ld+json">${JSON.stringify(pageLd)}</script>
  ${cfg.analytics.goatcounter ? `<script data-goatcounter="https://${esc(cfg.analytics.goatcounter)}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : ""}
</head>`;
}

function nav(ctx) {
  const { t, langs, lang, rel } = ctx;
  const homePrefix = ctx.pageType ? (ctx.homePath || "../") : "";
  const langHref = (l) => ctx.pageType
    ? ctx.pageLangHrefs[l.code]
    : (l.dir ? rel + l.dir + "/index.html" : rel + "index.html");
  const link = (id, label) => `<a href="${homePrefix}#${id}">${label}</a>`;
  const langSwitch = langs
    .map((l) => `<a href="${langHref(l)}" hreflang="${l.hreflang}" lang="${l.hreflang}" ${l.code === lang ? 'aria-current="true"' : ""} title="${esc(l.langName)}">${l.label}</a>`)
    .join("");
  return `<a class="skip" href="#conteudo">${t.ui.skip}</a>
<header class="nav" id="nav">
  <div class="wrap nav__in">
    <a class="brand" href="${ctx.pageType ? `${ctx.homePath}index.html` : "#topo"}" aria-label="${esc(t.ui.home)}">${SYMBOL("brand__sym", 30)}<span class="brand__name mono">macedev<span class="u">_</span></span></a>
    <button class="nav__toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="${esc(t.ui.menuOpen)}" data-open="${esc(t.ui.menuOpen)}" data-close="${esc(t.ui.menuClose)}"><span></span><span></span></button>
    <div id="menu" class="nav__menu">
      <nav class="nav__links" aria-label="Principal">
        ${link("servicos", t.nav.services)}${link("tour", t.nav.tour)}${link("trabalhos", t.nav.works)}${link("como", t.nav.how)}${link("sobre", t.nav.about)}${link("contato", t.nav.contact)}
      </nav>
      <div class="nav__tools">
        <div class="lang" role="group" aria-label="${esc(t.ui.langLabel)}">${langSwitch}</div>
        <button class="theme" type="button" id="theme" aria-label="${esc(t.ui.themeToLight)}" data-to-light="${esc(t.ui.themeToLight)}" data-to-dark="${esc(t.ui.themeToDark)}">
          <span class="theme__sun">${ic("sun", "", 20)}</span><span class="theme__moon">${ic("moon", "", 20)}</span>
        </button>
        <a class="btn btn--sm" href="${homePrefix}#contato">${t.nav.cta}</a>
      </div>
    </div>
  </div>
</header>`;
}

function badge(ctx) {
  const { t, cfg, rel } = ctx;
  return `<div class="hero__badge">
      <div class="badge-stage" id="badge-stage">
        <canvas class="strap" id="strap" aria-hidden="true"></canvas>
        <div class="badge" id="badge" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(t.hero.badgeLabel)}">
          <div class="badge__inner">
            <div class="badge__face badge__front">
              <span class="badge__clip" aria-hidden="true"></span>
              <div class="badge__head">
                <span class="badge__logo">${SYMBOL("", 26)}<b class="mono">macedev<i>_</i></b></span>
                <span class="badge__tag mono">${t.badge.tag}</span>
              </div>
              <figure class="badge__photo">
                <img src="${rel}assets/img/lucas.webp" width="840" height="923" alt="${esc(cfg.person.shortName)}" draggable="false" decoding="async">
                <span class="badge__dots" aria-hidden="true"></span>
                <span class="br br--tl" aria-hidden="true"></span><span class="br br--tr" aria-hidden="true"></span><span class="br br--bl" aria-hidden="true"></span><span class="br br--br" aria-hidden="true"></span>
                <figcaption class="mono">${t.badge.idLabel} ${t.badge.idValue}</figcaption>
              </figure>
              <div class="badge__who">
                <strong>${esc(t.badge.name)}</strong>
                <span>${esc(t.badge.role)}</span>
              </div>
              <div class="badge__foot mono"><span>${esc(t.badge.place)}</span><span class="status"><i aria-hidden="true"></i>${esc(t.badge.status)}</span></div>
              <div class="badge__foot badge__flip mono" aria-hidden="true">${ic("flip", "", 14)}<span>${t.badge.backHint}</span></div>
              <div class="badge__bars" aria-hidden="true"></div>
            </div>
            <div class="badge__face badge__back" aria-hidden="true">
              <span class="badge__clip" aria-hidden="true"></span>
              <div class="badge__head"><span class="badge__logo">${SYMBOL("", 26)}<b class="mono">${t.badge.backTitle}<i>_</i></b></span></div>
              <ul class="badge__list mono">
                <li><span class="badge__ico">${ic("phone", "", 16)}<span class="sr">WhatsApp</span></span>${esc(cfg.contact.whatsappLabel)}</li>
                <li><span class="badge__ico">${ic("mail", "", 16)}<span class="sr">E-mail</span></span>${esc(cfg.contact.email)}</li>
                <li><span class="badge__ico">${ic("insta", "", 16)}<span class="sr">Instagram</span></span>@${esc(cfg.contact.instagram)}</li>
                <li><span class="badge__ico">${ic("branch", "", 16)}<span class="sr">GitHub</span></span>${esc(cfg.contact.github)}</li>
              </ul>
              <div class="badge__big mono" aria-hidden="true">&gt;_</div>
              <div class="badge__foot badge__flip mono">${ic("flip", "", 14)}<span>${t.badge.backHint}</span></div>
              <div class="badge__bars" aria-hidden="true"></div>
            </div>
          </div>
        </div>
      </div>
      <p class="badge-hint mono" id="badge-hint">${ic("drag", "", 18)}<span>${esc(t.hero.badgeHint)}</span></p>
    </div>`;
}

function hero(ctx) {
  const { t } = ctx;
  const n = [...t.hero.cmd].length;
  return `<section class="hero" id="topo">
  <div class="hero__dots" aria-hidden="true"></div>
  <div class="wrap hero__in">
    <div class="hero__text">
      <p class="cmd mono"><span class="cmd__p">$</span> <span class="type" style="--n:${n}">${esc(t.hero.cmd)}</span><span class="blk" aria-hidden="true"></span></p>
      <h1>${t.hero.h1}</h1>
      <p class="lead">${t.hero.sub}</p>
      <div class="hero__cta">
        <a class="btn" href="#contato">${t.hero.ctaPrimary}</a>
        <a class="btn btn--ghost" href="#trabalhos">${t.hero.ctaSecondary}</a>
      </div>
      <ul class="chips mono" aria-label="Destaques">${t.hero.chips.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
    </div>
    ${badge(ctx)}
  </div>
</section>
<section class="stats" aria-label="Números">
  <div class="wrap">
    <dl class="stats__grid">
      ${t.stats.map((s) => `<div class="stat"><dt class="mono">${esc(s.n)}</dt><dd>${esc(s.l)}</dd></div>`).join("")}
    </dl>
  </div>
</section>`;
}

function services(ctx) {
  const { t } = ctx;
  return `<section class="sec" id="servicos">
  <div class="wrap">
    <header class="sec__head">
      <p class="eyebrow mono">${t.services.eyebrow}</p>
      <h2>${t.services.title}</h2>
      <p class="sec__intro">${t.services.intro}</p>
    </header>
    <div class="grid grid--3">
      ${t.services.items
        .map(
          (s) => `<article class="card reveal">
        ${ic(s.icon, "ic--lg", 56)}
        <h3>${s.title}</h3>
        <p>${s.text}</p>
        <ul class="ticks">${s.points.map((p) => `<li>${p}</li>`).join("")}</ul>
      </article>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>`;
}

function tour(ctx) {
  const { t, rel } = ctx;
  const order = ["frente", "refeitorio", "biblioteca", "lab", "corredor", "auditorio"];
  const rooms = order.map((k) => ({ id: k, name: t.tour.rooms[k] }));
  return `<section class="sec sec--alt" id="tour">
  <div class="wrap tour">
    <div class="tour__text">
      <p class="eyebrow mono">${t.tour.eyebrow}</p>
      <h2>${t.tour.title}</h2>
      <p class="sec__intro">${t.tour.text}</p>
      <ul class="ticks">${t.tour.points.map((p) => `<li>${p}</li>`).join("")}</ul>
      <a class="btn" href="#contato">${t.tour.cta}</a>
    </div>
    <div class="tour__demo">
      <div class="viewer" id="viewer" role="application" tabindex="0" aria-label="${esc(t.tour.viewerLabel)}"
           data-base="${rel}assets/img/tour/" data-rooms='${esc(JSON.stringify(rooms))}'
           data-loading="${esc(t.tour.loading)}" data-nogl="${esc(t.tour.noGl)}">
        <canvas class="viewer__canvas" id="pano"></canvas>
        <div class="viewer__fallback" id="pano-fallback" hidden><img src="${rel}assets/img/tour/frente.webp" alt="" loading="lazy" decoding="async"></div>
        <div class="viewer__ui">
          <span class="viewer__name mono" id="pano-name">${esc(rooms[0].name)}</span>
          <span class="viewer__status mono" id="pano-status" hidden>${esc(t.tour.loading)}</span>
          <div class="viewer__zoom">
            <button type="button" id="pano-in" aria-label="${esc(t.tour.zoomIn)}">${ic("plus", "", 20)}</button>
            <button type="button" id="pano-out" aria-label="${esc(t.tour.zoomOut)}">${ic("minus", "", 20)}</button>
          </div>
          <span class="viewer__hint mono" id="pano-hint">${ic("drag", "", 18)}${esc(t.tour.hint)}</span>
        </div>
      </div>
      <div class="rooms" role="group" aria-label="${esc(t.tour.roomsLabel)}">
        ${rooms
          .map(
            (r, i) => `<button type="button" class="room" data-room="${r.id}" aria-pressed="${i === 0}"><img src="${rel}assets/img/tour/${r.id}-thumb.webp" width="240" height="120" alt="" loading="lazy" decoding="async"><span>${esc(r.name)}</span></button>`
          )
          .join("\n        ")}
      </div>
    </div>
  </div>
</section>`;
}

function works(ctx) {
  const { t, cfg, rel } = ctx;
  const w = t.works;
  const L = cfg.links;
  const pts = (arr) => `<ul class="ticks">${arr.map((p) => `<li>${p}</li>`).join("")}</ul>`;
  const lnk = (href, label, icon = "arrow") => `<a class="link" href="${href}" target="_blank" rel="noopener">${label}${ic(icon, "", 18)}${ext(t)}</a>`;
  return `<section class="sec" id="trabalhos">
  <div class="wrap">
    <header class="sec__head">
      <p class="eyebrow mono">${w.eyebrow}</p>
      <h2>${w.title}</h2>
      <p class="sec__intro">${w.intro}</p>
    </header>

    <article class="case reveal">
      <div class="case__media">
        <figure class="win">
          <div class="win__bar"><i></i><i></i><i></i><span class="mono">studay.site.je</span></div>
          <img src="${rel}assets/img/projects/studay-inicio.webp" width="1200" height="843" alt="${esc(w.studay.alt1)}" loading="lazy" decoding="async">
        </figure>
        <figure class="phones">
          <img src="${rel}assets/img/projects/studay-celular.webp" width="1200" height="773" alt="${esc(w.studay.alt2)}" loading="lazy" decoding="async">
        </figure>
      </div>
      <div class="case__body">
        <p class="tagline mono">${w.studay.tag}</p>
        <h3>${w.studay.name} <small>${w.studay.subtitle}</small></h3>
        <p>${w.studay.text}</p>
        <p class="role">${w.studay.role}</p>
        ${pts(w.studay.points)}
        <p class="stack mono">${w.studay.stack}</p>
        <div class="case__links">${lnk(L.studaySite, w.studay.site)}${lnk(L.studayRepo, w.studay.code, "code")}</div>
      </div>
    </article>

    <article class="case case--rev reveal">
      <div class="case__media case__media--pano">
        <div class="pano-bg" style="background-image:url('${rel}assets/img/tour/frente.webp')" aria-hidden="true"></div>
        <div class="phones-duo">
          <figure class="phone"><img src="${rel}assets/img/projects/mapsif-menu.webp" width="540" height="1097" alt="${esc(w.mapsif.alt)}" loading="lazy" decoding="async"></figure>
          <figure class="phone phone--b"><img src="${rel}assets/img/projects/mapsif-360.webp" width="540" height="1097" alt="${esc(w.mapsif.alt2)}" loading="lazy" decoding="async"></figure>
        </div>
      </div>
      <div class="case__body">
        <p class="tagline mono">${w.mapsif.tag}</p>
        <h3>${w.mapsif.name} <small>${w.mapsif.subtitle}</small></h3>
        <p>${w.mapsif.text}</p>
        <p class="role">${w.mapsif.role}</p>
        ${pts(w.mapsif.points)}
        <p class="stack mono">${w.mapsif.stack}</p>
        <div class="case__links">${lnk(L.mapsifSite, w.mapsif.site)}${lnk(L.mapsifApk, w.mapsif.apk, "download")}${lnk(L.mapsifRepo, w.mapsif.code, "code")}</div>
      </div>
    </article>

    <h3 class="subhead mono">${w.others.title}</h3>
    <div class="grid grid--3">
      ${w.others.items
        .map(
          (o) => `<article class="card card--proj reveal">
        <div class="card__top"><h4 class="mono">${o.name}</h4><span class="tag mono">${o.tag}</span></div>
        <p>${o.text}</p>
        <p class="stack mono">${o.stack}</p>
        ${lnk(L[o.linkKey], w.others.open, "code")}
      </article>`
        )
        .join("\n      ")}
    </div>
    <p class="more"><a class="link" href="https://github.com/${cfg.contact.github}" target="_blank" rel="noopener">${w.others.all}${ic("arrow", "", 18)}${ext(t)}</a></p>
  </div>
</section>`;
}

function principles(ctx) {
  const { t } = ctx;
  return `<section class="sec sec--alt" id="principios">
  <div class="wrap">
    <header class="sec__head">
      <p class="eyebrow mono">${t.principles.eyebrow}</p>
      <h2>${t.principles.title}</h2>
    </header>
    <div class="grid grid--4">
      ${t.principles.items.map((p) => `<article class="card card--plain reveal"><span class="num mono">${p.n}</span><h3>${p.title}</h3><p>${p.text}</p></article>`).join("\n      ")}
    </div>
  </div>
</section>`;
}

function process(ctx) {
  const { t, rel } = ctx;
  const v = t.process.video;
  return `<section class="sec" id="como">
  <div class="wrap">
    <header class="sec__head">
      <p class="eyebrow mono">${t.process.eyebrow}</p>
      <h2>${t.process.title}</h2>
    </header>
    <div class="process">
      <figure class="film" id="film" data-play="${esc(v.play)}" data-pause="${esc(v.pause)}">
        <video id="film-video" muted loop playsinline preload="none" poster="${rel}assets/video/macedev-new-site-poster.webp" width="540" height="960" aria-label="${esc(v.aria)}">
          <source src="${rel}assets/video/macedev-new-site.mp4" type="video/mp4">
        </video>
        <button type="button" class="film__btn mono" id="film-btn" aria-label="${esc(v.pause)}" hidden><span aria-hidden="true">||</span></button>
      </figure>
      <ol class="steps">
        ${t.process.steps.map((s) => `<li class="reveal"><span class="steps__cmd mono"><b>${s.n}</b> $ ${s.cmd}</span><h3>${s.title}</h3><p>${s.text}</p></li>`).join("\n        ")}
      </ol>
    </div>
  </div>
</section>`;
}

function about(ctx) {
  const { t, cfg, rel } = ctx;
  const a = t.about;
  // A idade vai pronta no HTML; a data de nascimento não aparece no site nem no código publicado.
  let age = null;
  if (cfg.person.birth) {
    const birth = new Date(cfg.person.birth + "T12:00:00");
    const now = new Date();
    age = now.getFullYear() - birth.getFullYear();
    if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age--;
  }
  const showAge = cfg.person.showAge && age !== null;
  const rows = a.fetchRows
    .filter((r) => showAge || !r.v.includes("{age}"))
    .map((r) => `<div class="fetch__row"><dt>${r.k}</dt><dd>${r.v.replace("{age}", String(age))}</dd></div>`)
    .join("");
  return `<section class="sec sec--alt" id="sobre">
  <div class="wrap about">
    <div class="about__main">
      <p class="eyebrow mono">${a.eyebrow}</p>
      <h2>${a.title}</h2>
      <p class="sec__intro">${a.p1}</p>
      <p class="sec__intro">${a.p2}</p>
      <h3 class="subhead mono">${a.gallery.title}</h3>
      <div class="class-photos">
        <figure class="class-photos__wide"><img src="${rel}assets/img/aula-logica.webp" width="1400" height="788" alt="${esc(a.gallery.items[0].alt)}" loading="lazy" decoding="async"><figcaption class="mono">${a.gallery.items[0].cap}</figcaption></figure>
        <figure class="class-photos__tall"><img src="${rel}assets/img/aula-html.webp" width="960" height="1198" alt="${esc(a.gallery.items[1].alt)}" loading="lazy" decoding="async"><figcaption class="mono">${a.gallery.items[1].cap}</figcaption></figure>
      </div>
      <h3 class="subhead mono">${a.trailTitle}</h3>
      <ol class="trail">
        ${a.timeline.map((x) => `<li class="reveal"><span class="trail__tag mono">${x.tag}</span><h4>${x.title}</h4><p>${x.text}</p></li>`).join("\n        ")}
      </ol>
    </div>
    <aside class="about__side">
      <div class="tabs" role="tablist" aria-label="${esc(a.tabsLabel)}">
        <button type="button" role="tab" id="tab-client" aria-controls="panel-client" aria-selected="true">${a.tabClient}</button>
        <button type="button" role="tab" id="tab-dev" aria-controls="panel-dev" aria-selected="false" tabindex="-1">${a.tabDev}</button>
      </div>
      <div class="panel" role="tabpanel" id="panel-client" aria-labelledby="tab-client">
        <ul class="ticks ticks--lg">${a.client.map((c) => `<li>${c}</li>`).join("")}</ul>
      </div>
      <div class="panel" role="tabpanel" id="panel-dev" aria-labelledby="tab-dev" hidden>
        <div class="term" >
          <div class="term__bar" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="term__body mono">
            <p class="term__cmd">${a.fetchTitle}</p>
            <dl class="fetch">${rows}</dl>
          </div>
        </div>
        <h3 class="subhead mono">${a.devTitle}</h3>
        <dl class="devrows">${a.devRows.map((r) => `<div><dt class="mono">${r.k}</dt><dd>${r.v}</dd></div>`).join("")}</dl>
      </div>
    </aside>
  </div>
</section>`;
}

function contact(ctx) {
  const { t, cfg } = ctx;
  const c = t.contact;
  const C = cfg.contact;
  return `<section class="sec" id="contato">
  <div class="wrap contact">
    <div class="contact__text">
      <p class="eyebrow mono">${c.eyebrow}</p>
      <h2>${c.title}</h2>
      <p class="sec__intro">${c.text}</p>
      <ul class="clist">
        <li>${ic("chat", "", 28)}<span class="mono">${c.whatsapp}</span><a href="https://wa.me/${C.whatsapp}" target="_blank" rel="noopener">${esc(C.whatsappLabel)}${ext(t)}</a></li>
        <li>${ic("mail", "", 28)}<span class="mono">${c.email}</span><a href="mailto:${C.email}">${esc(C.email)}</a></li>
        <li>${ic("insta", "", 28)}<span class="mono">${c.instagram}</span><a href="https://www.instagram.com/${C.instagram}/" target="_blank" rel="noopener">@${esc(C.instagram)}${ext(t)}</a></li>
        <li>${ic("code", "", 28)}<span class="mono">${c.github}</span><a href="https://github.com/${C.github}" target="_blank" rel="noopener">${esc(C.github)}${ext(t)}</a></li>
      </ul>
    </div>
    <form class="form" id="form" novalidate aria-label="${esc(c.formLabel)}">
      <label>${c.name}<input name="nome" type="text" autocomplete="name" required placeholder="${esc(c.namePh)}"></label>
      <label>${c.type}
        <select name="tipo" required>
          <option value="">${c.typePh}</option>
          ${c.types.map((x) => `<option>${esc(x)}</option>`).join("")}
        </select>
      </label>
      <label>${c.msg}<textarea name="msg" rows="4" placeholder="${esc(c.msgPh)}"></textarea></label>
      <button class="btn" type="submit">${c.submit}</button>
      <p class="form__err" id="form-err" role="alert" hidden>${c.error}</p>
    </form>
  </div>
</section>`;
}

function footer(ctx) {
  const { t, cfg } = ctx;
  return `<footer class="foot">
  <div class="wrap foot__in">
    <div class="foot__brand">${SYMBOL("foot__sym", 28)}<div><strong class="mono">macedev<span class="u">_</span></strong><span>${t.meta.jobTitle}</span></div></div>
    <p class="foot__copy mono">&copy; <span id="year">${new Date().getFullYear()}</span> Macedev · ${esc(cfg.person.fullName)} · ${esc(cfg.person.city)}, ${esc(cfg.person.region)}</p>
    <a class="link" href="#topo">${t.ui.backTop}${ic("arrow", "up", 18)}</a>
  </div>
</footer>`;
}

export function renderPage(ctx) {
  const { t, cfg, hashes, rel } = ctx;
  if (ctx.pageType === "trajectory") return renderTrajectoryPage(ctx);
  const runtime = {
    whatsapp: cfg.contact.whatsapp,
    hello: t.contact.waHello,
    need: t.contact.waNeed
  };
  return `${head(ctx)}
<body>
${lumosDefs()}
${progressBar()}
${nav(ctx)}
<main id="conteudo">
${heroV4(ctx)}
${marqueeV4(ctx)}
${statementV4(ctx)}
${servicesV4(ctx)}
${tour(ctx)}
${works(ctx)}
${principles(ctx)}
${process(ctx)}
${aboutV4(ctx)}
${trailV4(ctx)}
${talkV4(ctx)}
</main>
<canvas class="scene" id="scene" aria-hidden="true"></canvas>
${footer(ctx)}
<div class="grain" aria-hidden="true"></div>
<script type="application/json" id="cfg">${JSON.stringify(runtime)}</script>
<script src="${rel}assets/js/main.js?v=${hashes.main}" defer></script>
<script src="${rel}assets/js/v4.js?v=${hashes.v4}" defer></script>
<script src="${rel}assets/js/badge.js?v=${hashes.badge}" defer></script>
<script src="${rel}assets/js/tour.js?v=${hashes.tour}" defer></script>
<script src="${rel}assets/js/scene.js?v=${hashes.scene}" defer></script>
</body>
</html>
`;
}

function renderTrajectoryPage(ctx) {
  const { t, rel, hashes } = ctx;
  return `${head(ctx)}
<body>
${lumosDefs()}
${progressBar()}
${nav(ctx)}
<main id="conteudo">
${trajectorySection(ctx)}
</main>
${footer(ctx)}
<div class="grain" aria-hidden="true"></div>
<script src="${rel}assets/js/main.js?v=${hashes.main}" defer></script>
<script src="${rel}assets/js/trajectory.js?v=${hashes.trajectory}" defer></script>
</body>
</html>
`;
}

export function render404(ctx) {
  const { t, cfg, base, hashes } = ctx;
  return `<!doctype html>
<html lang="${t.htmlLang}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(t.notFound.title)}</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="${base}/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${base}/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${base}/assets/css/style.css?v=${hashes.css}">
  <script>try{var k=localStorage.getItem("macedev-theme");if(k!=="light"&&k!=="dark"){k="light"}document.documentElement.dataset.theme=k}catch(e){}document.documentElement.classList.add("js")</script>
</head>
<body class="nf">
  <main class="nf__in">
    ${SYMBOL("nf__sym", 76)}
    <p class="cmd mono"><span class="cmd__p">$</span> ${esc(t.notFound.cmd)}</p>
    <h1 class="mono">${t.notFound.h1}<span class="u">_</span></h1>
    <p class="lead">${t.notFound.text}</p>
    <a class="btn" href="${base}/">${t.notFound.back}</a>
  </main>
  <div class="grain" aria-hidden="true"></div>
</body>
</html>
`;
}

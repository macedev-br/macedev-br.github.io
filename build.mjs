// Gera as páginas estáticas (PT na raiz, EN em /en/, ES em /es/), sitemap.xml, robots.txt, 404.html e o manifest.
// Uso: node build.mjs     (precisa só do Node 18+; não instala nada)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderPage, render404 } from "./src/page.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), "utf8");
const write = (p, s) => {
  mkdirSync(dirname(join(root, p)), { recursive: true });
  writeFileSync(join(root, p), s);
};
const hash = (p) => createHash("md5").update(readFileSync(join(root, p))).digest("hex").slice(0, 8);

const cfg = JSON.parse(read("site.config.json"));
// Dados pessoais que não devem ir para o GitHub ficam em site.private.json (está no .gitignore).
if (existsSync(join(root, "site.private.json"))) {
  const priv = JSON.parse(read("site.private.json"));
  if (priv.birth) cfg.person.birth = priv.birth;
}
const base = (cfg.base || "").replace(/\/$/, "");
cfg.siteUrl = cfg.siteUrl.replace(/\/$/, "");

const order = [
  { code: "pt", path: "/", dir: "", hreflang: "pt-BR" },
  { code: "en", path: "/en/", dir: "en", hreflang: "en" },
  { code: "es", path: "/es/", dir: "es", hreflang: "es" }
];
const content = Object.fromEntries(order.map((l) => [l.code, JSON.parse(read(`src/content/${l.code}.json`))]));

// confere se os três idiomas têm as mesmas chaves (evita texto faltando)
const keys = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? (Array.isArray(v) ? [p + k + `[${v.length}]`, ...v.flatMap((x, i) => (x && typeof x === "object" ? keys(x, `${p}${k}[${i}].`) : []))] : keys(v, p + k + ".")) : [p + k]));
const ref = new Set(keys(content.pt));
for (const code of ["en", "es"]) {
  const got = new Set(keys(content[code]));
  const miss = [...ref].filter((k) => !got.has(k));
  const extra = [...got].filter((k) => !ref.has(k));
  if (miss.length || extra.length) {
    console.error(`Idioma ${code}: faltando ${miss.join(", ") || "nada"}; sobrando ${extra.join(", ") || "nada"}`);
    process.exit(1);
  }
}

const hashes = { css: hash("assets/css/style.css"), main: hash("assets/js/main.js"), badge: hash("assets/js/badge.js"), tour: hash("assets/js/tour.js"), scene: hash("assets/js/scene.js"), trajectory: hash("assets/js/trajectory.js"), v4: hash("assets/js/v4.js") };
const langs = order.map((l) => ({ ...l, ogLocale: content[l.code].ogLocale, label: content[l.code].label, langName: content[l.code].langName }));

const trajectoryPaths = Object.fromEntries(order.map((l) => [l.code, `${l.path}trajetoria/`.replace(/\/\//g, "/")]));
const trajectoryLangHrefs = Object.fromEntries(order.map((l) => [l.code, `${cfg.siteUrl}${base}${trajectoryPaths[l.code]}`]));

for (const l of order) {
  const t = content[l.code];
  const url = `${cfg.siteUrl}${base}${l.path}`;
  const rel = l.dir ? "../" : "";
  const html = renderPage({ cfg, t, lang: l.code, langs, url, base, hashes, rel });
  write(l.dir ? `${l.dir}/index.html` : "index.html", html);

  const trajUrl = `${cfg.siteUrl}${base}${trajectoryPaths[l.code]}`;
  const trajRel = l.dir ? "../../" : "../";
  const trajHtml = renderPage({
    cfg, t, lang: l.code, langs, url: trajUrl, base, hashes, rel: trajRel,
    pageType: "trajectory", pageMeta: t.trajectoryPage.meta,
    pagePaths: trajectoryPaths, pageLangHrefs: trajectoryLangHrefs,
    homePath: "../"
  });
  write(`${l.dir ? `${l.dir}/` : ""}trajetoria/index.html`, trajHtml);
}
write("404.html", render404({ cfg, t: content.pt, base, hashes }));

const today = new Date().toISOString().slice(0, 10);
const pageDefs = [
  { path: "/", priority: "1.0" },
  { path: "/en/", priority: "0.8" },
  { path: "/es/", priority: "0.8" },
  { path: "/trajetoria/", priority: "0.7" },
  { path: "/en/trajetoria/", priority: "0.6" },
  { path: "/es/trajetoria/", priority: "0.6" }
];
function altsFor(current) {
  const group = current.includes("/trajetoria/")
    ? ["/trajetoria/", "/en/trajetoria/", "/es/trajetoria/"]
    : ["/", "/en/", "/es/"];
  const lines = group.map((href, i) =>
    `    <xhtml:link rel="alternate" hreflang="${["pt-BR", "en", "es"][i]}" href="${cfg.siteUrl}${base}${href}"/>`
  );
  lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${cfg.siteUrl}${base}/"/>`);
  return lines.join("\n");
}
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pageDefs.map((p) => `  <url>
    <loc>${cfg.siteUrl}${base}${p.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${p.priority}</priority>
${altsFor(p.path)}
  </url>`).join("\n")}
</urlset>
`
);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${cfg.siteUrl}${base}/sitemap.xml\n`);
write(
  "site.webmanifest",
  JSON.stringify(
    {
      name: "Macedev",
      short_name: "Macedev",
      description: content.pt.meta.description,
      start_url: `${base}/`,
      scope: `${base}/`,
      display: "browser",
      background_color: cfg.themeColor.dark,
      theme_color: cfg.themeColor.dark,
      icons: [
        { src: `${base}/assets/img/icon-192.png`, sizes: "192x192", type: "image/png" },
        { src: `${base}/assets/img/icon-512.png`, sizes: "512x512", type: "image/png" }
      ]
    },
    null,
    2
  ) + "\n"
);
// GitHub Pages: evita o processamento do Jekyll
write(".nojekyll", "");
console.log("ok: index.html, en/index.html, es/index.html, trajetoria/index.html, en/trajetoria/index.html, es/trajetoria/index.html, 404.html, sitemap.xml, robots.txt, site.webmanifest");

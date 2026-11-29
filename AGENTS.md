# Projeto: portfólio da Macedev (macedev-br.github.io)

Site estático em português (raiz), inglês (`/en/`) e espanhol (`/es/`), hospedado no GitHub Pages. O contexto geral do Lucas está no AGENTS.md global.

## Como funciona
- HTML, CSS e JavaScript puros, sem frameworks. As páginas são **geradas** por um script Node sem dependências: `node build.mjs`.
- `site.config.json`: dados gerais (contato, SEO, analytics, verificação do Search Console em `seo.googleSiteVerification`).
- `src/page.mjs`: layout e marcação das três línguas. `src/content/pt.json`, `en.json`, `es.json`: textos.
- `assets/css/style.css`, `assets/js/main.js`, `assets/js/badge.js` (crachá com física de corda), `assets/img`, `assets/video`, `assets/brand`.
- Os arquivos `index.html`, `en/`, `es/`, `404.html`, `sitemap.xml`, `robots.txt` e `site.webmanifest` são **gerados**. Edite a fonte e rode `node build.mjs`; não edite o HTML gerado à mão.
- Caminhos relativos, para o site abrir também por `file://` (exceto o tour 360°, que precisa de servidor: `python -m http.server 8000`).

## Marca
- Tom: direto, técnico e acolhedor. Sem emojis. Nome sempre "Macedev" (com `_` apenas no logotipo em fonte mono).
- Verde da marca `#2CE46B` (no tema claro `#0B7A33`), fundo escuro `#0A100C` e `#0E1511`, texto `#E6F2EA`.
- Fontes: Space Grotesk (títulos e texto) e JetBrains Mono (detalhes de terminal).
- O crachá interativo é **sempre escuro e com verde fixo**, em qualquer tema. O símbolo do topo do site muda com o tema; o do crachá não.
- Nunca mostre a data de nascimento: ela fica só em `site.private.json` (ignorado pelo Git).

## Regras
- Os textos em PT, EN e ES precisam andar juntos: mudou um, ajuste os três.
- Depois de mexer em CSS ou JS, rode `node build.mjs` (atualiza as versões dos arquivos para o navegador).
- Nunca commite: `NOTAS-LOCAIS.md`, `PROMPTS-IMAGENS.md`, `site.private.json`, `GIT-PASSO-A-PASSO.md`, `*.zip`.
- Antes de dar o trabalho por pronto: rode o build, abra a página e confira PT, EN e ES, tema claro e escuro, e a tela do celular.

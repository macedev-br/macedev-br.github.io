# Macedev

Site portfólio da **Macedev**, de Lucas Macêdo: criação de sites, apps Android e tours virtuais 360°, em Parelhas, RN.

**Acesse: https://macedev-br.github.io/**

[![Macedev](assets/img/og-cover.png)](https://macedev-br.github.io/)

Versões em [português](https://macedev-br.github.io/), [inglês](https://macedev-br.github.io/en/) e [espanhol](https://macedev-br.github.io/es/).

## O que tem no site

- Serviços, trabalhos (Studay e MapsIF), processo de trabalho e página sobre.
- Crachá interativo no início: arraste para balançar, clique para virar.
- Tour 360° da escola, em WebGL puro, com arrastar, zoom e teclado.
- Tema claro e escuro, que segue o sistema na primeira visita.
- Três idiomas, com `hreflang`, Open Graph, Twitter Cards, dados estruturados (JSON-LD), `sitemap.xml` e `robots.txt`.
- Formulário que monta a mensagem e abre o WhatsApp.
- Acessível por teclado e com suporte a `prefers-reduced-motion`.

## Projetos mostrados

| Projeto | Link |
|---|---|
| Studay | https://studay.site.je/ |
| MapsIF | https://macedev-br.github.io/mapsif/ |

## Tecnologia

HTML, CSS e JavaScript puros, sem frameworks e sem bibliotecas. As páginas dos três idiomas são geradas por um script em Node (`build.mjs`, sem dependências) a partir de `site.config.json` e dos textos em `src/content/`. A hospedagem é o GitHub Pages.

```
index.html, en/, es/         páginas geradas
site.config.json             dados gerais do site
build.mjs                    gerador das páginas
src/page.mjs                 layout
src/content/*.json           textos por idioma
assets/css, assets/js        estilos e scripts
assets/img, assets/video     imagens e vídeo
assets/brand                 logos
```

## Rodar e gerar localmente

É preciso o Node 18 ou mais novo.

```
node build.mjs
python -m http.server 8000
```

Depois abra `http://localhost:8000`. O `build.mjs` regenera as páginas, o `sitemap.xml`, o `robots.txt` e o `site.webmanifest`. O tour 360° só funciona com o site servido por um endereço, não ao abrir o arquivo direto do disco.

## Contato

- Site: https://macedev-br.github.io/
- E-mail: macedev.contato@gmail.com
- Instagram: [@macedev_](https://www.instagram.com/macedev_/)
- GitHub: [@macedev-br](https://github.com/macedev-br)

## Direitos

O conteúdo, as fotos e a identidade visual da Macedev (logo, cores e animações) são de uso exclusivo e todos os direitos são reservados. O código pode ser lido como referência.

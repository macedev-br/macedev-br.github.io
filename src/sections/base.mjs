// Peças compartilhadas pelo visual v4: barra de progresso e o símbolo do Lumos.
// Dentro de <use>, regras com ".mc" como ancestral não casam; o estado vem de variáveis CSS herdadas.

export function progressBar() {
  return `<div class="progress" id="prog" aria-hidden="true"></div>`;
}

export function lumosDefs() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#63F194"/><stop offset="1" stop-color="#17B450"/></linearGradient>
    <clipPath id="ceL"><circle cx="38" cy="68" r="17.5"/></clipPath>
    <clipPath id="ceR"><circle cx="82" cy="68" r="17.5"/></clipPath>
    <linearGradient id="lg" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#22C95F"/><stop offset="1" stop-color="#2AD468"/></linearGradient>
    <symbol id="lumos" viewBox="-16 -24 152 140">
      <ellipse cx="60" cy="112" rx="38" ry="3.4" fill="#0E3B2B" opacity=".12"/>
      <g class="body-g">
        <path d="M3 84L-9 80M5 95L-6 99M117 84L129 80M115 95L126 99" fill="none" stroke="#25CB62" stroke-width="4.6" stroke-linecap="round"/>
        <path d="M10 62L12 6Q13 0 19 4L50 30Q60 28 70 30L101 4Q107 0 108 6L110 62C112 90 92 106 60 106C28 106 8 90 10 62Z" fill="url(#lg)"/>
        <g clip-path="url(#ceL)"><circle cx="38" cy="68" r="17.5" fill="#fff"/><ellipse class="pupil" cx="40" cy="69" rx="8.2" ry="11.5" fill="#0B2A1C"/><g class="lid"><g class="lidb"><rect x="14" y="10" width="52" height="80" fill="#26CE62"/></g></g></g>
        <g clip-path="url(#ceR)"><circle cx="82" cy="68" r="17.5" fill="#fff"/><ellipse class="pupil" cx="80" cy="69" rx="8.2" ry="11.5" fill="#0B2A1C"/><g class="lid"><g class="lidb"><rect x="58" y="10" width="52" height="80" fill="#26CE62"/></g></g></g>
        <g class="hat hat-chef"><circle cx="44" cy="12" r="10" fill="#fff" stroke="#E2DBCA" stroke-width="1.4"/><circle cx="60" cy="6" r="12.5" fill="#fff" stroke="#E2DBCA" stroke-width="1.4"/><circle cx="76" cy="12" r="10" fill="#fff" stroke="#E2DBCA" stroke-width="1.4"/><rect x="40" y="14" width="40" height="16" rx="3" fill="#fff"/><path d="M40 25h40" stroke="#E2DBCA" stroke-width="1.6"/></g>
        <g class="hat hat-cap"><path d="M34 30Q35 6 60 6Q85 6 86 30Z" fill="#0E3B2B"/><rect x="34" y="25" width="52" height="5" fill="#2CE46B"/><path d="M60 26q32-2 44 6q-24 4-44-1z" fill="#14513B"/><circle cx="60" cy="5.5" r="3" fill="#2CE46B"/></g>
        <g class="hat hat-bow"><path d="M88 20L106 11L106 31Z" fill="#E9A23B"/><path d="M88 20L72 11L72 31Z" fill="#F2B958"/><circle cx="88" cy="20" r="4.6" fill="#C98516"/></g>
        <g class="hat hat-grad"><path d="M40 22v10q20 8 40 0V22" fill="#0E3B2B"/><path d="M60 -2L100 12L60 26L20 12Z" fill="#15241B"/><path d="M96 13v18" stroke="#E9A23B" stroke-width="2.6" stroke-linecap="round"/><circle cx="96" cy="33" r="3.2" fill="#E9A23B"/></g>
      </g>
    </symbol>
  </defs>
</svg>`;
}

export function mascot(cls = "", attrs = "") {
  return `<svg class="mc ${cls}" data-mood="hello" viewBox="-16 -24 152 140" aria-hidden="true" ${attrs}><use href="#lumos"/></svg>`;
}

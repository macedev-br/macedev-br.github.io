import { mascot } from "./base.mjs";

export function talkV4({ t, cfg }) {
  const v = t.talkV4;
  const data = {
    whatsapp: cfg.contact.whatsapp,
    messages: v.messages,
    biz: v.biz,
    need: v.need,
    next: v.next,
    review: v.review,
    send: v.send,
    hi: v.hi,
    myBiz: v.myBiz,
    myNeed: v.myNeed,
    idea: v.idea,
    unknown: v.unknown,
    noIdea: v.noIdea,
    someone: v.someone
  };
  return `<section class="talk-v4" id="conversa">
  <div class="wrap">
    <div class="sec-h reveal"><small>${v.eyebrow}</small><h2>${v.title}</h2><p>${v.intro}</p></div>
    <div class="talk__card reveal" id="talk">
      <div class="prog" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="talk__top">
        ${mascot("mascot", "id=\"mascot\" data-mood=\"hello\"")}
        <div class="say" id="say" aria-live="polite">${v.messages[0]}</div>
      </div>
      <div class="step" data-s="0"><div class="opts" id="o-biz"></div></div>
      <div class="step" data-s="1" hidden><div class="opts" id="o-need"></div></div>
      <div class="step" data-s="2" hidden>
        <div class="field"><label for="f-name">${v.nameLabel}</label><input id="f-name" autocomplete="given-name" placeholder="${v.namePh}"></div>
        <div class="field"><label for="f-idea">${v.ideaLabel}</label><textarea id="f-idea" placeholder="${v.ideaPh}"></textarea></div>
      </div>
      <div class="step" data-s="3" hidden><div class="sum" id="sum"></div></div>
      <div class="talk__foot"><button type="button" class="back" id="back" hidden>${v.back}</button><span></span><button type="button" class="go" id="go" disabled>${v.next}</button></div>
      <noscript><p><a class="btn" href="https://wa.me/${cfg.contact.whatsapp}">${v.fallback}</a> · <a href="mailto:${cfg.contact.email}">${v.fallbackEmail}</a></p></noscript>
    </div>
  </div>
  <script type="application/json" id="quiz">${JSON.stringify(data)}</script>
</section>`;
}

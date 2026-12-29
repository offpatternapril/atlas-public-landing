// «Визитки специалистов и компаний»: free cards that people build themselves (atlas-smart-library, miniapp/self_cards.py).
// The block is filled in the browser from /api/cards, so an approved card appears and a deleted one
// disappears within minutes, without a rebuild. While the feature is off (/api/cards answers 404),
// nothing is shown: not the block, not the links to the constructor.
// /api/cards holds only the cards with a paid place in «Своё дело», so each of them is marked as advertising.
export const BUILDER = "https://app.atlascards.org/self-card";

const TEXT = {
  ru: {title: "Визитки специалистов и компаний", create: "Создать свою визитку бесплатно", go: "Визитка ›", more: "Показать ещё", ad: "Реклама", place: "Размещение в разделе от 19 zł/мес.:"},
  uk: {title: "Візитки фахівців і компаній", create: "Створити свою візитку безкоштовно", go: "Візитка ›", more: "Показати ще", ad: "Реклама", place: "Розміщення в розділі від 19 zł/міс.:"},
  be: {title: "Візіткі спецыялістаў і кампаній", create: "Стварыць сваю візітку бясплатна", go: "Візітка ›", more: "Паказаць яшчэ", ad: "Рэклама", place: "Размяшчэнне ў раздзеле ад 19 zł/мес.:"},
  pl: {title: "Wizytówki specjalistów i firm", create: "Zrób swoją wizytówkę za darmo", go: "Wizytówka ›", more: "Pokaż więcej", ad: "Reklama", place: "Miejsce w tym dziale od 19 zł/mies.:"},
  en: {title: "Specialists and businesses", create: "Create your own card for free", go: "Card ›", more: "Show more", ad: "Ad", place: "A place in this section from 19 zł/month:"},
};

const CONTACTS = `<a href="https://t.me/offpattern_april" target="_blank" rel="noopener">Telegram</a> · <a href="https://wa.me/380773771760" target="_blank" rel="noopener">WhatsApp</a>`;

/** mode: "list" shows the cards with the links to the constructor and to the administrator, "search" only the cards that match the catalog search. */
export function mastersBlock(lang, mode) {
  const t = TEXT[lang];
  return `<section id="masters" data-mode="${mode}" data-lang="${lang}" data-go="${t.go}" data-more="${t.more}" data-ad="${t.ad}" hidden><h2>${t.title}</h2>
${mode === "search" ? "" : `<p><a class="tg" href="${BUILDER}" rel="noopener">${t.create}</a></p><p>${t.place} ${CONTACTS}</p>`}</section>
<script>
(function(){var box=document.getElementById("masters");if(!box||!window.fetch)return;
var mode=box.dataset.mode,lang=box.dataset.lang,cards=[],limit=6,ul,more,q=document.getElementById("q");
function el(tag,text,cls){var e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function words(){return q?q.value.toLowerCase().trim().split(/\\s+/).filter(Boolean):[];}
function text(c){var jobs=Object.keys(c.job).map(function(k){return c.job[k];});return [c.name,c.city].concat(jobs,c.services).join(" ").toLowerCase();}
function draw(){var w=words(),found=mode==="search"&&!w.length?[]:cards.filter(function(c){var s=text(c);return w.every(function(x){return s.indexOf(x)>=0;});});
  ul.replaceChildren.apply(ul,found.slice(0,limit).map(function(c){var li=el("li"),card=el("div","","card"),a=el("a"),foot=el("div","","card-foot"),go=el("a",box.dataset.go,"go"),href="/v/"+encodeURIComponent(c.slug);
    a.href=go.href=href;card.append(el("b",box.dataset.ad,"fresh"));a.append(el("strong",c.name+" — "+(c.job[lang]||c.job.pl)));go.setAttribute("aria-label",c.name);
    if(c.city)foot.append(el("em",c.city));foot.append(go);card.append(a,el("span",c.services.join(", ")),foot);li.append(card);return li;}));
  more.hidden=found.length<=limit;more.textContent=box.dataset.more+" ("+(found.length-limit)+")";
  if(mode==="search"){box.hidden=!found.length;var none=document.getElementById("none");if(found.length&&none)none.hidden=true;}}
fetch("/api/cards").then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){
  cards=d.cards||[];ul=el("ul","","cards");more=el("button","","more");more.type="button";more.addEventListener("click",function(){limit+=6;draw();});
  box.querySelector("h2").after(ul,more);box.querySelector("h2").hidden=!cards.length;
  if(mode==="list")box.hidden=false;if(q)q.addEventListener("input",function(){limit=6;draw();});draw();}).catch(function(){});})();
</script>`;
}

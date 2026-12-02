// Public web version of the ATLAS catalog: static pages under https://atlascards.org/atlas/catalog/.
// Input: the export of the catalog server (GET /public/catalog.json), saved by the deploy workflow.
// Output: /atlas/catalog/ (all sections + search), one page per section and one page per card.
// Only public card fields are used; reader data and "local people" are not part of the export.
// Favorites, reminders, AI search and reader tickets stay in Telegram: every page leads there.

const SITE = "https://atlascards.org";
const ROOT = "/atlas/catalog/";
const BOT = "https://t.me/atlas_smart_library_bot";
const PRIVACY = "https://natural-trust-production-c416.up.railway.app/privacy";

// Section order and short Latin addresses (the catalog stores the Russian names).
const SECTIONS = [
  ["Здоровье и медицина", "zdorove"],
  ["Документы и процедуры", "dokumenty"],
  ["Образование и курсы", "obrazovanie"],
  ["Покупки и магазины", "pokupki"],
  ["Путешествия", "puteshestviya"],
  ["Услуги и специалисты", "uslugi"],
  ["ИИ и приложения", "ii-i-prilozheniya"],
  ["Другое", "drugoe"],
];
// Section icons and colours, the same as in the Telegram catalog.
const ICONS = {"Здоровье и медицина": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3H5v5a4 4 0 0 0 8 0V3h-1\"/><path d=\"M9 12v2a5 5 0 0 0 10 0v-1.5\"/><circle cx=\"19\" cy=\"10.5\" r=\"2\"/></svg>", "bg": "#FCEBEB", "fg": "#A32D2D"}, "Документы и процедуры": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"/><path d=\"M14 3v5h5M9 13h6M9 17h4\"/></svg>", "bg": "#FAEEDA", "fg": "#854F0B"}, "Образование и курсы": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 9l9-5 9 5-9 5z\"/><path d=\"M7 11v5c3 2 7 2 10 0v-5\"/></svg>", "bg": "#E6F1FB", "fg": "#185FA5"}, "Покупки и магазины": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 8h12l-1 12H7z\"/><path d=\"M9 8V6a3 3 0 0 1 6 0v2\"/></svg>", "bg": "#FBEAF0", "fg": "#993556"}, "Путешествия": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.5 20l1.5-6-5-1-2 2-2-1 2-3-1-3 2-1 2 2 5-1-1-6 2-1 3 7 4-1a1.5 1.5 0 0 1 .5 3l-4 1-1 8z\"/></svg>", "bg": "#E1F5EE", "fg": "#0F6E56"}, "Услуги и специалисты": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"7\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18\"/></svg>", "bg": "#EEEDFE", "fg": "#534AB7"}, "ИИ и приложения": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z\"/><path d=\"M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z\"/></svg>", "bg": "#EAF3DE", "fg": "#3B6D11"}, "Другое": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5\" cy=\"12\" r=\"1.4\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\"/><circle cx=\"19\" cy=\"12\" r=\"1.4\"/></svg>", "bg": "#F1EFE8", "fg": "#5F5E5A"}};

// A few cards carry the section name in another interface language; they belong to the same section.
const ALIASES = (() => {
  const names = [
    ["Здоров’я та медицина", "Здароўе і медыцына", "Zdrowie i medycyna", "Health and medicine"],
    ["Документи та процедури", "Дакументы і працэдуры", "Dokumenty i procedury", "Documents and procedures"],
    ["Освіта та курси", "Адукацыя і курсы", "Edukacja i kursy", "Education and courses"],
    ["Покупки та магазини", "Пакупкі і крамы", "Zakupy i sklepy", "Shopping and stores"],
    ["Подорожі", "Падарожжы", "Podróże", "Travel"],
    ["Послуги та фахівці", "Паслугі і спецыялісты", "Usługi i specjaliści", "Services and specialists"],
    ["ШІ та застосунки", "ШІ і праграмы", "AI i aplikacje", "AI and apps"],
    ["Інше", "Іншае", "Inne", "Other"],
  ];
  const map = new Map();
  names.forEach((list, index) => list.forEach(name => map.set(name.toLowerCase(), SECTIONS[index][0])));
  return map;
})();
const sectionName = name => ALIASES.get(String(name || "").trim().toLowerCase()) || String(name || "").trim() || "Другое";
// Groups and chats from the "Community" tab stay in Telegram only.
const HIDDEN_SECTIONS = new Set(["Группы и сообщества"]);
const LANGS = {ru: "русский", uk: "украинский", be: "белорусский", pl: "польский", en: "английский"};

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const jsonLd = value => JSON.stringify(value).replace(/</g, "\\u003c");
const clip = (text, n) => { const t = String(text || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; };
const safeUrl = url => /^https?:\/\//i.test(String(url || "")) ? String(url) : "";
const host = url => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const tgCard = id => `${BOT}?startapp=resource_${id}`;
const translit = text => {
  const map = {а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ё:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"c",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya"};
  return String(text).toLowerCase().split("").map(c => map[c] ?? c).join("").normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "razdel";
};

export function sectionsOf(items) {
  const known = new Map(SECTIONS);
  const order = SECTIONS.map(([name]) => name);
  const groups = new Map();
  for (const item of items) {
    const name = item.category || "Другое";
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(item);
  }
  return [...groups.entries()]
    .sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99) || a[0].localeCompare(b[0], "ru"))
    .map(([name, list]) => ({name, slug: known.get(name) || translit(name), items: list.sort((a, b) => a.title.localeCompare(b.title, "ru"))}));
}

const CSS = `@font-face{font-family:"Lora";src:url("/atlas/fonts/lora.woff") format("woff");font-weight:400 700;font-display:swap}
:root{--ink:#f3e9da;--muted:#cdbfc6;--line:rgba(243,233,218,.15);--card:rgba(243,233,218,.06);--lilac:#c4bcff;--mint:#9EE6C8;--serif:"Lora",Georgia,serif;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#241a29;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(900px 600px at 85% -10%,rgba(106,92,255,.22),transparent 60%),radial-gradient(700px 500px at -10% 35%,rgba(138,90,142,.35),transparent 60%),linear-gradient(180deg,#3a2843 0%,#2e2135 40%,#271c2d 75%,#211825 100%);background-color:#241a29;line-height:1.55}
a{color:inherit}.wrap{max-width:960px;margin:0 auto;padding:0 20px}
.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:22px 0 8px}
.wordmark{display:flex;flex-direction:column;line-height:1;text-decoration:none}.wm-a{font-family:var(--serif);font-size:30px;letter-spacing:.32em}.wm-s{font-family:var(--serif);font-style:italic;font-size:12px;letter-spacing:.24em;color:var(--lilac);margin-top:6px}
.tg{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:10px 18px;border-radius:999px;background:linear-gradient(135deg,#6a5cff,#8a5cf0);color:#fff;font-weight:700;text-decoration:none}
.tg.ghost{background:transparent;border:1px solid var(--line);color:var(--ink)}
.crumbs{margin:14px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px;font-size:14px;color:var(--muted)}.crumbs li+li::before{content:"›";margin-right:6px}.crumbs a{color:var(--lilac);text-decoration:none}.crumbs a:hover{color:#fff}
.back{display:inline-flex;align-items:center;gap:6px;min-height:40px;margin:14px 0 0;padding:6px 14px 6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:15px;text-decoration:none;cursor:pointer}.back:hover{border-color:var(--lilac)}
.link{display:inline-flex;align-items:center;gap:6px;color:var(--lilac);font-weight:600;text-decoration:none;overflow-wrap:anywhere}.link:hover{color:#fff}.link svg{flex:none}
.actions.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.actions.two .tg{width:100%;padding:10px 12px;text-align:center}
@media(max-width:420px){.actions.two{grid-template-columns:1fr}}
h1{font-family:var(--serif);font-weight:500;font-size:clamp(30px,6vw,44px);line-height:1.15;margin:14px 0 10px}
h2{font-family:var(--serif);font-weight:500;font-size:24px;margin:34px 0 12px}
.lead{color:var(--muted);font-size:17px;max-width:680px}
.search{display:block;width:100%;max-width:560px;min-height:48px;margin:0 0 6px;padding:12px 16px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.2);color:var(--ink);font:inherit}
.search-label{display:block;margin:20px 0 6px;color:var(--muted);font-size:15px}
.sections{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:16px 0 0;padding:0;list-style:none;max-width:720px}.sections a{display:flex;align-items:center;gap:10px;height:100%;min-height:64px;padding:10px 10px 10px 12px;border-radius:14px;border:1px solid rgba(196,188,255,.28);text-decoration:none;background:rgba(74,67,166,.22);font-size:14.5px;line-height:1.3}.sections a:hover{border-color:var(--lilac)}.sections .ico{flex:none;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px}.sections .ico svg{width:20px;height:20px}.sections .name{flex:1;min-width:0}.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.card{position:relative;display:flex;flex-direction:column;height:100%;padding:16px;border-radius:16px;border:1px solid var(--line);background:var(--card)}.card:hover{border-color:var(--lilac)}.card>a{text-decoration:none}.card>a::after{content:"";position:absolute;inset:0;border-radius:16px}
.card strong{display:block;font-size:17px;margin-bottom:6px}.card span{display:block;color:var(--muted);font-size:14px}.card-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:12px}.card em{font-style:normal;font-size:13px;color:var(--mint)}.go{position:relative;z-index:1;flex:none;display:inline-flex;align-items:center;gap:6px;min-height:36px;margin-left:auto;padding:6px 14px;border-radius:999px;background:rgba(106,92,255,.85);color:#fff;font-size:14px;font-weight:600;text-decoration:none}.go:hover{background:#6a5cff}
.panel{margin:18px 0;padding:20px;border-radius:18px;border:1px solid var(--line);background:var(--card)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px 20px;margin:0}.facts dt{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.facts dd{margin:2px 0 0}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}
.promo{margin:34px 0;padding:22px;border-radius:18px;border:1px solid rgba(158,230,200,.35);background:rgba(158,230,200,.06)}.promo p{margin:0 0 14px;color:var(--muted)}
.lead,.card span,.promo p{text-align:justify;text-justify:inter-word;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:break-word}
@media(min-width:700px){.card span{text-align:left}}
.more{display:block;width:100%;min-height:46px;margin:12px 0 0;padding:10px 16px;border-radius:14px;border:1px solid rgba(196,188,255,.35);background:rgba(74,67,166,.22);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}.more:hover{border-color:var(--lilac)}
.tgbar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:20;display:flex;align-items:center;gap:10px;max-width:640px;margin:0 auto;padding:10px 10px 10px 16px;border-radius:18px;border:1px solid rgba(196,188,255,.4);background:rgba(36,26,54,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 30px rgba(0,0,0,.35);transform:translateY(140%);transition:transform .3s ease}
.tgbar.on{transform:none}.tgbar p{flex:1;margin:0;font-size:14px;line-height:1.35}.tgbar p b{display:block;font-size:15px}.tgbar .tg{flex:none;min-height:40px;padding:8px 14px;font-size:14px}
.tgbar .x{flex:none;width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:var(--muted);font-size:20px;line-height:1;cursor:pointer}
@media(prefers-reduced-motion:reduce){.tgbar{transition:none}}
body{padding-bottom:96px}
.hint{margin:10px 0 0;padding:12px 14px;border-radius:14px;border:1px dashed rgba(158,230,200,.45);color:var(--muted);font-size:14px}.hint a{color:var(--mint);font-weight:600;text-decoration:none}
[hidden]{display:none!important}
footer{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;padding:30px 0 40px;margin-top:30px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
:focus-visible{outline:3px solid var(--lilac);outline-offset:3px}`;

const PIN_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>`;
const GLOBE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>`;
const TG_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.6 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.2-8.3c.4-.4-.1-.6-.6-.2L6 13.6l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6L20.5 3c.9-.3 1.7.2 1.4 1.3z"/></svg>`;

function page({path, title, description, body, crumbs = [], ld = []}) {
  const url = SITE + path;
  const trail = [{name: "ATLAS", path: "/atlas/"}, {name: "Каталог", path: ROOT}, ...crumbs];
  const breadcrumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: trail.map((c, i) => ({"@type": "ListItem", position: i + 1, name: c.name, item: SITE + c.path}))};
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(clip(description, 160))}">
<meta name="robots" content="index,follow"><link rel="canonical" href="${esc(url)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(clip(description, 200))}"><meta property="og:type" content="website"><meta property="og:url" content="${esc(url)}"><meta property="og:site_name" content="ATLAS Smart Library"><meta property="og:locale" content="ru_RU">
${[breadcrumb, ...ld].map(item => `<script type="application/ld+json">${jsonLd(item)}</script>`).join("\n")}
<style>${CSS}</style></head>
<body><div class="wrap">
<header class="top"><a class="wordmark" href="/atlas/" aria-label="ATLAS Smart Library"><span class="wm-a">ATLAS</span><span class="wm-s">smart library</span></a><a class="tg" href="${BOT}" rel="noopener">${TG_ICON}Открыть в Telegram</a></header>
<a class="back" href="${esc(trail[trail.length - 2].path)}" data-back><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>Назад</a>
<nav aria-label="Навигация"><ol class="crumbs">${trail.map((c, i) => `<li>${i === trail.length - 1 ? esc(c.name) : `<a href="${esc(c.path)}">${esc(c.name)}</a>`}</li>`).join("")}</ol></nav>
<main>${body}</main>
<aside class="tgbar" id="tgbar" aria-label="ATLAS в Telegram"><p><b>Больше — в Telegram</b>Избранное, напоминания, ИИ</p><a class="tg" href="${BOT}" rel="noopener">${TG_ICON}Открыть</a><button type="button" class="x" aria-label="Скрыть">×</button></aside>
<footer><span>© ${new Date().getUTCFullYear()} ATLAS Smart Library · каталог обновляется ежедневно</span><a href="${PRIVACY}" rel="noopener">Политика конфиденциальности</a></footer>
</div>
<script>
// "Back" returns to the previous page of this site; opened from elsewhere it goes one level up.
var back=document.querySelector("[data-back]");if(back)back.addEventListener("click",function(e){try{if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1){e.preventDefault();history.back();}}catch(_){}});
(function(){var bar=document.getElementById("tgbar"),closed=false;try{closed=sessionStorage.getItem("atlas_tgbar")==="0";}catch(_){}
if(closed){bar.remove();return;}bar.querySelector(".x").addEventListener("click",function(){bar.remove();try{sessionStorage.setItem("atlas_tgbar","0");}catch(_){}});
function check(){bar.classList.toggle("on",window.scrollY>240);}addEventListener("scroll",check,{passive:true});check();})();
// Every card list shows 3 cards and a "Show more" button (6 more per tap); search filters each list the same way.
(function(){var FIRST=3,STEP=6,words=[],lists=[].slice.call(document.querySelectorAll("ul.cards")).map(function(ul){
  var btn=document.createElement("button");btn.type="button";btn.className="more";ul.parentNode.insertBefore(btn,ul.nextSibling);
  var list={ul:ul,btn:btn,limit:FIRST,items:[].slice.call(ul.querySelectorAll(":scope > li"))};
  btn.addEventListener("click",function(){list.limit+=STEP;render(list);});return list;});
function matches(li){return words.every(function(w){return (li.dataset.search||"").indexOf(w)>=0;});}
function render(list){var found=list.items.filter(matches);list.items.forEach(function(li){li.hidden=true;});
  found.slice(0,list.limit).forEach(function(li){li.hidden=false;});var rest=found.length-list.limit;
  list.btn.hidden=rest<=0;list.btn.textContent="Показать ещё ("+Math.max(rest,0)+")";
  var block=list.ul.closest("[data-block]");if(block)block.hidden=!found.length;return found.length;}
lists.forEach(render);
var q=document.getElementById("q");if(!q)return;var none=document.getElementById("none"),timer;
function jump(){var first=document.querySelector("[data-block]:not([hidden]) ul.cards > li:not([hidden])");if(first)first.scrollIntoView({behavior:"smooth",block:"center"});}
q.addEventListener("input",function(){words=q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);var any=0;
  lists.forEach(function(list){list.limit=FIRST;any+=render(list);});none.hidden=!!any||!words.length;var ask=document.getElementById("askhint");if(ask)ask.hidden=!words.length||!any;
  clearTimeout(timer);if(words.length&&any)timer=setTimeout(jump,900);});
q.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();clearTimeout(timer);q.blur();jump();}});})();
</script>
</body></html>
`;
}

const promo = `<section class="promo" aria-label="ATLAS в Telegram"><h2 style="margin-top:0">В Telegram — ещё больше</h2><p>Избранное, напоминания, умный поиск «Спроси ATLAS», маршрут «Польша с нуля», «Свои люди в Познани» и ваш читательский билет — в каталоге ATLAS в Telegram. Бесплатно, на 5 языках.</p><a class="tg" href="${BOT}" rel="noopener">${TG_ICON}Открыть ATLAS в Telegram</a></section>`;

function cardTile(item) {
  return `<li data-search="${esc((item.title + " " + item.description + " " + item.category + " " + item.city).toLowerCase())}"><div class="card"><a href="${ROOT}card/${item.id}/"><strong>${esc(item.title)}</strong></a><span>${esc(clip(item.description, 140))}</span><div class="card-foot">${item.city ? `<em>${esc(item.city)}</em>` : ""}<a class="go" href="${ROOT}card/${item.id}/" aria-label="Подробнее: ${esc(item.title)}">Перейти</a></div></div></li>`;
}

function cardPage(item, section) {
  const languages = (item.service_languages || []).map(code => LANGS[code]).filter(Boolean);
  const facts = [
    ["Раздел", `<a class="link" href="${ROOT}${section.slug}/">${esc(section.name)}<span aria-hidden="true">›</span></a>`],
    item.city && ["Город", esc(item.city)],
    item.address && ["Адрес", /^https?:\/\//i.test(item.address)
      ? `<a class="link" href="${esc(item.address)}" target="_blank" rel="noopener">${PIN_ICON}Открыть на карте<span aria-hidden="true">›</span></a>`
      : `<a class="link" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent([item.address, item.city].filter(Boolean).join(", "))}" target="_blank" rel="noopener">${PIN_ICON}${esc(item.address)}<span aria-hidden="true">›</span></a>`],
    languages.length && ["Язык обслуживания", esc(languages.join(", "))],
  ].filter(Boolean);
  const path = `${ROOT}card/${item.id}/`;
  const others = section.items.filter(other => other.id !== item.id).slice(0, 6);
  const body = `<h1>${esc(item.title)}</h1>
<p class="lead">${esc(item.description)}</p>
<div class="panel"><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></div>
<div class="actions two"><a class="tg" href="${esc(item.url)}" rel="noopener" target="_blank">${GLOBE_ICON}Перейти на сайт</a><a class="tg" href="${tgCard(item.id)}" rel="noopener">${TG_ICON}Открыть в Telegram</a></div>
<p class="hint">В каталоге в Telegram эту карточку можно <a href="${tgCard(item.id)}" rel="noopener">добавить в избранное, поставить напоминание и поделиться с друзьями ›</a></p>
${others.length ? `<h2>Ещё в разделе «${esc(section.name)}»</h2><ul class="cards">${others.map(cardTile).join("")}</ul>` : ""}
${promo}`;
  return page({
    path, title: `${item.title} — ${section.name} | ATLAS`, description: item.description || `${item.title} в каталоге ATLAS Smart Library`, body,
    crumbs: [{name: section.name, path: `${ROOT}${section.slug}/`}, {name: item.title, path}],
    ld: [{"@context": "https://schema.org", "@type": "WebPage", name: item.title, url: SITE + path, inLanguage: "ru",
      isPartOf: {"@type": "WebSite", name: "ATLAS Smart Library", url: SITE + "/atlas/"},
      mainEntity: {"@type": "Thing", name: item.title, description: clip(item.description, 500), url: item.url,
        ...(item.address || item.city ? {address: [item.address, item.city].filter(Boolean).join(", ")} : {})}}],
  });
}

function sectionPage(section) {
  const path = `${ROOT}${section.slug}/`;
  const body = `<h1>${esc(section.name)}</h1>
<p class="lead">${section.items.length} ${plural(section.items.length)} в разделе «${esc(section.name)}» каталога ATLAS — полезные сайты, сервисы и специалисты для жизни в Польше.</p>
<ul class="cards">${section.items.map(cardTile).join("")}</ul>
${promo}`;
  return page({path, title: `${section.name} — каталог ATLAS для жизни в Польше`, description: `${section.name}: ${section.items.slice(0, 5).map(i => i.title).join(", ")} и другие ресурсы каталога ATLAS.`, body,
    crumbs: [{name: section.name, path}],
    ld: [{"@context": "https://schema.org", "@type": "CollectionPage", name: section.name, url: SITE + path, inLanguage: "ru",
      mainEntity: {"@type": "ItemList", numberOfItems: section.items.length, itemListElement: section.items.map((item, i) => ({"@type": "ListItem", position: i + 1, url: `${SITE}${ROOT}card/${item.id}/`, name: item.title}))}}]});
}

function plural(n) {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? "ресурс" : a >= 2 && a <= 4 && (b < 12 || b > 14) ? "ресурса" : "ресурсов";
}

function indexPage(sections, total, recent) {
  const body = `<h1>Каталог ATLAS: полезное для жизни в Польше</h1>
<p class="lead">${total} ${plural(total)}: медицина, документы, учёба, покупки, услуги и специалисты. Здесь — открытая версия каталога для просмотра; в Telegram — поиск с ИИ, избранное, напоминания и ваш читательский билет.</p>
<label for="q" class="search-label">Поиск по каталогу</label>
<input id="q" class="search" type="search" enterkeyhint="search" placeholder="Например: стоматолог, NFZ, курсы польского" autocomplete="off">
<p id="askhint" class="hint" hidden>Нужен точный ответ? <a href="${BOT}" rel="noopener">Спросите ATLAS в Telegram — ИИ подберёт ресурсы из каталога ›</a></p>
<p id="none" class="lead" hidden>Ничего не нашлось. Попробуйте другие слова или <a href="${BOT}" rel="noopener">спросите ATLAS в Telegram</a>.</p>
<ul class="sections" aria-label="Разделы">${sections.map(s => { const icon = ICONS[s.name] || ICONS["Другое"]; return `<li><a href="${ROOT}${s.slug}/"><i class="ico" aria-hidden="true" style="background:${icon.bg};color:${icon.fg}">${icon.svg}</i><span class="name">${esc(s.name)}</span><span class="visually-hidden">, ${s.items.length} ${plural(s.items.length)}</span></a></li>`; }).join("")}</ul>
${recent.length ? `<section data-block><h2>Новое за неделю</h2><ul class="cards">${recent.map(cardTile).join("")}</ul></section>` : ""}
${sections.map(s => `<section data-block><h2><a href="${ROOT}${s.slug}/" style="text-decoration:none">${esc(s.name)}</a></h2><ul class="cards">${s.items.map(cardTile).join("")}</ul></section>`).join("\n")}
${promo}
`;
  return page({path: ROOT, title: "Каталог ATLAS — полезные ресурсы и специалисты для жизни в Польше", description: `Открытый каталог ATLAS Smart Library: ${total} полезных ресурсов для жизни в Польше — медицина, документы, учёба, покупки, услуги и специалисты.`, body,
    ld: [{"@context": "https://schema.org", "@type": "CollectionPage", name: "Каталог ATLAS", url: SITE + ROOT, inLanguage: "ru",
      hasPart: sections.map(s => ({"@type": "CollectionPage", name: s.name, url: `${SITE}${ROOT}${s.slug}/`}))}]});
}

/** Writes all catalog pages with write(path, html) and returns their absolute URLs for the sitemap. */
export function buildCatalog(data, write, today = new Date()) {
  const items = (Array.isArray(data?.items) ? data.items : [])
    .filter(item => Number.isInteger(item?.id) && item.id > 0 && String(item.title || "").trim() && safeUrl(item.url))
    .map(item => ({...item, title: String(item.title).trim(), description: String(item.description || "").trim(),
      category: sectionName(item.category), city: String(item.city || "").trim(), address: String(item.address || "").trim()}));
  for (let i = items.length - 1; i >= 0; i--) if (HIDDEN_SECTIONS.has(items[i].category)) items.splice(i, 1);
  if (!items.length) throw new Error("The catalog export has no cards");
  const sections = sectionsOf(items);
  const weekAgo = new Date(today.getTime() - 7 * 864e5).toISOString().slice(0, 10);
  const recent = items.filter(item => item.added && item.added >= weekAgo).sort((a, b) => b.added.localeCompare(a.added) || b.id - a.id).slice(0, 9);
  const urls = [SITE + ROOT];
  write("atlas/catalog/index.html", indexPage(sections, items.length, recent));
  for (const section of sections) {
    write(`atlas/catalog/${section.slug}/index.html`, sectionPage(section));
    urls.push(`${SITE}${ROOT}${section.slug}/`);
    for (const item of section.items) {
      write(`atlas/catalog/card/${item.id}/index.html`, cardPage(item, section));
      urls.push(`${SITE}${ROOT}card/${item.id}/`);
    }
  }
  return urls;
}

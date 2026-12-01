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
.crumbs{margin:18px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px;font-size:14px;color:var(--muted)}.crumbs li+li::before{content:"›";margin-right:6px}
h1{font-family:var(--serif);font-weight:500;font-size:clamp(30px,6vw,44px);line-height:1.15;margin:14px 0 10px}
h2{font-family:var(--serif);font-weight:500;font-size:24px;margin:34px 0 12px}
.lead{color:var(--muted);font-size:17px;max-width:680px}
.search{display:block;width:100%;max-width:560px;min-height:48px;margin:18px 0 6px;padding:12px 16px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.2);color:var(--ink);font:inherit}
.sections{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0;padding:0;list-style:none}.sections a{display:inline-flex;min-height:40px;align-items:center;padding:8px 14px;border-radius:999px;border:1px solid var(--line);text-decoration:none;background:var(--card)}.sections small{margin-left:6px;color:var(--muted)}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.card{display:block;height:100%;padding:16px;border-radius:16px;border:1px solid var(--line);background:var(--card);text-decoration:none}.card:hover{border-color:var(--lilac)}
.card strong{display:block;font-size:17px;margin-bottom:6px}.card span{display:block;color:var(--muted);font-size:14px}.card em{display:block;margin-top:8px;font-style:normal;font-size:13px;color:var(--mint)}
.panel{margin:18px 0;padding:20px;border-radius:18px;border:1px solid var(--line);background:var(--card)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px 20px;margin:0}.facts dt{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.facts dd{margin:2px 0 0}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}
.promo{margin:34px 0;padding:22px;border-radius:18px;border:1px solid rgba(158,230,200,.35);background:rgba(158,230,200,.06)}.promo p{margin:0 0 14px;color:var(--muted)}
.lead,.card span,.promo p{text-align:justify;text-justify:inter-word;hyphens:auto;-webkit-hyphens:auto;overflow-wrap:break-word}
@media(min-width:700px){.card span{text-align:left}}
[hidden]{display:none!important}
footer{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;padding:30px 0 40px;margin-top:30px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
:focus-visible{outline:3px solid var(--lilac);outline-offset:3px}`;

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
<nav aria-label="Навигация"><ol class="crumbs">${trail.map((c, i) => `<li>${i === trail.length - 1 ? esc(c.name) : `<a href="${esc(c.path)}">${esc(c.name)}</a>`}</li>`).join("")}</ol></nav>
<main>${body}</main>
<footer><span>© ${new Date().getUTCFullYear()} ATLAS Smart Library · каталог обновляется ежедневно</span><a href="${PRIVACY}" rel="noopener">Политика конфиденциальности</a></footer>
</div></body></html>
`;
}

const promo = `<section class="promo" aria-label="ATLAS в Telegram"><h2 style="margin-top:0">В Telegram — ещё больше</h2><p>Избранное, напоминания, умный поиск «Спроси ATLAS», маршрут «Польша с нуля», «Свои люди в Познани» и ваш читательский билет — в каталоге ATLAS в Telegram. Бесплатно, на 5 языках.</p><a class="tg" href="${BOT}" rel="noopener">${TG_ICON}Открыть ATLAS в Telegram</a></section>`;

function cardTile(item) {
  const meta = [item.city, host(item.url)].filter(Boolean).join(" · ");
  return `<li data-search="${esc((item.title + " " + item.description + " " + item.category + " " + item.city).toLowerCase())}"><a class="card" href="${ROOT}card/${item.id}/"><strong>${esc(item.title)}</strong><span>${esc(clip(item.description, 140))}</span>${meta ? `<em>${esc(meta)}</em>` : ""}</a></li>`;
}

function cardPage(item, section) {
  const languages = (item.service_languages || []).map(code => LANGS[code]).filter(Boolean);
  const facts = [
    ["Раздел", `<a href="${ROOT}${section.slug}/">${esc(section.name)}</a>`],
    item.city && ["Город", esc(item.city)],
    item.address && ["Адрес", esc(item.address)],
    languages.length && ["Язык обслуживания", esc(languages.join(", "))],
    ["Сайт", esc(host(item.url))],
  ].filter(Boolean);
  const path = `${ROOT}card/${item.id}/`;
  const others = section.items.filter(other => other.id !== item.id).slice(0, 6);
  const body = `<h1>${esc(item.title)}</h1>
<p class="lead">${esc(item.description)}</p>
<div class="panel"><dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></div>
<div class="actions"><a class="tg" href="${esc(item.url)}" rel="noopener" target="_blank">Перейти на сайт</a><a class="tg ghost" href="${tgCard(item.id)}" rel="noopener">${TG_ICON}Открыть карточку в Telegram</a></div>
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
<label for="q" class="lead" style="display:block;margin-top:18px">Поиск по каталогу</label>
<input id="q" class="search" type="search" placeholder="Например: стоматолог, NFZ, курсы польского" autocomplete="off">
<p id="none" class="lead" hidden>Ничего не нашлось. Попробуйте другие слова или <a href="${BOT}" rel="noopener">спросите ATLAS в Telegram</a>.</p>
<ul class="sections" aria-label="Разделы">${sections.map(s => `<li><a href="${ROOT}${s.slug}/">${esc(s.name)}<small>${s.items.length}</small></a></li>`).join("")}</ul>
${recent.length ? `<section data-block><h2>Новое за неделю</h2><ul class="cards">${recent.map(cardTile).join("")}</ul></section>` : ""}
${sections.map(s => `<section data-block><h2><a href="${ROOT}${s.slug}/" style="text-decoration:none">${esc(s.name)}</a></h2><ul class="cards">${s.items.map(cardTile).join("")}</ul></section>`).join("\n")}
${promo}
<script>
(function(){var q=document.getElementById("q"),none=document.getElementById("none"),blocks=[].slice.call(document.querySelectorAll("[data-block]"));
q.addEventListener("input",function(){var words=q.value.toLowerCase().trim().split(/\\s+/).filter(Boolean),any=false;
blocks.forEach(function(b){var shown=0;[].forEach.call(b.querySelectorAll("li[data-search]"),function(li){var ok=words.every(function(w){return li.dataset.search.indexOf(w)>=0});li.hidden=!ok;if(ok)shown++});b.hidden=!shown;if(shown)any=true});
none.hidden=any||!words.length;});})();
</script>`;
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

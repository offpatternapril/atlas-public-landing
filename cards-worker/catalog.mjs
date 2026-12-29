// Public web version of the ATLAS catalog: static pages under https://atlascards.org/atlas/catalog/.
// Input: the export of the catalog server (GET /public/catalog.json), saved by the deploy workflow.
// Output: /atlas/catalog/ (all sections + search), one page per section and one page per card.
// Only public card fields are used; reader data and "local people" are not part of the export.
// Favorites, reminders, AI search and reader tickets live in Telegram and in the full web version
// (app.atlascards.org, sign-in required): every page leads to both.
// Five languages: Russian at /atlas/catalog/, the others at /atlas/catalog/<uk|be|pl|en>/.
// Card texts come translated in the export (item.i18n, from the bot's translation cache);
// a card without a ready translation is shown in the original language.

import {mastersBlock, placeOffer} from "./masters.mjs";
import {bannersBlock, BANNER_CSS} from "./banners.mjs";
const SITE = "https://atlascards.org";
const ROOT = "/atlas/catalog/";
const BOT = "https://t.me/atlas_smart_library_bot";
// Full version in the browser (sign-in with Telegram or Google): favorites, reminders, reader ticket.
const APP = "https://app.atlascards.org/";
const PRIVACY = "https://natural-trust-production-c416.up.railway.app/privacy";
// New-visitor counter of the catalog server (each visitor counted once, no cookies; see its privacy policy).
const VISITS = "https://natural-trust-production-c416.up.railway.app/public/web-visit";

// Anonymous daily totals "section / card / link opened": only the section name or card number is sent,
// no cookies and nothing about the visitor. Built in only with ATLAS_USAGE_COUNTS=1 (repository variable);
// switch it on after the privacy policy describes these counts.
const USAGE = "https://natural-trust-production-c416.up.railway.app/public/usage";
const usageOn = () => process.env.ATLAS_USAGE_COUNTS === "1";
// Counting starts with the first sign of a living person on the page: a touch, a mouse move, the wheel or a key.
// Page collectors only load a page. Somebody who came from another page of this site has shown it there already.
// Nothing about the action is kept or sent.
export const LIVING = `function living(go){var types=["pointerdown","pointermove","touchstart","wheel","keydown"],done=false;
  function first(e){if(done||e&&!e.isTrusted)return;done=true;types.forEach(function(type){removeEventListener(type,first,true);});go();}
  var inside=false;try{inside=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch(_){}
  if(inside)first();else types.forEach(function(type){addEventListener(type,first,{capture:true,passive:true});});}`;
const usageScript = usage => !usage || !usageOn() ? "" : `<script>
// Adds 1 to a daily total on the catalog server (see its privacy policy); no cookies, no visitor data.
(function(){try{if(localStorage.getItem("atlas_stats_off")==="1")return;}catch(_){}
  if(!window.fetch)return;function count(event,key){fetch("${USAGE}",{method:"POST",mode:"cors",credentials:"omit",cache:"no-store",keepalive:true,body:JSON.stringify({event:event,key:key})}).catch(function(){});}
  ${LIVING}
  var page=${jsonLd(usage)};living(function(){count(page.event,page.key);});
  if(page.event==="card"){var site=document.querySelector("[data-site]");if(site)site.addEventListener("click",function(){count("link",page.key);});}})();
</script>
`;

// The landing (/atlas/): how many visits it had and how many went on to the catalog (Telegram, the open web
// catalog or the web version with sign-in). One visit and at most one step per opened page; a return with
// "back", a reload and a visitor who comes from the catalog are not a new visit. Same rules as above.
export const landingScript = () => !usageOn() ? "" : `<script>
(function(){try{if(localStorage.getItem("atlas_stats_off")==="1")return;}catch(_){}
  if(!window.fetch||location.hostname.slice(-9)==="github.io")return;
  try{if(performance.getEntriesByType("navigation")[0].type!=="navigate")return;}catch(_){}
  try{if(document.referrer.indexOf(location.origin+"${ROOT}")===0)return;}catch(_){}
  function count(key){fetch("${USAGE}",{method:"POST",mode:"cors",credentials:"omit",cache:"no-store",keepalive:true,body:JSON.stringify({event:"landing",key:key})}).catch(function(){});}
  ${LIVING}
  var visited=false,left=false;function visit(){if(!visited){visited=true;count("visit");}}living(visit);
  [["cta","telegram"],["webCatalogLink","catalog"],["webAppLink","app"]].forEach(function(step){var link=document.getElementById(step[0]);
    if(link)link.addEventListener("click",function(e){if(left||!e.isTrusted)return;left=true;visit();count(step[1]);});});})();
</script>
`;

// Opt-out for one browser: /atlas/catalog/?stats=off keeps its openings out of the totals above,
// ?stats=on brings them back. The mark is written only by opening such a link and is never sent.
// "off" stays in the address: a Home Screen icon made from it has storage of its own on iPhone, so each
// start has to write the mark again.
const OPT_OUT = {
  ru: ["Этот браузер больше не учитывается в статистике сайта.", "Этот браузер снова учитывается в статистике сайта.", "Не удалось сохранить выбор: браузер запрещает хранить данные."],
  uk: ["Цей браузер більше не враховується у статистиці сайту.", "Цей браузер знову враховується у статистиці сайту.", "Не вдалося зберегти вибір: браузер забороняє зберігати дані."],
  be: ["Гэты браўзер больш не ўлічваецца ў статыстыцы сайта.", "Гэты браўзер зноў улічваецца ў статыстыцы сайта.", "Не ўдалося захаваць выбар: браўзер забараняе захоўваць даныя."],
  pl: ["Ta przeglądarka nie jest już uwzględniana w statystykach strony.", "Ta przeglądarka jest znów uwzględniana w statystykach strony.", "Nie udało się zapisać wyboru: przeglądarka blokuje zapis danych."],
  en: ["This browser is no longer counted in the site statistics.", "This browser is counted in the site statistics again.", "The choice could not be saved: the browser blocks storage."],
};
const optOutScript = lang => `<script>
(function(){var m=/[?&]stats=(off|on)(?:&|$)/.exec(location.search);if(!m)return;var texts=${jsonLd(OPT_OUT[lang])},text;
  try{if(m[1]==="off")localStorage.setItem("atlas_stats_off","1");else localStorage.removeItem("atlas_stats_off");text=texts[m[1]==="off"?0:1];}catch(_){text=texts[2];}
  var p=document.createElement("p");p.className="hint";p.setAttribute("role","status");p.textContent=text;var main=document.querySelector("main");main.insertBefore(p,main.firstChild);
  if(m[1]==="on")try{history.replaceState(null,"",location.pathname);}catch(_){}})();
</script>
`;

// Section order and short Latin addresses (the catalog stores the Russian names).
const SECTIONS = [
  ["Здоровье и медицина", "zdorove"],
  ["Документы и процедуры", "dokumenty"],
  ["Образование и курсы", "obrazovanie"],
  ["Покупки и магазины", "pokupki"],
  ["Путешествия", "puteshestviya"],
  ["Услуги и специалисты", "uslugi"],
  ["Своё дело", "svoe-delo"],
  ["Животные", "zhivotnye"],
  ["ИИ и приложения", "ii-i-prilozheniya"],
  ["Другое", "drugoe"],
];
// Section icons and colours, the same as in the Telegram catalog.
const ICONS = {"Здоровье и медицина": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3H5v5a4 4 0 0 0 8 0V3h-1\"/><path d=\"M9 12v2a5 5 0 0 0 10 0v-1.5\"/><circle cx=\"19\" cy=\"10.5\" r=\"2\"/></svg>", "bg": "rgba(242,154,154,.18)", "fg": "#F29A9A"}, "Документы и процедуры": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z\"/><path d=\"M14 3v5h5M9 13h6M9 17h4\"/></svg>", "bg": "rgba(237,194,117,.18)", "fg": "#EDC275"}, "Образование и курсы": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 9l9-5 9 5-9 5z\"/><path d=\"M7 11v5c3 2 7 2 10 0v-5\"/></svg>", "bg": "rgba(134,190,240,.18)", "fg": "#86BEF0"}, "Покупки и магазины": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 8h12l-1 12H7z\"/><path d=\"M9 8V6a3 3 0 0 1 6 0v2\"/></svg>", "bg": "rgba(238,150,184,.18)", "fg": "#EE96B8"}, "Путешествия": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.5 20l1.5-6-5-1-2 2-2-1 2-3-1-3 2-1 2 2 5-1-1-6 2-1 3 7 4-1a1.5 1.5 0 0 1 .5 3l-4 1-1 8z\"/></svg>", "bg": "rgba(116,214,182,.18)", "fg": "#74D6B6"}, "Услуги и специалисты": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"7\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18\"/></svg>", "bg": "rgba(176,170,247,.18)", "fg": "#B0AAF7"}, "ИИ и приложения": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z\"/><path d=\"M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z\"/></svg>", "bg": "rgba(170,216,130,.18)", "fg": "#AAD882"}, "Другое": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5\" cy=\"12\" r=\"1.4\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\"/><circle cx=\"19\" cy=\"12\" r=\"1.4\"/></svg>", "bg": "rgba(211,207,196,.18)", "fg": "#D3CFC4"}, "Своё дело": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 10v10h16V10\"/><path d=\"M3 10l2-6h14l2 6\"/><path d=\"M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0\"/><path d=\"M10 20v-5h4v5\"/></svg>", "bg": "rgba(245,170,120,.18)", "fg": "#F5AA78"}, "Животные": {"svg": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5.5\" cy=\"10\" r=\"2\"/><circle cx=\"9.5\" cy=\"5.5\" r=\"2\"/><circle cx=\"14.5\" cy=\"5.5\" r=\"2\"/><circle cx=\"18.5\" cy=\"10\" r=\"2\"/><path d=\"M12 11c-3 0-6 4.5-6 7a2.5 2.5 0 0 0 3.5 2.2c1.6-.7 3.4-.7 5 0A2.5 2.5 0 0 0 18 18c0-2.5-3-7-6-7z\"/></svg>", "bg": "rgba(143,211,232,.18)", "fg": "#8FD3E8"}};

// A few cards carry the section name in another interface language; they belong to the same section.
const ALIASES = (() => {
  const names = [
    ["Здоров’я та медицина", "Здароўе і медыцына", "Zdrowie i medycyna", "Health and medicine", "Health & medicine"],
    ["Документи та процедури", "Дакументы і працэдуры", "Dokumenty i procedury", "Documents and procedures", "Documents & procedures"],
    ["Освіта та курси", "Адукацыя і курсы", "Edukacja i kursy", "Education and courses", "Education & courses"],
    ["Покупки та магазини", "Пакупкі і крамы", "Zakupy i sklepy", "Shopping and stores", "Shopping & stores"],
    ["Подорожі", "Падарожжы", "Podróże", "Travel"],
    ["Послуги та фахівці", "Паслугі і спецыялісты", "Usługi i specjaliści", "Services and specialists", "Services & specialists"],
    ["Своя справа", "Сваё дзела", "Własny biznes", "Own business", "Свое дело"],
    ["Тварини", "Жывёлы", "Zwierzęta", "Pets", "Animals"],
    ["ШІ та застосунки", "ШІ і праграмы", "AI i aplikacje", "AI and apps", "AI & apps"],
    ["Інше", "Іншае", "Inne", "Other"],
  ];
  const map = new Map();
  names.forEach((list, index) => list.forEach(name => map.set(name.toLowerCase(), SECTIONS[index][0])));
  return map;
})();
const sectionName = name => ALIASES.get(String(name || "").trim().toLowerCase()) || String(name || "").trim() || "Другое";
// Groups and chats from the "Community" tab stay in Telegram only.
const HIDDEN_SECTIONS = new Set(["Группы и сообщества"]);

// Interface languages of the web catalog. "export" is the key of the translation in item.i18n.
const LOCALES = ["ru", "uk", "be", "pl", "en"];
const L = {
  ru: {found: "Найдено: ", noneOnly: "Ничего не нашлось. Попробуйте другие слова.", chooseTitle: "Как открыть карточку?", chooseTgSub: "Полная версия каталога в Telegram", chooseApp: "Войти в полную версию", chooseAppSub: "Вход через Telegram или Google", chooseView: "Продолжить без входа", chooseViewSub: "", close: "Закрыть", signIn: "Войти", saveWeb: "Сохранить в избранное на сайте ›", visitors: "Более {n} читателей", code: "RU", export: "RU", locale: "ru_RU", sort: "ru", catalog: "Каталог", openTg: "Открыть в Telegram", back: "Назад", nav: "Навигация", language: "Язык",
    barTitle: "Больше — в Telegram", barText: "Избранное, напоминания, ИИ", barOpen: "Открыть", updated: "каталог обновляется ежедневно", privacy: "Политика конфиденциальности",
    more: "Показать ещё", go: "Подробнее ›", details: "Подробнее", section: "Раздел", city: "Город", address: "Адрес", map: "Открыть на карте", serviceLang: "Язык обслуживания",
    site: "Открыть сайт ↗", siteShort: "На сайт", tgShort: "В Telegram", share: "Поделиться", copied: "Ссылка скопирована", full: "Полная версия карточки — в Telegram ›", moreIn: n => `Ещё в разделе «${n}»`,
    sectionLead: (n, r, name) => `${n} ${r} в разделе «${name}» каталога ATLAS — полезные сайты, сервисы и специалисты для жизни в Польше.`,
    sectionTitle: name => `${name} — каталог ATLAS для жизни в Польше`, sectionDesc: (name, list) => `${name}: ${list} и другие ресурсы каталога ATLAS.`,
    cardDesc: t => `${t} в каталоге ATLAS Smart Library`, res: ["ресурс", "ресурса", "ресурсов"],
    h1: "Каталог ATLAS: полезное для жизни в Польше",
    lead: (n, r) => `${n} ${r}: медицина, документы, учёба, покупки, услуги и специалисты. Здесь можно смотреть без регистрации. В полной версии ATLAS — в Telegram или в браузере — больше возможностей и информации.`,
    searchLabel: "Поиск по каталогу", placeholder: "Например: стоматолог, NFZ",
    ask: ["Нужен точный ответ?", "Спросите ATLAS в Telegram — ИИ подберёт ресурсы из каталога ›"],
    none: ["Ничего не нашлось. Попробуйте другие слова или", "спросите ATLAS в Telegram"], sections: "Разделы", recent: "Новое за неделю", fresh: "Новое",
    title: "Каталог ATLAS — полезные ресурсы и специалисты для жизни в Польше",
    desc: "Открытый каталог ATLAS Smart Library: полезные ресурсы для жизни в Польше — медицина, документы, учёба, покупки, услуги и специалисты.",
    langs: {ru: "русский", uk: "украинский", be: "белорусский", pl: "польский", en: "английский"},
    names: null},
  uk: {found: "Знайдено: ", noneOnly: "Нічого не знайшлося. Спробуйте інші слова.", chooseTitle: "Як відкрити картку?", chooseTgSub: "Повна версія каталогу в Telegram", chooseApp: "Увійти в повну версію", chooseAppSub: "Вхід через Telegram або Google", chooseView: "Продовжити без входу", chooseViewSub: "", close: "Закрити", signIn: "Увійти", saveWeb: "Зберегти в обране на сайті ›", visitors: "Понад {n} читачів", code: "UK", export: "UK", locale: "uk_UA", sort: "uk", catalog: "Каталог", openTg: "Відкрити в Telegram", back: "Назад", nav: "Навігація", language: "Мова",
    barTitle: "Більше — у Telegram", barText: "Обране, нагадування, ШІ", barOpen: "Відкрити", updated: "каталог оновлюється щодня", privacy: "Політика конфіденційності",
    more: "Показати ще", go: "Детальніше ›", details: "Детальніше", section: "Розділ", city: "Місто", address: "Адреса", map: "Відкрити на карті", serviceLang: "Мова обслуговування",
    site: "Відкрити сайт ↗", siteShort: "На сайт", tgShort: "У Telegram", share: "Поділитися", copied: "Посилання скопійовано", full: "Повна версія картки — у Telegram ›", moreIn: n => `Ще в розділі «${n}»`,
    sectionLead: (n, r, name) => `${n} ${r} у розділі «${name}» каталогу ATLAS — корисні сайти, сервіси та фахівці для життя в Польщі.`,
    sectionTitle: name => `${name} — каталог ATLAS для життя в Польщі`, sectionDesc: (name, list) => `${name}: ${list} та інші ресурси каталогу ATLAS.`,
    cardDesc: t => `${t} у каталозі ATLAS Smart Library`, res: ["ресурс", "ресурси", "ресурсів"],
    h1: "Каталог ATLAS: корисне для життя в Польщі",
    lead: (n, r) => `${n} ${r}: медицина, документи, навчання, покупки, послуги та фахівці. Тут можна переглядати без реєстрації. У повній версії ATLAS — у Telegram або в браузері — більше можливостей та інформації.`,
    searchLabel: "Пошук у каталозі", placeholder: "Наприклад: стоматолог, NFZ",
    ask: ["Потрібна точна відповідь?", "Запитайте ATLAS у Telegram — ШІ підбере ресурси з каталогу ›"],
    none: ["Нічого не знайшлося. Спробуйте інші слова або", "запитайте ATLAS у Telegram"], sections: "Розділи", recent: "Нове за тиждень", fresh: "Нове",
    title: "Каталог ATLAS — корисні ресурси та фахівці для життя в Польщі",
    desc: "Відкритий каталог ATLAS Smart Library: корисні ресурси для життя в Польщі — медицина, документи, навчання, покупки, послуги та фахівці.",
    langs: {ru: "російська", uk: "українська", be: "білоруська", pl: "польська", en: "англійська"},
    names: ["Здоров’я та медицина", "Документи та процедури", "Освіта та курси", "Покупки та магазини", "Подорожі", "Послуги та фахівці", "Своя справа", "Тварини", "ШІ та застосунки", "Інше"]},
  be: {found: "Знойдзена: ", noneOnly: "Нічога не знайшлося. Паспрабуйце іншыя словы.", chooseTitle: "Як адкрыць картку?", chooseTgSub: "Поўная версія каталога ў Telegram", chooseApp: "Увайсці ў поўную версію", chooseAppSub: "Уваход праз Telegram або Google", chooseView: "Працягнуць без уваходу", chooseViewSub: "", close: "Закрыць", signIn: "Увайсці", saveWeb: "Захаваць у абранае на сайце ›", visitors: "Больш за {n} чытачоў", code: "BE", export: "BE", locale: "be_BY", sort: "be", catalog: "Каталог", openTg: "Адкрыць у Telegram", back: "Назад", nav: "Навігацыя", language: "Мова",
    barTitle: "Больш — у Telegram", barText: "Абранае, напаміны, ШІ", barOpen: "Адкрыць", updated: "каталог абнаўляецца штодня", privacy: "Палітыка прыватнасці",
    more: "Паказаць яшчэ", go: "Падрабязней ›", details: "Падрабязней", section: "Раздзел", city: "Горад", address: "Адрас", map: "Адкрыць на карце", serviceLang: "Мова абслугоўвання",
    site: "Адкрыць сайт ↗", siteShort: "На сайт", tgShort: "У Telegram", share: "Падзяліцца", copied: "Спасылка скапіявана", full: "Поўная версія карткі — у Telegram ›", moreIn: n => `Яшчэ ў раздзеле «${n}»`,
    sectionLead: (n, r, name) => `${n} ${r} у раздзеле «${name}» каталога ATLAS — карысныя сайты, сэрвісы і спецыялісты для жыцця ў Польшчы.`,
    sectionTitle: name => `${name} — каталог ATLAS для жыцця ў Польшчы`, sectionDesc: (name, list) => `${name}: ${list} і іншыя рэсурсы каталога ATLAS.`,
    cardDesc: t => `${t} у каталозе ATLAS Smart Library`, res: ["рэсурс", "рэсурсы", "рэсурсаў"],
    h1: "Каталог ATLAS: карыснае для жыцця ў Польшчы",
    lead: (n, r) => `${n} ${r}: медыцына, дакументы, вучоба, пакупкі, паслугі і спецыялісты. Тут можна глядзець без рэгістрацыі. У поўнай версіі ATLAS — у Telegram або ў браўзеры — больш магчымасцяў і інфармацыі.`,
    searchLabel: "Пошук па каталозе", placeholder: "Напрыклад: стаматолаг, NFZ",
    ask: ["Патрэбны дакладны адказ?", "Спытайце ATLAS у Telegram — ШІ падбярэ рэсурсы з каталога ›"],
    none: ["Нічога не знайшлося. Паспрабуйце іншыя словы або", "спытайце ATLAS у Telegram"], sections: "Раздзелы", recent: "Новае за тыдзень", fresh: "Новае",
    title: "Каталог ATLAS — карысныя рэсурсы і спецыялісты для жыцця ў Польшчы",
    desc: "Адкрыты каталог ATLAS Smart Library: карысныя рэсурсы для жыцця ў Польшчы — медыцына, дакументы, вучоба, пакупкі, паслугі і спецыялісты.",
    langs: {ru: "руская", uk: "украінская", be: "беларуская", pl: "польская", en: "англійская"},
    names: ["Здароўе і медыцына", "Дакументы і працэдуры", "Адукацыя і курсы", "Пакупкі і крамы", "Падарожжы", "Паслугі і спецыялісты", "Сваё дзела", "Жывёлы", "ШІ і праграмы", "Іншае"]},
  pl: {found: "Znaleziono: ", noneOnly: "Nic nie znaleziono. Spróbuj innych słów.", chooseTitle: "Jak otworzyć kartę?", chooseTgSub: "Pełna wersja katalogu w Telegramie", chooseApp: "Zaloguj się do pełnej wersji", chooseAppSub: "Logowanie przez Telegram lub Google", chooseView: "Kontynuuj bez logowania", chooseViewSub: "", close: "Zamknij", signIn: "Zaloguj się", saveWeb: "Zapisz w ulubionych na stronie ›", visitors: "Ponad {n} czytelników", code: "PL", export: "PL", locale: "pl_PL", sort: "pl", catalog: "Katalog", openTg: "Otwórz w Telegramie", back: "Wstecz", nav: "Nawigacja", language: "Język",
    barTitle: "Więcej — w Telegramie", barText: "Ulubione, przypomnienia, AI", barOpen: "Otwórz", updated: "katalog aktualizowany codziennie", privacy: "Polityka prywatności",
    more: "Pokaż więcej", go: "Szczegóły ›", details: "Szczegóły", section: "Kategoria", city: "Miasto", address: "Adres", map: "Otwórz na mapie", serviceLang: "Język obsługi",
    site: "Otwórz stronę ↗", siteShort: "Na stronę", tgShort: "W Telegramie", share: "Udostępnij", copied: "Link skopiowany", full: "Pełna wersja karty — w Telegramie ›", moreIn: n => `Więcej w kategorii „${n}”`,
    sectionLead: (n, r, name) => `${n} ${r} w kategorii „${name}” katalogu ATLAS — przydatne strony, serwisy i specjaliści do życia w Polsce.`,
    sectionTitle: name => `${name} — katalog ATLAS do życia w Polsce`, sectionDesc: (name, list) => `${name}: ${list} i inne zasoby katalogu ATLAS.`,
    cardDesc: t => `${t} w katalogu ATLAS Smart Library`, res: ["zasób", "zasoby", "zasobów"],
    h1: "Katalog ATLAS: przydatne do życia w Polsce",
    lead: (n, r) => `${n} ${r}: medycyna, dokumenty, nauka, zakupy, usługi i specjaliści. Tutaj możesz przeglądać bez rejestracji. W pełnej wersji ATLAS — w Telegramie lub w przeglądarce — jest więcej funkcji i informacji.`,
    searchLabel: "Szukaj w katalogu", placeholder: "Na przykład: dentysta, NFZ",
    ask: ["Potrzebujesz dokładnej odpowiedzi?", "Zapytaj ATLAS w Telegramie — AI dobierze zasoby z katalogu ›"],
    none: ["Nic nie znaleziono. Spróbuj innych słów lub", "zapytaj ATLAS w Telegramie"], sections: "Kategorie", recent: "Nowe w tym tygodniu", fresh: "Nowe",
    title: "Katalog ATLAS — przydatne zasoby i specjaliści do życia w Polsce",
    desc: "Otwarty katalog ATLAS Smart Library: przydatne zasoby do życia w Polsce — medycyna, dokumenty, nauka, zakupy, usługi i specjaliści.",
    langs: {ru: "rosyjski", uk: "ukraiński", be: "białoruski", pl: "polski", en: "angielski"},
    names: ["Zdrowie i medycyna", "Dokumenty i procedury", "Edukacja i kursy", "Zakupy i sklepy", "Podróże", "Usługi i specjaliści", "Własny biznes", "Zwierzęta", "AI i aplikacje", "Inne"]},
  en: {found: "Found: ", noneOnly: "Nothing found. Try other words.", chooseTitle: "How would you like to open this card?", chooseTgSub: "The full catalog in Telegram", chooseApp: "Sign in to the full version", chooseAppSub: "Sign in with Telegram or Google", chooseView: "Continue without signing in", chooseViewSub: "", close: "Close", signIn: "Sign in", saveWeb: "Save to favorites on the website ›", visitors: "Over {n} readers", code: "EN", export: "EN", locale: "en_US", sort: "en", catalog: "Catalog", openTg: "Open in Telegram", back: "Back", nav: "Navigation", language: "Language",
    barTitle: "More in Telegram", barText: "Favorites, reminders, AI", barOpen: "Open", updated: "updated daily", privacy: "Privacy policy",
    more: "Show more", go: "Details ›", details: "Details", section: "Section", city: "City", address: "Address", map: "Open on map", serviceLang: "Service language",
    site: "Open website ↗", siteShort: "Website", tgShort: "Telegram", share: "Share", copied: "Link copied", full: "Full card in Telegram ›", moreIn: n => `More in “${n}”`,
    sectionLead: (n, r, name) => `${n} ${r} in “${name}” in the ATLAS catalog — useful websites, services and specialists for life in Poland.`,
    sectionTitle: name => `${name} — ATLAS catalog for life in Poland`, sectionDesc: (name, list) => `${name}: ${list} and other resources in the ATLAS catalog.`,
    cardDesc: t => `${t} in the ATLAS Smart Library catalog`, res: ["resource", "resources", "resources"],
    h1: "ATLAS catalog: useful resources for life in Poland",
    lead: (n, r) => `${n} ${r}: healthcare, documents, education, shopping, services and specialists. You can browse here without signing up. The full ATLAS — in Telegram or in your browser — has more features and information.`,
    searchLabel: "Search the catalog", placeholder: "For example: dentist, NFZ",
    ask: ["Need an exact answer?", "Ask ATLAS in Telegram — AI will pick resources from the catalog ›"],
    none: ["Nothing found. Try other words or", "ask ATLAS in Telegram"], sections: "Sections", recent: "New this week", fresh: "New",
    title: "ATLAS catalog — useful resources and specialists for life in Poland",
    desc: "The open ATLAS Smart Library catalog: useful resources for life in Poland — healthcare, documents, education, shopping, services and specialists.",
    langs: {ru: "Russian", uk: "Ukrainian", be: "Belarusian", pl: "Polish", en: "English"},
    names: ["Health & medicine", "Documents & procedures", "Education & courses", "Shopping & stores", "Travel", "Services & specialists", "Own business", "Pets", "AI & apps", "Other"]},
};
// Under the language switch: the card texts are written in Russian and translated by Google.
const byGoogle = {
  uk: "Автоматичний переклад Google Translate",
  be: "Аўтаматычны пераклад Google Translate",
  pl: "Automatyczne tłumaczenie Google Translate",
  en: "Automatic translation by Google Translate",
};
// Russian lives at the catalog root; the other languages in a folder with their code.
const base = lang => lang === "ru" ? ROOT : `${ROOT}${lang}/`;
const sectionLabel = (lang, name) => { const i = SECTIONS.findIndex(([n]) => n === name); return i >= 0 && L[lang].names ? L[lang].names[i] : name; };
const plural = (lang, n) => {
  const [one, few, many] = L[lang].res;
  if (lang === "en") return n === 1 ? one : few;
  if (lang === "pl") { const a = n % 10, b = n % 100; return n === 1 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; }
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
};
// Card text in the page language; falls back to the original when the translation is not ready yet.
const textOf = (item, lang) => {
  const t = lang === "ru" ? null : item.i18n?.[L[lang].export];
  return t && String(t.title || "").trim() ? {title: String(t.title).trim(), description: String(t.description || "").trim(), own: true}
    : {title: item.title, description: item.description, own: lang === "ru"};
};

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
// Links inside a card's description become clickable, as in the Telegram catalog (same rules):
// http(s)://, www. and t.me/ addresses; trailing punctuation stays text; everything else is escaped.
const URL_RE = /\b((?:https?:\/\/|www\.|t\.me\/)[^\s<>"]+)/gi;
const TRAIL = /[.,;:!?)\]}»"'…]+$/;
const shortLabel = raw => {
  const clean = raw.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  if (clean.length <= 42) return clean;
  const slash = clean.indexOf("/");
  return (slash > 0 ? clean.slice(0, slash) : clean.slice(0, 40)) + (slash > 0 ? "/…" : "…");
};
const linkify = value => {
  const text = String(value ?? "");
  let html = "", last = 0;
  for (const m of text.matchAll(URL_RE)) {
    let raw = m[1];
    const trail = (raw.match(TRAIL) || [""])[0];
    if (trail) raw = raw.slice(0, -trail.length);
    if (!raw) continue;
    const href = /^https?:\/\//i.test(raw) ? raw : "https://" + raw;
    let ok = false; try { ok = /^https?:$/.test(new URL(href).protocol); } catch {}
    if (!ok) continue;
    html += esc(text.slice(last, m.index)) + `<a class="desc-link" href="${esc(href)}" target="_blank" rel="noopener nofollow ugc" title="${esc(href)}">${esc(shortLabel(raw))}</a>`;
    last = m.index + raw.length;
  }
  return html + esc(text.slice(last));
};
const jsonLd = value => JSON.stringify(value).replace(/</g, "\\u003c");
const clip = (text, n) => { const t = String(text || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; };
const safeUrl = url => /^https?:\/\//i.test(String(url || "")) ? String(url) : "";
const host = url => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
const tgCard = id => `${BOT}?startapp=resource_${id}`;
const USER_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
const EYE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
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
:root{--ink:#f3e9da;--muted:#cdbfc6;--line:rgba(243,233,218,.15);--card:rgba(243,233,218,.06);--lilac:#c4bcff;--mint:#9EE6C8;--serif:"Lora",Georgia,serif;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#3a2c4a;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(900px 640px at 85% -10%,rgba(122,108,255,.34),transparent 62%),radial-gradient(760px 540px at -10% 35%,rgba(168,108,170,.40),transparent 62%),radial-gradient(820px 620px at 110% 80%,rgba(122,108,255,.24),transparent 62%),linear-gradient(170deg,#55406a 0%,#473659 30%,#3c2e4d 60%,#332741 100%);background-color:#3a2c4a;background-attachment:fixed;line-height:1.55}
a{color:inherit}.wrap{max-width:960px;margin:0 auto;padding:0 20px}
.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding:22px 0 8px}
.wordmark{display:flex;flex-direction:row;align-items:baseline;gap:.55em;line-height:1;white-space:nowrap;text-decoration:none}.wm-a{font-family:var(--serif);font-size:30px;letter-spacing:.32em}.wm-s{font-family:var(--serif);font-style:normal;font-size:14px;letter-spacing:.14em;color:var(--lilac)}
/* One button style everywhere: same height, shape, colour and text size. */
.tg,.back,.more,.go{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 18px;border:0;border-radius:999px;background:linear-gradient(135deg,#6a5cff,#8a5cf0);color:#fff;font:inherit;font-size:15px;font-weight:600;line-height:1.2;text-decoration:none;white-space:nowrap;cursor:pointer}
.tg:hover,.back:hover,.more:hover,.go:hover{filter:brightness(1.12)}
.tg svg,.back svg,.go svg{flex:none}
.crumbs{margin:14px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px;font-size:14px;color:var(--muted)}.crumbs li+li::before{content:"›";margin-right:6px}.crumbs a{color:var(--lilac);text-decoration:none}.crumbs a:hover{color:#fff}
.back{margin:14px 0 0;padding-left:12px}
.langs{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0 0;font-size:14px;font-weight:600;letter-spacing:.04em}.langs a,.langs span{padding:4px 9px;border-radius:999px;text-decoration:none;color:var(--muted)}.langs a:hover{color:#fff}.langs span{color:#fff;background:rgba(106,92,255,.35)}
.by-google{margin:8px 0 0;color:var(--muted);font-size:14px;line-height:1.4}
.link{display:inline-flex;align-items:center;gap:6px;color:var(--lilac);font-weight:600;text-decoration:none;overflow-wrap:anywhere}.link:hover{color:#fff}.link svg{flex:none}
.actions.two{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:420px;margin-bottom:10px}.actions.two .tg{padding:0 10px}.share{display:flex;width:100%;max-width:420px;margin:0 0 10px}
h1{font-family:var(--serif);font-weight:500;font-size:clamp(30px,6vw,44px);line-height:1.15;margin:14px 0 10px}
h2{font-family:var(--serif);font-weight:500;font-size:24px;margin:34px 0 12px}
.lead{color:var(--muted);font-size:17px;max-width:680px}
.desc-link{color:var(--mint);text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere;word-break:break-word}.desc-link:hover{opacity:.8}
.search{display:block;width:100%;max-width:560px;min-height:48px;margin:0 0 6px;padding:12px 16px;border-radius:14px;border:1px solid var(--line);background:rgba(0,0,0,.2);color:var(--ink);font:inherit}
.search-label{display:block;margin:20px 0 6px;color:var(--muted);font-size:15px}
.sections{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:16px 0 0;padding:0;list-style:none;max-width:720px}
@media(min-width:900px){.sections{grid-template-columns:repeat(4,minmax(0,1fr));max-width:none}}.sections a{display:flex;align-items:center;gap:10px;height:100%;min-height:64px;padding:10px 10px 10px 12px;border-radius:14px;border:1px solid rgba(196,188,255,.28);text-decoration:none;background:rgba(74,67,166,.22);font-size:14.5px;line-height:1.3}.sections a:hover{border-color:var(--lilac)}.sections .ico{flex:none;display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:10px}.sections .ico svg{width:20px;height:20px}.sections .name{flex:1;min-width:0}.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:0;padding:0;list-style:none}
.card{position:relative;display:flex;flex-direction:column;height:100%;padding:16px;border-radius:14px;border:1px solid var(--line);background:var(--card)}.card:hover{border-color:var(--lilac)}.card>a{text-decoration:none}.card>a::after{content:"";position:absolute;inset:0;border-radius:14px}
.card strong{display:block;font-size:17px;margin-bottom:6px}.card span{display:block;color:var(--muted);font-size:14px}.card-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:12px}.card em{font-style:normal;font-size:13px;color:var(--mint)}.fresh{align-self:flex-start;margin:0 0 8px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.03em;color:#1d1523;background:var(--mint)}.go{position:relative;z-index:1;flex:none;margin-left:auto}
.panel{margin:18px 0;padding:20px;border-radius:20px;border:1px solid var(--line);background:var(--card)}
.facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px 20px;margin:0}.facts dt{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}.facts dd{margin:2px 0 0}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.actions .wide{width:100%;max-width:420px}
.lead,.card span{text-align:left;overflow-wrap:break-word}
@media(min-width:700px){.card span{text-align:left}}
.more{display:flex;width:fit-content;margin:14px auto 0}
.tgbar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:20;display:flex;align-items:center;gap:10px;max-width:640px;margin:0 auto;padding:10px 10px 10px 16px;border-radius:20px;border:1px solid rgba(196,188,255,.4);background:rgba(36,26,54,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 10px 30px rgba(0,0,0,.35);}
.tgbar p{flex:1;margin:0;font-size:14px;line-height:1.35}.tgbar p b{display:block;font-size:15px}.tgbar .tg,.tgbar .web{flex:none}
.top-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.choose{width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 32px);padding:22px;border:1px solid rgba(196,188,255,.35);border-radius:20px;background:#3d2e4f;color:#f3e9da;box-sizing:border-box}.choose::backdrop{background:rgba(20,14,24,.78)}
.choose-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.choose h2{margin:0;font-size:22px;line-height:1.25}
.choose-x{flex:none;width:44px;height:44px;border:0;border-radius:14px;background:rgba(243,233,218,.08);color:#f3e9da;font-size:24px;line-height:1;cursor:pointer}
.choose-card{margin:6px 0 16px;color:#cdbfc6;font-size:14px;line-height:1.4}
.choice{display:flex;align-items:center;gap:14px;width:100%;min-height:64px;margin:0 0 10px;padding:12px 18px;border:1px solid rgba(196,188,255,.35);border-radius:20px;background:rgba(243,233,218,.06);color:#f3e9da;font:inherit;text-align:left;text-decoration:none;cursor:pointer;box-sizing:border-box}
.choice span{display:flex;flex-direction:column;gap:3px}.choice b{font-size:16px}.choice small{font-size:12.5px;line-height:1.35;color:#cdbfc6}
.choice.primary{border-color:transparent;background:linear-gradient(135deg,#6a5cff,#8a5cf0);color:#fff}.choice.primary small{color:rgba(255,255,255,.85)}.choice svg{flex:none}
.choice:focus-visible,.choose-x:focus-visible{outline:3px solid #c4bcff;outline-offset:3px}
.web{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(196,188,255,.45);color:#f3e9da;font-weight:600;font-size:15px;text-decoration:none}.web:hover{border-color:#c4bcff}.web:focus-visible{outline:3px solid #c4bcff;outline-offset:3px}@media(max-width:480px){.tgbar .web{display:none}}
body{padding-bottom:96px}
.hint{margin:10px 0 0;padding:12px 14px;border-radius:14px;border:1px dashed rgba(158,230,200,.45);color:var(--muted);font-size:14px}.hint a{color:var(--mint);font-weight:600;text-decoration:none}
[hidden]{display:none!important}
footer{display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;padding:30px 0 40px;margin-top:30px;border-top:1px solid var(--line);color:var(--muted);font-size:14px}
:focus-visible{outline:3px solid var(--lilac);outline-offset:3px}
/* Blocks appear smoothly while scrolling, as on the landing (off when the system asks for reduced motion). */
@keyframes lpUp{from{transform:translateY(16px)}to{transform:none}}
html.motion .top,html.motion .langs,html.motion .back,html.motion .crumbs{animation:lpUp .8s cubic-bezier(.2,.8,.2,1) both}html.motion .langs{animation-delay:.1s}html.motion .back{animation-delay:.2s}html.motion .crumbs{animation-delay:.25s}
/* Г-4: «Подробнее ›» in a card is a quiet text link; the whole card is clickable anyway. */
.card .go{min-height:44px;padding:0 0 0 12px;border:0;background:none;color:var(--lilac);font-weight:600;box-shadow:none}
.card .go:hover{filter:none;text-decoration:underline}
/* Г-5: a magnifier in the search field and the number of found cards under it. */
.search{padding-left:44px;background:rgba(0,0,0,.2) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23c4bcff' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E") no-repeat 14px 50%/18px}
.found{margin:2px 0 8px;color:var(--muted);font-size:14px}
#chooseTitle:focus{outline:none}
html.motion .reveal.in{animation:lpUp .85s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--n,0)*110ms)}`;

const PIN_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>`;
const GLOBE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>`;
const SHARE_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>`;
const TG_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.6 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.2-8.3c.4-.4-.1-.6-.6-.2L6 13.6l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6L20.5 3c.9-.3 1.7.2 1.4 1.3z"/></svg>`;

function page({lang, path, alt, title, description, body, crumbs = [], ld = [], usage = null, optOut = false, banners = false}) {
  const t = L[lang], url = SITE + path;
  const trail = [{name: "ATLAS", path: "/atlas/"}, {name: t.catalog, path: base(lang)}, ...crumbs];
  const breadcrumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: trail.map((c, i) => ({"@type": "ListItem", position: i + 1, name: c.name, item: SITE + c.path}))};
  const hreflang = LOCALES.map(l => `<link rel="alternate" hreflang="${l}" href="${SITE}${alt(l)}">`).join("") + `<link rel="alternate" hreflang="x-default" href="${SITE}${alt("ru")}">`;
  const switcher = LOCALES.map(l => l === lang ? `<span aria-current="true">${L[l].code}</span>` : `<a href="${alt(l)}" hreflang="${l}" lang="${l}">${L[l].code}</a>`).join("");
  return `<!doctype html>
<html lang="${lang}" data-more="${esc(t.more)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(clip(description, 160))}">
<meta name="robots" content="index,follow"><link rel="canonical" href="${esc(url)}">${hreflang}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(clip(description, 200))}"><meta property="og:type" content="website"><meta property="og:url" content="${esc(url)}"><meta property="og:site_name" content="ATLAS Smart Library"><meta property="og:locale" content="${t.locale}"><meta property="og:image" content="${SITE}/atlas/catalog-og-${lang}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
${[breadcrumb, ...ld].map(item => `<script type="application/ld+json">${jsonLd(item)}</script>`).join("\n")}
<style>${CSS}${banners ? BANNER_CSS : ""}</style></head>
<body><div class="wrap">
<header class="top"><a class="wordmark" href="/atlas/" aria-label="ATLAS Smart Library"><span class="wm-a">ATLAS</span><span class="wm-s">smart library</span></a></header>
<nav class="langs" aria-label="${esc(t.language)}">${switcher}</nav>${byGoogle[lang] ? `
<p class="by-google">${esc(byGoogle[lang])}</p>` : ""}
${crumbs.length ? `<a class="back" href="${esc(trail[trail.length - 2].path)}" data-back><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>${esc(t.back)}</a>` : ""}
<nav aria-label="${esc(t.nav)}"><ol class="crumbs">${trail.map((c, i) => `<li>${i === trail.length - 1 ? esc(c.name) : `<a href="${esc(c.path)}">${esc(c.name)}</a>`}</li>`).join("")}</ol></nav>
<main>${body}</main>
<footer><span>© ${new Date().getUTCFullYear()} ATLAS Smart Library · ${esc(t.updated)}</span><span id="webVisitors" data-label="${esc(t.visitors)}" data-locale="${esc(t.sort)}" hidden></span><a href="${PRIVACY}" rel="noopener">${esc(t.privacy)}</a></footer>
</div>
<script>
// A card opened from outside this site (a shared link, a search result) first asks how to open it:
// Telegram, the full web version (sign-in, then this card) or right here. Once per browser session.
(function(){var d=document.getElementById("choose");if(!d||typeof d.showModal!=="function")return;
  var inside=false;try{inside=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch(_){}
  var seen=false;try{seen=sessionStorage.getItem("atlas_choose_seen")==="1";sessionStorage.setItem("atlas_choose_seen","1");}catch(_){}
  [].forEach.call(d.querySelectorAll("[data-choose-close]"),function(b){b.addEventListener("click",function(){d.close();});});
  d.addEventListener("click",function(e){if(e.target===d)d.close();});
  if(!inside&&!seen)d.showModal();})();
// The footer shows "more than 900 readers", the same as the landing and the Telegram catalog.
(function(){var el=document.getElementById("webVisitors");if(!el||!window.fetch)return;
  fetch("/api/readers").then(function(r){return r.ok?r.json():Promise.reject();}).then(function(d){if(typeof d.over!=="number"||d.over<1)return;
    el.textContent=el.dataset.label.replace("{n}",d.over.toLocaleString(el.dataset.locale));el.hidden=false;}).catch(function(){});})();
// Visit counter: a visit is reported after the first sign of a living person and not at all from a browser
// with the opt-out mark. The server counts each visitor once.
(function(){if(!window.fetch)return;${LIVING}
  living(function(){if(/[?&]stats=off(?:&|$)/.test(location.search))return;try{if(localStorage.getItem("atlas_stats_off")==="1")return;}catch(_){}
    fetch("${VISITS}",{method:"POST",mode:"cors",credentials:"omit",cache:"no-store",keepalive:true}).catch(function(){});});})();
// "Back" returns to the previous page of this site; opened from elsewhere it goes one level up.
var back=document.querySelector("[data-back]");if(back)back.addEventListener("click",function(e){try{if(document.referrer&&new URL(document.referrer).origin===location.origin&&history.length>1){e.preventDefault();history.back();}}catch(_){}});
// Smooth appearance while scrolling; cards and section tiles of one list appear one after another.
(function(){if(!("IntersectionObserver" in window)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  document.documentElement.classList.add("motion");
  var els=[].slice.call(document.querySelectorAll("main h1,main h2,main .lead,main .search-label,main .search,.panel,.actions,.share,main .hint,.sections > li,ul.cards > li,footer"));
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var el=e.target,list=el.parentElement,shown=[].slice.call(list.children).filter(function(c){return c.classList.contains("reveal")&&!c.classList.contains("in")&&c.offsetParent;});
    if(el.tagName==="LI")el.style.setProperty("--n",Math.min(Math.max(shown.indexOf(el),0),7));el.classList.add("in");io.unobserve(el);});},{rootMargin:"0px 0px -12% 0px"});
  els.forEach(function(el){el.classList.add("reveal");io.observe(el);});})();
// "Share" sends the link to this page: the phone's share menu, otherwise the link is copied.
var share=document.querySelector("[data-share]");if(share)share.addEventListener("click",function(){var url=location.origin+location.pathname,label=share.querySelector("span"),text=label.textContent;
  function done(){label.textContent=share.dataset.copied;setTimeout(function(){label.textContent=text;},2000);}
  if(navigator.share){navigator.share({title:share.dataset.title,url:url}).catch(function(){});return;}
  if(navigator.clipboard)navigator.clipboard.writeText(url).then(done,function(){prompt("",url);});else prompt("",url);});
// Every card list shows 3 cards and a "Show more" button (6 more per tap); search filters each list the same way.
(function(){var FIRST=3,STEP=6,MORE=document.documentElement.dataset.more,words=[],lists=[].slice.call(document.querySelectorAll("ul.cards")).map(function(ul){
  var btn=document.createElement("button");btn.type="button";btn.className="more";ul.parentNode.insertBefore(btn,ul.nextSibling);
  var list={ul:ul,btn:btn,limit:FIRST,items:[].slice.call(ul.querySelectorAll(":scope > li"))};
  btn.addEventListener("click",function(){list.limit+=STEP;render(list);});return list;});
function matches(li){return words.every(function(w){return (li.dataset.search||"").indexOf(w)>=0;});}
function render(list){var found=list.items.filter(matches);list.items.forEach(function(li){li.hidden=true;});
  if(found.length-list.limit<3)list.limit=found.length;found.slice(0,list.limit).forEach(function(li){li.hidden=false;});var rest=found.length-list.limit;
  list.btn.hidden=rest<=0;list.btn.textContent=MORE+" ("+Math.max(rest,0)+")";
  var block=list.ul.closest("[data-block]");if(block)block.hidden=!found.length||(block.hasAttribute("data-searchonly")&&!words.length);return found.length;}
lists.forEach(render);
var q=document.getElementById("q");if(!q)return;var none=document.getElementById("none"),timer;
function jump(){var first=document.querySelector("[data-block]:not([hidden]) ul.cards > li:not([hidden])");if(first)first.scrollIntoView({behavior:"smooth",block:"center"});}
q.addEventListener("input",function(){words=q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);var any=0;
  lists.forEach(function(list){list.limit=FIRST;any+=render(list);});none.hidden=!!any||!words.length;var found=document.getElementById("found");if(found){found.hidden=!words.length||!any;found.textContent=found.dataset.label+any;}var ask=document.getElementById("askhint");if(ask)ask.hidden=!words.length||!any;
  clearTimeout(timer);if(words.length&&any)timer=setTimeout(jump,900);});
q.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();clearTimeout(timer);q.blur();jump();}});})();
</script>
${usageScript(usage)}${optOut ? optOutScript(lang) : ""}</body></html>
`;
}

// City or region in the page language; the original when its translation is not ready yet.
const cityOf = (item, lang) => lang === "ru" ? item.city : String(item.city_i18n?.[L[lang].export] || item.city);

// lang="ru" on texts shown in the original while the page is in another language.
const langAttr = (text, lang) => text.own ? "" : ` lang="ru"`;

function cardTile(item, lang, {badge = true} = {}) {
  const t = L[lang], text = textOf(item, lang), href = `${base(lang)}card/${item.id}/`, city = cityOf(item, lang);
  // Search finds a card by its translated and its original words.
  const words = [text.title, text.description, sectionLabel(lang, item.category), city, item.city, ...(text.own && lang !== "ru" ? [item.title, item.description] : [])].join(" ").toLowerCase();
  return `<li data-search="${esc(words)}"><div class="card">${badge && item.fresh ? `<b class="fresh">${esc(t.fresh)}</b>` : ""}<a href="${href}"${langAttr(text, lang)}><strong>${esc(text.title)}</strong></a><span${langAttr(text, lang)}>${esc(clip(text.description, 140))}</span><div class="card-foot">${city ? `<em>${esc(city)}</em>` : ""}<a class="go" href="${href}" aria-label="${esc(t.details)}: ${esc(text.title)}">${esc(t.go)}</a></div></div></li>`;
}

function cardPage(item, section, lang) {
  const t = L[lang], text = textOf(item, lang), name = sectionLabel(lang, section.name);
  const languages = (item.service_languages || []).map(code => t.langs[code]).filter(Boolean);
  const facts = [
    [t.section, `<a class="link" href="${base(lang)}${section.slug}/">${esc(name)}<span aria-hidden="true">›</span></a>`],
    item.city && [t.city, esc(cityOf(item, lang))],
    item.address && [t.address, /^https?:\/\//i.test(item.address)
      ? `<a class="link" href="${esc(item.address)}" target="_blank" rel="noopener">${PIN_ICON}${esc(t.map)}<span aria-hidden="true">›</span></a>`
      : `<a class="link" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent([item.address, item.city].filter(Boolean).join(", "))}" target="_blank" rel="noopener">${PIN_ICON}${esc(item.address)}<span aria-hidden="true">›</span></a>`],
    languages.length && [t.serviceLang, esc(languages.join(", "))],
  ].filter(Boolean);
  const path = `${base(lang)}card/${item.id}/`;
  const others = section.items.filter(other => other.id !== item.id).slice(0, 6);
  const body = `<h1${langAttr(text, lang)}>${esc(text.title)}</h1>
<p class="lead"${langAttr(text, lang)}>${linkify(text.description)}</p>
<div class="panel"><dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl></div>
<div class="actions"><a class="tg wide" href="${esc(item.url)}" rel="noopener" target="_blank"${usageOn() ? " data-site" : ""}>${GLOBE_ICON}${esc(t.site)}</a></div>
<button type="button" class="tg share" data-share data-title="${esc(text.title)}" data-copied="${esc(t.copied)}">${SHARE_ICON}<span>${esc(t.share)}</span></button>
${section.slug === "svoe-delo" ? placeOffer(lang) + "\n" : ""}<dialog class="choose" id="choose" aria-labelledby="chooseTitle"><div class="choose-head"><h2 id="chooseTitle" tabindex="-1" autofocus>${esc(t.chooseTitle)}</h2><button type="button" class="choose-x" data-choose-close aria-label="${esc(t.close)}">×</button></div>
<p class="choose-card"${langAttr(text, lang)}>${esc(text.title)}</p>
<a class="choice primary" href="${tgCard(item.id)}" rel="noopener">${TG_ICON}<span><b>${esc(t.openTg)}</b><small>${esc(t.chooseTgSub)}</small></span></a>
<a class="choice" href="${APP}?startapp=resource_${item.id}" rel="noopener">${USER_ICON}<span><b>${esc(t.chooseApp)}</b><small>${esc(t.chooseAppSub)}</small></span></a>
<button type="button" class="choice" data-choose-close>${EYE_ICON}<span><b>${esc(t.chooseView)}</b>${t.chooseViewSub ? `<small>${esc(t.chooseViewSub)}</small>` : ""}</span></button></dialog>
${others.length ? `<h2>${esc(t.moreIn(name))}</h2><ul class="cards">${others.map(other => cardTile(other, lang)).join("")}</ul>` : ""}`;
  return page({
    lang, path, alt: l => `${base(l)}card/${item.id}/`, title: `${text.title} — ${name} | ATLAS`, description: text.description || t.cardDesc(text.title), body,
    crumbs: [{name, path: `${base(lang)}${section.slug}/`}, {name: text.title, path}],
    usage: {event: "card", key: String(item.id)},
    ld: [{"@context": "https://schema.org", "@type": "WebPage", name: text.title, url: SITE + path, inLanguage: lang,
      isPartOf: {"@type": "WebSite", name: "ATLAS Smart Library", url: SITE + "/atlas/"},
      mainEntity: {"@type": "Thing", name: text.title, description: clip(text.description, 500), url: item.url,
        ...(item.address || item.city ? {address: [item.address, item.city].filter(Boolean).join(", ")} : {})}}],
  });
}

// Cards added this week first (newest first), then the rest alphabetically.
function sortedFor(list, lang) {
  return [...list].sort((a, b) => (b.fresh ? 1 : 0) - (a.fresh ? 1 : 0)
    || (a.fresh && b.fresh ? b.added.localeCompare(a.added) || b.id - a.id : 0)
    || textOf(a, lang).title.localeCompare(textOf(b, lang).title, L[lang].sort));
}

function sectionPage(section, lang) {
  const t = L[lang], name = sectionLabel(lang, section.name), path = `${base(lang)}${section.slug}/`, items = sortedFor(section.items, lang);
  const body = `<h1>${esc(name)}</h1>
<p class="lead">${esc(t.sectionLead(items.length, plural(lang, items.length), name))}</p>
${section.slug === "svoe-delo" ? mastersBlock(lang, "list") + placeOffer(lang) : ""}
<ul class="cards">${items.map(item => cardTile(item, lang)).join("")}</ul>`;
  return page({lang, path, alt: l => `${base(l)}${section.slug}/`, title: t.sectionTitle(name), description: t.sectionDesc(name, items.slice(0, 5).map(i => textOf(i, lang).title).join(", ")), body,
    crumbs: [{name, path}],
    usage: {event: "section", key: section.name},
    ld: [{"@context": "https://schema.org", "@type": "CollectionPage", name, url: SITE + path, inLanguage: lang,
      mainEntity: {"@type": "ItemList", numberOfItems: items.length, itemListElement: items.map((item, i) => ({"@type": "ListItem", position: i + 1, url: `${SITE}${base(lang)}card/${item.id}/`, name: textOf(item, lang).title}))}}]});
}

function indexPage(sections, total, recent, lang) {
  const t = L[lang], root = base(lang);
  const body = `<h1>${esc(t.h1)}</h1>
<p class="lead">${esc(t.lead(total, plural(lang, total)))}</p>
${bannersBlock(lang)}
<label for="q" class="search-label">${esc(t.searchLabel)}</label>
<input id="q" class="search" type="search" enterkeyhint="search" placeholder="${esc(t.placeholder)}" autocomplete="off">
<p id="found" class="found" hidden aria-live="polite" data-label="${esc(t.found)}"></p><p id="none" class="lead" hidden>${esc(t.noneOnly)}</p>
${mastersBlock(lang, "search")}
<ul class="sections" aria-label="${esc(t.sections)}">${sections.map(s => { const icon = ICONS[s.name] || ICONS["Другое"]; return `<li><a href="${root}${s.slug}/"><i class="ico" aria-hidden="true" style="background:${icon.bg};color:${icon.fg}">${icon.svg}</i><span class="name">${esc(sectionLabel(lang, s.name))}</span><span class="visually-hidden">, ${s.items.length} ${plural(lang, s.items.length)}</span></a></li>`; }).join("")}</ul>
${recent.length ? `<section data-block><h2>${esc(t.recent)}</h2><ul class="cards">${recent.map(item => cardTile(item, lang, {badge: false})).join("")}</ul></section>` : ""}
${sections.map(s => `<section data-block data-searchonly hidden><h2><a href="${root}${s.slug}/" style="text-decoration:none">${esc(sectionLabel(lang, s.name))}</a></h2><ul class="cards">${sortedFor(s.items, lang).map(item => cardTile(item, lang)).join("")}</ul></section>`).join("\n")}
`;
  return page({lang, path: root, alt: base, title: t.title, description: t.desc, body, optOut: true, banners: true,
    ld: [{"@context": "https://schema.org", "@type": "CollectionPage", name: `${t.catalog} ATLAS`, url: SITE + root, inLanguage: lang,
      hasPart: sections.map(s => ({"@type": "CollectionPage", name: sectionLabel(lang, s.name), url: `${SITE}${root}${s.slug}/`}))}]});
}

/** Writes all catalog pages with write(path, html) and returns their absolute URLs for the sitemap. */
export function buildCatalog(data, write, today = new Date()) {
  const items = (Array.isArray(data?.items) ? data.items : [])
    .filter(item => Number.isInteger(item?.id) && item.id > 0 && String(item.title || "").trim() && safeUrl(item.url))
    .map(item => ({...item, title: String(item.title).trim(), description: String(item.description || "").trim(),
      category: sectionName(item.category), city: String(item.city || "").trim(), address: String(item.address || "").trim(),
      i18n: item.i18n && typeof item.i18n === "object" ? item.i18n : {},
      city_i18n: item.city_i18n && typeof item.city_i18n === "object" ? item.city_i18n : {}}));
  for (let i = items.length - 1; i >= 0; i--) if (HIDDEN_SECTIONS.has(items[i].category)) items.splice(i, 1);
  if (!items.length) throw new Error("The catalog export has no cards");
  const sections = sectionsOf(items);
  const weekAgo = new Date(today.getTime() - 7 * 864e5).toISOString().slice(0, 10);
  for (const item of items) item.fresh = Boolean(item.added && item.added >= weekAgo);
  const recent = items.filter(item => item.added && item.added >= weekAgo).sort((a, b) => b.added.localeCompare(a.added) || b.id - a.id).slice(0, 9);
  const urls = [];
  for (const lang of LOCALES) {
    const root = base(lang), dir = root.slice(1);
    write(`${dir}index.html`, indexPage(sections, items.length, recent, lang));
    urls.push(SITE + root);
    for (const section of sections) {
      write(`${dir}${section.slug}/index.html`, sectionPage(section, lang));
      urls.push(`${SITE}${root}${section.slug}/`);
      for (const item of section.items) {
        write(`${dir}card/${item.id}/index.html`, cardPage(item, section, lang));
        urls.push(`${SITE}${root}card/${item.id}/`);
      }
    }
  }
  return urls;
}

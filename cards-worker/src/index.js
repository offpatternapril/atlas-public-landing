// atlascards Worker: serves the static site (dist/public) plus one small API route, and keeps a page
// collector out of /atlas/ (landing and catalog).
//
//   GET /api/readers → {over}: "more than this many readers", a whole hundred, the same as in the Telegram
//                      catalog. Taken from the catalog server's public aggregate ("people": without page
//                      collectors) and cached for 10 minutes. Nothing personal.

// See atlas-smart-library miniapp/server.py, /public/readers.json.
const READERS_URL = "https://natural-trust-production-c416.up.railway.app/public/readers.json";

// Cards that masters build themselves. The catalog server stores them, renders the pages and answers 404
// for everything until the owner switches the feature on (ATLAS_SELF_CARDS) and approves a card.
//   GET /v/<slug>, /v/<slug>.vcf → the page and the contact file; POST /v/<slug>/report → a complaint
//   GET /api/cards → cards for the catalog block
const CARDS_URL = "https://natural-trust-production-c416.up.railway.app/public/self-cards";
const CARD_PATH = /^\/v\/([a-z0-9]{1,24}-[a-z0-9]{5})(\.vcf|\/report)?\/?$/;
const GONE = `<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ATLAS</title>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:34em;margin:12vh auto;padding:0 20px;background:#3b2b48;color:#f6eadf}a{color:#c3b6ff}</style>
<p lang="pl">Tej wizytówki nie ma lub została usunięta.</p><p lang="uk">Цієї візитки немає або її видалено.</p><p lang="ru">Такой визитки нет или её удалили.</p>
<p lang="be">Такой візіткі няма або яе выдалілі.</p><p lang="en">This card does not exist or was deleted.</p><p><a href="/atlas/">ATLAS</a></p></html>`;

async function selfCards(request, path, env) {
  const base = env.CARDS_URL || CARDS_URL;
  const html = (status, body) => new Response(body, {status, headers: {"content-type": "text/html; charset=utf-8", "cache-control": "no-store"}});
  if (path === "/api/cards") {
    if (request.method !== "GET") return json({error: "method not allowed"}, 405);
    const r = await fetch(base + ".json", {cf: {cacheTtlByStatus: {"200-299": 10, "300-599": 0}, cacheEverything: true}});
    return r.ok ? json(await r.json()) : json({error: "unavailable"}, r.status === 404 ? 404 : 503);
  }
  const match = CARD_PATH.exec(path);
  if (!match) return html(404, GONE);
  const [, slug, kind] = match;
  if (kind === "/report") {
    if (request.method !== "POST") return json({error: "method not allowed"}, 405);
    const body = await request.text();
    if (body.length > 4000) return json({error: "too large"}, 413);
    // Only what the person typed goes on: no address, cookies or browser details.
    const r = await fetch(`${base}/${slug}/report`, {method: "POST", headers: {"content-type": "application/json"}, body});
    // The number of the complaint is the receipt that the person sees.
    return r.ok ? json({ok: true, number: String((await r.json()).number || "")}) : json({ok: false}, r.status);
  }
  if (request.method !== "GET" && request.method !== "HEAD") return json({error: "method not allowed"}, 405);
  const r = await fetch(`${base}/${slug}${kind || ""}`, {cf: {cacheTtl: 0}});
  if (r.status === 404) return html(404, GONE);
  if (!r.ok) return html(503, "<!doctype html><meta charset=utf-8><p>ATLAS: 503");
  const headers = new Headers();
  for (const name of ["content-type", "content-disposition", "content-security-policy", "x-content-type-options", "referrer-policy", "cache-control"])
    if (r.headers.has(name)) headers.set(name, r.headers.get(name));
  return new Response(r.body, {status: 200, headers});
}

// Advertising banners of the catalog (the owner edits them in Telegram; see banners.mjs).
//   GET /api/banners?lang=uk → {banners: [{place, title, image}]}; GET /api/banner-image/<place> → the picture
// The picture is fetched here, so the visitor's browser does not contact the outside image host.
const BANNERS_URL = "https://natural-trust-production-c416.up.railway.app/api/banner";
const BANNER_LANGS = ["ru", "uk", "be", "pl", "en"];
const PICTURES = /^image\/(jpeg|png|webp|gif|avif)\b/i;
const MAX_PICTURE = 10 * 1024 * 1024;

// A short mark of the address: a replaced picture gets a new link, so browsers may keep the old one for a day.
const mark = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };

async function bannerList(env, lang) {
  const r = await fetch(`${env.BANNERS_URL || BANNERS_URL}?lang=${lang}`, {cf: {cacheTtlByStatus: {"200-299": 60, "300-599": 0}, cacheEverything: true}});
  if (!r.ok) throw new Error("banners " + r.status);
  const list = (await r.json()).banners;
  return (Array.isArray(list) ? list : []).filter(b => Number.isInteger(b?.place) && typeof b.title === "string" && /^https:\/\//.test(b.image_url));
}

async function banners(url, env) {
  if (url.pathname === "/api/banners") {
    const asked = url.searchParams.get("lang"), list = await bannerList(env, BANNER_LANGS.includes(asked) ? asked : "ru");
    return json({banners: list.map(b => ({place: b.place, title: b.title, image: `/api/banner-image/${b.place}?v=${mark(b.image_url)}`}))}, 200, "public, max-age=60");
  }
  const place = Number(/^\/api\/banner-image\/(\d{1,2})$/.exec(url.pathname)?.[1]);
  const banner = place && (await bannerList(env, "ru")).find(b => b.place === place);
  if (!banner) return json({error: "not found"}, 404);
  const r = await fetch(banner.image_url, {headers: {accept: "image/avif,image/webp,image/*"}, cf: {cacheTtlByStatus: {"200-299": 86400, "300-599": 0}, cacheEverything: true}});
  const type = r.headers.get("content-type") || "";
  if (!r.ok || !PICTURES.test(type) || Number(r.headers.get("content-length")) > MAX_PICTURE) return json({error: "picture unavailable"}, 502);
  return new Response(r.body, {headers: {"content-type": type, "cache-control": url.searchParams.get("v") === mark(banner.image_url) ? "public, max-age=86400" : "no-store",
    "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'", "x-robots-tag": "noindex"}});
}

const json = (data, status = 200, cache = "no-store") =>
  new Response(JSON.stringify(data), {
    status,
    headers: {"content-type": "application/json; charset=utf-8", "cache-control": cache},
  });

async function readers(env) {
  const r = await fetch(env.READERS_URL || READERS_URL, {cf: {cacheTtl: 600, cacheEverything: true}});
  if (!r.ok) return json({error: "readers unavailable"}, 503);
  const data = await r.json();
  if (!Number.isSafeInteger(data.people)) return json({error: "readers unavailable"}, 503);
  return json({over: Math.floor(Math.max(0, data.people - 1) / 100) * 100}, 200, "public, max-age=600");
}

// A page collector that does not name itself: every visit from a new address, always with this one outdated
// browser. Only this exact browser is refused; search engines and people with a current browser are not.
const COLLECTOR = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
export const refused = (path, agent) => (path === "/atlas" || path.startsWith("/atlas/")) && (agent || "").trim() === COLLECTOR;

// For a person who still uses that browser: how to get in.
const REFUSAL = `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ATLAS</title>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:34em;margin:12vh auto;padding:0 20px}a{color:#2d5fb8}</style>
<p lang="ru">Эта версия браузера устарела, и страница в ней закрыта. Обновите браузер или откройте каталог в Telegram.</p>
<p lang="uk">Ця версія браузера застаріла, і сторінка в ній закрита. Оновіть браузер або відкрийте каталог у Telegram.</p>
<p lang="be">Гэтая версія браўзера састарэла, і старонка ў ёй закрытая. Абнавіце браўзер або адкрыйце каталог у Telegram.</p>
<p lang="pl">Ta wersja przeglądarki jest nieaktualna i strona się w niej nie otworzy. Zaktualizuj przeglądarkę albo otwórz katalog w Telegramie.</p>
<p lang="en">This browser version is out of date and the page is closed for it. Update the browser or open the catalog in Telegram.</p>
<p><a href="https://t.me/atlas_smart_library_bot">Telegram</a></p></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/readers") {
      if (request.method !== "GET") return json({error: "method not allowed"}, 405);
      try { return await readers(env); } catch (e) { return json({error: "readers unavailable"}, 503); }
    }
    if (url.pathname === "/api/banners" || url.pathname.startsWith("/api/banner-image/")) {
      if (request.method !== "GET") return json({error: "method not allowed"}, 405);
      try { return await banners(url, env); } catch (e) { return json({error: "unavailable"}, 503); }
    }
    if (url.pathname === "/api/cards" || url.pathname === "/v" || url.pathname.startsWith("/v/")) {
      try { return await selfCards(request, url.pathname, env); } catch (e) { return json({error: "unavailable"}, 503); }
    }
    if (refused(url.pathname, request.headers.get("user-agent")))
      return new Response(REFUSAL, {status: 403, headers: {"content-type": "text/html; charset=utf-8", "cache-control": "no-store"}});
    return env.ASSETS.fetch(request);
  },
};

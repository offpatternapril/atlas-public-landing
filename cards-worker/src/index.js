// atlascards Worker: serves the static site (dist/public) plus one small API route, and keeps a page
// collector out of /atlas/ (landing and catalog).
//
//   GET /api/readers → {over}: "more than this many readers", a whole hundred, the same as in the Telegram
//                      catalog. Taken from the catalog server's public aggregate ("people": without page
//                      collectors) and cached for 10 minutes. Nothing personal.

// See atlas-smart-library miniapp/server.py, /public/readers.json.
const READERS_URL = "https://natural-trust-production-c416.up.railway.app/public/readers.json";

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
    if (refused(url.pathname, request.headers.get("user-agent")))
      return new Response(REFUSAL, {status: 403, headers: {"content-type": "text/html; charset=utf-8", "cache-control": "no-store"}});
    return env.ASSETS.fetch(request);
  },
};

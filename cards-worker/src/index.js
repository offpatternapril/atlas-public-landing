// atlascards Worker: serves the static site (dist/public) plus one small API route.
//
//   GET /api/readers → {total}: how many readers the ATLAS catalog has (the same running total
//                      as «N читательских билетов выдано» in the Telegram catalog). Taken from the
//                      catalog server's public aggregate and cached for 10 minutes. Nothing personal.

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
  if (typeof data.total !== "number") return json({error: "readers unavailable"}, 503);
  return json({total: data.total}, 200, "public, max-age=600");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/readers") {
      if (request.method !== "GET") return json({error: "method not allowed"}, 405);
      try { return await readers(env); } catch (e) { return json({error: "readers unavailable"}, 503); }
    }
    return env.ASSETS.fetch(request);
  },
};

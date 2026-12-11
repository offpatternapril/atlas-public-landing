// atlascards Worker: serves the static site (dist/public) and a tiny visit counter.
//
//   POST /api/visit?page=atlas   → counts one visit for today, returns {day, visits}
//   GET  /api/visit?page=atlas   → today's count without counting, returns {day, visits}
//   GET  /api/stats?page=atlas   → last 30 days, newest first: {page, days:[{day, visits}]}
//
// Only a number per page per day is stored (D1 table daily_visits): no cookies,
// no IP addresses, no user agents. "Today" is the calendar day in Europe/Warsaw.

const PAGES = new Set(["atlas"]);
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse/i;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"},
  });

const today = () => new Date().toLocaleDateString("sv-SE", {timeZone: "Europe/Warsaw"}); // YYYY-MM-DD

async function visit(request, env, page) {
  const day = today();
  const isBot = BOT.test(request.headers.get("user-agent") || "");
  if (request.method === "POST" && !isBot) {
    const row = await env.STATS.prepare(
      "INSERT INTO daily_visits (page, day, visits) VALUES (?1, ?2, 1) " +
      "ON CONFLICT (page, day) DO UPDATE SET visits = visits + 1 RETURNING visits"
    ).bind(page, day).first();
    return json({day, visits: row ? row.visits : 0});
  }
  const row = await env.STATS.prepare("SELECT visits FROM daily_visits WHERE page = ?1 AND day = ?2")
    .bind(page, day).first();
  return json({day, visits: row ? row.visits : 0});
}

async function stats(env, page) {
  const {results} = await env.STATS.prepare(
    "SELECT day, visits FROM daily_visits WHERE page = ?1 ORDER BY day DESC LIMIT 30"
  ).bind(page).all();
  return json({page, days: results});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/visit" || url.pathname === "/api/stats") {
      const page = url.searchParams.get("page") || "atlas";
      if (!PAGES.has(page)) return json({error: "unknown page"}, 404);
      if (!["GET", "POST"].includes(request.method)) return json({error: "method not allowed"}, 405);
      try {
        return url.pathname === "/api/visit" ? await visit(request, env, page) : await stats(env, page);
      } catch (e) {
        return json({error: "stats unavailable"}, 503);
      }
    }
    return env.ASSETS.fetch(request);
  },
};

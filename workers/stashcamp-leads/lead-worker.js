// Stash Camp quote-form endpoint. Free tier: Workers + D1, no third-party service sees visitor data.
// POST /lead  -> stores one quote request, returns {ok:true}
// GET  /leads -> last N leads, requires Authorization: Bearer <ADMIN_TOKEN>
// GET  /health
// Secrets: ADMIN_TOKEN, IP_SALT (wrangler secret put ...). Var: ALLOWED_ORIGINS (comma separated).

const MAX_PER_HOUR = 5;
const NEEDS = ["website", "seo-starter", "seo-growth", "seo-complete", "other"];

function corsHeaders(request, env) {
  const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const origin = request.headers.get("origin") || "";
  const h = new Headers();
  h.set("vary", "origin");
  if (origin && allowed.includes(origin)) {
    h.set("access-control-allow-origin", origin);
    h.set("access-control-allow-headers", "content-type");
    h.set("access-control-allow-methods", "POST, GET, OPTIONS");
    h.set("access-control-max-age", "86400");
  }
  return h;
}

function json(data, status, extra) {
  const h = new Headers(extra || {});
  h.set("content-type", "application/json; charset=utf-8");
  h.set("cache-control", "no-store");
  return new Response(JSON.stringify(data), { status: status || 200, headers: h });
}

function clean(v, max) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
}

async function sha256hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function badEmail(e) {
  return !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e) || e.length > 160;
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (url.pathname === "/health") return json({ ok: true, service: "stashcamp-leads" }, 200, cors);

    if (url.pathname === "/leads" && request.method === "GET") {
      const auth = request.headers.get("authorization") || "";
      if (!env.ADMIN_TOKEN || auth !== "Bearer " + env.ADMIN_TOKEN) return json({ error: "unauthorized" }, 401);
      const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 1), 200);
      const { results } = await env.DB.prepare(
        "SELECT id, created_at, name, email, business, need, message, country, status FROM leads ORDER BY created_at DESC LIMIT ?"
      ).bind(limit).all();
      return json({ count: results.length, leads: results }, 200);
    }

    if (url.pathname !== "/lead" || request.method !== "POST") return json({ error: "not found" }, 404, cors);
    const origin = request.headers.get("origin") || "";
    if (origin && !cors.has("access-control-allow-origin")) return json({ error: "origin not allowed" }, 403, cors);

    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid JSON" }, 400, cors); }
    if (body.company_website) return json({ ok: true }, 200, cors);            // honeypot: pretend success
    const elapsed = parseInt(body.elapsed_ms || "0", 10) || 0;
    if (elapsed < 1200) return json({ ok: true }, 200, cors);                   // filled too fast: drop silently

    const name = clean(body.name, 80);
    const email = clean(body.email, 160).toLowerCase();
    const business = clean(body.business, 160);
    const need = clean(body.need, 40);
    const message = clean(body.message, 2000);

    if (name.length < 2) return json({ error: "name: too short", field: "name" }, 400, cors);
    if (badEmail(email)) return json({ error: "email: invalid", field: "email" }, 400, cors);
    if (business.length < 2) return json({ error: "business: too short", field: "business" }, 400, cors);
    if (!NEEDS.includes(need)) return json({ error: "need: unknown option", field: "need" }, 400, cors);

    const ip = request.headers.get("cf-connecting-ip") || "0.0.0.0";
    const ipHash = (await sha256hex(ip + "|" + (env.IP_SALT || "no-salt"))).slice(0, 32);
    const since = new Date(Date.now() - 3600 * 1000).toISOString();
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM leads WHERE ip_hash = ? AND created_at > ?"
    ).bind(ipHash, since).first();
    if ((row && row.n) >= MAX_PER_HOUR) return json({ error: "too many requests, try again later" }, 429, cors);

    const cf = request.cf || {};
    const id = "lead_" + crypto.randomUUID().replace(/-/g, "").slice(0, 20);
    await env.DB.prepare(
      "INSERT INTO leads (id, created_at, name, email, business, need, message, page, referrer, country, ip_hash, user_agent, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'new')"
    ).bind(
      id, new Date().toISOString(), name, email, business, need, message || "",
      clean(body.page, 300), clean(body.referrer, 300), clean(cf.country, 8), ipHash,
      clean(request.headers.get("user-agent"), 200)
    ).run();

    return json({ ok: true, id }, 200, cors);
  }
};

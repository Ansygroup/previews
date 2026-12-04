import worker from "./worker/lead-worker.js";

function makeDB() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...a) { args = a; return stmt; },
        async first() { return sql.includes("COUNT(*)") ? { n: rows.filter(r => r.ip_hash === args[0] && r.created_at > args[1]).length } : null; },
        async run() { if (sql.startsWith("INSERT")) rows.push({ id: args[0], created_at: args[1], name: args[2], email: args[3], business: args[4], need: args[5], message: args[6], country: args[9], ip_hash: args[10], status: "new" }); return { success: true }; },
        async all() { return { results: rows.slice(0, args[0] || 50) }; }
      };
      return stmt;
    }
  };
}

const env = { DB: makeDB(), ALLOWED_ORIGINS: "https://ansygroup.github.io", IP_SALT: "t", ADMIN_TOKEN: "sekret" };
const call = (path, opts = {}) => worker.fetch(new Request("https://x.dev" + path, opts), env);

const post = (body, headers = {}) => call("/lead", {
  method: "POST",
  headers: { "content-type": "application/json", origin: "https://ansygroup.github.io", "cf-connecting-ip": "1.2.3.4", ...headers },
  body: JSON.stringify(body)
});
const good = { name: "Dana Reed", email: "Dana@Bakery.co", business: "Reed Bakery", need: "seo-starter", message: "Need 8 posts a month", elapsed_ms: 5000, page: "/index.html" };

let r = await post(good); console.log("valid:", r.status, await r.text(), "cors:", r.headers.get("access-control-allow-origin"));
r = await post({ ...good, email: "nope" }); console.log("bad email:", r.status, await r.text());
r = await post({ ...good, company_website: "spam" }); console.log("honeypot:", r.status, await r.text());
r = await post({ ...good, elapsed_ms: 300 }); console.log("too fast:", r.status, await r.text());
r = await post({ ...good, need: "hack" }); console.log("bad need:", r.status, await r.text());
for (let i = 0; i < 5; i++) await post(good);
r = await post(good); console.log("rate limited:", r.status, await r.text());
console.log("stored rows:", env.DB.rows.length, "sample:", JSON.stringify(env.DB.rows[0]).slice(0, 160));
r = await call("/leads"); console.log("leads no auth:", r.status);
r = await call("/leads", { headers: { authorization: "Bearer sekret" } }); console.log("leads auth:", r.status, (await r.text()).slice(0, 80));
r = await call("/lead", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: JSON.stringify(good) });
console.log("evil origin:", r.status, "cors:", r.headers.get("access-control-allow-origin"));

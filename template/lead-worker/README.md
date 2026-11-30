# Stash Camp lead Worker (template, not deployed)

A small Cloudflare Worker with a D1 database that receives leads from Stash Camp client sites, so every
request lands in one place and the owner gets an e-mail. Free tier is enough for a small business.

**Why not send straight to Chatora?** Chatora has no safe public intake: `/api/lead` only accepts same-origin
requests, and `/api/v1/contacts` needs a secret Bearer key (scope `contacts:write`) that must never be put in
a public page. This Worker keeps that key server-side and can relay each lead to Chatora (off by default).

## What it does

| Route | Who | What |
|---|---|---|
| `POST /lead` | the client site (`site.js`, lead mode `endpoint`) | validates, spam-checks, stores, e-mails the owner, optional Chatora relay |
| `POST /event` | the client site (beacon) | cookie-free daily counts: CTA, call, WhatsApp, submit taps (+ utm_source) |
| `GET /leads` | owner, `Authorization: Bearer ADMIN_TOKEN` | JSON list, filters `?site=&status=&limit=`; CSV with `?format=csv` |
| `POST /leads/:id/status` | owner, Bearer token | `{"status":"new|contacted|won|lost|spam"}` |

Spam and abuse: honeypot field (`website`) and time-to-submit (`elapsed_ms` >= `MIN_MS`) are checked again on
the server, and failures get a fake "ok" so bots learn nothing; fixed-window rate limit per hashed IP
(`RATE_LIMIT` per 10 minutes, raw IPs never stored); 8 KB body cap; CORS only for exact `ALLOWED_ORIGINS`;
optional Cloudflare Turnstile (`TURNSTILE_SECRET` here + `lead.turnstile_sitekey` in the site config).
CSV export escapes spreadsheet formulas.

Stored per lead (`schema.sql`): site, name, phone, email, message (plus extra form fields such as date or
guests), type (lead/booking/quote/callback/catering), utm (JSON), page, created_at, status, relayed.

## Set up (owner does this; nothing here is deployed)

```sh
cd template/lead-worker
cp wrangler.example.jsonc wrangler.jsonc         # edit names, origins, e-mail addresses
npx wrangler d1 create stashcamp-leads-CLIENT    # paste the database_id into wrangler.jsonc
npx wrangler d1 execute stashcamp-leads-CLIENT --remote --file=schema.sql
npx wrangler secret put ADMIN_TOKEN              # 24+ random characters
npx wrangler secret put RATE_SALT
npx wrangler deploy
```

Then in the site config (`template/sites/<slug>.json`):

```json
"demo": false,
"lead": { "mode": "endpoint", "endpoint": "https://stashcamp-leads-CLIENT.<account>.workers.dev/lead",
          "events_endpoint": "https://stashcamp-leads-CLIENT.<account>.workers.dev/event" }
```

E-mail: uses the Cloudflare Email Routing `send_email` binding (`EMAIL`). Email Routing must be enabled on
the sending domain and `NOTIFY_TO` must be a verified destination address. Without the binding, leads are
still stored and the notification is skipped.

Read leads: `curl -H "Authorization: Bearer $ADMIN_TOKEN" "https://…/leads?format=csv" -o leads.csv`

## Optional Chatora relay (proposal, off by default)

Set `CHATORA_RELAY=on` and `wrangler secret put CHATORA_API_KEY` (a Chatora API key with scope
`contacts:write` only). Each stored lead is then sent server-side to `POST {CHATORA_BASE}/api/v1/contacts` as:

```json
{ "name": "…", "handle": "email or phone:+1555…", "channel": "web-form",
  "tags": ["stashcamp-lead", "site-<slug>", "<type>"],
  "fields": { "phone": "…", "email": "…", "message": "…", "type": "…", "site": "…", "utm": "…", "page": "…", "created_at": "…" } }
```

Limits follow Chatora's NewContact schema (name 80, handle 120, channel 30, up to 10 tags of 30, fields under
4000 characters). Chatora answers 201 (created), 409 (handle exists) or 422 (invalid / free plan limit of 100
contacts); the result is saved in `leads.relayed`. The lead is always kept in D1 first, so a Chatora error never
loses a lead. No Chatora code changes are needed. Before switching it on: confirm with the Chatora owner which
workspace the key belongs to, and that `channel: "web-form"` and the tag names are fine.

## Tests

```sh
cd template/lead-worker && npm test     # node --test, Node 22.5+, uses built-in node:sqlite in place of D1
```

10 tests: valid lead + UTM + notify, CORS lock, honeypot / too-fast, rate limit (no raw IP stored), validation,
Turnstile on/off, token-protected list + CSV (formula escaping) + status update, event counts, Chatora relay
off by default and payload limits, unit checks.

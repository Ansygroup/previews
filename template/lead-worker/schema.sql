-- Stash Camp lead Worker: D1 schema. Apply with:
--   npx wrangler d1 execute <DB_NAME> --file=template/lead-worker/schema.sql
CREATE TABLE IF NOT EXISTS leads (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  site        TEXT NOT NULL,              -- site slug from the page config
  name        TEXT NOT NULL,
  phone       TEXT,
  email       TEXT,
  message     TEXT,                       -- free text plus any extra form fields (date, guests, service...)
  type        TEXT NOT NULL DEFAULT 'lead', -- lead | booking | quote | callback | catering
  utm         TEXT,                       -- JSON: utm_source, utm_medium, utm_campaign, utm_term, utm_content
  page        TEXT,
  created_at  TEXT NOT NULL,              -- ISO 8601 UTC
  status      TEXT NOT NULL DEFAULT 'new', -- new | contacted | won | lost | spam
  relayed     TEXT                        -- null, 'chatora:ok', 'chatora:<status>'
);
CREATE INDEX IF NOT EXISTS leads_site_created ON leads (site, created_at);

-- Fixed-window rate limit per hashed IP (the raw IP is never stored).
CREATE TABLE IF NOT EXISTS rate_limits (
  key         TEXT PRIMARY KEY,           -- sha256(ip + RATE_SALT) + ':' + window
  count       INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL            -- unix seconds
);

-- Cookie-free event counts (CTA, call, WhatsApp, submit), one row per site/day/event.
CREATE TABLE IF NOT EXISTS events (
  site   TEXT NOT NULL,
  day    TEXT NOT NULL,                   -- YYYY-MM-DD (UTC)
  ev     TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',        -- utm_source or ''
  count  INTEGER NOT NULL,
  PRIMARY KEY (site, day, ev, source)
);

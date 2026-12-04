CREATE TABLE IF NOT EXISTS leads (
  id          TEXT PRIMARY KEY,
  created_at  TEXT NOT NULL,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  business    TEXT NOT NULL,
  need        TEXT NOT NULL,
  message     TEXT,
  page        TEXT,
  referrer    TEXT,
  country     TEXT,
  ip_hash     TEXT NOT NULL,
  user_agent  TEXT,
  status      TEXT NOT NULL DEFAULT 'new'
);
CREATE INDEX IF NOT EXISTS leads_created_idx ON leads (created_at DESC);
CREATE INDEX IF NOT EXISTS leads_iphash_idx  ON leads (ip_hash, created_at);

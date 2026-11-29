// Stash Camp lead Worker (template). One small Cloudflare Worker + D1 that receives leads from client sites.
// NOT deployed. See README.md for setup. No cookies; the visitor IP is only used hashed, for rate limiting.
//
// Routes
//   OPTIONS *                 CORS preflight (only for origins in ALLOWED_ORIGINS)
//   POST /lead                JSON from template site.js -> validated, spam-checked, stored, owner notified
//   POST /event               cookie-free event counts (CTA / call / WhatsApp / submit taps)
//   GET  /leads               Bearer ADMIN_TOKEN; JSON list (?site=&status=&limit=) or CSV (?format=csv)
//   POST /leads/:id/status    Bearer ADMIN_TOKEN; {status: new|contacted|won|lost|spam}
//
// Env (wrangler vars / secrets)
//   DB                 D1 binding (schema.sql)
//   ALLOWED_ORIGINS    "https://client-a.pages.dev,https://www.client-a.com" (exact match; required)
//   ALLOWED_SITES      optional "dental,law" - site slugs accepted
//   ADMIN_TOKEN        secret, >= 24 chars, for /leads
//   RATE_SALT          secret, used to hash IPs
//   RATE_LIMIT         leads per IP per 10 minutes (default 5)
//   MIN_MS             minimum time on page before submit (default 2500)
//   TURNSTILE_SECRET   optional secret; when set, a valid Turnstile token is required
//   EMAIL              optional send_email binding; NOTIFY_FROM + NOTIFY_TO (verified Email Routing address)
//   CHATORA_RELAY      "on" to copy each lead into Chatora contacts (default off)
//   CHATORA_API_KEY    secret Chatora API key with scope contacts:write (server-side only, never in the page)
//   CHATORA_BASE       default https://chatora.us.ci

const TYPES = ['lead', 'booking', 'quote', 'callback', 'catering'];
const STATUSES = ['new', 'contacted', 'won', 'lost', 'spam'];
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
const MAX_BODY = 8 * 1024;

const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });

function origins(env) {
  return String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
}
function cors(env, origin) {
  if (!origin || !origins(env).includes(origin)) return null;
  return { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'Origin' };
}
async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function authed(request, env) {
  const t = String(env.ADMIN_TOKEN || '');
  if (t.length < 24) return false; // refuse weak or missing tokens
  const h = request.headers.get('authorization') || '';
  return safeEqual(h.replace(/^Bearer\s+/i, ''), t);
}

async function readJson(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) return { error: 'too_large' };
  const text = await request.text();
  if (text.length > MAX_BODY) return { error: 'too_large' };
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? { v } : { error: 'bad_json' }; } catch { return { error: 'bad_json' }; }
}

export async function rateLimited(env, ip, now = Date.now()) {
  const limit = Number(env.RATE_LIMIT || 5);
  const win = Math.floor(now / 600000);
  const key = (await sha256(ip + '|' + (env.RATE_SALT || ''))).slice(0, 32) + ':' + win;
  const exp = Math.floor(now / 1000) + 1200;
  const row = await env.DB.prepare('INSERT INTO rate_limits (key, count, expires_at) VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET count = count + 1 RETURNING count').bind(key, exp).first();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM rate_limits WHERE expires_at < ?1').bind(Math.floor(now / 1000)).run();
  return (row && row.count) > limit;
}

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token) return false;
  const fd = new FormData();
  fd.append('secret', env.TURNSTILE_SECRET); fd.append('response', token); if (ip) fd.append('remoteip', ip);
  const r = await (env.__fetch || fetch)('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd });
  const d = await r.json().catch(() => ({}));
  return !!d.success;
}

// Normalises the page payload into a lead row. Returns {lead} or {error}.
export function parseLead(body, env, now = Date.now()) {
  const f = body.fields && typeof body.fields === 'object' ? body.fields : {};
  const site = clean(body.site, 40).toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(site)) return { error: 'bad_site' };
  const allowed = String(env.ALLOWED_SITES || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (allowed.length && !allowed.includes(site)) return { error: 'bad_site' };
  const name = clean(f.name, 80);
  const phone = clean(f.phone, 40);
  const email = clean(f.email, 120).toLowerCase();
  if (!name) return { error: 'name_required' };
  if (!phone && !email) return { error: 'contact_required' };
  if (phone && !/^[0-9+().\-\s]{6,40}$/.test(phone)) return { error: 'bad_phone' };
  if (email && !/^[^\s@]{1,64}@[^\s@]{1,100}\.[a-z]{2,24}$/.test(email)) return { error: 'bad_email' };
  const type = TYPES.includes(body.type) ? body.type : 'lead';
  const extra = Object.keys(f).filter((k) => !['name', 'phone', 'email', 'message', 'website'].includes(k)).slice(0, 10)
    .map((k) => clean(k, 30) + ': ' + clean(f[k], 200)).filter((s) => !/:\s*$/.test(s));
  const message = [clean(f.message, 2000), ...extra].filter(Boolean).join('\n').slice(0, 2600);
  const utm = {};
  if (body.utm && typeof body.utm === 'object') UTM_KEYS.forEach((k) => { if (body.utm[k]) utm[k] = clean(body.utm[k], 80); });
  return { lead: { site, name, phone, email, message, type, utm: JSON.stringify(utm), page: clean(body.page, 200), created_at: new Date(now).toISOString() } };
}

function mime({ from, to, subject, text }) {
  const enc = (s) => '=?UTF-8?B?' + btoa(unescape(encodeURIComponent(s))) + '?=';
  return ['From: ' + from, 'To: ' + to, 'Subject: ' + enc(subject), 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: 8bit',
    'Message-ID: <' + crypto.randomUUID() + '@' + String(from).split('@')[1] + '>', 'Date: ' + new Date().toUTCString(), '', text].join('\r\n');
}

// Owner notification through the Cloudflare Email Routing send_email binding (destination must be a verified address).
export async function notify(env, lead, id) {
  const text = [`New ${lead.type} from ${lead.site} (#${id})`, '', `Name: ${lead.name}`, `Phone: ${lead.phone || '-'}`, `Email: ${lead.email || '-'}`, '', lead.message || '(no message)', '', `UTM: ${lead.utm}`, `Page: ${lead.page}`, `Time: ${lead.created_at}`].join('\n');
  const subject = `New ${lead.type}: ${lead.name} (${lead.site})`;
  if (env.__notify) return env.__notify({ to: env.NOTIFY_TO, subject, text }); // tests
  if (!env.EMAIL || !env.NOTIFY_FROM || !env.NOTIFY_TO) return 'skipped';
  const { EmailMessage } = await import('cloudflare:email');
  await env.EMAIL.send(new EmailMessage(env.NOTIFY_FROM, env.NOTIFY_TO, mime({ from: env.NOTIFY_FROM, to: env.NOTIFY_TO, subject, text })));
  return 'sent';
}

// Optional: copy the lead into Chatora as a contact (POST /api/v1/contacts, scope contacts:write). Off by default.
export function chatoraContact(lead) {
  const handle = lead.email || ('phone:' + lead.phone.replace(/[^0-9+]/g, ''));
  const fields = { phone: lead.phone, email: lead.email, message: lead.message.slice(0, 1500), type: lead.type, site: lead.site, utm: lead.utm, page: lead.page, created_at: lead.created_at };
  return { name: lead.name.slice(0, 80), handle: handle.slice(0, 120), channel: 'web-form', tags: ['stashcamp-lead', ('site-' + lead.site).slice(0, 30), lead.type], fields };
}
export async function relayChatora(env, lead) {
  if (String(env.CHATORA_RELAY || '').toLowerCase() !== 'on' || !env.CHATORA_API_KEY) return null;
  const base = String(env.CHATORA_BASE || 'https://chatora.us.ci').replace(/\/$/, '');
  try {
    const r = await (env.__fetch || fetch)(base + '/api/v1/contacts', { method: 'POST', headers: { authorization: 'Bearer ' + env.CHATORA_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify(chatoraContact(lead)) });
    return r.status === 201 ? 'chatora:ok' : 'chatora:' + r.status; // 409 = contact exists, 422 = invalid/limit
  } catch { return 'chatora:error'; }
}

async function handleLead(request, env, ctx, h) {
  const ip = request.headers.get('cf-connecting-ip') || '0.0.0.0';
  const got = await readJson(request);
  if (got.error) return json({ ok: false, error: got.error }, got.error === 'too_large' ? 413 : 400, h);
  const body = got.v;
  // Honeypot or too fast: answer like success so bots learn nothing, store nothing.
  if (clean(body.website, 200)) return json({ ok: true }, 200, h);
  const minMs = Number(env.MIN_MS || 2500);
  if (!(Number(body.elapsed_ms) >= minMs)) return json({ ok: true }, 200, h);
  if (await rateLimited(env, ip)) return json({ ok: false, error: 'rate_limited' }, 429, { ...h, 'retry-after': '600' });
  if (!(await verifyTurnstile(env, clean(body.turnstile, 2048), ip))) return json({ ok: false, error: 'turnstile' }, 403, h);
  const p = parseLead(body, env);
  if (p.error) return json({ ok: false, error: p.error }, 422, h);
  const L = p.lead;
  const row = await env.DB.prepare('INSERT INTO leads (site, name, phone, email, message, type, utm, page, created_at, status) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) RETURNING id')
    .bind(L.site, L.name, L.phone, L.email, L.message, L.type, L.utm, L.page, L.created_at, 'new').first();
  const id = row && row.id;
  const after = async () => {
    try { await notify(env, L, id); } catch (e) { console.log('notify failed', String(e).slice(0, 200)); }
    const rel = await relayChatora(env, L);
    if (rel) await env.DB.prepare('UPDATE leads SET relayed = ?1 WHERE id = ?2').bind(rel, id).run();
  };
  if (ctx && ctx.waitUntil) ctx.waitUntil(after()); else await after();
  return json({ ok: true, id }, 201, h);
}

async function handleEvent(request, env, h) {
  const got = await readJson(request);
  if (got.error) return new Response(null, { status: 204, headers: h });
  const b = got.v;
  const site = clean(b.site, 40).toLowerCase(), ev = clean(b.ev, 40).toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(site) || !/^[a-z0-9_]{2,40}$/.test(ev)) return new Response(null, { status: 204, headers: h });
  const source = b.utm && b.utm.utm_source ? clean(b.utm.utm_source, 40) : '';
  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare('INSERT INTO events (site, day, ev, source, count) VALUES (?1, ?2, ?3, ?4, 1) ON CONFLICT(site, day, ev, source) DO UPDATE SET count = count + 1').bind(site, day, ev, source).run();
  return new Response(null, { status: 204, headers: h });
}

const csvCell = (v) => { let s = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };

async function handleList(request, env, url) {
  if (!authed(request, env)) return json({ ok: false, error: 'unauthorized' }, 401, { 'www-authenticate': 'Bearer' });
  const site = clean(url.searchParams.get('site'), 40), status = clean(url.searchParams.get('status'), 20);
  const limit = Math.max(1, Math.min(1000, Number(url.searchParams.get('limit') || 200)));
  let q = 'SELECT id, site, name, phone, email, message, type, utm, page, created_at, status, relayed FROM leads WHERE 1=1';
  const args = [];
  if (site) { args.push(site); q += ' AND site = ?' + args.length; }
  if (status) { args.push(status); q += ' AND status = ?' + args.length; }
  args.push(limit); q += ' ORDER BY id DESC LIMIT ?' + args.length;
  const { results } = await env.DB.prepare(q).bind(...args).all();
  const nocache = { 'cache-control': 'no-store' };
  if (url.searchParams.get('format') === 'csv') {
    const cols = ['id', 'site', 'name', 'phone', 'email', 'message', 'type', 'utm', 'page', 'created_at', 'status', 'relayed'];
    const csv = [cols.join(','), ...results.map((r) => cols.map((c) => csvCell(r[c])).join(','))].join('\r\n') + '\r\n';
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="leads.csv"', ...nocache } });
  }
  return json({ ok: true, data: results }, 200, nocache);
}

async function handleStatus(request, env, id) {
  if (!authed(request, env)) return json({ ok: false, error: 'unauthorized' }, 401);
  const got = await readJson(request);
  const st = got.v && got.v.status;
  if (!STATUSES.includes(st)) return json({ ok: false, error: 'bad_status' }, 422);
  await env.DB.prepare('UPDATE leads SET status = ?1 WHERE id = ?2').bind(st, Number(id)).run();
  return json({ ok: true });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    if (url.pathname === '/lead' || url.pathname === '/event') {
      const h = cors(env, origin);
      if (!h) return json({ ok: false, error: 'origin_not_allowed' }, 403);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
      if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, h);
      const ct = request.headers.get('content-type') || '';
      if (url.pathname === '/lead' ? !/^application\/json\b/i.test(ct) : !/^(application\/json|text\/plain)\b/i.test(ct)) return json({ ok: false, error: 'content_type' }, 415, h);
      return url.pathname === '/lead' ? handleLead(request, env, ctx, h) : handleEvent(request, env, h);
    }
    if (url.pathname === '/leads' && request.method === 'GET') return handleList(request, env, url);
    const m = url.pathname.match(/^\/leads\/(\d+)\/status$/);
    if (m && request.method === 'POST') return handleStatus(request, env, m[1]);
    return json({ ok: false, error: 'not_found' }, 404);
  }
};

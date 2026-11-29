// Tests for the lead Worker. Run: node --test template/lead-worker/test/   (Node 22.5+; uses built-in node:sqlite as a stand-in for D1)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker, { parseLead, chatoraContact } from '../src/worker.js';

const SCHEMA = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const ORIGIN = 'https://sample-dental.example';
const TOKEN = 'test-admin-token-0123456789abcdef';

// Minimal D1 facade over SQLite: prepare().bind().first()/all()/run().
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  return {
    db,
    prepare(sql) {
      const conv = sql.replace(/\?(\d+)/g, '?');
      let args = [];
      const order = [...sql.matchAll(/\?(\d+)/g)].map((m) => Number(m[1]) - 1);
      const st = {
        bind(...a) { args = order.length ? order.map((i) => a[i]) : a; return st; },
        async first() { const r = db.prepare(conv).get(...args); return r ? { ...r } : null; },
        async all() { return { results: db.prepare(conv).all(...args).map((r) => ({ ...r })) }; },
        async run() { db.prepare(conv).run(...args); return { success: true }; }
      };
      return st;
    }
  };
}

function env(extra = {}) {
  const sent = [];
  return { DB: fakeD1(), ALLOWED_ORIGINS: ORIGIN + ',https://other.example', ADMIN_TOKEN: TOKEN, RATE_SALT: 's', RATE_LIMIT: '3', MIN_MS: '2500', NOTIFY_TO: 'owner@example.com', __notify: async (m) => { sent.push(m); return 'sent'; }, __sent: sent, ...extra };
}
const good = (over = {}) => ({ site: 'dental', type: 'booking', page: '/demos/dental/', elapsed_ms: 9000, website: '', utm: { utm_source: 'instagram', utm_campaign: 'spring', evil: 'x' }, fields: { name: 'Pat Sample', phone: '(555) 555-0101', email: '', message: 'Cleaning please', date: '2026-12-03', service: 'Cleaning' }, ...over });
const post = (path, body, { origin = ORIGIN, ip = '1.2.3.4', ct = 'application/json' } = {}) => new Request('https://leads.example' + path, { method: 'POST', headers: { origin, 'content-type': ct, 'cf-connecting-ip': ip }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const count = (e) => e.DB.db.prepare('SELECT COUNT(*) AS n FROM leads').get().n;

test('stores a valid lead, notifies, captures UTM and extra fields', async () => {
  const e = env();
  const r = await worker.fetch(post('/lead', good()), e, {});
  assert.equal(r.status, 201);
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  const row = e.DB.db.prepare('SELECT * FROM leads').get();
  assert.equal(row.site, 'dental'); assert.equal(row.type, 'booking'); assert.equal(row.status, 'new');
  assert.deepEqual(JSON.parse(row.utm), { utm_source: 'instagram', utm_campaign: 'spring' });
  assert.match(row.message, /Cleaning please/); assert.match(row.message, /date: 2026-12-03/);
  assert.equal(e.__sent.length, 1); assert.match(e.__sent[0].subject, /Pat Sample/);
});

test('CORS is locked to ALLOWED_ORIGINS', async () => {
  const e = env();
  const r = await worker.fetch(post('/lead', good(), { origin: 'https://evil.example' }), e, {});
  assert.equal(r.status, 403); assert.equal(count(e), 0);
  const pre = await worker.fetch(new Request('https://leads.example/lead', { method: 'OPTIONS', headers: { origin: ORIGIN } }), e, {});
  assert.equal(pre.status, 204); assert.equal(pre.headers.get('access-control-allow-origin'), ORIGIN);
  const noOrigin = await worker.fetch(new Request('https://leads.example/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(good()) }), e, {});
  assert.equal(noOrigin.status, 403);
});

test('honeypot and too-fast submits look successful but store nothing', async () => {
  const e = env();
  let r = await worker.fetch(post('/lead', good({ website: 'http://spam' })), e, {});
  assert.equal(r.status, 200); assert.equal(count(e), 0);
  r = await worker.fetch(post('/lead', good({ elapsed_ms: 400 })), e, {});
  assert.equal(r.status, 200); assert.equal(count(e), 0);
  r = await worker.fetch(post('/lead', good({ elapsed_ms: undefined })), e, {});
  assert.equal(r.status, 200); assert.equal(count(e), 0);
  assert.equal(e.__sent.length, 0);
});

test('rate limit per IP (3 per 10 minutes here)', async () => {
  const e = env();
  for (let i = 0; i < 3; i++) assert.equal((await worker.fetch(post('/lead', good()), e, {})).status, 201);
  const r = await worker.fetch(post('/lead', good()), e, {});
  assert.equal(r.status, 429);
  assert.equal((await worker.fetch(post('/lead', good(), { ip: '5.6.7.8' }), e, {})).status, 201);
  const keys = e.DB.db.prepare('SELECT key FROM rate_limits').all().map((x) => x.key).join(' ');
  assert.ok(!keys.includes('1.2.3.4'), 'raw IP must not be stored');
});

test('validation: name, contact, phone/email format, site, body size, content type', async () => {
  const e = env({ RATE_LIMIT: '50' }); // invalid attempts also count toward the rate limit
  const bad = async (b, code) => assert.equal((await worker.fetch(post('/lead', b), e, {})).status, code);
  await bad(good({ fields: { phone: '5555550101' } }), 422);
  await bad(good({ fields: { name: 'A' } }), 422);
  await bad(good({ fields: { name: 'A', phone: 'call me maybe!!' } }), 422);
  await bad(good({ fields: { name: 'A', email: 'not-an-email' } }), 422);
  await bad(good({ site: '../etc' }), 422);
  await bad('{"x":' + '1'.repeat(9000) + '}', 413);
  await bad('not json', 400);
  assert.equal((await worker.fetch(post('/lead', good(), { ct: 'text/plain' }), e, {})).status, 415);
  const e2 = env({ ALLOWED_SITES: 'law' });
  assert.equal((await worker.fetch(post('/lead', good()), e2, {})).status, 422);
  assert.equal(count(e), 0);
});

test('Turnstile is enforced only when TURNSTILE_SECRET is set', async () => {
  const calls = [];
  const e = env({ TURNSTILE_SECRET: 'x', __fetch: async (u) => { calls.push(u); return new Response(JSON.stringify({ success: false })); } });
  assert.equal((await worker.fetch(post('/lead', good({ turnstile: 'tok' })), e, {})).status, 403);
  e.__fetch = async () => new Response(JSON.stringify({ success: true }));
  assert.equal((await worker.fetch(post('/lead', good({ turnstile: 'tok' })), e, {})).status, 201);
  assert.ok(calls[0].includes('challenges.cloudflare.com/turnstile'));
});

test('leads list and CSV need the admin token; CSV escapes formulas', async () => {
  const e = env();
  await worker.fetch(post('/lead', good({ fields: { name: '=HYPERLINK("x")', phone: '555 555 0101', message: 'a "quoted" word' } })), e, {});
  assert.equal((await worker.fetch(new Request('https://leads.example/leads'), e, {})).status, 401);
  assert.equal((await worker.fetch(new Request('https://leads.example/leads', { headers: { authorization: 'Bearer wrong' } }), e, {})).status, 401);
  const weak = env({ ADMIN_TOKEN: 'short' });
  assert.equal((await worker.fetch(new Request('https://leads.example/leads', { headers: { authorization: 'Bearer short' } }), weak, {})).status, 401);
  const auth = { authorization: 'Bearer ' + TOKEN };
  const j = await (await worker.fetch(new Request('https://leads.example/leads?site=dental', { headers: auth }), e, {})).json();
  assert.equal(j.data.length, 1);
  const csvR = await worker.fetch(new Request('https://leads.example/leads?format=csv', { headers: auth }), e, {});
  assert.match(csvR.headers.get('content-type'), /text\/csv/);
  const csv = await csvR.text();
  assert.match(csv, /^id,site,name,phone,email,message,type,utm,page,created_at,status,relayed\r\n/);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.match(csv, /"a ""quoted"" word/);
  const st = await worker.fetch(new Request('https://leads.example/leads/1/status', { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: '{"status":"contacted"}' }), e, {});
  assert.equal(st.status, 200);
  assert.equal(e.DB.db.prepare('SELECT status FROM leads WHERE id=1').get().status, 'contacted');
});

test('events are counted per site/day/event without cookies', async () => {
  const e = env();
  for (let i = 0; i < 2; i++) assert.equal((await worker.fetch(post('/event', { site: 'dental', ev: 'call_bar', utm: { utm_source: 'ig' } }, { ct: 'text/plain' }), e, {})).status, 204);
  await worker.fetch(post('/event', { site: 'dental', ev: 'bad event!' }), e, {});
  const rows = e.DB.db.prepare('SELECT * FROM events').all();
  assert.equal(rows.length, 1); assert.equal(rows[0].count, 2); assert.equal(rows[0].source, 'ig');
});

test('Chatora relay is off by default and maps to NewContact when on', async () => {
  const calls = [];
  const f = async (u, init) => { calls.push({ u, init }); return new Response('{}', { status: 201 }); };
  const off = env({ __fetch: f, CHATORA_API_KEY: 'k' });
  await worker.fetch(post('/lead', good()), off, {});
  assert.equal(calls.length, 0);
  const on = env({ __fetch: f, CHATORA_RELAY: 'on', CHATORA_API_KEY: 'secret-key' });
  await worker.fetch(post('/lead', good()), on, {});
  assert.equal(calls.length, 1);
  assert.equal(calls[0].u, 'https://chatora.us.ci/api/v1/contacts');
  assert.equal(calls[0].init.headers.authorization, 'Bearer secret-key');
  const body = JSON.parse(calls[0].init.body);
  assert.ok(body.name.length <= 80 && body.handle.length <= 120 && body.channel.length <= 30 && body.tags.length <= 10);
  assert.ok(body.tags.every((t) => t.length <= 30));
  assert.ok(JSON.stringify(body.fields).length < 4000);
  assert.equal(on.DB.db.prepare('SELECT relayed FROM leads').get().relayed, 'chatora:ok');
});

test('parseLead and chatoraContact unit checks', () => {
  const p = parseLead(good({ type: 'weird' }), {});
  assert.equal(p.lead.type, 'lead');
  const c = chatoraContact({ ...p.lead, email: '' });
  assert.equal(c.handle, 'phone:5555550101');
});

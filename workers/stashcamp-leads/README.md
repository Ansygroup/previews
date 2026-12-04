Stash Camp home-page quote form + own endpoint (Cloudflare Worker + D1, free).
site/: quote-form.html (paste before the last cta-sec in index.html), quote-form.js, quote-form.css (append to style.css), index.diff, style.diff.
worker/: lead-worker.js, schema.sql, wrangler.toml.
Deploy: wrangler d1 create stashcamp-leads -> put id in wrangler.toml; wrangler d1 execute stashcamp-leads --file=schema.sql --remote;
wrangler secret put ADMIN_TOKEN; wrangler secret put IP_SALT; wrangler deploy; then set data-endpoint in the form to the worker URL /lead.
Until the endpoint is set the form falls back to mailto. Tests: node test-worker.mjs (9 cases pass, mock D1).

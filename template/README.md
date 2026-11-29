# Stash Camp site template

One JSON config per site -> a finished static page. Rules and budgets: [STANDARD.md](STANDARD.md).

```
template/
  build.py          generator (Python 3, no packages)
  defaults.json     defaults every site inherits (lead mode, Google Form URL, spam timing, analytics off)
  sites/<slug>.json one config per site (the 5 demos are examples)
  base.css, sections.css, site.js, icons.json
  hero3d/           lazy three.js hero: hero3d.src.js (6 scenes) + build-3d.mjs
  fonts/            OFL licence texts + licences.json (add the .woff2 files here by hand)
  lead-worker/      Cloudflare Worker + D1 that receives leads (not deployed)
```

## Add a client

1. Copy `sites/dental.json` to `sites/<slug>.json` and edit the copy: names, services, hours, address,
   colours, fonts, hero text, `work` cards, `three.shape` (`tooth|columns|cup|scissors|house|pages` or `null`).
2. `contact.phone/tel/whatsapp`: the **client's own** numbers only. Never the owner's or a personal number.
3. Lead: keep `lead.mode: "google_form"` (Stash Camp request form, opens in a new tab), set `lead.form_url`
   to the client's own form, or use `"endpoint"` with `lead.endpoint` = the deployed lead Worker URL
   (`/lead`) and optionally `lead.events_endpoint` (`/event`). `"demo"` only for samples.
4. Set `"demo": false` (drops `noindex` and the demo labels). Facts must come from the client.
5. Put the font `.woff2` files in `fonts/` (names in `fonts/licences.json`), then:

```
python3 template/build.py            # all sites, or: python3 template/build.py <slug>
```

Output: `demos/<slug>/` + shared `demos/_shared/site.js`, `hero3d.js`. It prints initial weights.

## Rebuild the 3D bundle (only after editing hero3d.src.js)

```
npm i esbuild three@0.170.0
node template/hero3d/build-3d.mjs template/hero3d/hero3d.js && python3 template/build.py
```

`template/hero3d/hero3d.js` is a build output (not committed); `build.py` copies it to
`demos/_shared/hero3d.js` when present and otherwise leaves the committed copy alone.

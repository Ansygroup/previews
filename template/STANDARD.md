# Stash Camp client-site standard

One template, one JSON config per site. `python3 template/build.py` writes `demos/<slug>/` and the shared
files in `demos/_shared/`. Every Stash Camp client site (demo or real) is built this way.

## 1. Hero (one job: get the visitor to act)

- One primary CTA above the fold at 360-1280 px (book / quote / free first call), plus a call button.
  WhatsApp as a small text link under the buttons. Nothing else competes with the CTA.
- H1 = the promise in plain words (max ~10 words), lede = who it is for + what happens next.
- 3 short trust notes under the buttons (facts the client gave us only: "Children welcome", "Written quote first").
- Patterns: **card over shape** (dental, salon), **dark editorial** (law, salon), **product board** (restaurant),
  **status card** (home services), **stacked pages** (Stash Camp). The visual is always inline SVG/CSS first.

## 2. Section library (order is a default, all optional except hero, contact, footer)

hero · services (3-6 cards, optional sample prices) · **work** (4 animated sample cards: abstract SVG thumbs,
tag, title, one line) · slider (FAQ / menu / care plans; buttons, dots, arrow keys, no auto-advance) ·
steps (3) · extra (`extra_html`: catering form, gift cards, service area...) · hours + address + call/WhatsApp ·
lead form (booking / quote / callback variant) · footer · demo chat (preset answers only) · phone action bar.

## 3. 3D hero (lazy, optional, `three` in the config)

Scenes in `hero3d/hero3d.src.js`: `tooth`, `columns`, `cup`, `scissors`, `house`, `pages`. Abstract objects
only: no people, no faces, no photo textures. Config: `shape`, `colors` (3-4 brand colours), `offset` [x, y],
`scale`, `css` (move the hero card so the object shows), `min_width` (skip 3D below this viewport width when a
card covers the object on phones).

Load rules (all must pass, otherwise the static SVG stays, which must look finished on its own):
hero visible (IntersectionObserver) · `prefers-reduced-motion` not set · no Save-Data / 2G ·
`deviceMemory >= 4` or `hardwareConcurrency >= 4` · WebGL available and not a software renderer
(SwiftShader / llvmpipe) · viewport >= `min_width`. Loaded with dynamic `import()` only then.
Runtime: DPR capped at 1.5, render loop pauses when the hero is off-screen or the tab is hidden, canvas is
`aria-hidden`, fades in over the static art. `?force3d=1` skips the software-renderer check (QA only).

## 4. Weight budget (per page, measured by `build.py`)

| | Budget | Demos now |
|---|---|---|
| Initial (HTML + CSS + JS + preloaded fonts), gzip | <= 90 KB | 52-80 KB |
| Initial JS | <= 15 KB raw | 9.9 KB (`site.js`, shared, cached) |
| Images above the fold | 0 raster | 0 |
| 3D extra, lazy, capable devices only | <= 140 KB gzip | 135 KB gzip (525 KB raw, one shared file) |

Fonts: max 2 families / 4 files, self-hosted woff2, `font-display: swap`, preload display + body font
(prevents layout shift). Scroll-snap is switched on after load (snapping at load stops Chrome's LCP).

## 5. Quality targets

- Lighthouse mobile: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 95+ (demos are `noindex`
  on purpose, so their SEO reads 60; real client sites drop `noindex` via `"demo": false`).
- WCAG 2.1 AA: text contrast >= 4.5:1 (3:1 large), visible focus, skip link, labelled fields, 44 px targets,
  slider keyboard support, chat dialog with Escape. Checked with axe-core (0 violations required).
- No horizontal overflow at 360 / 390 / 768 / 1280, 0 console errors, all text visible on first paint
  (reveal animations only for content that starts below the fold).
- Reduced motion: no reveal, no hover drift, no 3D, smooth scroll off.

## 6. Conversion rules

- Contact numbers come **only** from the client's config (`contact.phone/tel/whatsapp`). Never the owner's
  or anyone's personal number. Demos use (555) 555-0101..0105.
- Every lead CTA, call, WhatsApp, form submit carries `data-ev` and is counted (first-party, no cookies,
  no storage). Counts go to `lead.events_endpoint` by beacon only if it is set. UTM tags are copied into the lead.
- Lead modes (`lead.mode`): `google_form` (default: Stash Camp's request form, new tab, `rel=noopener`;
  replace `form_url` per client) · `endpoint` (on-page form POSTs to the lead Worker) · `demo` (validates and
  shows "Demo: nothing was sent").
- Spam: honeypot field + minimum time on page (`min_ms`) in the page, checked again on the server, plus a
  server rate limit. Cloudflare Turnstile optional (`lead.turnstile_sitekey`), off by default.
- Thank-you step replaces the form, takes focus, offers a call button.
- Cloudflare Web Analytics optional (`lead.cf_analytics_token`), off by default.
- No invented facts: no reviews, ratings, client counts, results or timelines. Samples are labelled.

## 7. CRM (`template/lead-worker/`)

Chatora has no safe public intake (`/api/lead` is same-origin only; `/api/v1/contacts` needs a secret key),
so leads go to a small Cloudflare Worker + D1: stored, owner e-mailed (Email Routing `send_email`),
token-protected list + CSV export, optional server-side relay into Chatora contacts (off by default).
See `lead-worker/README.md`. Not deployed.

## 8. Licences

three.js r170: MIT (`demos/_shared/three-LICENSE.txt`). Fonts: SIL OFL 1.1, licence text shipped next to the
files. Icons, hero art and work thumbnails: hand-written SVG, made for these pages. No stock photos, no people,
nothing AI-generated.

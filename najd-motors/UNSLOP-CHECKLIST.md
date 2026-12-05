# Unslop checklist — Najd Motors (AR primary, EN secondary)

Ten passes from `unslop-checklist.md` in the Ansy Design Kit (commit `f50b9731`, 5 Dec 2026),
applied by hand and recorded with the result of each. The kit's own pre-send gate is at the bottom.

---

### 1. Palette comes from the photograph, not from a UI kit
**Pass.** The page uses the kit's `cinematic` palette unchanged: near-black paper `#0b0c0e`, warm
off-white ink, one gold accent `#c9a45c`. That gold is the colour of the dusk sky in the hero
photograph and of the sand in the Tacoma frame. The accent appears on exactly three kinds of thing:
the primary button, the small numbers on the process and inspection lists, and one word inside each
headline. No gradients, no glass cards over blobs, no purple.
*Check run:* covered the photographs — the page still reads as one mood (dark, warm, quiet).

### 2. Two typefaces, one job each
**Pass.** Arabic: Amiri 700 for display, IBM Plex Sans Arabic 400/500 for text. English: Instrument
Serif for display, Geist 400/500 for text. Geist Mono appears only on the small list numerals (01–04,
26, 24 …), which is the kit's own mono slot. Measured at 1440px: h1 69.6px against body 22px — 3.16×,
above the 2.5× floor. Letter-spacing is zeroed for Arabic by the kit's token file. Body measure is
capped at 34ch on the hero lede and 62ch in prose; no paragraph is centred.
*Check run:* the only families that render are the two per page plus the mono numerals.

### 3. Space has three registers, not one
**Pass.** Measured in the browser at 1440px: section padding 122.4px, tight sections 72px, hero
64/72px; block gaps 64px; inside-component gaps 8–16px. Three registers that differ by more than 2×.

### 4. Two radii
**Pass.** `--radius-xs` (2px) on images, cards and the WhatsApp panel; `--radius-pill` on buttons and
the caption chip. The only other round shapes are the 4px marquee dots, which are circles, not
corners. Nothing at 12–16px.

### 5. Elevation is a decision, not a default
**Pass.** Zero box-shadows on the page. Structure comes from hairlines: above every car, between
process steps, between inspection rows, between FAQ items, and under the header once it is scrolled.
The one surface that lifts (the WhatsApp panel) uses a 1px border and a slightly lighter background
rather than a shadow.
*Check run:* squinted — nothing reads as a grid of floating boxes.

### 6. Copy contains specifics
**Pass.** 23 cars on the lot, 6 listed with year, mileage, transmission, colour and a price in SAR
(49,500 to 178,000). A 120-point inspection split into six named groups that add up to 120. A
warranty that states 30 days or 2,000 km on engine and gearbox and names what it excludes. Hours
with the real Gulf midday break (9:00–12:30, 4:00–10:00, Friday evening only) and the reason for it.
An address on Dammam Road in As-Sulay. Four banks named for finance, a 10% deposit, a 15-minute
trade-in valuation valid three days. Five objections answered with a policy, not a promise.
No "Welcome", no "quality", no "passionate", no "solutions", no "journey", no lorem ipsum, no emoji.
*Check run:* read aloud — every sentence is about this lot's terms, not a generic dealership's.

### 7. Photography is real, credited and consistent
**Pass.** Seven photographs, all Unsplash under the Unsplash License, each with photographer and photo
page in `CREDITS.md`, checked against Unsplash's photo API on the day of build. Every stock image is
the same 4:3; the hero is 3:2. All seven carry one shared grade (12% desaturation, +6% contrast, a
4.5% warm tint) so seven photographers' frames read as one lot. One idea per section: a car at dusk
for the hero, six different cars for stock, no handshake or key-handing clichés.
One image was altered: the Land Cruiser's number plate is blurred, as dealerships do.
*Check run:* every image has a credit line; no two images repeat an idea.

### 8. Motion is purposeful and quiet
**Pass.** Three patterns: scroll reveal (with a scale variant on the hero image), magnetic pull on
the three primary buttons, and the looping marquee. Everything else is a 180–900ms ease-out
transition. No bounce, no spring. The kit's reading-progress bar is page chrome, not a fourth pattern.
`prefers-reduced-motion: reduce` was emulated and screenshotted at both widths: every element is
visible, nothing is displaced, the marquee stops, and the page reads as a static document.
*Check run:* with reduced motion on, 11/11 reveals and 4/4 process steps render visible at load.
With motion on, after scrolling, 11/11 reveals and 4/4 steps had fired.

### 9. One call to action
**Pass.** Three `.btn` elements per page, all reading "استفسر على واتساب" / "Message us on WhatsApp",
all pointing at the same WhatsApp destination, in header, hero and closing panel. Everything else is
a text link: the six per-car enquiries (same number, pre-filled with that car's name and price), the
map link, the phone number, and the in-page anchors.

### 10. Fast and clean on a phone
**Pass.** No horizontal scroll at 390px (document width 390 = viewport 390, checked at both widths).
Tap targets ≥44px on nav, footer links, FAQ rows and text links. Hero preloaded with `width`/`height`
and an `imagesrcset`. JS is the kit's motion layer, 4.6KB uncompressed / 2KB gzipped. CLS 0.
*Check run:* loaded at 390px and scrolled the whole page; every screenshot in `docs/` is from that run.

---

## The kit's pre-send gate

Measured with Lighthouse 12.2.1 against a local server that gzips text (the same thing GitHub Pages
does), mobile emulation, cold cache, on 5 December 2026. These are measured numbers, not estimates.

| | Arabic (primary) | English |
| --- | --- | --- |
| Performance | **99** | **100** |
| Accessibility | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |
| Cumulative Layout Shift | **0** | **0** |
| First Contentful Paint | 1.4 s | 1.2 s |
| Largest Contentful Paint | 1.8 s | 1.2 s |
| Total Blocking Time | 0 ms | 0 ms |
| Transferred bytes, first load (Lighthouse) | 221 KiB | 162 KiB |
| Transferred bytes, whole page after scrolling every image in | **246 KB** | **187 KB** |

Both pages clear the gate: performance ≥ 90, CLS < 0.05, and under 300 KB with every image on the
page counted, not just the first screen.

**Caveat, stated plainly:** these numbers come from a local server over loopback, not from the live
GitHub Pages URL, because the site is not deployed yet. Lighthouse's throttling (150 ms RTT, 1.6 Mbps)
is applied by Lighthouse itself, so the timings are representative, but the first real-hosted run
should be repeated after deployment and the table above updated if it moves.

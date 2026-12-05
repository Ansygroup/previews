# Najd Motors — showcase site

A complete, static, two-language site for a small used-car dealership in Riyadh. Built as a
portfolio piece on the [Ansy Design Kit](https://github.com/ansygroup/ansy-design-kit) (commit
`f50b9731`, 5 Dec 2026). Not a paying client: the business, its staff, its cars and its prices are
written for the demonstration.

```
index.html              Arabic, RTL — the primary experience
en/index.html           English, LTR — written in English, not translated from the Arabic
assets/css/tokens.css   from the kit, unchanged
assets/css/base.css     from the kit, unchanged
assets/css/site.css     this site's composition layer (the only CSS written for this build)
assets/js/motion.js     from the kit, unchanged
assets/img/             seven WebP photographs, graded to one look
assets/fonts/           subsetted woff2, self-hosted (no Google Fonts request at runtime)
CREDITS.md              every photograph: photographer, photo page, licence, processing
UNSLOP-CHECKLIST.md     the kit's ten passes, each with the result and the check that was run
docs/                   screenshots at 390px and 1440px, both languages
```

## Running it

No build step. Serve the folder over HTTP:

```
python3 -m http.server 8000
# then open http://localhost:8000/
```

Opening `index.html` directly from disk also works, except that browsers may refuse the local
`.woff2` files under `file://` and fall back to system fonts.

For GitHub Pages: push the folder, point Pages at the branch root. `index.html` is the Arabic page;
`en/index.html` is the English one; the language pill in the header links between them.

## What is real and what is a placeholder

**Written as content, for the demonstration:** the dealership name, the 23-car stock figure, the six
listings and their prices, the inspection split, the warranty terms, the banks, the opening hours and
the address on Dammam Road.

**Must be replaced before this goes anywhere real:**

1. **The WhatsApp number.** `+966 50 000 0000` is a deliberate placeholder, not a live line. It
   appears in six places per page: the header button, the hero button, six per-car links, the closing
   panel button, the "or call" line, and the footer. Search for `966500000000` and replace the number
   in the `wa.me` links as well as the displayed text, then re-encode the pre-filled messages if the
   wording changes. The message text is URL-encoded Arabic/English in each `?text=` parameter.
2. **The address and the map link.** The map link currently searches OpenStreetMap for the As-Sulay
   car market area, which is a real place but not a specific plot.
3. **The photographs.** They are licensed for commercial use, but they are not this lot's cars. A
   real dealership shoots its own, keeps the 4:3 crop and the shared grade, and replaces the rows in
   `CREDITS.md`.

## Decisions worth knowing

- **Palette:** `data-theme="cinematic"` — the kit's dark palette, chosen because the photography is
  dusk and desert. Nothing in `tokens.css` was changed; the gold accent is the kit's.
- **Fonts:** Amiri 700 and IBM Plex Sans Arabic 400/500 for Arabic, Instrument Serif and Geist
  400/500 for English, Geist Mono for the list numerals. Each face was subsetted through Google
  Fonts' `text=` API to only the characters that page uses, then self-hosted. That is why the Arabic
  page loads 87 KB of type instead of ~200 KB.
- **Images:** seven photographs, cropped to fixed ratios, graded once and encoded at the size they
  are displayed at. Whole-page transfer is 246 KB for the Arabic page with every image loaded.
- **No `hreflang` tags.** They need absolute URLs, and the final host is not known yet. Add
  `<link rel="alternate" hreflang="ar" href="https://…/">` and the `en` pair once the domain exists;
  the visible language pill works without them.

## Verification

`UNSLOP-CHECKLIST.md` records all ten passes and the measured Lighthouse results: performance 99
(Arabic) / 100 (English), CLS 0 on both, 246 KB and 187 KB fully loaded. Screenshots at both widths
are in `docs/`.

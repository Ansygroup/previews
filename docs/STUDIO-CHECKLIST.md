# Studio checklist for Stash Camp client sites

Use this for every site built from `template/` (and any other website or UI we ship). A site is **done** only when every item below is checked **with evidence**: a number, a screenshot, a tool report or a file/line reference. "Looks fine" is not evidence.

> Adapted from the owner-supplied Instinct Web Design Engineering Studio pack v1.0.0 (no licence stated; paraphrased, no code copied)

## How to use (short flow)

1. **Intake**: ask only what you cannot find yourself: business facts (name, services, hours, area, contact), the one action visitors should take, and any brand colours or logo. Fictional "Sample ..." data for demos.
2. **Research**: look at what the business already has and what similar businesses show; note the real facts you may use.
3. **Direction**: one sentence on the feeling and one main promise for the hero.
4. **UX**: section order, the single primary CTA, form fields, mobile layout first.
5. **Visual system**: type scale, spacing grid, colour tokens with checked contrast, icon style.
6. **Build**: generate from the template config; keep the weight budget in `template/STANDARD.md`.
7. **QA**: walk this checklist at 360/390/768/1280 px, record the results (numbers, screenshots) in the PR, fix gaps, re-check.

## 1. Acceptance checklist

### Design
- [ ] One clear promise in the hero and one primary CTA visible above the fold at 390 px and 1280 px.
- [ ] Consistent type scale and spacing grid; no orphaned one-word lines in headings at 390 px.
- [ ] No horizontal scroll at 360, 390, 768, 1280 px.
- [ ] No people in images and nothing that looks AI-generated; real screenshots, licensed people-free photos, or typography/geometry only.
- [ ] Only real facts from the client (or clearly fictional sample data): no invented reviews, stats, awards or years.

### Functionality
- [ ] Every link and button works; no `href="#"` left in client builds unless it is an in-page anchor.
- [ ] Phone, WhatsApp and email links use the client's own details from config.
- [ ] Forms: labelled fields, validation messages in text, spam protection (honeypot + time check + server rate limit), a clear thank-you step.
- [ ] 0 console errors and 0 failed requests on load.

### Motion
- [ ] Every animation has a purpose (guide attention, show a state change, give feedback). Decorative-only motion is cut.
- [ ] Animate `transform` and `opacity` only; never width, height, top/left, margin or box-shadow on a loop.
- [ ] Micro-interactions (hover, press, toggle) 120–220 ms; entrances 180–360 ms; nothing over 600 ms except the optional 3D hero loop.
- [ ] `prefers-reduced-motion: reduce` turns off reveals, parallax, auto movement and smooth scroll; content is shown immediately.
- [ ] No scroll hijacking: no custom scroll speed, no snapping that traps the page, no scroll-jacked sections.
- [ ] Nothing essential hidden behind an animation: headline, CTA and contact details are visible on first paint even if JavaScript fails.

### Accessibility (WCAG 2.2 AA)
- [ ] Text contrast at least 4.5:1 (3:1 for large text and for focus indicators/UI component borders).
- [ ] Everything works with the keyboard alone, in a logical order, with no traps (menus, sliders, chat panel, dialogs).
- [ ] Visible focus on every interactive element, not hidden under sticky bars (WCAG 2.2 "focus not obscured").
- [ ] Every form field has a visible label; errors are described in text.
- [ ] Meaningful images have alt text; decorative images/SVGs have empty alt or `aria-hidden="true"`.
- [ ] No information carried by colour alone (states also use text or icons).
- [ ] Touch targets at least 24×24 CSS px (WCAG 2.2 target size).
- [ ] One `h1`, headings in order, landmarks (`header`, `main`, `footer`, `nav`), `lang` set.
- [ ] Automated check (axe, WCAG 2.0/2.1/2.2 A+AA rules): 0 violations; plus a manual keyboard pass.

### Performance
- [ ] **LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1** (the "good" thresholds for Core Web Vitals).
- [ ] **Lab vs field**: Lighthouse/DevTools numbers are *lab* data from one simulated device and network; they help find problems but are not what real visitors get. *Field* data (Chrome UX Report / Search Console Core Web Vitals, or our own real-user timing) comes from real visits and is what counts. INP can only be measured in the field; in the lab use Total Blocking Time as a stand-in. Report which kind each number is.
- [ ] The LCP element (usually the hero heading or hero image) is never lazy-loaded; a hero image gets `fetchpriority="high"` and is in the initial HTML.
- [ ] Every `<img>` has `width` and `height` (or a CSS `aspect-ratio`) so the layout does not jump.
- [ ] Below-the-fold images use `loading="lazy"`; images are sized for their slot and served as WebP/AVIF where possible.
- [ ] Fonts: preload the 1–2 files used above the fold, `font-display: swap`, subset where possible.
- [ ] Heavy extras (3D, maps, video, chat) load only on demand, never in the initial load.
- [ ] Weight budget from `template/STANDARD.md` met; report initial load (gzip) per page.

### SEO
- [ ] Unique `<title>` and meta description per page that describe the real business.
- [ ] `<link rel="canonical">` with the final absolute URL (client builds; demos are `noindex` on purpose).
- [ ] Open Graph: `og:title`, `og:description`, `og:url`, `og:image` (and a Twitter card).
- [ ] Structured data (e.g. `LocalBusiness`) only with facts that are visible on the page; nothing extra.
- [ ] Sitemap and robots allow indexing for real client sites; demo sites stay `noindex`.

### Security
- [ ] No secrets in client code (API keys, tokens, passwords); anything secret lives in a Worker/env binding.
- [ ] External links opened in a new tab use `rel="noopener"`.
- [ ] Forms post only to our own endpoint (or the client's), with CORS locked to the site's domain.
- [ ] Before adopting any outside code, font or image, check and record its licence (`LICENSES.md`); no licence = do not copy code.
- [ ] No third-party trackers or cookies unless the client asks and the page says so.

## 2. Evidence to attach in the PR

| Area | Evidence |
|---|---|
| Design | 390 and 1280 px screenshots; overflow check at 360/390/768/1280 |
| Functionality | console errors / failed requests count; form test result |
| Motion | list of animated properties and durations; reduced-motion screenshot |
| Accessibility | axe report (violations = 0); keyboard pass notes |
| Performance | Lighthouse mobile: LCP, TBT, CLS (lab); field data if the site is live |
| SEO | title/description/canonical/OG/schema values per page |
| Security | grep for secret patterns; licence list |

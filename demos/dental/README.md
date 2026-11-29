# Sample Dental Studio (Stash Camp demo)

Fictional sample business. All names, prices, hours, phone (555) 555-0100 and address (200 Oak Avenue, Anytown, USA) are samples. No reviews, ratings, years, statistics, clients or awards.

- Files: index.html, style.css, script.js, fonts/ (self-hosted, SIL OFL 1.1, see LICENSES.md). No images, no trackers, no frameworks.
- Fonts: Fraunces 500 + Figtree 400/600, font-display: swap, Latin subset.
- Weight: 75.3 KB total uncompressed (46.1 KB with gzip on text). HTML 18.1 KB, CSS 17.8 KB, JS 4.1 KB, fonts 35.2 KB.
- Contrast (WCAG AA): white on #0f766e 5.47; #4a5f5c on #eaf5f2 6.11; #b5d8d2 on #0b3b37 8.09; #7fd8c9 on #0b3b37 7.41. Automated check of every visible text colour pair: 0 failures.
- Checked at 360, 390, 768, 1280 px: no horizontal scroll, 0 console errors, one h1, text visible on first paint, reduced motion turns off reveal animation, transitions and smooth scrolling. Slider: buttons, dots and arrow keys, no auto-advance.
- Demo form and demo chat send nothing (preset answers only, labelled demo).
- Lighthouse 12 (local, mobile, 29 Nov 2026): Accessibility 100, Best Practices 100, SEO 60 only because of the intentional `noindex` on demos. Performance score could not be produced (trace error with the local headless browser); pages are static, ~75-102 KB total, no images.
- Fonts missing? Pages fall back to system fonts (Georgia/Palatino serif, system-ui/Segoe UI/Roboto/Arial sans) with no layout overflow at 360-1280 px.
- Footer: "Sample design by Stash Camp".

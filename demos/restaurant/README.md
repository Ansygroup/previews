# Sample Kitchen & Coffee (Stash Camp demo)

Fictional sample business. All names, prices, hours, phone (555) 555-0100 and address (200 Oak Avenue, Anytown, USA) are samples. No reviews, ratings, years, statistics, clients or awards.

- Files: index.html, style.css, script.js, fonts/ (self-hosted, SIL OFL 1.1, see LICENSES.md). No images, no trackers, no frameworks.
- Fonts: DM Serif Display 400 + DM Sans 400/600, font-display: swap, Latin subset.
- Weight: 88.3 KB total uncompressed (58.0 KB with gzip on text). HTML 18.7 KB, CSS 18.0 KB, JS 4.1 KB, fonts 47.3 KB.
- Contrast (WCAG AA): white on #b45309 5.02; #a14a08 on #fbf6ee 5.58; #f5a65b on #2b1a0c 8.35; #6a5341 on #f5ead9 6.03. Automated check of every visible text colour pair: 0 failures.
- Checked at 360, 390, 768, 1280 px: no horizontal scroll, 0 console errors, one h1, text visible on first paint, reduced motion turns off reveal animation, transitions and smooth scrolling. Slider: buttons, dots and arrow keys, no auto-advance.
- Demo form and demo chat send nothing (preset answers only, labelled demo).
- Lighthouse 12 (local, mobile, 29 Nov 2026): Accessibility 100, Best Practices 100, SEO 60 only because of the intentional `noindex` on demos. Performance score could not be produced (trace error with the local headless browser); pages are static, ~75-102 KB total, no images.
- Fonts missing? Pages fall back to system fonts (Georgia/Palatino serif, system-ui/Segoe UI/Roboto/Arial sans) with no layout overflow at 360-1280 px.
- Footer: "Sample design by Stash Camp".

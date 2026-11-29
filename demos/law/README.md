# Sample Law Group (Stash Camp demo)

Fictional sample business. All names, prices, hours, phone (555) 555-0100 and address (200 Oak Avenue, Anytown, USA) are samples. No reviews, ratings, years, statistics, clients or awards.

- Files: index.html, style.css, script.js, fonts/ (self-hosted, SIL OFL 1.1, see LICENSES.md). No images, no trackers, no frameworks.
- Fonts: Cormorant Garamond 500/600 + Source Sans 3 400/600, font-display: swap, Latin subset.
- Weight: 101.7 KB total uncompressed (73.2 KB with gzip on text). HTML 16.6 KB, CSS 18.4 KB, JS 4.1 KB, fonts 62.6 KB.
- Contrast (WCAG AA): #14273f on gold #d9bf8c 8.47; #bcc6d4 on #14273f 8.74; #7a5c2c on #f7f5f0 5.68; #4b5566 on #efebe2 6.33. Automated check of every visible text colour pair: 0 failures.
- Checked at 360, 390, 768, 1280 px: no horizontal scroll, 0 console errors, one h1, text visible on first paint, reduced motion turns off reveal animation, transitions and smooth scrolling. Slider: buttons, dots and arrow keys, no auto-advance.
- Demo form and demo chat send nothing (preset answers only, labelled demo).
- Lighthouse 12 (local, mobile, 29 Nov 2026): Accessibility 100, Best Practices 100, SEO 60 only because of the intentional `noindex` on demos. Performance score could not be produced (trace error with the local headless browser); pages are static, ~75-102 KB total, no images.
- Fonts missing? Pages fall back to system fonts (Georgia/Palatino serif, system-ui/Segoe UI/Roboto/Arial sans) with no layout overflow at 360-1280 px.
- Footer: "Sample design by Stash Camp".

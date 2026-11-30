# Stash Camp demo sites v2

Five single-page demo sites for **fictional sample businesses**, generated from one template
(`../template/`, see `../template/STANDARD.md`). Every name, price, hour, phone number
((555) 555-0101 to 0105) and address is a sample. No real businesses, no photos of people, no
AI-generated images, no reviews, ratings or statistics.

| Folder | Sample business | 3D scene |
|---|---|---|
| `dental/` | Sample Dental Studio | tooth (768 px and up) |
| `law/` | Sample Law Group | columns |
| `restaurant/` | Sample Kitchen & Coffee | cup (768 px and up) |
| `salon/` | Sample Hair Atelier | scissors |
| `home-services/` | Sample Home Services | house |

Shared: `_shared/site.js` (~10 KB, forms, tracking, sliders, chat, lazy 3D loader) and
`_shared/hero3d.js` (three.js r170, MIT, loaded only on capable devices once the hero is visible).
Demo forms say "Demo: nothing was sent"; the demo chat sends nothing.

Do not edit these files by hand: change `../template/sites/<slug>.json` and run
`python3 template/build.py`. Fonts are self-hosted (SIL OFL 1.1); the `.woff2` files must be added by hand
(see the PR), pages fall back to system fonts until then. The old `script.js` files from v1 are no longer
used and can be deleted.

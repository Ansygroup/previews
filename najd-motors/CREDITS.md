# Photography credits

Every photograph on this site is from [Unsplash](https://unsplash.com) and used under the
[Unsplash License](https://unsplash.com/license): free to use for commercial and non-commercial
work, no permission needed, attribution appreciated and given below.

Each entry was checked against Unsplash's own photo API (`/napi/photos/<id>`) on 5 December 2026,
which returns the photographer's published name and the canonical photo page. The photo pages
linked below are the source of each image.

## Photographs used

| Slot | File | Photographer | Photo page | Unsplash ID |
| --- | --- | --- | --- | --- |
| Hero, Land Cruiser at dusk | `assets/img/hero-800.webp`, `hero-1200.webp` | Rromy Kalluvely | https://unsplash.com/photos/a-white-suv-parked-in-a-parking-lot-kzWKFW3feaI | `kzWKFW3feaI` |
| Stock, Camry | `assets/img/camry.webp` | Thein Than Zaw | https://unsplash.com/photos/white-sedan-on-wet-road-beside-green-grass-kb9dTYzZuiQ | `kb9dTYzZuiQ` |
| Stock, Elantra | `assets/img/elantra.webp` | Kevin Bonilla | https://unsplash.com/photos/silver-sedan-parked-on-road-during-daytime-YPfnvLc3bbQ | `YPfnvLc3bbQ` |
| Stock, Creta | `assets/img/creta.webp` | Zoshua Colah | https://unsplash.com/photos/a-red-suv-is-parked-on-a-street-E0F7YiXn3ZQ | `E0F7YiXn3ZQ` |
| Stock, RAV4 | `assets/img/rav4.webp` | Krish Parmar | https://unsplash.com/photos/black-and-silver-nissan-suv-PmSwFm4Lw1c | `PmSwFm4Lw1c` |
| Stock, Tacoma | `assets/img/tacoma.webp` | Dusty Barnes | https://unsplash.com/photos/tan-toyota-tacoma-pickup-truck-o7fqZ18YFXc | `o7fqZ18YFXc` |
| Stock, Land Cruiser | `assets/img/landcruiser.webp` | Tim Vegas | https://unsplash.com/photos/a-black-toyota-land-cruiser-parked-in-front-of-a-building-r3cA8C6a-UA | `r3cA8C6a-UA` |

Photographer profiles: Rromy Kalluvely https://unsplash.com/@pixelsandgrid · Thein Than Zaw
https://unsplash.com/@theinthanzaw6102 · Kevin Bonilla, Zoshua Colah, Krish Parmar, Dusty Barnes and
Tim Vegas are linked from their photo pages above.

## What was done to the files

The originals were downloaded from `images.unsplash.com` at 1400 px wide, then:

- cropped to a fixed ratio (hero 3:2, stock cards 4:3) so every image in a section holds the same shape;
- resized to the width they are displayed at (1200 / 800 for the hero, 480 for the cards);
- graded with one shared adjustment — 12% desaturation, +6% contrast, a 4.5% warm tint — so seven
  photographs taken by seven people in different light read as one lot's photography;
- encoded as WebP (quality 58–68). Every image was inspected at its delivered size after encoding.
- On `landcruiser.webp` the number plate was blurred. Dealerships do this routinely; it also removes
  a European plate from a Riyadh listing.

No image was generated, upscaled or retouched beyond the steps above. No stock-photo clichés
(handshakes, high-fives, keys held up to camera) are used.

## A note on the subjects

The photographs show the models named on the page — a Camry, an Elantra, a Creta, a RAV4, a Tacoma
and a Land Cruiser — but they are not the actual cars in a real lot. This is a showcase: the stock
list, prices, staff and address are written for the demonstration. A real dealership would shoot its
own cars and keep this file's structure, replacing the rows.

Unsplash's auto-generated alt text is unreliable on two of these (it calls the hero "a white SUV in a
parking lot" and the RAV4 "a black and silver Nissan"). The `alt` attributes in the HTML describe
what is actually in each frame.

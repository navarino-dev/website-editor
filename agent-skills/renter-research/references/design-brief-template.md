# Design brief: <Property>

Every field below sets one field in the site's `src/lib/data.ts`. Give a value
and a one-line reason that points at the research.

| Field (`data.ts`) | Allowed values | Value | Why (cite the research) |
|---|---|---|---|
| `theme` | `village`, `coastal`, `modern` | | |
| `fontPair` | `editorial`, `classic`, `clean` | | |
| `palette.primary` / `palette.accent` | the property's own colors (from the site brief), `#rrggbb` | | |
| `hero.layout` | `split`, `full`, `mosaic` | | |
| `hero.headline` | at most 90 characters; describes the place, not the renter | | |
| `hero.subhead` | at most 200 characters | | |
| `sections` (homepage order) | `intro`, `availability`, `amenities`, `gallery`, `neighborhood`, `visit` in any order, no repeats | | |
| `amenities.community` order | most-wanted first | | |
| `amenities.apartment` order | most-wanted first | | |
| Hero and gallery photo order | which shots lead (by shot name from the brief) | | |
| `primaryCta` | `tour`, `apply`, `call` | | |
| Prices on the site | fill `floorPlans[].priceFrom`, or leave `null` with `priceNote: "Call for pricing"` | | |
| `neighborhood.places` | name, category, distance, from §3 | | |
| `seo.title` | at most 60 characters | | |
| `seo.description` | at most 160 characters | | |
| Tone of the copy | 2–3 words + one example sentence | | |
| Accessibility notes | for example larger body text, simpler layout | | |
| Spanish version | recommend / not needed (v1 doesn't build it) | | |

**First mobile screen must answer:** the top 3 renter priorities from your
ranked list. QA checks this.

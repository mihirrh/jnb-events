# Design system

The design system is defined in `src/styles/global.css` (`@theme` and component layers) and consumed by Astro components. It is part of the established premium brand: extend it, do not replace it with a generic template.

## Brand colours

| Token | Value | Use |
| --- | --- | --- |
| `cream` | `#faf7f2` | Page base |
| `cream-deep` | `#f1ebe0` | Soft section background |
| `ink` | `#1f1b16` | Primary text and ink buttons |
| `ink-soft` | `#3a342c` | Secondary text |
| `night` | `#14110e` | Dark section background |
| `moss` | `#1d241e` | Alternative botanical dark |
| `muted` | `#5f574c` | Muted copy (contrast-checked on cream) |
| `gold` | `#b8954a` | Accent fills, rules and large display only |
| `gold-deep` | `#7f6428` | Small gold text on light backgrounds |
| `gold-light` | `#d6b36a` | Gold on dark backgrounds |
| `logo-gold` | `#9d6c0c` | Wordmark gold from the supplied logo |
| `blush` | `#ead7d0` | Soft accent |
| `sage` | `#8a9a7b` | Natural accent |
| `line` | `#ddd3c2` | Hairline borders |

**Gold is an accent, never a button fill.** Primary buttons are ink; secondary buttons are cream/outline. Gold is used for hairlines, numerals, small details and the wordmark.

## Typography

- **Display:** Bodoni Moda Variable — a high-contrast Didone used for editorial headings. Italic emphasis is applied to emphasised words.
- **Body/UI:** Instrument Sans Variable.
- Both are self-hosted via Fontsource, Latin subset, preloaded in `BaseLayout.astro`. No third-party font requests.
- Fluid type and spacing via `clamp()`; do not introduce fixed desktop sizes that break on phones.

> Note: `README.md` still says "Cormorant + Inter" in one place. The code and `package.json` use Bodoni Moda + Instrument Sans. This has been corrected in the README; trust the code and this file.

## Layout

- Maximum content width of about `88rem`.
- Asymmetric editorial grids, arch-cropped images echoing the logo, overlapping photo plates and fine gold rules.
- Light and dark sections alternate intentionally.
- Breakpoints: `640 / 768 / 1024 / 1280` px, with an extra `xs` large-phone token. Desktop navigation appears from `1024px`.
- Page-length budgets are enforced by `scripts/check-layout.mjs` (homepage ~8.5 viewport heights, inner pages ~6, project pages ~7; phones get more). Shorten pages by composition, not by hiding content.

## Motion

- Gentle opacity and transform reveals only.
- **Photographs never hide.** Do not use `clip-path` or other techniques that leave an image with no area; the reveal observer will not fire and the photo stays blank.
- All motion is disabled under `prefers-reduced-motion: reduce`.
- No animation library is used. Keep it native and small.

## Brand motif

`src/components/Motif.astro` draws the logo's ogee mandap arch and lotus as a hairline, with `line`, `floral` and `botanical` variants. It is a quiet echo of the logo and is used sparingly — currently on the 404 page. Do not place it over photographs or use it as a decorative filler on every section.

The homepage also has `PetalCanvas.astro` (falling petals in the hero) and `MandapExplorer.astro` (an accessible tabbed mandap showcase). Both must respect reduced motion and remain keyboard-accessible.

## Accessibility

- Semantic landmarks, one `<h1>` per page, logical heading order.
- Skip link and visible focus states.
- Descriptive alt text for every image; width/height and responsive `srcset`/`sizes`.
- Reduced-motion support; no essential content hidden behind animation or JavaScript.
- Touch targets checked at phone and tablet sizes.
- Colour contrast: small gold text uses `gold-deep` on light and `gold-light` on dark.

`scripts/audit-dist.mjs` and `scripts/check-layout.mjs` enforce much of this. Extend those checks rather than bypassing them.

## Photography and content

- Real photography is being supplied progressively; placeholders are public and must be replaced, not disguised.
- Keep photographs visible and legible; avoid heavy overlays that obscure the work.
- Never invent reviews, awards, credentials or venue claims to fill a layout.

## Related

- [project-context.md](project-context.md)
- [business-rules.md](business-rules.md)
- [architecture.md](architecture.md)

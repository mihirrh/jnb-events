---
name: jnb-brand-design
description: "Use when designing or improving JNB Events visuals, components, page layouts, hero sections, navigation, motion or responsive interfaces. Enforces the premium editorial design system: cream and ink, antique-gold accents, Bodoni Moda and Instrument Sans, restrained motion and accessibility."
---

# JNB brand and design

JNB Events should feel premium, bespoke and editorial: warm cream paper, near-black ink, antique-gold detail, elegant serif display type and calm, refined layouts. It must never look like a generic template or a discount directory.

## When to use this skill

Activate for visual design, component styling, page composition, hero sections, navigation, image presentation, animation, responsive behaviour or a critique of whether a change feels on-brand.

Combine with `astro-development` to implement, `performance-accessibility` for loading and a11y, and `code-review-release` before committing.

## Read first

- [design-system.md](../../../docs/project-intelligence/design-system.md) — tokens, type, layout, motion, accessibility.
- [project-context.md](../../../docs/project-intelligence/project-context.md) — brand positioning.
- [business-rules.md](../../../docs/project-intelligence/business-rules.md) — truthfulness and design guardrails.
- [architecture.md](../../../docs/project-intelligence/architecture.md) — components and layout structure.

Inspect `src/styles/global.css` (`@theme` and component layers) and the relevant components before styling. The design system is implemented there, not in a separate style guide.

## Visual direction

- **Backgrounds:** warm off-white and cream (`cream`, `cream-deep`), with occasional deep botanical dark (`night`, `moss`) sections.
- **Accents:** antique gold and bronze (`gold`, `gold-deep`, `gold-light`, `logo-gold`), soft blush (`blush`) and muted sage (`sage`).
- **Text:** near-black ink (`ink`, `ink-soft`) and muted copy (`muted`).
- **Rules and borders:** fine `line` hairlines.
- **Display type:** Bodoni Moda Variable, a high-contrast Didone for editorial headings.
- **Body type:** Instrument Sans Variable for clean supporting text.
- **Layout:** asymmetric editorial grids, arch-cropped images echoing the logo, overlapping photo plates and fine gold rules.
- **Details:** natural floral motifs and the ogee/lotus brand motif used sparingly.

## Non-negotiable rules

- **Gold is an accent, never a button fill.** Primary buttons are ink; secondary buttons are cream or outline. Gold is for hairlines, numerals, small details and the wordmark.
- **Photographs stay visible.** Never use `clip-path` or hidden-image reveals that leave an image with no area. The existing reveal observer will not fire and the photo stays blank.
- **Respect reduced motion.** All animation must be disabled or reduced under `prefers-reduced-motion: reduce`.
- **Preserve accessibility.** Semantic landmarks, one `<h1>`, logical heading order, visible focus, descriptive alt text and adequate contrast.
- **Do not replace the brand identity** or introduce a new palette, font or visual language without explicit owner approval.
- **Do not invent content** to fill a layout: no fake reviews, awards, venues or event photos presented as real work.

## Implementation standards

- Use the Tailwind tokens and CSS custom properties already defined in `global.css`. Do not hardcode near-duplicate hex values.
- Use fluid type and spacing with `clamp()`; do not introduce fixed desktop sizes that break on phones.
- Build mobile-first; test at 390, 768, 1024 and 1440px. The desktop navigation appears from `1024px`.
- Keep the content width near the existing maximum (about `88rem`) and the established breakpoints (`xs` 26rem, `sm` 640, `md` 768, `lg` 1024, `xl` 1280).
- Prefer composition over decoration. Remove clutter rather than adding effects.
- Keep animations native, subtle and short: gentle opacity/transform reveals, no animation library.
- Use `src/components/Img.astro` for images and pass meaningful `sizes`.
- Keep touch targets at least 44px and ensure the mobile header and footer remain usable.
- Reuse `Motif.astro`, `PageHero.astro`, `ProjectCard.astro`, `ServiceCard.astro` and the existing section patterns rather than duplicating them.

## Avoid

- Generic SaaS or template aesthetics.
- Excessive gradients, glassmorphism, neon glows or heavy shadows.
- Constant or flashy animation; parallax that harms readability.
- Oversized decorative type that overwhelms content or breaks mobile layouts.
- Inconsistent typography, spacing or button styles.
- Heavy overlays that obscure the photography.
- Decorative elements that reduce contrast or usability.

## Review checklist

- [ ] Colours come from the design tokens.
- [ ] Typography uses the established serif/sans pairing.
- [ ] Gold is an accent, not a button fill.
- [ ] Photographs are visible and not obscured.
- [ ] Layout works at 390, 768, 1024 and 1440px.
- [ ] Keyboard focus is visible and logical.
- [ ] Motion respects `prefers-reduced-motion`.
- [ ] Contrast is adequate for small text.
- [ ] The result feels premium, calm and editorial.

## Validate

```bash
npm run build
npm run check:layout      # overflow, tap targets, hidden images, console errors
npm run check:fallbacks   # JS-off and reduced-motion rendering
npm run audit
npm run verify
```

## References

- [Design system](../../../docs/project-intelligence/design-system.md)
- [Project context](../../../docs/project-intelligence/project-context.md)
- [Business rules](../../../docs/project-intelligence/business-rules.md)
- [Architecture](../../../docs/project-intelligence/architecture.md)
- [Skill index](../README.md)

---
name: performance-accessibility
description: Use when auditing or improving JNB Events page speed, Core Web Vitals, mobile performance, loading behaviour or accessibility. Covers LCP, INP, CLS, images, fonts, CSS/JS payloads, semantic HTML, keyboard use, contrast, focus, forms and reduced motion.
---

# Performance and accessibility

The site is static and already lean. Improve what is measurable; do not add tooling, dependencies or speculative optimisation.

## When to use this skill

Activate for Core Web Vitals, page speed, mobile loading, image or font performance, JavaScript/CSS payloads, third-party scripts, accessibility audits, keyboard navigation, focus, contrast, forms, alt text, ARIA or reduced-motion work.

Combine with `astro-development` to implement, `jnb-brand-design` for visual decisions, and `code-review-release` before committing.

## Read first

- [design-system.md](../../../docs/project-intelligence/design-system.md) — accessibility and motion rules.
- [architecture.md](../../../docs/project-intelligence/architecture.md) — rendering, images and client JavaScript.
- [tech-stack.md](../../../docs/project-intelligence/tech-stack.md) — tooling and commands.
- [seo/seo-strategy.md](../../../docs/project-intelligence/seo/seo-strategy.md) — quality gates.
- [project-context.md](../../../docs/project-intelligence/project-context.md) — the no-analytics, no-database constraint.

Inspect `src/layouts/BaseLayout.astro`, `src/components/Img.astro`, `src/styles/global.css` and the built output before optimising.

## Measure before changing

1. Build the current site with `npm run build`.
2. Run the existing browser checks (below) and record the actual result.
3. Identify the specific route, element and metric that is weak.
4. Make one change, rebuild and measure again.
5. Report the before/after honestly. If you did not measure Lighthouse or field data, say so.

Do not invent Lighthouse scores, field data or performance improvements.

## Performance checklist

### Core Web Vitals

- **LCP:** the hero image should be the single `priority` image; preload only what is above the fold.
- **INP:** keep client JavaScript small and defer non-critical work. Avoid heavy event handlers.
- **CLS:** reserve width/height or aspect ratio for every image and embed; avoid layout shifts from fonts or late content.

### Images

- Use `src/components/Img.astro`; it emits AVIF/WebP with a JPEG fallback, responsive widths and `sizes`.
- Pass `priority` only for the above-the-fold LCP image; everything else is lazy-loaded.
- Provide accurate `sizes` so phones do not download desktop-width files.
- Keep source images reasonably sized; Sharp optimises at build time.
- Do not add large decorative images without a layout or performance reason.

### Fonts

- Bodoni Moda and Instrument Sans are self-hosted, Latin subset and preloaded in `BaseLayout.astro`.
- Do not add third-party font requests or extra weights/subsets without a clear need.
- Keep `font-display: swap` and the existing preloads.

### CSS and JavaScript

- Prefer static HTML and CSS. Add client JavaScript only for genuine interaction (navigation, gallery filter, mandap explorer, petals, quote builder).
- Do not add an SPA framework, animation library, icon pack or utility dependency.
- Check that the JS payload does not grow unexpectedly; `audit-dist` warns about large pages.
- Avoid third-party scripts; the project deliberately has no analytics or trackers.

### Static rendering

- Keep pages statically generated; no SSR or personalisation that forces a server round trip.
- Keep the homepage within the layout budget checked by `scripts/check-layout.mjs`.

## Accessibility checklist

- Semantic landmarks: `<header>`, `<nav>`, `<main>`, `<footer>`.
- Exactly one `<h1>` and a logical heading order.
- Keyboard navigation works for menus, tabs, galleries and the quote builder.
- Visible focus states on every interactive element.
- Colour contrast is adequate; small gold text uses `gold-deep` on light and `gold-light` on dark.
- Images have descriptive alt text; decorative images use empty alt.
- Forms have labels, clear errors and a visible success/failure state.
- ARIA only where native semantics are insufficient.
- `prefers-reduced-motion: reduce` disables non-essential animation.
- Touch targets are at least 44px.
- Content remains available with JavaScript disabled.

## Commands

```bash
npm run build
npm run audit
npm run check:layout      # overflow, tap targets, hidden images, console errors
npm run check:fallbacks   # JS-off and reduced-motion rendering
npm run verify
```

`check:layout` and `check:fallbacks` need Playwright Chromium (`npx playwright install chromium`). If it is unavailable, explain that and run the static checks instead.

## Prioritisation

1. Accessibility blockers and broken interactions.
2. LCP/CLS regressions caused by images, fonts or layout.
3. Large JavaScript or CSS payloads.
4. Unnecessary dependencies.
5. Micro-optimisations without measured impact.

## Gotchas

- Photographs must never be hidden by reveal animations; the fallback check catches this.
- The reveal script only runs when JavaScript is present; content must be visible without it.
- `dist/` is gitignored and may be stale; rebuild before measuring.
- The homepage is intentionally rich; do not solve performance by hiding content from users.

## References

- [Design system](../../../docs/project-intelligence/design-system.md)
- [Architecture](../../../docs/project-intelligence/architecture.md)
- [Technology stack](../../../docs/project-intelligence/tech-stack.md)
- [SEO strategy](../../../docs/project-intelligence/seo/seo-strategy.md)
- [Skill index](../README.md)

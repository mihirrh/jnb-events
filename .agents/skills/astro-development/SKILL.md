---
name: astro-development
description: Use when implementing, modifying, debugging or reviewing Astro components, layouts, pages, content collections, TypeScript, Tailwind CSS or build configuration for the JNB Events site. Covers static-first Astro 7 patterns, routing, images, metadata integration, accessibility and project conventions.
---

# Astro development

## When to use this skill

Activate for any change to `.astro` files, pages, layouts, components, `src/content.config.ts`, `src/lib/`, `astro.config.mjs`, TypeScript or the Tailwind/design-token stylesheet. Also use it when debugging a build or type error.

Combine with `technical-seo` for metadata or structured-data work, `jnb-brand-design` for visual work, and `performance-accessibility` for loading or a11y work.

## Before you edit

1. Read the relevant Project Intelligence documents: [architecture.md](../../../docs/project-intelligence/architecture.md), [tech-stack.md](../../../docs/project-intelligence/tech-stack.md) and, for visual changes, [design-system.md](../../../docs/project-intelligence/design-system.md).
2. Inspect the existing implementation. Most patterns already exist: `src/components/SEO.astro`, `src/layouts/BaseLayout.astro`, `src/components/Img.astro`, `src/lib/schema.ts`, `src/lib/content.ts`, `src/pages/sitemap.xml.ts`, `src/pages/robots.txt.ts` and `src/pages/llms.txt.ts`.
3. Search for an existing component or helper before adding one. Extend the pattern rather than creating a parallel one.
4. Check `git status` so you do not mix unrelated work into the change.

Do not assume how the site works from memory or from older documents. `dist/` may be stale; never infer routes from it.

## Project conventions

- **Astro 7, static output.** `astro.config.mjs` sets `output: 'static'`, `trailingSlash: 'always'` and `build.format: 'directory'`. There is no adapter and no SSR. Do not add one without an explicit architectural decision.
- **Routing.** Pages live in `src/pages/`. Dynamic routes use `getStaticPaths()` and the `areas` and gallery collections. Public URLs end in `/`.
- **Content collections.** Content is Markdown/YAML under `src/content/`, validated by Zod in `src/content.config.ts`. SEO fields are capped at 65/170 characters. New fields must remain editable through Pages CMS in `.pages.yml`.
- **Shared logic.** Put reusable data and domain logic in `src/lib/`, not inline in pages. Follow the existing separation: `content.ts`, `schema.ts`, `quote.ts`, `nav.ts`, `categories.ts`.
- **Styling.** Tailwind CSS 4 through `@tailwindcss/vite`, plus design tokens in `src/styles/global.css` (`@theme`). Use the existing tokens (`cream`, `ink`, `gold`, `line`, etc.) and `clamp()`-based fluid sizing. Do not introduce a second styling system.
- **Images.** Use `src/components/Img.astro`, which emits responsive AVIF/WebP/JPEG with `sizes`, width/height and lazy loading. Pass `priority` only for the single above-the-fold LCP image.
- **Metadata.** Pages pass `title`, `description`, `image`, `imageAlt`, `noindex` and `jsonLd` to `BaseLayout.astro`. `SEO.astro` emits the rest. Do not hand-write canonical, Open Graph or Twitter tags in a page.
- **Content categories.** Keep `PROJECT_CATEGORIES` in `src/lib/categories.ts` in sync with both category lists in `.pages.yml`.

## Implementation rules

- Prefer static HTML and server-rendered content. Add client JavaScript only when the interaction genuinely requires it.
- In Astro components, keep frontmatter logic small and typed. Use `interface Props` and destructure with defaults.
- TypeScript should stay clean under `astro check`. Avoid `any`; type shared data in `src/lib/`.
- Use semantic HTML and one `<h1>` per page. Buttons for actions, links for navigation.
- Make layouts responsive from the smallest breakpoint up. Test phones (390px), tablet (768px) and desktop (1440px).
- Keep motion native and restrained; every reveal must respect `prefers-reduced-motion` and photographs must remain visible.
- Do not add a dependency, framework, adapter, analytics service or third-party script without explicit approval. The project deliberately has no SPA framework, database, paid API or tracker.
- Do not hardcode the domain. Import `SITE` from `site.config.mjs`.

## Validate

Run the checks that match the change:

```bash
npm run validate:skills
npm run validate:intelligence
npm run check
npm run build
npm run audit
```

Run `npm run verify` before claiming the work is complete. It runs the knowledge-base and skill validators, `astro check`, the build, `audit-dist` and `seo-verify`.

## Gotchas

- Do not create static `public/robots.txt`, `public/llms.txt` or `public/sitemap.xml`; they shadow the generated endpoints.
- `trailingSlash: 'always'` means internal links and canonicals must include the trailing slash.
- Content schema limits are enforcement, not suggestions. Overlong titles or descriptions fail the build.
- The homepage is already large; adding sections can breach the layout budget checked by `scripts/check-layout.mjs`.
- `src/pages/quote.astro` is an owner-only tool. Do not link it, index it or expose it for a public feature.

## References

- [Skill index](../README.md)
- [Architecture](../../../docs/project-intelligence/architecture.md)
- [Technology stack](../../../docs/project-intelligence/tech-stack.md)
- [Design system](../../../docs/project-intelligence/design-system.md)
- [Business rules](../../../docs/project-intelligence/business-rules.md)
- [AGENTS.md](../../../AGENTS.md)

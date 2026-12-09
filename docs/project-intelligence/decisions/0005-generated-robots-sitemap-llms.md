# ADR-0005: Generate robots, sitemap and llms.txt at build time

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The domain, services, projects and area pages change over time. Hand-maintained `robots.txt`, `sitemap.xml` and `llms.txt` files drift, especially when the final domain is still unconfirmed. The site already reads a single domain from `site.config.mjs`.

## Decision

Generate all three at build time from live content:

- `src/pages/sitemap.xml.ts`
- `src/pages/robots.txt.ts`
- `src/pages/llms.txt.ts`

They read `site.config.mjs` and the content collections. No static `public/robots.txt`, `public/sitemap.xml` or `public/llms.txt` files are kept, and no redirect may shadow `/sitemap.xml`.

## Reasoning

- A single domain source prevents canonical, sitemap, robots and `llms.txt` drift.
- Content-driven generation keeps new services, projects and areas discoverable automatically.
- Exclusions (private, thin or unpublished pages) can be encoded once and tested.
- Generated output can be validated end-to-end by `audit-dist.mjs` and `seo-verify.mjs`.

## Alternatives considered

- **Static files in `public/`** — rejected: they drift and would shadow generated endpoints.
- **A third-party sitemap plugin** — rejected: unnecessary dependency; the route logic is small.
- **Hand-editing the files after each deploy** — rejected: error-prone and not sustainable.

## Consequences

- Changes to the domain or content model automatically affect the generated files.
- The exclusions and thin-archive rule must be maintained in code (see [0009](0009-indexing-guardrails.md)).
- `sitemap.xml` deliberately omits `lastmod`; do not add a meaningless build-time date.
- A static `llms.txt` must not be reintroduced.

## Related

- [../seo/seo-strategy.md](../seo/seo-strategy.md)
- [../seo/indexing.md](../seo/indexing.md)
- [0009](0009-indexing-guardrails.md)

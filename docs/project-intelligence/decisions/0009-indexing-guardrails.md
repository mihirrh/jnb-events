# ADR-0009: Apply noindex and sitemap guardrails to thin or private pages

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The gallery generates a category archive for every category. Some categories contain only one published project, which makes a thin archive that is useful for navigation but weak as an independent search landing page. The site also has a private quote tool and an error page that must never be indexed.

## Decision

- Keep `/quote/` out of the sitemap and mark it `noindex`; access is controlled by the Cloudflare Function, not by the tag.
- Keep `/404` out of the sitemap.
- Mark gallery category archives `noindex` and exclude them from the sitemap when they contain fewer than two published projects.
- Mark unpublished project pages `noindex`.
- Omit `<lastmod>` from the sitemap.
- Use 301 redirects for retired public URLs instead of deleting them.

## Reasoning

- Thin archives can dilute crawl quality and compete with stronger pages.
- The rule is deterministic and easy to enforce in code and tests.
- `noindex` plus a proper access gate keeps the quote tool out of search without pretending the tag is security.
- Omitting `lastmod` avoids publishing a meaningless build date.

## Alternatives considered

- **Index every category** — rejected: thin content and potential duplication.
- **Noindex every category archive** — rejected: larger categories are useful landing pages.
- **No sitemap at all** — rejected: loses discovery and verification benefits.
- **Use `lastmod` from file times** — rejected: CI checkout times are meaningless.
- **Delete retired URLs** — rejected: breaks inbound links; redirects preserve equity and user experience.

## Consequences

- Category visibility changes automatically as projects are published or unpublished.
- `audit-dist.mjs` and `seo-verify.mjs` check noindex/sitemap agreement; keep them passing.
- Never infer indexability from `dist/` without a fresh build.
- Any new private or thin route must be added to the exclusion rules.

## Related

- [0005](0005-generated-robots-sitemap-llms.md)
- [../seo/indexing.md](../seo/indexing.md)
- [../seo/seo-strategy.md](../seo/seo-strategy.md)

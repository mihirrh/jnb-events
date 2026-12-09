# SEO, GEO and AEO

SEO is a first-class, already-implemented priority and is still experimental. Do not assume tasks are undone, and do not recreate or "fix" existing systems without evidence. Start by reading the relevant implementation.

## Documents

| File | Contents |
| --- | --- |
| [seo-strategy.md](seo-strategy.md) | Technical SEO, metadata, structured data, quality gates |
| [local-seo.md](local-seo.md) | Area landing pages, target cities and truthfulness rules |
| [geo-aeo.md](geo-aeo.md) | AI crawler access, `llms.txt`, answer-engine optimisation |
| [indexing.md](indexing.md) | Sitemap, robots, IndexNow, noindex rules, search consoles |

## Quick rules

- Unique title (≤65 characters) and description (≤170) on every page.
- Exactly one `<h1>` per page, logical heading order.
- Self-canonical URLs with trailing slashes; `lang="en-GB"`.
- Preserve the JSON-LD builders in `src/lib/schema.ts`; do not emit competing or duplicate structured data.
- Keep `/quote/` and `/404` out of the sitemap.
- Thin gallery category archives (fewer than two published projects) stay `noindex` and out of the sitemap.
- Only claim a city when a project's `location` supports it.
- Preserve the AI-crawler allowlist, generated `/llms.txt`, FAQ `<details>` blocks and `FAQPage` schema.
- Treat SEO changes as measured experiments; record meaningful results.
- Never claim indexing or rankings without evidence from Google Search Console or Bing Webmaster Tools.

## Guardrails

`scripts/audit-dist.mjs` and `scripts/seo-verify.mjs` enforce many of these rules. Extend the checks instead of bypassing them. `npm run verify` runs them.

## Related

- [../business-rules.md](../business-rules.md)
- [../decisions/README.md](../decisions/README.md)

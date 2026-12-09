# GEO and AEO

GEO (generative engine optimisation) and AEO (answer engine optimisation) are implemented through crawler access, a generated `llms.txt`, structured FAQs and direct-answer content.

## AI crawler access

`src/pages/robots.txt.ts` explicitly allows both search and AI crawlers. The AI list includes:

- `PerplexityBot`
- `OAI-SearchBot`
- `ChatGPT-User`
- `ClaudeBot`
- `Claude-Web`
- `anthropic-ai`
- `Applebot-Extended`
- `Meta-ExternalAgent`
- `cohere-ai`
- `GPTBot`
- `Google-Extended`

Search crawlers (`Googlebot`, `Bingbot`, `DuckDuckBot`, `Slurp`, `Applebot`, `YandexBot`, `SeznamBot`) and the wildcard agent are also allowed. The sitemap is referenced at the end.

Do not add an AI-crawler block, and do not replace the generated `robots.txt` with a static file.

## `llms.txt`

`src/pages/llms.txt.ts` generates `/llms.txt` at build time from the same content and domain as the site. It lists:

- The business and its location
- Service areas
- Phone/WhatsApp and optional email/socials
- Every service with its URL
- Key pages: home, about, services, gallery, areas, contact, terms, privacy and the sitemap

It contains no hardcoded contact details or unverified claims. Do not add a static `public/llms.txt`; it was replaced by the generated endpoint.

## AEO content patterns

- Service and area FAQs entered in Pages CMS render as accessible `<details>`/`<summary>` blocks.
- Those FAQs also emit `FAQPage` JSON-LD.
- The About page has FAQs and `AboutPage` schema.
- Pages use one `<h1>`, semantic landmarks, breadcrumbs and direct-answer copy near the top.
- Content is static and identical for every visitor and crawler; there is no cookie or personalisation variation.
- Business facts (name, phone, areas, services) are consistent across the page, `llms.txt` and structured data.

## Rules

- Only publish FAQs and answers entered by the owner or verified in content; never invent Q&A to game answer engines.
- Keep the FAQ markup accessible and visible; do not hide answers from users.
- Keep `llms.txt` generated from real content; do not turn it into an advertising page.
- Treat AI-search visibility as an experiment, not a guarantee. There is no evidence of AI citations or rankings unless observed.

## Related

- [seo-strategy.md](seo-strategy.md)
- [indexing.md](indexing.md)
- [../decisions/0005-generated-robots-sitemap-llms.md](../decisions/0005-generated-robots-sitemap-llms.md)

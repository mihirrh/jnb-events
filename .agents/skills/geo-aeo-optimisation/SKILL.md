---
name: geo-aeo-optimisation
description: Use when improving JNB Events content for generative search, AI search engines, answer engines or AI-assisted discovery (GEO/AEO). Covers llms.txt, AI crawler access, entity clarity, question-based content, useful FAQs and consistent structured data without gaming search engines.
---

# GEO and AEO optimisation

GEO (generative engine optimisation) and AEO (answer engine optimisation) are already implemented through crawler access, a generated `llms.txt`, structured FAQs and direct-answer content. Treat them as an experiment, not a guarantee.

## When to use this skill

Activate when improving content for AI search, answer engines, generative summaries or citation-style discovery; when auditing `llms.txt`, AI crawler policy or FAQ content; or when making business and service information clearer to machines.

Combine with `technical-seo` for indexing and structured data, `local-seo-content` for area pages, and `astro-development` when content or templates change.

## Read first

- [seo/geo-aeo.md](../../../docs/project-intelligence/seo/geo-aeo.md) — implemented crawler access, `llms.txt` and AEO patterns.
- [seo/indexing.md](../../../docs/project-intelligence/seo/indexing.md) — robots, sitemap and noindex rules.
- [seo/seo-strategy.md](../../../docs/project-intelligence/seo/seo-strategy.md) — structured data and metadata.
- [project-context.md](../../../docs/project-intelligence/project-context.md) — services, locations and brand facts.
- [business-rules.md](../../../docs/project-intelligence/business-rules.md) — truthfulness rules.

Inspect `src/pages/robots.txt.ts`, `src/pages/llms.txt.ts`, `src/lib/schema.ts`, service/area content and the pages that render FAQ `<details>`.

## Principles

- **Answer the question directly.** Put a clear, factual answer near the top before supporting detail.
- **Use descriptive headings.** Headings should describe the question or topic, not be vague labels.
- **Be explicit about entities.** Name the business, services, locations and relationships consistently. Avoid pronouns that make the subject ambiguous.
- **Keep facts consistent** across page copy, structured data, `llms.txt`, settings and social profiles.
- **Prefer useful FAQs** that a real customer would ask, with honest answers.
- **Make claims source-backed.** Only publish owner-supplied facts. No invented reviews, awards, credentials, prices or venue relationships.
- **Keep content static and crawlable.** No cookie walls, personalisation or content that only appears after interaction.
- **Use structured data that matches the page.** `FAQPage` only when the FAQ is visible and genuine; `Service`, `LocalBusiness` and breadcrumbs from the existing builders.

## Crawler policy

- AI crawlers are explicitly allowed in `src/pages/robots.txt.ts`: Perplexity, OpenAI, Anthropic, Applebot-Extended, Meta, Cohere, GPTBot and Google-Extended.
- Do not add an AI-crawler block, and do not replace the generated `robots.txt` with a static file.
- Allowing a crawler does not guarantee inclusion, citation or ranking in its answers. Say so if asked.
- Keep `llms.txt` generated from real content; do not turn it into an advertising page or a keyword dump.

## Platforms to consider

- Google AI search experiences and AI Overviews.
- Bing and Copilot.
- ChatGPT search (`OAI-SearchBot`, `ChatGPT-User`).
- Perplexity (`PerplexityBot`).
- Claude and other assistants where applicable.

Respect each platform's current crawler and content policies. Do not claim a platform cites or recommends the site without observed evidence.

## What to improve

- Service descriptions that state what is offered, who it is for and where it is available.
- Area content that explains genuine local coverage and relevant work.
- Business identity facts: name, location, phone, service areas and services.
- FAQs that answer pricing approach, coverage, booking and practical questions honestly.
- Semantic relationships between services, locations and projects.
- Headings and summaries that can be quoted accurately out of context.

## Avoid

- Artificial FAQs written only for machines.
- Keyword lists, repeated city names or "AI-friendly" filler.
- Hidden text, cloaking or content that differs for crawlers.
- Fabricated authority, statistics or citations.
- Claiming AI visibility, citations or rankings without evidence.

## Process

1. Identify the question a customer would ask and the page that should answer it.
2. Check the existing content and schema for that page.
3. Improve the content for a human first; make the answer explicit and well-structured.
4. Reuse the existing `FAQPage` and `Service` builders rather than adding new schema.
5. Verify the page still has one H1, unique metadata and valid JSON-LD.
6. Record the hypothesis and result in the work log; measure over a meaningful window.

## Validate

```bash
npm run build
npm run audit
npm run seo:verify
npm run verify
```

`audit-dist` validates JSON-LD, headings, metadata and links. `seo-verify` checks the generated `robots.txt` and `sitemap.xml` and the served pages.

## References

- [GEO and AEO](../../../docs/project-intelligence/seo/geo-aeo.md)
- [Indexing](../../../docs/project-intelligence/seo/indexing.md)
- [SEO strategy](../../../docs/project-intelligence/seo/seo-strategy.md)
- [Project context](../../../docs/project-intelligence/project-context.md)
- [ADR-0005 generated endpoints](../../../docs/project-intelligence/decisions/0005-generated-robots-sitemap-llms.md)

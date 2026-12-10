# Architectural decisions

This is a lightweight decision journal. It records choices that are likely to matter to future development — not every code change.

## Index

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-static-astro-generation.md) | Use Astro static generation | Accepted |
| [0002](0002-cloudflare-pages-hosting.md) | Host on Cloudflare Pages with Pages Functions | Accepted |
| [0003](0003-owner-only-quote-tool.md) | Keep `/quote/` owner-only behind a Cloudflare password gate | Accepted |
| [0004](0004-local-seo-url-architecture.md) | Use `/areas/<city>/<service>/` for local SEO | Accepted |
| [0005](0005-generated-robots-sitemap-llms.md) | Generate robots, sitemap and llms.txt at build time | Accepted |
| [0006](0006-content-collections-pages-cms.md) | Use content collections and Pages CMS for all content | Accepted |
| [0007](0007-whatsapp-first-no-analytics.md) | Make WhatsApp the primary conversion and omit analytics | Accepted |
| [0008](0008-git-backed-project-intelligence.md) | Replace server-based Agent Memory with Git-backed Project Intelligence | Accepted |
| [0009](0009-indexing-guardrails.md) | Apply noindex and sitemap guardrails to thin or private pages | Accepted |
| [0010](0010-git-backed-agent-skills.md) | Use a Git-backed Agent Skills library | Accepted |

## When to add a decision

Add a record when a choice:

- Changes architecture, hosting, routing, security or the content model.
- Establishes a business rule that future agents must preserve.
- Rejects an approach for a reason worth remembering (an SEO experiment, a library, a service).
- Is likely to be questioned later ("why is it done this way?").

Do not add a record for routine bug fixes, copy edits, dependency bumps or styling tweaks. Put significant changes in [../work-log.md](../work-log.md) instead.

## How to add one

1. Copy [decision-template.md](decision-template.md).
2. Name it `NNNN-short-title.md`, using the next number.
3. Fill in every section; keep it concise and factual.
4. Add it to the index table above.
5. If it supersedes a previous decision, update that record's status and link both ways.

## Status values

- **Proposed** — under consideration.
- **Accepted** — in force.
- **Superseded** — replaced by a later record; link to it.
- **Deprecated** — no longer relevant.

## Related

- [../README.md](../README.md)
- [../maintenance.md](../maintenance.md)

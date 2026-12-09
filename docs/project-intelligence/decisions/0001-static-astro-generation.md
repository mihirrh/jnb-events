# ADR-0001: Use Astro static generation

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

JNB Events needs a fast, premium marketing site with strong SEO, a small amount of interactivity and no user accounts, booking engine or database. The owner updates content through a CMS and expects changes to deploy automatically. The project must avoid paid services and server maintenance.

## Decision

Build the site with Astro using `output: 'static'` and no adapter. Every public page is pre-rendered to HTML in `dist/`; images are optimised at build time. Only the two explicit Cloudflare Functions provide dynamic behaviour.

## Reasoning

- Static HTML is fast, cheap and resilient, with no application server to patch or scale.
- Pre-rendering makes metadata, canonicals, structured data and content available to crawlers and AI agents without client-side rendering.
- The content is editorial and changes on a human timescale; per-request rendering adds cost and risk with no benefit.
- Astro's content collections, image pipeline and component model fit the design-heavy, CMS-driven workflow.
- A static build is easy to verify end-to-end with the existing audit scripts.

## Alternatives considered

- **SSR with a Cloudflare adapter** — rejected: no per-request data or personalisation is needed, and it adds runtime complexity and attack surface.
- **A client-rendered SPA** — rejected: worse initial performance, weaker SEO, more JavaScript.
- **Another static site generator** — rejected: the project is already built around Astro's content collections, image handling and component model.

## Consequences

- Content changes require a rebuild; Cloudflare Pages triggers one on every commit.
- Dynamic features must live in small Pages Functions, not in page code.
- Client-side JavaScript stays limited to enhancements and the owner-only quote builder.
- The build and audit scripts are the main safety net and must keep passing.

## Related

- [0002](0002-cloudflare-pages-hosting.md)
- [../architecture.md](../architecture.md)
- [../tech-stack.md](../tech-stack.md)

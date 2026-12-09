# ADR-0006: Use content collections and Pages CMS for all content

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The owner wants to update text, photos, services, projects, areas and quotation defaults without editing code. The site is static and Git-backed. Content must be validated so that SEO limits and required fields cannot be silently broken.

## Decision

Store all editable content in Markdown and YAML under `src/content/`, validate it with Zod schemas in `src/content.config.ts`, and edit it through **Pages CMS** configured by `.pages.yml`. A CMS save is a Git commit that triggers a Cloudflare Pages rebuild.

Collections: `settings`, `home`, `about`, `contact`, `pages`, `quote`, `services`, `projects`, `testimonials`, `areas`.

## Reasoning

- The owner gets a no-code editing interface without a database or paid CMS.
- Git remains the source of truth and the audit trail.
- Schemas enforce title/description lengths, required images/alt text and valid categories at build time.
- The same content drives pages, sitemap, structured data, `llms.txt` and IndexNow.
- Markdown/YAML is portable, diffable and easy for agents to inspect.

## Alternatives considered

- **A hosted headless CMS** — rejected: another service, possibly paid, and a second source of truth.
- **WordPress or another database CMS** — rejected: server, database, security and hosting overhead.
- **Direct Markdown editing only** — rejected: the owner explicitly wants a no-code interface.
- **Hard-coded page copy** — rejected: unmaintainable and not owner-editable.

## Consequences

- Content changes must fit the schemas; update the schema and `.pages.yml` together when adding fields.
- `PROJECT_CATEGORIES` in `src/lib/categories.ts` must stay in sync with both category lists in `.pages.yml`.
- CMS edits trigger builds; broken content fails the build rather than reaching production.
- Images are managed under `src/assets/media/` and optimised at build time.

## Related

- [../architecture.md](../architecture.md)
- [../tech-stack.md](../tech-stack.md)

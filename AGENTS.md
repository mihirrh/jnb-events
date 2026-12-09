# JNB Events — agent instructions

JNB Events is a live, established Astro site for a Leicester-based luxury Asian wedding and events business. It is **not** a greenfield build. This file is the short, cross-agent entry point; the knowledge base lives in [`docs/project-intelligence/`](docs/project-intelligence/README.md).

## Start here

1. Read [`docs/project-intelligence/README.md`](docs/project-intelligence/README.md) at the start of a non-trivial task.
2. Load only the documents relevant to the task (business, architecture, design, security, SEO, decisions, roadmap).
3. Read [`README.md`](README.md) for how to run, edit and deploy the site.
4. Then inspect the source files you intend to change.

## Authority

- **Source code and configuration** are the authority for what the site currently does.
- **Project Intelligence** is the authority for established decisions, business requirements, security rules and intent.
- **`README.md`** is the operating guide. Older documents (`WEBSITE_OVERVIEW.md`, `PRD.md`, `DEVELOPMENT.md`, setup notes) contain known drift; verify against source.

If they disagree, inspect the code, fix the knowledge base, and record why if it matters. See [`docs/project-intelligence/known-issues.md`](docs/project-intelligence/known-issues.md).

## Non-negotiable rules

- **`/quote/` is owner-only.** It is an internal admin tool for the owner to build branded quotations and download PDFs. It is not customer-facing, must never be linked, indexed, promoted or exposed, and its access control is the Cloudflare Pages Function `functions/quote/[[path]].ts`. `noindex` is **not** access control. Never weaken, bypass or remove the password gate, the HMAC-signed 12-hour `__Host-jnb_quote` cookie, or the fail-closed behaviour without explicit owner authorisation. Preserve the PDF builder and its pence-based maths. See [`docs/project-intelligence/security.md`](docs/project-intelligence/security.md).
- **Never invent claims.** Do not fabricate reviews, ratings, awards, years in business, insurance, risk assessments, venue relationships or credentials. Only claim a city when a project's `location` supports it.
- **Follow the established SEO strategy.** It is implemented and still experimental. Inspect before changing. Keep unique titles (≤65 characters) and descriptions (≤170), exactly one H1, self-canonicals with trailing slashes, `lang="en-GB"`, the JSON-LD builders in `src/lib/schema.ts`, local pages under `/areas/<city>/<service>/`, the AI-crawler allowlist, generated `/llms.txt`, and FAQ `<details>` + `FAQPage` schema. Keep `/quote/` and `/404` out of the sitemap; thin category archives stay `noindex`. Treat changes as measured experiments. See [`docs/project-intelligence/seo/README.md`](docs/project-intelligence/seo/README.md).
- **Preserve the design system.** Gold is an accent, never a button fill. Keep photographs visible (no hidden-image reveal animations). Respect accessibility and reduced motion. See [`docs/project-intelligence/design-system.md`](docs/project-intelligence/design-system.md).
- **Never commit secrets.** No passwords, API keys, tokens or credentials in the repository, documentation or agent memory. This includes `QUOTE_PASSWORD`, `CF_ACCOUNT_ID`, `EMAIL_API_TOKEN`, `INSTAGRAM_ACCESS_TOKEN` and the deploy hook. `.env` and `.dev.vars` stay git-ignored.

## Inspect before you build

Search the existing implementation before adding a page, component, schema type, SEO tag or endpoint. Most patterns already exist (`src/lib/schema.ts`, `src/components/SEO.astro`, `src/layouts/BaseLayout.astro`, `src/lib/content.ts`, `src/pages/sitemap.xml.ts`, `src/pages/robots.txt.ts`, `src/pages/llms.txt.ts`). Extend them rather than duplicating metadata, structured data, robots/sitemap logic or animation/JS libraries.

## Keep the knowledge current

- Record meaningful architectural decisions in [`docs/project-intelligence/decisions/`](docs/project-intelligence/decisions/README.md).
- Update the relevant document when significant functionality, security, SEO, design or business rules change.
- Add a work-log entry for significant changes.
- Do not create competing instruction files (`CLAUDE.md`, Cursor rules, duplicated prompts). Point tools at this file and the knowledge index.
- Follow [`docs/project-intelligence/maintenance.md`](docs/project-intelligence/maintenance.md).

## Guardrails

- `site.config.mjs` is the single source of truth for the domain; never hardcode the hostname.
- Keep `PROJECT_CATEGORIES` in `src/lib/categories.ts` in sync with both category lists in `.pages.yml`.
- Run `npm run verify` (knowledge-base validation + Astro check + build + `audit-dist` + `seo-verify`) before claiming work is done. Do not bypass the audit scripts.
- `dist/` is gitignored and may be stale; never infer routes from it — run a build.
- Do not add paid services or analytics without explicit owner approval.

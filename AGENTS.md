# JNB Events — agent instructions

JNB Events is a live, established Astro site for a Leicester-based luxury Asian wedding and events business. It is **not** a greenfield build. This file is the short, cross-agent entry point for project knowledge and specialist skills.

## Start here

1. Read [`docs/project-intelligence/README.md`](docs/project-intelligence/README.md) at the start of a non-trivial task.
2. Load only the documents relevant to the task (business, architecture, design, security, SEO, decisions, roadmap).
3. Identify which [Agent Skills](#agent-skills) match the task and load only those `SKILL.md` files.
4. Read [`README.md`](README.md) for how to run, edit and deploy the site.
5. Then inspect the source files you intend to change.

## Project knowledge

The authoritative project documentation is under [`docs/project-intelligence/`](docs/project-intelligence/README.md). It records established requirements, security rules, SEO strategy, design guardrails, architectural decisions, known issues and outstanding work.

Consult the relevant document before making significant architectural, SEO, design or security changes:

- Business, content and `/quote/` rules → [`business-rules.md`](docs/project-intelligence/business-rules.md)
- Security and access control → [`security.md`](docs/project-intelligence/security.md)
- Architecture and data flow → [`architecture.md`](docs/project-intelligence/architecture.md)
- Stack and commands → [`tech-stack.md`](docs/project-intelligence/tech-stack.md)
- Design system → [`design-system.md`](docs/project-intelligence/design-system.md)
- SEO, local, GEO/AEO, indexing → [`seo/README.md`](docs/project-intelligence/seo/README.md)
- Decisions and history → [`decisions/README.md`](docs/project-intelligence/decisions/README.md), [`work-log.md`](docs/project-intelligence/work-log.md)
- Known issues and future work → [`known-issues.md`](docs/project-intelligence/known-issues.md), [`roadmap.md`](docs/project-intelligence/roadmap.md)

Source code and configuration are the authority for what the site currently does. Project Intelligence is the authority for established decisions, intent and business requirements. If they disagree, inspect the code, fix the knowledge base, and record why if it matters.

Older documents (`WEBSITE_OVERVIEW.md`, `PRD.md`, `DEVELOPMENT.md`, setup notes) contain known drift; verify against source.

## Agent skills

Project skills live in [`.agents/skills/`](.agents/skills/README.md) and follow the open [Agent Skills standard](https://agentskills.io/specification). Each skill is a directory containing a `SKILL.md` with YAML frontmatter (`name`, `description`) and task-specific instructions.

| Skill | Activate when |
| --- | --- |
| `astro-development` | Changing Astro pages, components, layouts, content collections, TypeScript, Tailwind or build configuration. |
| `technical-seo` | Auditing or implementing crawlability, indexing, canonicals, metadata, structured data, sitemaps, robots or redirects. |
| `local-seo-content` | Creating or improving service pages, `/areas/` landing pages or city-specific content. |
| `geo-aeo-optimisation` | Improving AI search, answer-engine visibility, `llms.txt` or FAQ/AEO content. |
| `jnb-brand-design` | Designing or improving visuals, layouts, heroes, navigation, motion or responsive interfaces. |
| `cloudflare-pages-security` | Working with Cloudflare Pages, Functions, deployment, DNS, caching, headers, secrets or protected routes. |
| `performance-accessibility` | Auditing speed, Core Web Vitals, loading, accessibility, keyboard use or reduced motion. |
| `code-review-release` | Reviewing a diff, validating a change, preparing a release or checking work before commit. |

### How to activate skills

1. Match the task to one or more skill descriptions.
2. Load only the relevant `SKILL.md` file(s). Do not preload every skill.
3. Combine skills when a task crosses disciplines (for example, a new area page uses `local-seo-content`, `technical-seo` and `astro-development`).
4. Open additional references or scripts only when a skill step requires them.
5. Follow this file and Project Intelligence even when a skill is active.

Agents that natively support project-level Agent Skills can discover `.agents/skills/` automatically. Agents that do not should use this table and open the relevant `SKILL.md` directly. Do not pretend a client supports a capability it does not have.

## Conflict resolution

Use this precedence:

1. Explicit user instructions for the current task.
2. Security and business-critical requirements.
3. This `AGENTS.md`.
4. Authoritative Project Intelligence and accepted ADRs.
5. The relevant Agent Skill.
6. General agent assumptions.

If documents conflict, do not silently choose a solution. Explain the conflict and request clarification where necessary.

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
- Add or update a skill when a recurring specialist workflow changes.
- Do not create competing instruction files (`CLAUDE.md`, Cursor rules, duplicated prompts). Point tools at this file and the knowledge index.
- Follow [`docs/project-intelligence/maintenance.md`](docs/project-intelligence/maintenance.md).

## Guardrails

- `site.config.mjs` is the single source of truth for the domain; never hardcode the hostname.
- Keep `PROJECT_CATEGORIES` in `src/lib/categories.ts` in sync with both category lists in `.pages.yml`.
- Run `npm run verify` (skill + knowledge-base validation, Astro check, build, `audit-dist`, `seo-verify`) before claiming work is done. Do not bypass the audit scripts.
- `dist/` is gitignored and may be stale; never infer routes from it — run a build.
- Do not add paid services or analytics without explicit owner approval.

# JNB Events — Project Intelligence

This is the central, Git-backed knowledge base for the JNB Events website. It exists so that any AI coding agent — on any laptop, in any compatible tool — can understand the project from a fresh clone without a memory server, database, API key or third-party service.

Read this page first, then load only the documents relevant to your task.

## What JNB Events is

JNB Events is a Leicester-based luxury Asian wedding and events business: décor, mandaps and stages, civil ceremony styling, reception centrepieces, DJ and entertainment, dance floors and lighting, special effects, and outdoor lighting. The website is a static marketing and lead-generation site. Its primary commercial goal is **WhatsApp enquiries**; the contact form is a secondary route.

The brand is premium, design-led and editorial. The owner wants to edit day-to-day content without code, and the project deliberately avoids paid services, analytics and a database.

- Target customers: couples and families planning Asian weddings and celebrations, plus venues and event organisers.
- Target locations: Leicester and Leicestershire first, then the Midlands (Birmingham, Coventry, Nottingham), London, Milton Keynes and nationwide.
- Website objectives: present services and real work credibly, rank for local wedding-service searches, and convert interest into WhatsApp conversations.

See [project-context.md](project-context.md) for the full business context.

## What Project Intelligence is

Project Intelligence is a small set of Markdown files that travel with the repository. It records:

- **Established requirements** that must not be broken (business rules, security, SEO strategy, design guardrails).
- **Architectural decisions** and why they were made.
- **A short development history** and known issues.
- **Outstanding work and maintenance instructions.**

It is deliberately not a transcript of every conversation or edit. Source code is the authority for what the site currently does; this knowledge base is the authority for established decisions, intent and business requirements. When they disagree, inspect the code, then correct the knowledge base.

## How to use it

1. Read this page.
2. Open the documents that match the task:
   - Business or content question → [project-context.md](project-context.md), [business-rules.md](business-rules.md)
   - Code, routes, build or deployment → [architecture.md](architecture.md), [tech-stack.md](tech-stack.md)
   - Visual or accessibility work → [design-system.md](design-system.md)
   - Security-sensitive work → [security.md](security.md) (mandatory before touching `/quote/` or the enquiry form)
   - SEO, local pages, AI search or indexing → [seo/README.md](seo/README.md)
   - Why something is the way it is → [decisions/README.md](decisions/README.md)
   - Current state and next work → [work-log.md](work-log.md), [known-issues.md](known-issues.md), [roadmap.md](roadmap.md)
3. Inspect the relevant source files before changing behaviour.
4. If your work changes a significant decision, update the appropriate document and add or amend a decision record.

Do not read every document for every task. Load what the task needs.

## Agent Skills

Reusable specialist workflows live in [`.agents/skills/`](../../.agents/skills/README.md), following the open Agent Skills standard. They load only when a task matches their description and link back here for authoritative requirements and decisions.

- Project Intelligence remains the single source of truth for what the project is and why.
- Skills encode how to perform a recurring task and which checks to run.
- Do not duplicate this knowledge base inside a skill or create a second knowledge base.

`AGENTS.md` lists the available skills and explains activation and conflict precedence.

## Map of the knowledge base

| File | Contents |
| --- | --- |
| [project-context.md](project-context.md) | Business purpose, services, customers, locations, goals, brand positioning, content inventory |
| [architecture.md](architecture.md) | Rendering model, content collections, routes, Functions, build and data flow |
| [tech-stack.md](tech-stack.md) | Verified framework, versions, tooling and commands |
| [design-system.md](design-system.md) | Colours, typography, layout, motion, accessibility and brand rules |
| [business-rules.md](business-rules.md) | Non-negotiable commercial and content rules, including `/quote/` |
| [security.md](security.md) | `/quote/` access control, enquiry endpoint, headers, secrets and threat model |
| [seo/README.md](seo/README.md) | SEO index and quick rules |
| [seo/seo-strategy.md](seo/seo-strategy.md) | Technical SEO implementation |
| [seo/local-seo.md](seo/local-seo.md) | Area landing pages and geographic targeting |
| [seo/geo-aeo.md](seo/geo-aeo.md) | Generative and answer engine optimisation |
| [seo/indexing.md](seo/indexing.md) | Sitemap, robots, IndexNow, noindex rules and search-console work |
| [decisions/README.md](decisions/README.md) | Architectural decision journal index |
| [decisions/decision-template.md](decisions/decision-template.md) | Template for new records |
| [work-log.md](work-log.md) | Significant changes and verification |
| [known-issues.md](known-issues.md) | Known defects, drift and constraints |
| [roadmap.md](roadmap.md) | Outstanding and planned work |
| [maintenance.md](maintenance.md) | How to keep this knowledge accurate |
| [migration-manifest.md](migration-manifest.md) | Record of the migration from the earlier local Agent Memory setup |

## Critical files

These requirements are easy to break and expensive to get wrong:

- **[business-rules.md](business-rules.md)** — `/quote/` is owner-only; never invent reviews, awards or credentials; keep the premium positioning.
- **[security.md](security.md)** — the Cloudflare password gate on `/quote/` is the access control. `noindex` is not access control.
- **[seo/seo-strategy.md](seo/seo-strategy.md)** and **[seo/local-seo.md](seo/local-seo.md)** — SEO is implemented and still experimental. Extend it; do not rebuild or "fix" it without evidence.

## History and provenance

This knowledge base replaced a local, server-based Agent Memory installation in December 2026. The migration reviewed every stored project record, preserved useful knowledge here, and removed the Agent Memory integration from the repository. The original local database was left untouched and a private backup was kept outside Git.

- Migration record: [migration-manifest.md](migration-manifest.md)
- Decision: [decisions/0008-git-backed-project-intelligence.md](decisions/0008-git-backed-project-intelligence.md)

## Cross-laptop workflow

Git is the synchronisation mechanism. There is no separate memory server to export or sync.

```bash
git pull origin main          # get the latest code and knowledge
# read this file, then the relevant documents
```

After significant work:

1. Update the relevant Markdown document.
2. Add or amend a decision record if a meaningful decision changed.
3. Add a work-log entry for significant changes.
4. Run `npm run verify` (which includes the knowledge-base validation).
5. Commit and push through the normal Git workflow.

If two laptops edit the same knowledge file, resolve the conflict like any other Git conflict: keep both sets of facts if they are compatible, prefer the version confirmed against the current source code, and merge duplicate sections rather than choosing arbitrarily. See [maintenance.md](maintenance.md).

## Validation

`npm run verify` runs `scripts/validate-intelligence.mjs` and `scripts/validate-skills.mjs` before the Astro checks. The intelligence validator verifies that required files exist, internal Markdown links resolve, decision records follow the template, `AGENTS.md` points here, no Agent Memory integration remains, and no obvious secret has been added. The skills validator checks the eight project skills, their YAML frontmatter and naming, relative references, size limits and the same safety rules. Both use only Node and the standard library.

## Related documentation

- [`README.md`](../../README.md) — the operating guide for running, editing and deploying the site.
- [`AGENTS.md`](../../AGENTS.md) — the short instruction file coding agents load automatically.
- Source code and `src/content.config.ts` — the authority for current behaviour and content shape.

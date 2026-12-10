# ADR-0010: Use a Git-backed Agent Skills library

- **Date:** 2026-12-10
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The repository already has a Git-backed Project Intelligence knowledge base under `docs/project-intelligence/`. It explains what JNB Events is, the architecture, business rules, security requirements, SEO strategy, design system and decisions.

The previous migration removed a large third-party skill pack that depended on a local memory server. That pack was not project-owned and was not portable. Agents still need repeatable specialist procedures for recurring work: Astro changes, technical SEO, local content, GEO/AEO, brand design, Cloudflare security, performance/accessibility and code review.

Putting those procedures in `AGENTS.md` would make it enormous and would load every specialist instruction on every task. Putting them in Project Intelligence would blur the line between stable project knowledge and task workflows.

## Decision

Use a small, project-owned Agent Skills library at `.agents/skills/`, following the open Agent Skills specification:

- Eight skills, each a directory with a `SKILL.md` containing YAML `name` and `description` frontmatter plus instructions.
- Skills load only when their description matches the task (progressive disclosure).
- Skills reference Project Intelligence and source files instead of duplicating them.
- `AGENTS.md` remains the concise central instruction file and lists the skills, activation guidance and conflict precedence.
- `.agents/skills/README.md` explains the standard, the inventory, authoring and validation.
- `scripts/validate-skills.mjs` enforces structure, naming, references, size and safety, and runs in `npm run verify`.
- Git is the only distribution mechanism: clone or pull and the skills are present.

## Reasoning

- **Portable:** the format is an open standard, not a proprietary loader, server or database.
- **Context-efficient:** only name and description are discovered up front; the full skill loads on demand.
- **Single source of truth:** Project Intelligence stays authoritative for requirements and decisions; skills encode procedure and point back to it.
- **Lightweight:** no new runtime dependency, service, API key or machine-wide configuration.
- **Maintainable:** a small dependency-free validator catches broken structure and references in CI.
- **Safe:** skill instructions reinforce the owner-only `/quote/` rule, truthful marketing and secret handling.

## Alternatives considered

- **Put everything in `AGENTS.md`** — rejected: it would become a large, always-loaded document that mixes stable rules with specialist workflows.
- **Depend on a third-party skill manager or memory service** — rejected: not portable, adds a machine-level dependency and previously proved unreliable.
- **Duplicate Project Intelligence inside each skill** — rejected: creates competing sources of truth and drift.
- **Create a custom skill loader** — rejected: unnecessary; compatible agents already discover the conventional `.agents/skills/` location.

## Consequences

- Future agents must check the skill table in `AGENTS.md` and load only relevant skills.
- New recurring specialist workflows should become skills; one-off changes should not.
- Project Intelligence remains the authority when a skill and the knowledge base disagree.
- `npm run verify` now runs the skills validator as well as the Project Intelligence validator.
- Compatibility still varies by client; agents that do not read the convention need manual discovery through `AGENTS.md`.

## Related

- [../README.md](../README.md)
- [../maintenance.md](../maintenance.md)
- [`.agents/skills/README.md`](../../../.agents/skills/README.md)
- [0008-git-backed-project-intelligence.md](0008-git-backed-project-intelligence.md)
- [`AGENTS.md`](../../../AGENTS.md)

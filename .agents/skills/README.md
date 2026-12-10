# Agent Skills

This directory holds the project's reusable Agent Skills. They follow the open [Agent Skills standard](https://agentskills.io/specification) and the [skill-creation best practices](https://agentskills.io/skill-creation/best-practices), so they can be discovered by compatible coding agents without a custom loader, server or database.

Git is the synchronisation mechanism. Clone or pull the repository and the same skills are available on every laptop.

## Why this exists

Project Intelligence (`docs/project-intelligence/`) records **what the project is and why**. Skills record **how to perform a recurring specialist task** — the procedure, checks and gotchas an agent would otherwise rediscover each time.

The two are complementary:

- Project Intelligence remains the single source of truth for requirements, decisions and business rules.
- Skills point at the relevant Project Intelligence documents and encode the working method.
- Skills do not duplicate the knowledge base and must not become a second one.

## Available skills

| Skill | Activate when |
| --- | --- |
| [`astro-development`](astro-development/SKILL.md) | Implementing, changing, debugging or reviewing Astro pages, components, layouts, content collections, TypeScript, Tailwind or build configuration. |
| [`technical-seo`](technical-seo/SKILL.md) | Auditing or implementing crawlability, indexing, canonical URLs, metadata, structured data, sitemaps, robots.txt, redirects or search-console diagnostics. |
| [`local-seo-content`](local-seo-content/SKILL.md) | Creating or improving service pages, `/areas/` landing pages, city-specific content or local SEO plans. |
| [`geo-aeo-optimisation`](geo-aeo-optimisation/SKILL.md) | Improving content for AI search, answer engines, generative discovery, `llms.txt` or FAQ/AEO patterns. |
| [`jnb-brand-design`](jnb-brand-design/SKILL.md) | Designing or improving visuals, layouts, heroes, navigation, motion or responsive interfaces. |
| [`cloudflare-pages-security`](cloudflare-pages-security/SKILL.md) | Working with Cloudflare Pages, Functions, deployment, DNS, caching, headers, secrets or protected routes such as `/quote/`. |
| [`performance-accessibility`](performance-accessibility/SKILL.md) | Auditing or improving speed, Core Web Vitals, loading, semantic HTML, keyboard access, contrast or reduced motion. |
| [`code-review-release`](code-review-release/SKILL.md) | Reviewing a diff, validating a change, preparing a release or checking work before commit. |

## Progressive disclosure

Skills load in three stages so they do not waste context:

1. **Discovery** — only `name` and `description` are exposed. An agent matches the description to the task.
2. **Activation** — the full `SKILL.md` is loaded only when the task is relevant.
3. **Resources** — supporting files are opened only when a step needs them.

Consequences:

- Do not load every skill at the start of a task.
- Load only the skills that match.
- Combine skills when a task crosses disciplines (for example, a new area page uses `local-seo-content` + `technical-seo` + `astro-development`).
- Follow `AGENTS.md` and Project Intelligence even when a skill is active.

## Skill format

Each skill is a directory containing a `SKILL.md` with YAML frontmatter:

```markdown
---
name: skill-name
description: What the skill does and when to use it.
---

# Skill title

Instructions...
```

Rules enforced by the validator:

- `name` is lowercase kebab-case, matches the directory, and is at most 64 characters.
- `description` is non-empty, meaningful, and at most 1024 characters.
- Names are unique.
- The main `SKILL.md` stays under 500 lines.
- Relative links resolve, including links into `docs/project-intelligence/`.
- No obsolete third-party skill integration or secret is introduced.

Keep supporting material in `references/`, `scripts/` or `assets/` only when there is a genuine need. Use relative paths from the skill directory.

## Create a new skill

1. Check whether an existing skill already covers the task. Extend it rather than adding a near-duplicate.
2. Create `.agents/skills/<kebab-name>/SKILL.md`.
3. Write a specific `description` with the words an agent would match (task, files, technologies, symptoms).
4. Add a "When to use" section, the procedure, project-specific gotchas and the validation commands.
5. Link to the authoritative Project Intelligence documents and source files instead of copying them.
6. Add the skill to the table above and to `AGENTS.md`.
7. Run `npm run validate:skills`.

## Validate

```bash
npm run validate:skills
npm run validate:intelligence
npm run verify
```

`npm run verify` runs both validators, the Astro type check, the production build and the SEO audits.

## Sharing across laptops

```bash
git pull origin main
# the skills appear under .agents/skills/ automatically
```

There is no install step, global configuration or memory service. If two people add a skill, resolve the conflict like any other Git conflict and re-run the validator.

## Compatibility

Support for project-level skills varies by agent. Compatible clients that read the repository convention can discover `.agents/skills/` natively. Others need the user to point them at this directory or at `AGENTS.md`.

`AGENTS.md` explains the discovery and activation process for agents that require explicit instructions. It does not claim that a client supports a feature it does not have. When testing in a specific tool, state what you actually observed.

## References

- [Agent Skills specification](https://agentskills.io/specification)
- [Skill-creation best practices](https://agentskills.io/skill-creation/best-practices)
- [Project Intelligence index](../../docs/project-intelligence/README.md)
- [AGENTS.md](../../AGENTS.md)

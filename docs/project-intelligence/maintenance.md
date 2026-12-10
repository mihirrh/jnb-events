# Maintenance

Project Intelligence is only useful if it stays accurate. It is deliberately maintained by hand at meaningful checkpoints, not by recording every conversation or edit.

## Source of truth

1. **Source code and configuration** — the authority for what the site currently does.
2. **Project Intelligence** — the authority for established decisions, business requirements and intent.
3. **`README.md`** — the operating guide for humans.
4. Older design/handover documents — historical context only; verify before trusting.

If the knowledge base and the code disagree, inspect the code, fix the knowledge base, and record why the drift happened if it matters.

## When to update

Update the knowledge base when a change:

- Adds, removes or renames a page, route, collection or integration.
- Alters the tech stack, hosting, build or deployment.
- Changes security, access control, secrets or the enquiry flow.
- Changes a business rule, SEO strategy, local target or design-system token.
- Settles a meaningful architectural choice or rejects an approach for a reason worth remembering.
- Completes a roadmap item or discovers a significant known issue.

Do **not** update it for routine copy edits, dependency bumps, formatting or minor bug fixes. Those belong in Git history.

## What to update

| Change | Update |
| --- | --- |
| Routes, collections, build, deployment | [architecture.md](architecture.md), [tech-stack.md](tech-stack.md) |
| Business rules or content policy | [business-rules.md](business-rules.md) |
| Security, secrets, `/quote/` | [security.md](security.md) |
| Design tokens or accessibility | [design-system.md](design-system.md) |
| SEO, local pages, indexing | [seo/](seo/README.md) |
| A significant choice | A new [decision record](decisions/README.md) |
| A recurring specialist workflow | A skill in [`.agents/skills/`](../../.agents/skills/README.md) |
| Significant completed work | [work-log.md](work-log.md) |
| Defects, drift, constraints | [known-issues.md](known-issues.md) |
| Future work | [roadmap.md](roadmap.md) |
| A new area of knowledge | The index and the relevant document |

## Adding a decision record

Use [decision-template.md](decisions/decision-template.md). Add the next number, fill every section, and add it to the index. If it supersedes an earlier record, mark the old one `Superseded` and link both ways.

A decision is worth recording when it is likely to be questioned later or when violating it would be costly. "We used library X" is not enough; record the constraint and the alternatives.

## Removing obsolete knowledge

- Delete or rewrite sections that are no longer true; do not leave contradictory statements.
- If a fact is superseded, state the replacement in one sentence and link to it.
- Keep the migration manifest and decision records as history; do not rewrite them to pretend the past was different.
- Remove references to retired integrations, services or files. For the Agent Memory removal, see [migration-manifest.md](migration-manifest.md).

## Preventing duplication

- Prefer a short statement plus a link to the canonical document or source file.
- Do not copy large tables or code into multiple documents.
- Do not repeat the whole knowledge base in `AGENTS.md`; it points here.
- Do not duplicate project knowledge inside Agent Skills; skills link here and encode the procedure.
- If two documents need the same fact, put it in the most specific one and link from the other.
- Do not duplicate the README's operating instructions; link to it.

## Cross-laptop workflow

### Starting work

```bash
git pull origin main
```

Read [README.md](README.md), then the documents relevant to the task. Check [known-issues.md](known-issues.md) and [roadmap.md](roadmap.md) if the task touches them.

### Making changes

1. Inspect the existing implementation before editing.
2. Make the smallest change that satisfies the request.
3. Update the knowledge base as described above.
4. Run `npm run verify`.
5. Commit and push through the normal Git workflow.

### Merge conflicts in knowledge files

1. Read both versions in full; do not blindly accept one side.
2. Prefer the version confirmed against the current source code.
3. Keep compatible facts from both sides and merge duplicate sections.
4. Re-check links and run `npm run verify`.
5. If the conflict reflects a real disagreement about a decision, resolve it with the owner and add or amend a decision record.

Git is the only synchronisation mechanism. There is no memory server, database export or manual memory sync.

## Validation

`scripts/validate-intelligence.mjs` runs as part of `npm run verify`. It checks:

- Required files and decision records exist.
- Internal Markdown links resolve.
- Each decision record has the expected sections.
- `AGENTS.md` points at this knowledge base.
- No Agent Memory integration remains in the repository.
- No obvious secret has been added.

`scripts/validate-skills.mjs` also runs in `npm run verify`. It checks the eight project skills, their YAML frontmatter and naming, relative references, size limits and the same safety rules. See [`.agents/skills/README.md`](../../.agents/skills/README.md).

If a check fails, fix the document or the reference. Do not weaken the validator to hide a real problem.

## Agent-specific instruction files

`AGENTS.md` at the repository root is the cross-agent instruction file. It is read by OpenCode and is the standard place for Codex, Claude Code and other compatible agents to find project instructions. Do not create competing `CLAUDE.md`, Cursor rules or duplicated prompt files. If a tool does not read `AGENTS.md`, configure that tool to point at it rather than copying the knowledge base.

Reusable specialist workflows live in [`.agents/skills/`](../../.agents/skills/README.md). They are discovered by their `name` and `description`, loaded only when relevant, and link back to this knowledge base. Do not duplicate knowledge-base content into a skill or create a second knowledge base.

## Secrets

Never write secrets, tokens, passwords or private keys into these documents, `AGENTS.md`, tests or commits. Use the existing Cloudflare secret mechanism and git-ignored `.env` / `.dev.vars` files.

## Related

- [README.md](README.md)
- [decisions/README.md](decisions/README.md)
- [../AGENTS.md](../../AGENTS.md)

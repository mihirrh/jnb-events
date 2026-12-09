# ADR-0008: Replace server-based Agent Memory with Git-backed Project Intelligence

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The repository previously carried shared skills and documentation for a local Agent Memory server (`@agentmemory/agentmemory`) scoped to `jnb-events`. The knowledge was useful, but the integration had real costs:

- It required a running local daemon, an MCP connection and a per-machine secret.
- The coding environment ran in a sandbox without Node, so the recommended local bridge could not start.
- Automatic context injection returned nothing for this project; recall depended on the agent choosing to search.
- Most stored facts duplicated the README and source code.
- Knowledge did not travel with a clone, and stale entries were a liability.
- It added moving parts for a small static marketing site.

The owner wants any compatible agent, on any laptop, to understand the project from a fresh clone with no server, database, cloud service or API key.

## Decision

Replace the server-based system with a **Git-backed Project Intelligence knowledge base**:

- Markdown documents under `docs/project-intelligence/`.
- A concise `AGENTS.md` that points to the knowledge index and states the mandatory rules.
- A migration manifest and a private, out-of-repository backup of the original records.
- A dependency-free validator integrated into `npm run verify`.
- Removal of the Agent Memory skills, lockfile entries, setup documentation and repository-scoped integration references.

The local Agent Memory database itself is **not** deleted or modified by this decision; it remains a separate machine-level concern.

## Reasoning

- Git already synchronises code and documentation across laptops; no second transport is needed.
- Markdown is readable by humans and agents, diffable, reviewable and portable.
- Instructions loaded automatically by agents (AGENTS.md) are more reliable than a search the agent may skip.
- The knowledge is versioned with the code it describes, so drift is visible in review.
- Removing the daemon/MCP dependency eliminates a class of setup and availability failures.

## Alternatives considered

- **Keep Agent Memory and improve the integration** — rejected: does not solve cross-laptop portability or the missing-runtime problem, and still depends on an external service.
- **Write a custom MCP server or plugin for automatic recall** — rejected: more code and moving parts than the problem warrants.
- **Keep documentation only, with no agent instruction file** — rejected: agents will not reliably read it.
- **Store everything in one large file** — rejected: hard to navigate and review.

## Consequences

- Knowledge must be maintained deliberately; nothing captures it automatically.
- A code change that alters a decision requires a documentation update; see [../maintenance.md](../maintenance.md).
- The private backup and migration manifest preserve provenance without committing personal data.
- Future agents must treat this knowledge base as the authority for decisions, and source code as the authority for current behaviour.
- The local Agent Memory installation can be uninstalled separately, with explicit owner approval.

## Related

- [../README.md](../README.md)
- [../migration-manifest.md](../migration-manifest.md)
- [../maintenance.md](../maintenance.md)

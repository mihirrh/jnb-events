# Migration manifest

This records the December 2026 migration from the local, server-based Agent Memory installation to the Git-backed Project Intelligence system.

## Source

| Item | Value |
| --- | --- |
| Package | `@agentmemory/agentmemory` |
| Installed version | `0.9.35` |
| Endpoint | `http://localhost:3111/agentmemory` |
| Project scope | `jnb-events` |
| Export date | 2026-12-09 |
| Records returned for the project | 22 |
| Original records in scope | 21 |
| Additional record | 1 integration-audit record, not project knowledge |

The original local database was **not deleted or modified**. The server remained running throughout the migration.

## Private backup

The complete original records were exported outside the repository:

```
~/.local/share/jnb-events/project-intelligence-backup/2026-12-09T163839Z/
```

Contents:

- `memories-jnb-events.json` — all 22 project-scoped records with IDs, content, concepts, files, timestamps, type, strength, version and supersession metadata.
- `agentmemory-full-export.json` — the server's full export.
- `manifest.json` — count, source and sorted IDs.
- `SHA256SUMS` — checksums.

The directory is mode `700` and the files are mode `600`. The backup is private, outside Git, and contains no secret: a scan for API keys, tokens, private keys, bearer credentials and password assignments returned **0 findings**.

## Migration result

- **21 of 21 original records reviewed.**
- **21 of 21 original records migrated** into the knowledge base.
- **1 additional record not migrated** because it described the removed Agent Memory integration itself; its substance is preserved in [decisions/0008-git-backed-project-intelligence.md](decisions/0008-git-backed-project-intelligence.md) and this manifest.
- **0 records deleted or modified** in the original database.
- **0 secrets migrated.**

## Record-by-record mapping

| # | Original ID | Topic | Classification | Migrated to |
| --- | --- | --- | --- | --- |
| 1 | `mem_mxgbo2p2_bce979555ad6` | Business overview, goals, targets, brand | Permanent knowledge | [project-context.md](project-context.md) |
| 2 | `mem_mxgbo2pm_6f084865a40d` | Verified technology stack | Permanent knowledge | [tech-stack.md](tech-stack.md) |
| 3 | `mem_mxgbo2q5_fdb1d55c82bc` | Static Git-backed architecture, collections, routes | Permanent knowledge | [architecture.md](architecture.md) |
| 4 | `mem_mxgbo2r4_6be8c4110160` | Design system, colours, fonts, motion | Permanent knowledge | [design-system.md](design-system.md) |
| 5 | `mem_mxgbo2rn_441a27997679` | Completed features and content counts | Permanent knowledge | [architecture.md](architecture.md), [project-context.md](project-context.md) |
| 6 | `mem_mxgbo2s6_7352dc8d9906` | `/quote/` owner-only business rule | Permanent knowledge / business rule | [business-rules.md](business-rules.md), [security.md](security.md) |
| 7 | `mem_mxgbo2ss_e1253b3148b2` | `/quote/` password gate and cookie contract | Permanent knowledge / security | [security.md](security.md), [decisions/0003](decisions/0003-owner-only-quote-tool.md) |
| 8 | `mem_mxgbo2tc_5b3a0c448862` | Quote builder, pence maths and PDF | Permanent knowledge | [business-rules.md](business-rules.md), [architecture.md](architecture.md) |
| 9 | `mem_mxgbo2u0_7bd5d679fa10` | SEO implementation and metadata | Permanent knowledge | [seo/seo-strategy.md](seo/seo-strategy.md) |
| 10 | `mem_mxgbo2uk_4cd3e4ca3a7c` | Per-page structured data | Permanent knowledge | [seo/seo-strategy.md](seo/seo-strategy.md) |
| 11 | `mem_mxgbo2v4_5ef503c65a72` | Sitemap, robots, IndexNow, consoles | Permanent knowledge / decision | [seo/indexing.md](seo/indexing.md), [decisions/0005](decisions/0005-generated-robots-sitemap-llms.md) |
| 12 | `mem_mxgbo2vo_9a924d146002` | Local SEO, areas, target cities | Permanent knowledge / decision | [seo/local-seo.md](seo/local-seo.md), [decisions/0004](decisions/0004-local-seo-url-architecture.md) |
| 13 | `mem_mxgbo2wb_d1e4491ac1cd` | GEO/AEO, AI crawlers, `llms.txt`, FAQs | Permanent knowledge | [seo/geo-aeo.md](seo/geo-aeo.md) |
| 14 | `mem_mxgbo2wz_9fa9914c7557` | SEO audit scripts and CI guardrails | Permanent knowledge | [seo/seo-strategy.md](seo/seo-strategy.md) |
| 15 | `mem_mxgbo2xm_1421f1c9ef90` | Cloudflare security headers and enquiry API | Permanent knowledge / security | [security.md](security.md), [architecture.md](architecture.md) |
| 16 | `mem_mxgbo2y7_1a2b22403f9a` | Deployment, environment variables, domain | Permanent knowledge | [tech-stack.md](tech-stack.md), [security.md](security.md) |
| 17 | `mem_mxgbo2yw_92c61eca509b` | Content inventory | Permanent knowledge | [project-context.md](project-context.md) |
| 18 | `mem_mxgbo2zl_7bd99b89a2a5` | Documentation drift and stale `dist/` | Historical lesson | [known-issues.md](known-issues.md) |
| 19 | `mem_mxgbo30d_4ce9d94e51a3` | Outstanding and partially done work | Outstanding work | [roadmap.md](roadmap.md), [known-issues.md](known-issues.md) |
| 20 | `mem_mxgbo315_37493665235c` | Guardrails for future agents | Permanent knowledge | [business-rules.md](business-rules.md), [design-system.md](design-system.md) |
| 21 | `mem_mxgbpnju_44782b681d58` | Who may access `/quote/` | Permanent knowledge / business rule | [business-rules.md](business-rules.md), [security.md](security.md) |

Classification note: the original records contained no measured SEO results (rankings, impressions, traffic or experiment outcomes). Records 9–14 describe the implemented SEO system and are preserved as permanent knowledge; the experiment policy is recorded in [seo/seo-strategy.md](seo/seo-strategy.md).

## Additional record (not project knowledge)

| Original ID | Topic | Disposition |
| --- | --- | --- |
| `mem_mxgc3p1i_859e47cfa6f3` | Agent Memory integration audit (MCP config, Flatpak constraints, plugin, automatic-recall limitation) | **Not migrated as knowledge.** It describes infrastructure removed by [decisions/0008](decisions/0008-git-backed-project-intelligence.md). The migration and its reasoning are recorded there and in this manifest. |

## What was removed from the repository

- `.agents/skills/` — all 17 Agent Memory-provided skills.
- `skills-lock.json` — entries sourced from `rohitg00/agentmemory` (all entries).
- `docs/agentmemory.md` — replaced by this knowledge base.
- The Agent Memory setup section in `README.md` — replaced by a Project Intelligence pointer.
- Repository-level references to the old integration. Historical references are kept only in this manifest and ADR-0008.

The globally installed package, the local database, the host-level MCP configuration and the host secret were **not** touched. Those are machine-level concerns and require separate, explicit owner approval.

## Verification

- Original record count: 22 returned, 21 originals identified.
- Migration manifest IDs: 21 originals listed above.
- Private backup: exists, outside the repository, mode `700`/`600`.
- Secret scan: 0 findings.
- Original database: untouched.
- Knowledge base: created and linked from `AGENTS.md`.
- Repository scan: no remaining Agent Memory integration references outside this manifest and ADR-0008.

## Related

- [README.md](README.md)
- [decisions/0008-git-backed-project-intelligence.md](decisions/0008-git-backed-project-intelligence.md)

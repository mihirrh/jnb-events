---
name: code-review-release
description: Use before committing, reviewing a Git diff, validating a proposed change or preparing a release for JNB Events. Covers security, data exposure, regressions, builds, SEO/indexing, accessibility, performance, project checks and accurate reporting.
---

# Code review and release

Reviewing is a gate, not a summary. Find problems before they reach production, and report exactly what was and was not tested.

## When to use this skill

Activate when reviewing a branch or diff, validating a change before commit, preparing a release, checking that `/quote/` is still protected, or deciding whether work is ready to merge.

Combine with the specialist skills for the area under review: `cloudflare-pages-security`, `technical-seo`, `performance-accessibility`, `astro-development` or `jnb-brand-design`.

## Review process

1. **Inspect the branch and status.**
   ```bash
   git status
   git branch --show-current
   git diff --stat
   git diff
   ```
2. **Read the change, not just the summary.** Open the files that matter.
3. **Identify unrelated modifications** and flag them. Do not let unrelated work ride along silently.
4. **Check for security problems** first (see priority order).
5. **Check for regressions** against the existing architecture and content model.
6. **Run the project checks** that fit the change.
7. **Report results accurately**, including what could not be run.

## Review priority

1. **Security vulnerabilities** — access control, injection, unsafe HTML, secret exposure, fail-open behaviour.
2. **Data exposure** — quotation data, credentials, visitor details, internal paths or private configuration.
3. **Functional regressions** — broken pages, routes, forms, quote maths or content rendering.
4. **Broken builds** — type errors, schema failures, missing imports, invalid Astro.
5. **SEO/indexing regressions** — canonicals, metadata, structured data, sitemap, robots, noindex.
6. **Accessibility issues** — semantics, keyboard, focus, contrast, alt text, reduced motion.
7. **Performance issues** — payload growth, unoptimised images, new dependencies, CLS.
8. **Maintainability and code quality** — duplication, dead code, unclear naming.

## Security checklist

- `/quote/` still requires a valid session; the Cloudflare Function is unchanged or strengthened.
- `noindex` is not used as access control.
- No secret, token, password or private key appears in the diff.
- No quotation data or visitor detail is logged, exposed or committed.
- Same-origin checks, input limits and fail-closed behaviour are intact in Functions.
- No new public route exposes an internal tool.
- Dependencies and scripts have not been added without justification.

## Regression and quality checklist

- The change stays within the established architecture: static Astro, content collections, existing components and libs.
- No duplicate metadata, schema, robots/sitemap logic or styling system.
- Content schemas still pass; SEO titles ≤65 and descriptions ≤170.
- One `<h1>` per page; internal links resolve.
- The design system is preserved; gold remains an accent, photographs stay visible.
- Reduced motion and keyboard access still work.
- No unnecessary dependency, framework, analytics or paid service was added.
- The domain still comes from `site.config.mjs`; `PROJECT_CATEGORIES` stays in sync with `.pages.yml`.

## Checks to run

Use the project's own scripts rather than ad-hoc replacements:

```bash
npm run validate:skills
npm run validate:intelligence
npm run check
npm run build
npm run audit
npm run seo:verify
npm run verify
```

For visual, layout or interaction changes:

```bash
npm run check:layout
npm run check:fallbacks
npm run check:quote
```

These need Playwright Chromium (`npx playwright install chromium`). If the environment cannot run them, say so explicitly.

## Reporting

Use a clear, evidence-based format:

- **Verdict:** ready, ready with caveats, or blocked.
- **Findings:** severity, file/line, problem, impact, suggested fix.
- **Checks run:** exact command and result.
- **Checks not run:** command and reason.
- **Untested areas:** anything the review could not cover.
- **Residual risk:** what could still go wrong.

Never claim tests passed if they were not run. Never claim a visual or performance result you did not measure.

## Commit and release rules

- Do not commit, push, deploy or change production resources without explicit user approval.
- Do not amend, rebase, reset or discard user changes.
- Preserve existing stashes and uncommitted work.
- Do not include unrelated changes in a commit.
- Respect the repository's instruction files and the precedence in `AGENTS.md`.

## Release checklist

- [ ] Diff reviewed and scoped to the task.
- [ ] No secrets or private data.
- [ ] `/quote/` protection unchanged or stronger.
- [ ] Validators, type check and build pass.
- [ ] SEO/sitemap/robots checks pass.
- [ ] Accessibility and reduced-motion checks pass where relevant.
- [ ] No unexpected dependencies or configuration changes.
- [ ] Results reported accurately, including gaps.
- [ ] Explicit approval obtained before commit, push or deploy.

## References

- [Security](../../../docs/project-intelligence/security.md)
- [Business rules](../../../docs/project-intelligence/business-rules.md)
- [SEO strategy](../../../docs/project-intelligence/seo/seo-strategy.md)
- [Design system](../../../docs/project-intelligence/design-system.md)
- [Known issues](../../../docs/project-intelligence/known-issues.md)
- [AGENTS.md](../../../AGENTS.md)

# ADR-0002: Host on Cloudflare Pages with Pages Functions

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The site is static but needs two dynamic capabilities: password protection for `/quote/` and email delivery for the contact form. The project must avoid paid services, and the owner wants Git-driven deployment.

## Decision

Host on **Cloudflare Pages** with the static build output in `dist/`, and implement the two dynamic paths as **Cloudflare Pages Functions**:

- `functions/quote/[[path]].ts` — the `/quote/` password gate.
- `functions/api/enquiry.ts` — the contact-form email sender.

Configuration lives in `wrangler.jsonc` (`pages_build_output_dir: "dist"`, `compatibility_date: 2024-11-01`, `nodejs_compat`).

## Reasoning

- Cloudflare Pages provides static hosting, automatic builds on Git pushes, custom domains and preview deployments on a generous free tier.
- Pages Functions run at the edge before static assets, which is exactly what the quote gate needs.
- Secrets are managed in the Cloudflare dashboard and never enter the repository.
- `public/_headers` gives security headers, long-term asset caching and noindex on preview hosts.
- Cloudflare Email Sending covers the enquiry form without a separate email service.

## Alternatives considered

- **Netlify or Vercel** — viable technically, but the project already targets Cloudflare and its free limits; switching adds no value.
- **A VPS or container host** — rejected: server maintenance, patching, cost and operational risk for a static site.
- **GitHub Pages** — rejected: no equivalent first-class Functions layer or secret-backed password gate.
- **A separate backend service for email** — rejected: another dependency and possibly a paid service.

## Consequences

- Deployment and secrets are configured in Cloudflare; `wrangler.jsonc` and `.github/workflows/` document the setup.
- The quote gate depends on Cloudflare Pages Functions behaviour; do not migrate hosting without reimplementing and re-testing it.
- Preview hostnames are kept out of search results with `X-Robots-Tag: noindex`.
- Local Function testing requires `npm run build && npx wrangler pages dev dist` plus a git-ignored `.dev.vars`.

## Related

- [0001](0001-static-astro-generation.md)
- [0003](0003-owner-only-quote-tool.md)
- [../security.md](../security.md)

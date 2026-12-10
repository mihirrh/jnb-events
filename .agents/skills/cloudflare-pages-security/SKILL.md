---
name: cloudflare-pages-security
description: Use when working with Cloudflare Pages, Pages Functions, deployment configuration, DNS, caching, security headers, environment variables, secrets or protected routes such as /quote/. Covers access-control design, fail-closed behaviour, preview versus production and safe deployment practice.
---

# Cloudflare Pages and security

The site is static on Cloudflare Pages with two Pages Functions. The sensitive surface is small but critical: the owner-only `/quote/` builder and the enquiry endpoint. Both must fail closed.

## When to use this skill

Activate for Cloudflare Pages configuration, `wrangler.jsonc`, Pages Functions, environment variables and secrets, DNS/domain changes, redirects, caching, `public/_headers`, security headers, protected routes, rate limiting or deployment troubleshooting.

Always combine with `code-review-release` before committing a change to a Function or security configuration.

## Read first

- [security.md](../../../docs/project-intelligence/security.md) — access control, enquiry endpoint, headers and secrets.
- [architecture.md](../../../docs/project-intelligence/architecture.md) — hosting, Functions and data flows.
- [tech-stack.md](../../../docs/project-intelligence/tech-stack.md) — verified hosting and build configuration.
- [business-rules.md](../../../docs/project-intelligence/business-rules.md) — `/quote/` owner-only requirement.
- [ADR-0002](../../../docs/project-intelligence/decisions/0002-cloudflare-pages-hosting.md) and [ADR-0003](../../../docs/project-intelligence/decisions/0003-owner-only-quote-tool.md).

Inspect `wrangler.jsonc`, `functions/quote/[[path]].ts`, `functions/api/enquiry.ts`, `public/_headers`, `public/_redirects`, `site.config.mjs` and the deploy script.

## Architecture

- Cloudflare Pages builds the Astro static site into `dist/` (`pages_build_output_dir`).
- `output: 'static'`, no adapter, no SSR. Static HTML is served from the edge.
- `functions/quote/[[path]].ts` runs before static assets and protects everything under `/quote/`.
- `functions/api/enquiry.ts` handles `POST /api/enquiry` only.
- `nodejs_compat` is enabled with compatibility date `2024-11-01`.
- Pushes to the production branch auto-deploy; Pages CMS saves are Git commits that trigger a rebuild.
- A GitHub Actions workflow runs the verification suite on pushes and pull requests.

## `/quote/` security (critical)

- The password gate is the access control. `noindex` is **not** access control.
- `QUOTE_PASSWORD` is a Cloudflare secret; it is never in the repository.
- With no secret, the Function fails closed with `503`.
- The session is an HMAC-signed `__Host-jnb_quote` cookie: `HttpOnly`, `Secure`, `SameSite=Strict`, 12 hours.
- Changing the password invalidates all sessions.
- Cross-site POSTs are rejected when `Origin` does not match.
- Static quote assets are served only after session validation, with `Cache-Control: private, no-store` and `X-Robots-Tag: noindex, nofollow`.
- Never remove, bypass, weaken or replace the gate; never change the cookie contract, HMAC message, duration or fail-closed behaviour without explicit owner authorisation.
- Never link `/quote/` from public pages, navigation, the sitemap or marketing copy.
- A Cloudflare WAF rate-limiting rule on `/quote/*` is recommended but not yet configured. The 900ms delay is not a substitute.

## Enquiry endpoint rules

- Requires `CF_ACCOUNT_ID` and `EMAIL_API_TOKEN`; without them it returns `503` and the page points visitors to WhatsApp.
- Rejects cross-origin requests, enforces field limits, strips control characters and escapes HTML.
- Uses a honeypot field named `website`; filled means pretend success and send nothing.
- Logs status/error codes only, never visitor details or the token.
- Keep the `From` address derived from `site.config.mjs`.

## Secrets and environment variables

Configured in Cloudflare Pages, never in Git:

| Name | Purpose | If missing |
| --- | --- | --- |
| `CF_ACCOUNT_ID` | Cloudflare account for Email Sending | Enquiries return `503` |
| `EMAIL_API_TOKEN` | Email Sending API token | Enquiries return `503` |
| `ENQUIRY_TO` | Optional enquiry inbox override | Defaults to the verified inbox |
| `QUOTE_PASSWORD` | Quote password and HMAC key | `/quote/` returns `503` |
| `INSTAGRAM_ACCESS_TOKEN` | Optional build-time Instagram feed | Feed is hidden |
| `CF_PAGES_DEPLOY_HOOK` | Optional daily rebuild | No daily rebuild |

- Never hardcode, print, log, document or commit a secret value.
- Never put secrets in `.env.example`, tests, screenshots or error messages.
- `.env` and `.dev.vars` are git-ignored. Use `.dev.vars` for local Function testing.

## Headers, caching and redirects

- `public/_headers` sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and HSTS.
- Hashed `/_astro/*` assets are cached for one year as immutable.
- Preview hosts receive `X-Robots-Tag: noindex`; the custom domain is unaffected.
- `public/_redirects` preserves three legacy URLs with `301`s. Add a redirect instead of deleting a previously public URL.
- Do not add a redirect for `/sitemap.xml`; the generated endpoint must be served.

## Deployment and troubleshooting

- `npm run deploy` builds and runs `wrangler pages deploy dist`. Do not run it without explicit authorisation.
- `npm run build` must pass before any deploy.
- For a failed deploy, check the build log first, then environment variables, then the `dist/` output and `wrangler.jsonc`.
- Do not change production DNS, account settings, custom domains or deployment targets without explicit authorisation.
- Do not disable security controls to make a deployment work.

## Validate

```bash
npm run build
npm run verify
npm run check:quote   # drives the quote builder and validates the PDF (needs Playwright Chromium)
```

Function changes cannot be fully exercised by the static audits. State clearly what was and was not tested. Local Function testing requires `wrangler pages dev` and a git-ignored `.dev.vars`.

## References

- [Security](../../../docs/project-intelligence/security.md)
- [Architecture](../../../docs/project-intelligence/architecture.md)
- [Technology stack](../../../docs/project-intelligence/tech-stack.md)
- [Business rules](../../../docs/project-intelligence/business-rules.md)
- [ADR-0002](../../../docs/project-intelligence/decisions/0002-cloudflare-pages-hosting.md)
- [ADR-0003](../../../docs/project-intelligence/decisions/0003-owner-only-quote-tool.md)

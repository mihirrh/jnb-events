# Security

Security here is mostly **access control**, **secret handling** and **failing closed**. The website is static, so the attack surface is small, but two paths are sensitive: the owner-only `/quote/` builder and the enquiry endpoint.

## `/quote/` access control (critical)

The access control is the Cloudflare Pages Function `functions/quote/[[path]].ts`. It runs before any static asset, so the built quote page is only served to a request with a valid session.

| Property | Implemented behaviour |
| --- | --- |
| Secret | `QUOTE_PASSWORD`, configured in Cloudflare. Never in the repository. |
| Missing secret | Fails closed: every request gets `503` "The quote builder has not been set up yet." |
| Password check | Compares SHA-256 digests in constant time; caps input at 200 characters. |
| Session cookie | `__Host-jnb_quote`, value `<expiry>.<HMAC-SHA256(password, "jnb-quote:<expiry>")>`. |
| Cookie flags | `HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200` (12 hours). |
| Changing the password | Invalidates all existing sessions, because the password is the signing key. |
| Post sign-in | `303` redirect back to the requested quote path. |
| Wrong password | `900ms` delay, then a `401` sign-in page. |
| Cross-site POST | Rejected with `403` when an `Origin` header is present and does not match. |
| Response headers | `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`. |
| Sign-in page | Branded, itself `noindex, nofollow`. |
| Static asset delivery | Only fetched from `ASSETS` after the session is validated; response headers are re-applied. |

Local testing uses a git-ignored `.dev.vars` containing `QUOTE_PASSWORD`. Never put it in `.env.example`, documentation, tests or commits.

### Rules for future agents

- Never remove, bypass, weaken or replace the password gate.
- Never change the cookie contract, HMAC message, session duration or fail-closed behaviour without explicit owner authorisation.
- Never make `/quote/` public, link it from public pages, or rely on `noindex` for access control.
- Never move the quote builder to a public route or expose its PDF generation to unauthenticated users.
- If you add functionality under `/quote/`, it must remain behind this Function.
- A Cloudflare WAF rate-limiting rule on `/quote/*` is recommended but **not yet configured**; the Function's 900ms delay is not a substitute for edge rate limiting.

See [decisions/0003-owner-only-quote-tool.md](decisions/0003-owner-only-quote-tool.md).

## Enquiry endpoint

`functions/api/enquiry.ts` handles only `POST /api/enquiry`; other methods return `405`.

- Rejects cross-origin `Origin` headers with `403`.
- Requires `CF_ACCOUNT_ID` and `EMAIL_API_TOKEN`; without them it returns `503` and the form points visitors to WhatsApp.
- Validates `ENQUIRY_TO` (default `event.jnb@gmail.com`) as an email address.
- Uses a honeypot field named `website`: filled means pretend success, send nothing.
- Enforces field limits (name 120, phone 40, email 254, date 20, service 120, venue 200, message 5000).
- Strips control characters from single-line fields and escapes HTML in the email body.
- Requires a name, a message and a valid email.
- Sends through the Cloudflare Email Sending API with a 10-second timeout.
- Logs only status/error codes, never visitor details or the API token.
- Sends `From: contact@<site host>` using `site.config.mjs`; `reply_to` is the visitor's email.

## HTTP security headers

`public/_headers` applies to the Cloudflare Pages site:

```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

Hashed `/_astro/*` assets are cached for one year as immutable. `*.pages.dev` preview hosts receive `X-Robots-Tag: noindex`; the custom domain is unaffected.

## Secrets and environment variables

Configured in Cloudflare Pages, never in Git:

| Name | Required | Purpose | If missing |
| --- | --- | --- | --- |
| `CF_ACCOUNT_ID` | Yes, for enquiries | Cloudflare account for Email Sending | Enquiry form returns `503` |
| `EMAIL_API_TOKEN` | Yes, for enquiries | Email Sending API token | Enquiry form returns `503` |
| `ENQUIRY_TO` | Optional | Enquiry inbox override | Defaults to `event.jnb@gmail.com` |
| `QUOTE_PASSWORD` | Yes, for `/quote/` | Quote builder password and HMAC key | `/quote/` returns `503` |
| `INSTAGRAM_ACCESS_TOKEN` | Optional | Build-time Instagram feed | Feed is hidden |
| `CF_PAGES_DEPLOY_HOOK` | Optional, GitHub secret | Daily rebuild for Instagram | No daily rebuild |

`.env` and `.dev.vars` are git-ignored. Never commit secrets, tokens, passwords or private keys. Never write them into project documentation or agent memory.

## Repository boundary

The website does not ship any server database, admin session store or user accounts. The only authenticated surface is `/quote/`, and the only write path is the enquiry email. Keep it that way unless the owner explicitly asks for more.

## Related

- [business-rules.md](business-rules.md)
- [architecture.md](architecture.md)
- [decisions/0003-owner-only-quote-tool.md](decisions/0003-owner-only-quote-tool.md)

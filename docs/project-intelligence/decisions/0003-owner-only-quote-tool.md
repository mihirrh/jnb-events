# ADR-0003: Keep `/quote/` owner-only behind a Cloudflare password gate

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The owner needs an internal tool to build branded customer quotations and download PDFs. Customers must never access the builder; they receive only the finished PDF. The site is static, the project avoids paid services and databases, and `noindex` alone would not prevent access.

## Decision

Keep the quotation builder at the unlisted `/quote/` route and protect **everything under `/quote/`** with a Cloudflare Pages Function that requires `QUOTE_PASSWORD`. The Function:

- Fails closed when the secret is missing (`503`).
- Validates the password with a constant-time digest comparison.
- Issues an HMAC-signed, HttpOnly, Secure, SameSite=Strict `__Host-jnb_quote` cookie valid for 12 hours.
- Sends `noindex, nofollow` and `private, no-store` headers.
- Serves the static quote page only after the session is valid.

The PDF is generated client-side with PDFKit; nothing is uploaded or stored.

## Reasoning

- Edge enforcement is real access control; `noindex` only discourages indexing.
- A signed cookie avoids a database or session store and keeps the tool stateless.
- Using the password as the HMAC key means changing it invalidates every session.
- Failing closed prevents an accidentally public quote tool.
- Client-side PDF generation means customer data never leaves the owner's browser.

## Alternatives considered

- **Client-side password prompt** — rejected: the password and page would be in the public bundle.
- **HTTP Basic Auth** — rejected: weaker UX/control and not a first-class Pages feature here.
- **A public quote-request form** — rejected: it is the opposite of the requirement; the tool is owner-only.
- **A separate authenticated app or database** — rejected: over-engineered, adds cost and maintenance.
- **Relying on `noindex` only** — rejected: it does not stop access.

## Consequences

- The Function and its cookie contract are security-critical. Do not change them without explicit owner authorisation.
- `QUOTE_PASSWORD` must be set in Cloudflare before the tool is usable; it is still an owner task.
- A Cloudflare WAF rate-limiting rule on `/quote/*` is recommended to complete brute-force protection.
- The quote builder must remain unlinked, unindexed and out of the sitemap.
- The PDF builder, pence maths and CMS-editable wording must be preserved.

## Related

- [../security.md](../security.md)
- [../business-rules.md](../business-rules.md)
- [0002](0002-cloudflare-pages-hosting.md)

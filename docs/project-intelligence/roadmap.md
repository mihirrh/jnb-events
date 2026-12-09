# Roadmap and outstanding work

Verify items against current source and with the owner before acting. Nothing here is an authorisation to invent content or change security.

## Owner-supplied content and confirmations

| Item | Why it matters | Status |
| --- | --- | --- |
| Real event photography | Replace placeholder images on public project pages | In progress as events are completed |
| Confirm the final domain | `site.config.mjs` currently assumes `https://jnbevents.co.uk` | Open |
| Verify `ENQUIRY_TO` | Ensure enquiries reach the intended inbox | Open; defaults to `event.jnb@gmail.com` |
| Genuine testimonials | Only publish if real and permitted | Optional; none published |
| Privacy page read-through | Confirm wording is accurate | Open |
| Venue and capability statements | Confirm area-page claims | Open |
| Google Business Profile | Create or claim it and keep name/phone consistent | Open |
| Google Search Console / Bing Webmaster Tools | Submit the sitemap and monitor | Open |

## Security and operations

| Item | Why it matters | Status |
| --- | --- | --- |
| Set `QUOTE_PASSWORD` in Cloudflare | `/quote/` fails closed until it exists | Owner task |
| Add a Cloudflare WAF rate-limiting rule on `/quote/*` | Completes brute-force protection at the edge | Recommended, not configured |
| Keep `npm run verify` green | Protects SEO, accessibility and build quality | Ongoing |

## Product and marketing ideas (not commitments)

- Optional privacy-friendly analytics (for example Plausible or Fathom). This was deliberately omitted to avoid a cookie banner; adding it needs owner approval and a privacy review.
- A "Leave us a Google review" action. Not built.
- Further SEO experiments: titles, internal links, local page depth and structured-data refinements. Treat each as a measured experiment and record the result.
- Replace placeholder photography and expand real project case studies as events are completed.
- Review whether any thin gallery categories should stay noindex as the portfolio grows.

## Explicit non-goals

- No public quotation form or customer portal.
- No e-commerce, booking engine or accounts.
- No invented reviews, awards or credentials.
- No weakening of `/quote/` access control.
- No paid services or analytics without explicit owner approval.

## How to use this roadmap

Pick only work the owner has asked for. When an item is completed, update this file and add a [work-log](work-log.md) entry. When a decision changes, add or amend a [decision record](decisions/README.md).

## Related

- [known-issues.md](known-issues.md)
- [business-rules.md](business-rules.md)
- [security.md](security.md)

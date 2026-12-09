# ADR-0007: Make WhatsApp the primary conversion and omit analytics

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

The business runs on personal conversations. The owner wants enquiries through WhatsApp, does not want to pay for analytics and wants to avoid a cookie banner. The website is a marketing and lead-generation site, not an online shop.

## Decision

- Make WhatsApp the primary call to action throughout the site, with pre-filled messages per service and area.
- Keep the contact form as a secondary route that fails gracefully to WhatsApp.
- Do not add analytics, advertising pixels or tracking scripts.
- Use static content with no cookie-based personalisation.

## Reasoning

- WhatsApp matches how the owner actually converts enquiries and is familiar to the audience.
- Avoiding analytics removes a consent banner, a performance cost and a third-party dependency.
- No personalisation means every visitor and crawler sees the same content, which helps SEO and GEO.
- The approach is free and privacy-friendly.

## Alternatives considered

- **Form-first conversion** — rejected: slower and less natural for the audience; the form remains as a fallback.
- **Google Analytics / GA4** — rejected: consent banner, weight, privacy trade-offs.
- **A privacy-friendly analytics service (Plausible/Fathom)** — deliberately not implemented; it remains an optional future recommendation.
- **Call tracking or ad pixels** — rejected: cost, privacy and complexity.

## Consequences

- Success must be measured externally: WhatsApp enquiries, Google Search Console, Bing Webmaster Tools and the owner's records.
- Do not claim conversion improvements without evidence.
- Adding analytics later requires owner approval and a consent/privacy review.
- Keep the WhatsApp number and pre-filled messages consistent and correct.

## Related

- [../project-context.md](../project-context.md)
- [../business-rules.md](../business-rules.md)
- [../roadmap.md](../roadmap.md)

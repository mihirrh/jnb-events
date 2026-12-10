---
name: local-seo-content
description: Use when creating or improving JNB Events service pages, regional landing pages under /areas/, location-specific content or local SEO plans for Leicester, Birmingham, London, Nottingham, Coventry, Milton Keynes and nearby areas. Covers local intent, unique content, internal linking, truthful venue references and doorway-page avoidance.
---

# Local SEO content

JNB Events targets Leicester and Leicestershire first, then Birmingham, Coventry, Nottingham, London, Milton Keynes and the wider UK. Local pages are a core acquisition route, but they must be genuinely useful and factually safe.

## When to use this skill

Activate for new or revised service pages, area landing pages, city-specific copy, venue references, local keyword targeting, local internal linking or a local SEO plan.

Combine with `technical-seo` for metadata and schema, `astro-development` for implementation, `geo-aeo-optimisation` for answer-engine visibility, and `code-review-release` before committing.

## Read first

- [project-context.md](../../../docs/project-intelligence/project-context.md) — services, locations and content inventory.
- [seo/local-seo.md](../../../docs/project-intelligence/seo/local-seo.md) — the implemented area-page model.
- [seo/seo-strategy.md](../../../docs/project-intelligence/seo/seo-strategy.md) — metadata, schema and quality gates.
- [business-rules.md](../../../docs/project-intelligence/business-rules.md) — truthfulness and conversion rules.
- [ADR-0004](../../../docs/project-intelligence/decisions/0004-local-seo-url-architecture.md) — why local URLs are structured this way.

Inspect `src/content/areas/`, `src/content/services/`, `src/content/projects/` and `src/pages/areas/[...slug].astro` before proposing changes.

## URL and content model

- Area routes are `/areas/<city>/<service>/`, driven by the collection id (`city/service`).
- Adding `src/content/areas/<city>/<service>.md` creates the page; no code change is needed.
- Existing pages: Leicester, Birmingham, London, Milton Keynes (mandap hire), Coventry and Nottingham (wedding décor).
- Area content includes `city`, `region`, `serviceType`, `h1`, `summary`, `lead`, `distanceNote`, images, venues, key features, four FAQs, a WhatsApp message and SEO fields.

## Required content standards

Every location page must provide genuine value to someone searching for that service in that area.

- **Match search intent.** Understand whether the searcher wants hire, inspiration, pricing guidance or a local supplier, and answer that intent directly.
- **Be specific.** Reference the service, the area, practical coverage and what the customer can expect. Generic copy with the city name swapped in is not acceptable.
- **Use real local context.** Venue references must be confirmed by the owner. Do not fabricate venues, addresses, partnerships, local landmarks or completed events.
- **Show relevant work only.** Area pages surface gallery projects whose `location` matches the city or region. Do not claim a city unless a project or the owner supports it.
- **Keep facts consistent.** Business name, phone number, service areas and contact details must match `src/content/settings/site.yaml`, the Google Business Profile and social profiles.
- **Write unique FAQs.** Four useful, non-duplicated questions and answers per area page. They also emit `FAQPage` schema.
- **Use a clear conversion path.** A pre-filled WhatsApp message and a visible contact route, without pressure or invented urgency.
- **Keep metadata unique.** Title ≤65 characters, description ≤170, one `<h1>`, self-canonical with trailing slash.

## Internal linking

- Link each area page to its service page and to relevant gallery projects.
- Link service pages to relevant area pages where coverage is genuine.
- Use descriptive anchor text, not "click here".
- Keep the Areas navigation entry in `src/lib/nav.ts`.
- Do not create circular or duplicate location URLs to chase keywords.

## Avoid

- **Doorway pages** whose only purpose is to rank for a place name.
- **Duplicate templates** that repeat the same copy with only the city changed.
- **Keyword stuffing** or unnatural location lists.
- **Fabricated** venues, reviews, testimonials, partnerships, addresses or event history.
- **Thin pages** with no evidence of service in that area.
- **Competing pages** for the same city and service.

## Process for a new area page

1. Confirm the owner actually serves the area and has relevant work or a credible reason to rank there.
2. Check whether a page already exists for that city/service combination.
3. Choose the matching service page and confirm its slug.
4. Draft unique copy grounded in verified facts and confirmed venues.
5. Add the Markdown file under `src/content/areas/<city>/`.
6. Add four useful FAQs and a WhatsApp message.
7. Set unique SEO title and description within the schema limits.
8. Run the checks below.
9. Record the change in [work-log.md](../../../docs/project-intelligence/work-log.md) and measure it in Search Console.

## Validate

```bash
npm run check
npm run build
npm run audit
npm run seo:verify
npm run verify
```

The build validates the content schema. The audits check metadata, headings, schema, links, sitemap inclusion and noindex rules.

## References

- [Project context](../../../docs/project-intelligence/project-context.md)
- [Local SEO](../../../docs/project-intelligence/seo/local-seo.md)
- [SEO strategy](../../../docs/project-intelligence/seo/seo-strategy.md)
- [Business rules](../../../docs/project-intelligence/business-rules.md)
- [ADR-0004](../../../docs/project-intelligence/decisions/0004-local-seo-url-architecture.md)
- [Work log](../../../docs/project-intelligence/work-log.md)

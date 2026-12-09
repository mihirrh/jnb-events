# ADR-0004: Use `/areas/<city>/<service>/` for local SEO

- **Date:** 2026-12-09
- **Status:** Accepted
- **Deciders:** Owner / maintainers

## Context

JNB Events wants to rank for local wedding-service searches in Leicester and surrounding markets without creating doorway pages or false claims of work in cities it has not served. The business offers different lead services in different places (for example mandap hire in Leicester, wedding stage and décor in Coventry).

## Decision

Model local SEO with an `areas` content collection and generate pages at:

```
/areas/<city>/<service>/
```

Each entry supplies the city, region, service type, custom H1, copy, venue cards, key features, four FAQs, WhatsApp message and SEO fields. The route is derived from the collection entry id. Area pages only display gallery projects whose `location` matches the city or region.

## Reasoning

- The hierarchy is explicit and readable for users and crawlers.
- One page per genuine city/service combination avoids near-duplicate city pages.
- The collection keeps local content editable in Pages CMS without code.
- Matching projects by `location` prevents unsupported claims of local work.
- The URL pattern is stable, so existing links do not need to change when copy is edited.

## Alternatives considered

- **City-only pages** (`/areas/leicester/`) — rejected: less specific and harder to target distinct services.
- **Query-string pages** (`/areas?city=leicester`) — rejected: poor canonicalisation and weaker SEO.
- **One large "areas we cover" page** — rejected: cannot target service/city intent.
- **Generated suburb or postcode pages** — rejected: thin, doorway-like and potentially misleading.

## Consequences

- Adding a new area requires genuine coverage and a new content entry; do not mass-generate pages.
- Venue and capability statements need owner confirmation.
- Service page titles and area pages must stay consistent and non-duplicative.
- `dist/` may contain stale area routes; never infer coverage from it.

## Related

- [../seo/local-seo.md](../seo/local-seo.md)
- [../business-rules.md](../business-rules.md)
- [0009](0009-indexing-guardrails.md)

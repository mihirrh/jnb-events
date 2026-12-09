# Local SEO

Local SEO is implemented through the `areas` content collection and generated `/areas/` landing pages. The model is deliberately conservative: a city is only claimed when the content and matched projects support it.

## URL architecture

Routes follow:

```
/areas/                       # areas index
/areas/<city>/<service>/      # e.g. /areas/leicester/mandap-hire/
```

The route is driven by the collection entry id (`city/service`). Adding a Markdown file under `src/content/areas/<city>/` creates the page; no code change is needed.

## Current area pages

| City | Region | Service focus | Source file |
| --- | --- | --- | --- |
| Leicester | Leicestershire & East Midlands | Mandap hire | `src/content/areas/leicester/mandap-hire.md` |
| Birmingham | West Midlands | Mandap hire | `src/content/areas/birmingham/mandap-hire.md` |
| London | Greater London & Home Counties | Mandap hire | `src/content/areas/london/mandap-hire.md` |
| Milton Keynes | Buckinghamshire & Home Counties | Mandap hire and décor | `src/content/areas/milton-keynes/mandap-hire.md` |
| Coventry | Warwickshire & West Midlands | Wedding stage and décor | `src/content/areas/coventry/wedding-decor.md` |
| Nottingham | Nottinghamshire & East Midlands | Wedding décor and mandaps | `src/content/areas/nottingham/wedding-decor.md` |

The `/areas/` index targets Leicester, Birmingham, London, Nottingham, Coventry and the UK. Navigation includes "Areas".

## Page content

Each area page contains:

- `city`, `region` and `serviceType`
- A custom `h1`
- `summary`, `lead` and `distanceNote`
- A hero image and optional second image, with alt text
- Venue cards
- Key features
- Four FAQs (which also emit `FAQPage` structured data)
- A pre-filled WhatsApp message
- SEO title and description

## Truthfulness rules

Area pages show **only** gallery projects whose `location` matches the city or region (case-insensitive substring match against `city` or `region`). This prevents false claims of local work.

- Do not claim a city or venue unless the owner has confirmed it.
- Do not add a new area page for a city with no genuine service coverage or work evidence.
- Do not duplicate an area page under a second URL to chase keywords.
- Venue and capability statements must be confirmed; the owner still needs to review them.

## Service-page local targeting

Service page SEO titles also target Leicester, Birmingham, the Midlands and the UK where appropriate (for example "Mandap Hire Leicester & UK"). Keep titles unique and within 65 characters.

## Known stale output

`dist/` is gitignored and may contain old Derby, Northampton or guides routes that have no source. Never infer routes or area coverage from `dist/`; run a build.

## Related

- [seo-strategy.md](seo-strategy.md)
- [geo-aeo.md](geo-aeo.md)
- [../decisions/0004-local-seo-url-architecture.md](../decisions/0004-local-seo-url-architecture.md)
- [../project-context.md](../project-context.md)

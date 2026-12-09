# Project context

## Business

**JNB Events** is a Leicester-based luxury Asian wedding and events company. It designs and delivers:

- Mandaps, stages and ceremony structures
- Wedding décor and venue styling
- Civil ceremony décor
- Haldi and Mehndi décor
- Reception décor and centrepieces
- DJ and entertainment
- Sparklers, smoke and special effects
- Dance floors and lighting
- Outdoor lighting
- Bespoke packages

The business serves couples and families planning Asian weddings and celebrations, and works with venues and event organisers. Its home market is Leicester and Leicestershire; it also serves Birmingham, Coventry, Nottingham, London, Milton Keynes and the wider UK.

## Website purpose

The website is a static marketing and lead-generation site. Its north-star conversion is a **WhatsApp enquiry**; the contact form is a secondary route. It is not an e-commerce site, not a booking system and not a customer portal.

Objectives:

1. Present the business and its services credibly and beautifully.
2. Show real work through the gallery and service pages.
3. Rank for relevant local wedding-service searches.
4. Convert interest into a WhatsApp conversation with the owner.
5. Let the owner update content without code, through Pages CMS.

## Brand positioning

Premium, design-led and editorial. The visual language is cream paper, near-black ink, editorial serif typography and restrained antique-gold detail. It should feel considered and luxurious, never like a generic template, and never like a discount directory listing.

The owner has explicitly chosen:

- A no-code CMS workflow.
- No paid services.
- No analytics or advertising trackers (so no cookie banner is needed).
- No invented marketing claims.

## Target locations

Verified against the `areas` content collection:

| City | Region | Page focus |
| --- | --- | --- |
| Leicester | Leicestershire & East Midlands | Mandap hire |
| Birmingham | West Midlands | Mandap hire |
| London | Greater London & Home Counties | Mandap hire |
| Milton Keynes | Buckinghamshire & Home Counties | Mandap hire and décor |
| Coventry | Warwickshire & West Midlands | Wedding stage and décor |
| Nottingham | Nottinghamshire & East Midlands | Wedding décor and mandaps |

Routes follow `/areas/<city>/<service>/`, for example `/areas/leicester/mandap-hire/`. See [seo/local-seo.md](seo/local-seo.md).

## Content inventory

Verified against `src/content/`:

- **11 services**: Mandaps & Stages, Décor, Haldi Ceremony Décor, Mehndi Décor, Civil Ceremony Décor, Reception Décor & Centrepieces, DJ & Entertainment, Sparklers, Smoke & Special Effects, Dance Floor & Lighting, Outdoor Lighting, Packages.
- **12 gallery projects**, all published; 11 are featured on the homepage.
- **9 project categories**: Mandaps & Stages, Civil Ceremony, Reception & Centrepieces, Décor, Haldi Ceremony, Mehndi Décor, DJ & Entertainment, Special Effects, Dance Floor & Lighting.
- **6 area pages**, each with four FAQs.
- **Testimonials**: only a sample entry exists and it is unpublished, so the homepage testimonials section hides itself.

Photography is partly placeholder material while real event photography is supplied. Placeholder pages are public and should be replaced through Pages CMS, not hidden or faked. Hero and brand assets are generated from the supplied logo by `scripts/build-brand.mjs`.

## Commercial and content truth rules

- Only owner-supplied facts may be published. Never invent reviews, ratings, awards, years in business, insurance, risk assessments or venue claims.
- Only claim a city or region when the project's `location` field supports it, and only state venue capabilities that have been confirmed.
- Keep the phone number, business name and service areas consistent with the Google Business Profile and social profiles.
- The final domain is still to be confirmed; `site.config.mjs` currently uses `https://jnbevents.co.uk` as an assumption.

## Success signals

The project does not embed analytics. Success is judged externally through WhatsApp enquiries, search-console impressions and clicks, and the owner's own enquiries. Do not claim that pages are indexed, ranking or converting without evidence from Google Search Console, Bing Webmaster Tools or the owner.

## Related

- [business-rules.md](business-rules.md)
- [seo/local-seo.md](seo/local-seo.md)
- [architecture.md](architecture.md)
- [`README.md`](../../README.md)

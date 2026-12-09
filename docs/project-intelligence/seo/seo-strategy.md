# SEO strategy and implementation

SEO is deliberately designed into the site, not bolted on. It is also **still experimental**: the owner is testing what works. Preserve the existing architecture and treat changes as measurable experiments.

## Metadata and head

`src/components/SEO.astro` emits:

- A unique `<title>` and meta description.
- A self-referential canonical URL built from the current pathname and `site.config.mjs`.
- `robots` = `index, follow, max-image-preview:large` by default, or `noindex, follow` when a page opts out.
- Open Graph tags: `site_name`, `locale=en_GB`, `type`, `title`, `description`, `url`, and a 1200×630 image with dimensions and alt text.
- Twitter card tags (`summary_large_image` when an image exists).

`src/layouts/BaseLayout.astro` sets `lang="en-GB"`, a theme colour, a Bing Webmaster verification meta tag, font preloads, and **LocalBusiness + WebSite JSON-LD on every page**.

Content schemas enforce `title` ≤65 and `description` ≤170 characters, so the CMS cannot silently create overlong metadata.

## Structured data

`src/lib/schema.ts` builds:

- `LocalBusiness`
- `WebSite`
- `Service`
- `FAQPage`
- `BreadcrumbList`
- `ImageGallery`
- `ItemList`
- `AboutPage`
- `ContactPage`

Per-page usage (verified in the page files):

| Page | Structured data |
| --- | --- |
| Every page | `LocalBusiness` + `WebSite` |
| Homepage | `ItemList` of services |
| Services index | `BreadcrumbList` + `ItemList` |
| Service detail | `Service` + `BreadcrumbList`, plus `FAQPage` when the service has FAQs |
| Gallery index | `BreadcrumbList` |
| Gallery project | `ImageGallery` + `BreadcrumbList`; `noindex` when unpublished |
| Gallery category | `BreadcrumbList`; `noindex` when fewer than two published projects |
| Areas index | `BreadcrumbList` |
| Area detail | `Service` (e.g. "Mandap Hire in Leicester") + `FAQPage` + `BreadcrumbList` |
| About | `AboutPage` + `FAQPage` + `BreadcrumbList` |
| Contact | `ContactPage` + `BreadcrumbList` |

`LocalBusiness` includes only owner-supplied facts: name, alternate name, description, slogan, URL, telephone, optional email, image, logo, price range, currencies/payment, postal address, geo coordinates, contact point, areas served, offer catalogue, known topics and social profiles. **No ratings, review counts, awards, years in business or invented credentials.**

## Canonicals and internal linking

- Canonicals are self-referential and include the trailing slash.
- Navigation lives in `src/lib/nav.ts`: Home, Services, Gallery, Areas, About, Contact.
- Service pages link to related gallery categories; area pages show only projects whose `location` matches the city/region; breadcrumbs are emitted on inner pages.
- The gallery is linked from service and area pages, and the homepage features 11 projects.

## Generated endpoints

| Endpoint | Source | Purpose |
| --- | --- | --- |
| `/sitemap.xml` | `src/pages/sitemap.xml.ts` | Every indexable page, no `lastmod` |
| `/robots.txt` | `src/pages/robots.txt.ts` | Crawler allowlist and sitemap reference |
| `/llms.txt` | `src/pages/llms.txt.ts` | AI-discovery summary generated from content |

Do **not** add static `public/robots.txt` or `public/llms.txt` files; they would shadow the generated endpoints. Do not add a redirect for `/sitemap.xml`; the generated page must be served.

See [indexing.md](indexing.md) and [geo-aeo.md](geo-aeo.md).

## Quality gates

`npm run verify` runs:

1. `scripts/validate-intelligence.mjs` — knowledge-base integrity.
2. `astro check` — types and content schemas.
3. `scripts/audit-dist.mjs` — every built HTML page: one H1, no heading skips, unique titles/descriptions, canonical, OG/Twitter, `lang=en-GB`, valid JSON-LD with LocalBusiness, image alt/width/height/srcset, broken internal links/anchors, safe `target=_blank`, JS payload, noindex-vs-sitemap consistency, robots sitemap line.
4. `scripts/seo-verify.mjs` — serves `dist/` locally and checks route statuses, content types, self-canonicals, duplicate titles/canonicals, noindex/sitemap agreement, JSON-LD parsing, images, internal/incoming links and response headers.

CI runs the same suite in `.github/workflows/verify.yml` on pushes to `main` and pull requests.

## Experiments and evidence

SEO is explicitly experimental. When changing titles, descriptions, internal links, structured data or local pages:

1. State the hypothesis and the pages affected.
2. Make the smallest change that tests it.
3. Run `npm run verify`.
4. Record the change in [../work-log.md](../work-log.md).
5. Measure in Google Search Console / Bing Webmaster Tools over a meaningful window.
6. Record the result or leave a clear follow-up in [../roadmap.md](../roadmap.md).

Do not claim a ranking, indexing or traffic improvement without search-console evidence.

## Related

- [local-seo.md](local-seo.md)
- [geo-aeo.md](geo-aeo.md)
- [indexing.md](indexing.md)
- [../decisions/0005-generated-robots-sitemap-llms.md](../decisions/0005-generated-robots-sitemap-llms.md)

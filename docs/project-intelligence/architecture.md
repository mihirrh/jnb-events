# Architecture

JNB Events is a **static, Git-backed website**. There is no server-side application, database or CMS backend of its own. Content is committed to Git, Cloudflare Pages builds the site, and two small Cloudflare Functions handle the only dynamic paths.

## Rendering model

- Astro builds every page to static HTML in `dist/`.
- `output: 'static'`, no adapter, no SSR.
- `trailingSlash: 'always'` and `build.format: 'directory'`, so public URLs end in `/`.
- Images are optimised at build time by Sharp.
- Client-side JavaScript is limited to small enhancements, the Instagram/layout behaviour and the owner-only quote builder.

## Content model

Content lives in `src/content/` as Markdown and YAML, validated by Zod schemas in `src/content.config.ts`. Collections:

| Collection | Files | Purpose |
| --- | --- | --- |
| `settings` | `src/content/settings/site.yaml` | Business name, contact details, service areas, social links, logo |
| `home` | `src/content/pages/home.yaml` | Homepage sections, hero, mandap explorer, CTAs |
| `about` | `src/content/pages/about.md` | About page copy and FAQs |
| `contact` | `src/content/pages/contact.md` | Contact page copy |
| `pages` | `services.md`, `gallery.md`, `privacy.md`, `terms.md` | Simple page copy and SEO fields |
| `quote` | `src/content/pages/quote.yaml` | Default line items, discount/VAT settings and PDF wording for the owner tool |
| `services` | `src/content/services/*.md` | Service pages, FAQs and SEO |
| `projects` | `src/content/projects/*.md` | Gallery projects, categories, photos and publish state |
| `testimonials` | `src/content/testimonials/*.yaml` | Optional published testimonials |
| `areas` | `src/content/areas/**/*.md` | Location landing pages with venues and FAQs |

Pages CMS edits exactly these files. A CMS save is a Git commit, which triggers a Cloudflare Pages rebuild. The schemas enforce SEO title/description lengths and other content constraints.

## Routes

Public, indexable routes:

- `/`
- `/about/`
- `/contact/`
- `/services/` and `/services/<service>/` (11 services)
- `/gallery/`, `/gallery/<project>/` (12 projects) and `/gallery/category/<category>/`
- `/areas/` and `/areas/<city>/<service>/` (6 area pages)
- `/privacy/`
- `/terms/`
- `/sitemap.xml`, `/robots.txt`, `/llms.txt` (generated endpoints)

Non-public or non-indexable:

- `/404` — error page.
- `/quote/` — internal owner-only quotation builder; protected by a Cloudflare Function and excluded from the sitemap.
- `/instagram/<id>.webp` — generated Instagram image endpoint.
- `/gallery/category/<category>/` — `noindex` when the category has fewer than two published projects.

Static redirects in `public/_redirects` preserve three legacy URLs with 301s.

## Cloudflare Functions

Two functions run at the edge:

1. **`functions/quote/[[path]].ts`** — the password gate for everything under `/quote/`. It runs before static assets, fails closed, and issues an HMAC-signed `__Host-jnb_quote` session cookie. See [security.md](security.md).
2. **`functions/api/enquiry.ts`** — handles `POST /api/enquiry` only. It checks same-origin requests, rejects honeypot submissions, enforces field limits, sanitises input, validates the email, and sends the enquiry through Cloudflare Email Sending. It fails closed with `503` if the required secrets are missing and never logs visitor details.

## Shared code

`src/lib/` contains the shared logic:

- `content.ts` — collection querying and helpers.
- `schema.ts` — JSON-LD builders (LocalBusiness, WebSite, Service, FAQPage, BreadcrumbList, ImageGallery, ItemList, AboutPage, ContactPage).
- `quote.ts` — pence-based quotation maths (single source of truth), strict GBP price parsing (`priceInputError`/`parsePence`: at most two decimal places, no rounding — invalid input is rejected before it can reach totals or the PDF), and the optional `QuoteItem.group` metadata that marks package rows.
- `quote-pdf.ts` — client-side PDFKit document builder; prints a Package details section (each package as a grouped panel via `quoteBlocks()`) followed by an Additional items section.
- `../components/QuotePackage.astro` — the package card template the quote builder clones for each selected package (name, manual price, grouped inclusions, restore and remove controls).
- `../data/quote-packages.ts` — price-free package presets (main item name plus complimentary inclusions) for the quote builder.
- `categories.ts` — `PROJECT_CATEGORIES`, kept in sync with `.pages.yml`.
- `nav.ts` — primary navigation.
- `instagram.ts` — optional build-time Instagram fetch and image re-encoding.
- `brand-paths.ts`, `motif.ts`, `plates.ts`, `text.ts`, `contact.ts` — brand, motif, image-plate and text helpers.

Key UI components include `SEO.astro`, `BaseLayout.astro`, `Header.astro`, `Footer.astro`, `Img.astro`, `ProjectCard.astro`, `ServiceCard.astro`, `Testimonials.astro`, `InstagramFeed.astro`, `MandapExplorer.astro`, `PetalCanvas.astro`, `Motif.astro`, `WhatsAppButton.astro` and `QuoteRow.astro`.

## Data flows

### Content edit

1. Owner edits a page in Pages CMS.
2. Pages CMS commits the Markdown/YAML change to GitHub.
3. Cloudflare Pages rebuilds the static site.
4. The change is live after the build completes.

### Enquiry

1. Visitor submits the contact form.
2. The browser posts to `/api/enquiry`.
3. The Function validates and sanitises the request.
4. Cloudflare Email Sending delivers it to the configured inbox.
5. If secrets are missing, the form fails closed and points the visitor to WhatsApp.

### Quotation

1. The owner signs in to `/quote/` through the Cloudflare password gate.
2. The page loads CMS-configured defaults and the six starting individual items.
3. Section 02 is split in the page: a **Packages** section (a searchable, expandable checkbox list of active package presets — first four by default, search over names/descriptions, show-all/fewer toggle, selection count and one Add button — then one card per selected package with a manual price, collapsible grouped inclusions, restore and remove controls) above an **Individual items** section (the defaults, manual services, Add line item). Preset details for adding cards are read from the rendered option rows' `data-package-*` attributes, so selection survives filtering and collapsing. `readPackages()` and `readIndividuals()` read the two collections separately; `readItems()` concatenates them for the one combined calculation.
4. All edits and totals are calculated in the browser using whole pence.
5. Downloading the PDF lazily imports PDFKit and paints a branded A4 document: cover, about us, Event Details (a Package details section drawn as grouped panels, then an Additional items section) and the important notice.
6. Nothing is uploaded or stored; the PDF is generated locally in the browser.

### Instagram (optional)

At build time, `src/lib/instagram.ts` may fetch recent media using `INSTAGRAM_ACCESS_TOKEN`, re-encode images with Sharp and emit local WebP files. Without the token, the feed is hidden. The token is never exposed to visitors.

## Feature status

**Implemented:** all public pages, 11 service pages, 12 gallery projects, category archives, 6 area pages, CMS-driven homepage, mandap explorer, Instagram feed, WhatsApp CTAs, enquiry form, quote builder and PDF, generated sitemap/robots/llms, structured data, SEO audit scripts and CI.

**Partial or owner-dependent:** real photography (placeholders remain), testimonials (sample unpublished), final domain confirmation, enquiry inbox confirmation, quote password configuration, Cloudflare WAF rate limiting.

**Planned or recommended, not built:** optional privacy-friendly analytics, a "Leave us a Google review" action, and any further SEO experiments. See [roadmap.md](roadmap.md).

## Related

- [tech-stack.md](tech-stack.md)
- [security.md](security.md)
- [seo/seo-strategy.md](seo/seo-strategy.md)
- [`README.md`](../../README.md)

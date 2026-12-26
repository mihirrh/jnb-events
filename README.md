# JNB Events website

Static website for **JNB Events** (décor, DJ and mandaps - Leicester, covering Leicestershire and the UK).

- **Astro 7** (static output, no adapter, no SSR) + **Tailwind CSS 4** + a small design-system stylesheet
- **Pages CMS** (Git-backed) edits all content - no code needed for day-to-day changes
- Deploys to **Cloudflare Pages**
- No paid services required

> **Photography in progress:** some project entries still use generated placeholder images. They are published as normal gallery pages; replace their photos through Pages CMS whenever real event photography is ready. No testimonials are published, no reviews/awards/years-in-business are claimed anywhere. Do not add invented credentials, insurance or risk-assessment claims.

> **Documentation:** this README is the operating guide. `MASTER_PROMPT.md`, `PRD.md`, `WEBSITE_OVERVIEW.md` and the other setup notes are design/handover records; where they differ from this README or the code, **the code and this README win**. Coding agents should start from [`AGENTS.md`](AGENTS.md), then the Git-backed knowledge base in [`docs/project-intelligence/`](docs/project-intelligence/README.md) and the project skills in [`.agents/skills/`](.agents/skills/README.md).

---

## 1. Run locally

Requires Node 22.23.4 or newer (see `.node-version`).

```bash
npm install
npm run dev        # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Builds the static site into `dist/` |
| `npm run preview` | Serves `dist/` locally |
| `npm run check` | Type-checks Astro, TypeScript and content |
| `npm run validate:intelligence` | Checks the Git-backed project knowledge base (also runs inside `verify`) |
| `npm run validate:skills` | Checks the project Agent Skills library (also runs inside `verify`) |
| `npm run audit` | After a build: checks links, H1s, titles/descriptions, canonical/OG tags, JSON-LD, alt text, sitemap |
| `npm run seo:verify` | Builds the site, runs the SEO audit, then serves the build locally to check route statuses, content types, sitemap, robots, canonicals and internal links |
| `npm run verify` | Skill + knowledge-base validation, `check` and `seo:verify` in one go (safe for CI; uses only a local HTTP server) |
| `npm run check:layout` | After a build: opens every page in headless Chromium at 390 / 768 / 1024 / 1440 px and reports failed or hidden images, horizontal overflow, small tap targets, console errors and page height. Add `--shots` to save screenshots to `.scratch/shots/`, `--page=/about/` or `--vp=mobile` to narrow it. One-time setup: `npx playwright install chromium`. |
| `npm run check:fallbacks` | After a build: renders every page with JavaScript off and with reduced motion, and fails if any image or text is hidden. Same Playwright setup as `check:layout`. |
| `npm run check:quote` | After a build: drives the quote builder in headless Chromium (the separate Packages and Individual items sections, package cards and inclusions, totals, discount and VAT switches, add/remove/restore, real PDF downloads checked for page count) on a phone and a desktop viewport. |
| `npm run indexnow` | Submits sitemap URLs to IndexNow (Bing, DuckDuckGo, Yandex, Seznam): full submission by default, or `-- --changed-since <ref>` for only the pages changed since a git ref. Use `-- --dry-run` first to preview. The host comes from `site.config.mjs`; see "Submit URLs to IndexNow" below. |
| `npm run images:generate` | Re-creates the placeholder images (not needed once real photos are in) |

---

## 2. Deploy to Cloudflare Pages

1. Push this repository to GitHub (`https://github.com/mihirrh/jnb-events`).
2. In Cloudflare: **Workers & Pages -> Create -> Pages -> Connect to Git**, and pick the repository.
3. Build settings:

   | Setting | Value |
   | --- | --- |
   | Framework preset | Astro |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Environment variable | `NODE_VERSION` = `22.23.4` (also read from `.node-version`) |
   | Secret | `CF_ACCOUNT_ID` and `EMAIL_API_TOKEN` - required by the contact form (see below) |
   | Secret | `QUOTE_PASSWORD` - required by the private `/quote/` tool (see section 4) |
   | Secret (optional) | `INSTAGRAM_ACCESS_TOKEN` - enables the build-time Instagram feed |
   | Variable (optional) | `ENQUIRY_TO` - overrides the inbox that receives contact-form enquiries |

4. Deploy. Every commit to the production branch (including commits made by Pages CMS) triggers a rebuild automatically.
5. **Custom domain:** Pages project -> *Custom domains*. Then update `SITE` in [`site.config.mjs`](site.config.mjs) to the real domain. It is the single source of truth for canonical URLs, the sitemap, `robots.txt`, `llms.txt`, Open Graph URLs, structured data, the IndexNow host and the contact form's From address. See **Site domain** below for the short checklist.

   > The project currently assumes `https://jnbevents.co.uk`. **Confirm or change this before launch.**

### Secrets and variables to set in Cloudflare

None of these are stored in the repository, and all are set under **Pages project -> Settings -> Variables and Secrets**.

| Name | Type | Needed for | What happens if it is missing |
| --- | --- | --- | --- |
| `CF_ACCOUNT_ID` | Secret | Contact form email delivery | Form returns an error and asks the visitor to use WhatsApp. |
| `EMAIL_API_TOKEN` | Secret | Contact form email delivery | Same as above. Needs the "Email Sending: Edit" permission. |
| `ENQUIRY_TO` | Variable or secret | Choosing the enquiry inbox | Defaults to the verified Email Routing destination `event.jnb@gmail.com`. Change it here rather than editing `functions/api/enquiry.ts`. |
| `QUOTE_PASSWORD` | Secret | Private `/quote/` builder | `/quote/` shows "not available" to everyone (it fails closed on purpose). |
| `INSTAGRAM_ACCESS_TOKEN` | Secret | Latest Instagram posts | The Instagram section is hidden. It is optional and safe to leave unset. |
| `CF_PAGES_DEPLOY_HOOK` | **GitHub** repository secret | Daily rebuild for new Instagram posts | No automatic daily rebuild; posts still update on the next ordinary deploy. |

For local testing of the Cloudflare Functions, put the same values in a git-ignored `.dev.vars` file and run `npm run build && npx wrangler pages dev dist --ip 127.0.0.1`. Never commit that file.

`public/_headers` already sets security headers and long-term caching for built assets on Cloudflare Pages.

### Site domain (single source of truth)

`site.config.mjs` holds the live domain. Changing it there updates the sitemap, `robots.txt`, the generated `llms.txt`, canonical and social URLs, structured data, the IndexNow host and the enquiry form's From address. No other runtime file hardcodes the hostname.

When the final domain is confirmed:

1. Change `SITE` in `site.config.mjs`.
2. Add the domain in Cloudflare Pages -> *Custom domains* and set the SSL certificate.
3. Run `npm run verify` locally or let the GitHub **Verify** workflow run it, then deploy.
4. Check `https://<your-domain>/sitemap.xml`, `/robots.txt` and `/llms.txt` in a browser.
5. Re-run `npm run indexnow` if URLs changed, and submit the sitemap in Google Search Console.
6. Keep the phone number and name consistent on the Google Business Profile and social links.

Design documents may still mention `https://jnbevents.co.uk` as an example; that is not a second configuration point.

---

## 3. Set up Pages CMS

The CMS configuration lives in [`.pages.yml`](.pages.yml). It is already written - you only need to connect it.

1. Go to **https://app.pagescms.org** and sign in with GitHub.
2. Install the Pages CMS GitHub App on the account/organisation that owns the repository and grant it access to `jnb-events`.
3. Open the repository in Pages CMS. It reads `.pages.yml` and shows these sections:

   | CMS section | What it controls | File(s) |
   | --- | --- | --- |
   | **Site settings** | Business name, WhatsApp number & default message, email, form URL, service areas, social links, logo | `src/content/settings/site.yaml` |
   | **Pages -> Homepage** | Hero, brand statement, services intro, featured work text, closing banner | `src/content/pages/home.yaml` |
   | **Pages -> About / Contact / Services intro / Gallery intro / Privacy** | Page text and SEO fields | `src/content/pages/*.md` |
   | **Services** | One entry per service: title, summary, intro, photos, key points, WhatsApp message, SEO | `src/content/services/*.md` |
   | **Gallery projects** | Portfolio projects with multiple photos and categories | `src/content/projects/*.md` |
   | **Testimonials** | Client quotes (only shown when *Published* is ticked) | `src/content/testimonials/*.yaml` |
   | **Location pages** | Leicester, Birmingham, Coventry, London, Milton Keynes and Nottingham page text, venues, FAQs, photos and SEO | `src/content/areas/*/*.md` |

The **Services** editor also includes the custom H1 heading, the key-points heading and service FAQs (these also feed Google's FAQ data). **Location pages** are stored as individual files so their existing URLs stay unchanged when you save them.

4. Saving in the CMS makes a Git commit; Cloudflare Pages rebuilds and the change is live in about a minute. The GitHub **Verify** workflow runs `npm run verify` on those commits and reports failures before you rely on the deployment.

Uploaded images go to `src/assets/media/` (subfolder per type: `hero`, `gallery`, `services`, `about`, `home`, `brand`). Astro optimises every image at build time (AVIF + WebP + JPEG, several sizes, lazy-loaded), so owners can upload ordinary photos - but **keep originals under about 5 MB and at least 1600px wide** for best results.

---

## 4. Everyday tasks

### Add a new gallery project

1. Pages CMS -> **Gallery projects** -> **Add an entry**.
2. Fill in:
   - **Project title** (e.g. "Emerald & Gold Mandap")
   - **Category** (drop-down)
   - **Short description** (shown on cards and in search results)
   - **Area** (optional - only add what is true)
   - **Event date** (newest first)
   - **Show on the homepage** - tick for the featured section
3. Under **Photos**, add each photo: upload the file and write its **description (alt text)**, e.g. "Ivory and gold mandap with hanging lights". The **first photo is the cover**.
   If a photo is portrait or near-square and its full composition should stay visible, set its optional **Aspect ratio override** to its width divided by height (for example `0.933`).
4. Optionally add a **Video path** such as `/videos/haldi-ceremony-stage-detail.mp4` for an MP4 stored under `public/`, with a short video description.
5. Leave **Published** ticked (the default) and save. The project appears in `/gallery/`, its category page, and (if featured) the homepage. Replace its photos whenever real event photography is ready; update the alt text to describe each new image.

### Add or edit a service

1. Pages CMS -> **Services** -> **Add an entry** (or open an existing one).
2. Set **Order on site** (1 appears first), title, short summary, intro paragraph, main photo + alt text, key points, and the search-engine title/description. Optional second photos and MP4 video paths can be added too.
3. Choose **Show gallery projects from this category** to display matching projects on that service page.
4. Optionally write extra page text in **Page text**.
5. Services appear automatically on the homepage, the Services page, the footer and in structured data.

### Make a customer quotation (PDF)

The owner-only quote builder lives at `/quote/`. It is not linked from the menu, not in the sitemap, marked `noindex` and behind a password (see below). Bookmark it on the phone you use for meetings.

1. Type the client name, event date and venue.
2. Work through the two parts of Section 02. **Packages** comes first: tick one or more packages under **Add packages** and press **Add 1 package** / **Add 3 packages** (the label follows the selection; packages already in the quotation are marked, and ticking one again deliberately adds another independent card). The list shows the first four active packages by default; use **Search packages...** to filter by name or description, or **Show all packages (X more)** / **Show fewer packages** to see the rest — searching and collapsing never clear a selection, and selected packages still add even while hidden. Each package appears as its own card with an editable **Package title** (rename it for this quotation, e.g. "6 Pillar Mandap with white flowers"), a blank price you fill in and its complimentary inclusions grouped underneath (use **Hide inclusions** / **Show inclusions** to collapse the list); edit an inclusion, **Add inclusion** for anything extra, remove one (then **Restore removed inclusions** to bring it back), or **Remove package** to delete the card and its inclusions together. Packages are defined in `src/data/quote-packages.ts` and never carry a price.
3. **Individual items** sits below: edit the six default descriptions and prices, tick **Free** to print FREE, and use **Add line item** / **Remove** for anything else (travel, extra charges). These never mix with packages.
4. Prices are entered in pounds with at most two decimal places (e.g. `1250`, `1250.5`, `1250.55`, `0.01`). On any row that is not ticked **Free**, the price field is required — leaving it blank pauses the totals and PDF download (type `0.00` for a deliberate zero price, or tick **Free** for a complimentary item). Anything else invalid — three decimals, a negative amount, letters — is flagged under its own field, is never rounded into a different amount, and pauses the totals and PDF download until corrected. Valid prices tidy themselves to two decimals when you leave the field. **Apply a discount** starts unticked: tick it and set the percentage only when a discount applies. Switch VAT (20%) on or off likewise. The summary updates instantly: Subtotal, then discount, then VAT, then Final total. VAT is worked out on the price after discount.
5. Press **Download PDF**. The quotation (cover, about, event details, important notice) is made in the browser. Nothing is uploaded or stored, and a long list simply continues onto extra pages. Event Details is split into **Package details** (each package as one block: name and price, then the complimentary inclusions on a cream panel with gold ticks and an INCLUDED label) and **Additional items**.

**Password.** `/quote/` is protected by a sign-in page that runs on Cloudflare (`functions/quote/[[path]].ts`), so the builder is never sent to anyone who has not entered the password. The password is **not** in this repository. To set or change it:

1. Cloudflare dashboard -> **Workers & Pages** -> the project -> **Settings -> Variables and Secrets** -> **Add**.
2. Type: **Secret**. Name: `QUOTE_PASSWORD`. Value: the password. Add it for **Production** (and **Preview** if you want to test branches). Save, then redeploy (or push any commit).
3. Changing the password signs everyone out. Until a password is set, the page shows "not available" (it fails closed).

Sign-in lasts 12 hours on that browser. Use a long password (a few random words is best) and, for brute-force protection, add a Cloudflare **Security -> WAF -> Rate limiting rule** on the path `/quote/*` (for example 10 requests per minute per IP). To test locally, put `QUOTE_PASSWORD=something` in a git-ignored `.dev.vars` file and run `npm run build && npx wrangler pages dev dist --ip 127.0.0.1`.

To change the starting line items, the default discount and VAT, or any of the wording printed in the PDF, edit **Quote builder defaults** in Pages CMS (`src/content/pages/quote.yaml`). Package presets are code, not CMS content: add or hide one in `src/data/quote-packages.ts`. The client details are typed in each time and are never saved.

How it is built: `src/lib/quote.ts` does all money maths in whole pence (no rounding drift) and carries the optional `group` metadata that marks package rows; `src/lib/quote-pdf.ts` draws the PDF with [PDFKit](https://pdfkit.org), grouping those rows into package panels and using the logo's vector wordmark (`src/lib/brand-paths.ts`). The PDF engine and fonts (about 530 kB) are fetched only when **Download PDF** is pressed, so the page itself loads about 6 kB of script and the rest of the site still ships no JavaScript.

### Change the WhatsApp number or message

Pages CMS -> **Site settings** -> **Contact details**. Enter the number as normal (e.g. `07872 340258`); the site converts it to international format for WhatsApp links automatically. Every WhatsApp button on the site updates.

### Add an email address (when you have one)

Pages CMS -> **Site settings** -> **Business email**. Until then the contact form opens WhatsApp with the enquiry pre-filled. Once an email is set the form uses the visitor's email app (`mailto:`).
For a form that delivers straight to the inbox without opening an email app, create a free form endpoint (for example Formspree or Web3Forms) and paste its URL into **Form service URL**. The form then submits in the background.

### Publish a testimonial

Pages CMS -> **Testimonials** -> add or open one -> paste a **real** client quote -> tick **Published**. The homepage section stays hidden while nothing is published.

### Add a new gallery category

Categories are a fixed list so URLs and filters stay tidy. To add one, edit **both**:
1. `src/lib/categories.ts` (`PROJECT_CATEGORIES`)
2. the two `values:` lists in `.pages.yml` (service `relatedCategory` and project `category`)

If they ever disagree, `npm run build` stops with a clear error naming the file - nothing broken goes live.

### Edit a location page

Pages CMS -> **Location pages** -> choose the city. Alongside the text and photos you can edit the venue cards, key features, FAQs and the search-engine title/description. Only claim work in a city when it is true: the portfolio strip on a location page shows projects whose **Area** field matches that city or region, so set the Area on a gallery project before expecting it to appear there.

### Add or change a service FAQ

Pages CMS -> **Services** -> open a service -> **Frequently asked questions**. Each question and answer appears on the service page and is added to that page's `FAQPage` structured data. Use plain, factual answers only. Location pages have their own FAQ fields.

### Choose where enquiries are delivered

The contact form posts to `/api/enquiry`, a Cloudflare Function that emails the enquiry through Cloudflare Email Sending. It needs `CF_ACCOUNT_ID` and `EMAIL_API_TOKEN` (see section 2). The destination inbox is `ENQUIRY_TO` if set, otherwise `event.jnb@gmail.com`; the destination address must be verified in Cloudflare Email Routing. This inbox is separate from the public email address in **Site settings**, which is only shown to visitors. Changing the public email address does not change form delivery.

### Set up the Instagram feed (optional)

1. Create a long-lived "Instagram API with Instagram Login" token and add it as the Cloudflare build secret `INSTAGRAM_ACCESS_TOKEN`.
2. Create a Cloudflare Pages *Deploy hook* and add its URL as the GitHub repository secret `CF_PAGES_DEPLOY_HOOK` (Settings -> Secrets and variables -> Actions). The `daily-rebuild` workflow then triggers a build at 05:17 UTC so new posts appear without a code change.
3. Photos are downloaded and re-encoded at build time and served from `/instagram/<id>.webp`; Instagram's own image links expire, so they are never sent to visitors.

The section renders nothing when the token is absent or Instagram is unreachable. A build warning is the only sign that a token has expired, so check the feed occasionally.

### Submit URLs to IndexNow

IndexNow tells Bing, DuckDuckGo, Yandex and Seznam about new or changed URLs so they can be re-crawled sooner. It does not replace Google Search Console, and an accepted submission is not proof of indexing.

- **Automatically:** the `IndexNow` GitHub workflow runs after Cloudflare Pages deploys a push to `main` (only when `src/` or `public/` changed). It waits for the key file to be live at `https://jnbevents.co.uk/658e10df975e425fb642e40fc446ce9c.txt`, then submits just the pages that push changed (derived from the git diff). Check the run's summary line for submitted/accepted/failed counts.
- **Manually:** Actions → **IndexNow** → Run workflow, with mode `full` for a whole-sitemap submission or `changed` (optionally with a `changed_since` ref).
- **From your machine** (after a build, with the key file already deployed):
  - `npm run indexnow -- --dry-run` — preview exactly what would be sent.
  - `npm run indexnow` — submit every eligible sitemap URL.
  - `npm run indexnow -- --changed-since HEAD~1` — submit only pages changed since a ref.
  - `npm run indexnow -- --full --sitemap-url https://jnbevents.co.uk/sitemap.xml` — full submission from the live sitemap.

Only canonical production URLs are sent (`/quote/`, `/404`, external hosts, query-string variants and duplicates are filtered out; deleted or draft pages are never submitted). The host comes from `site.config.mjs` and the verification key file lives in `public/`. See [`docs/project-intelligence/seo/indexing.md`](docs/project-intelligence/seo/indexing.md) for error codes and troubleshooting (for example `403` usually means the key file is not deployed yet).

---

## Brand assets

The official logo lives in `brand/` (`jnb_logo.svg` and `jnb_logo.png`, the Canva exports). They are kept as the
source of truth but are **not** served: the SVG is ~670 kB of metadata and embedded watermark art. Instead:

```bash
npm run build:brand
```

reads the vector wordmark and tagline outlines from `brand/jnb_logo.svg` and writes
`src/assets/brand/jnb-wordmark.svg` and `jnb-lockup.svg` (inlined by `Logo.astro`, so they can be recoloured), `jnb-logo-full.png` / `jnb-logo-full-light.png` (the complete logo with its arch, lotus and leaves, used in the footer and on the quote cover),
`src/lib/brand-paths.ts` (the same outlines for the quote PDF and sign-in page), and `public/favicon.svg`,
`apple-touch-icon.png` and `logo.png` (used in structured data). Run it again if the logo is ever replaced,
and commit the results.

## 5. Project structure

```
.github/workflows/verify.yml Runs `npm run verify` on pushes and pull requests
.github/workflows/daily-rebuild.yml  Triggers a Cloudflare build each day for Instagram posts
.pages.yml                  Pages CMS configuration
site.config.mjs             Single source of truth for the live domain
astro.config.mjs            Astro build settings, sitemap, image service
.agents/skills/             Project Agent Skills (discovered by compatible coding agents)
docs/project-intelligence/  Git-backed project knowledge for coding agents
functions/                  Cloudflare Functions: enquiry email, `/quote/` password gate
public/                     favicon, _headers (Cloudflare), IndexNow key file
scripts/
  generate-placeholders.mjs Creates the placeholder images
  validate-intelligence.mjs Checks the Git-backed project knowledge base
  validate-skills.mjs       Checks the project Agent Skills library
  audit-dist.mjs            Post-build SEO/link/accessibility audit
  seo-verify.mjs            HTTP-level checks against the built static site
src/
  assets/media/             CMS-managed photos (optimised at build)
  content/                  CMS-managed text: settings, pages, services, projects, testimonials, areas
  content.config.ts         Content schemas (validates everything the CMS saves)
  components/               Header, footer, WhatsApp buttons, image wrapper, cards, SEO head
  layouts/BaseLayout.astro  Page shell
  lib/                      Content helpers, WhatsApp URL builder, JSON-LD builders, categories
  pages/                    Routes (home, services, gallery, areas, about, contact, privacy, 404)
  pages/sitemap.xml.ts      Generated sitemap
  pages/robots.txt.ts       Generated robots.txt
  pages/llms.txt.ts         Generated AI-discovery summary (replaces the old static public/llms.txt)
  styles/global.css         Design tokens and component styles
```

### Design system in brief

- **Colour:** cream `#FAF7F2` base, near-black `#1F1B16` text. Antique gold `#B8954A` is used for fine rules, selected buttons and details. Small gold *text* on light backgrounds uses a deeper gold (`#7F6428`) so it passes contrast; on dark sections it switches to a lighter gold.
- **Type:** Bodoni Moda (display serif) + Instrument Sans (body), both self-hosted via Fontsource - no third-party font requests.
- **Layout:** asymmetric grids, arch-cropped image echoing the logo, overlapping photos, fine gold borders; light/dark sections alternate on purpose.
- **Motion:** gentle fades and image reveals only; disabled automatically for visitors who prefer reduced motion.
- **Breakpoints:** fluid type and spacing, with layout changes at 640 / 768 / 1024 / 1280px. The desktop navigation appears from 1024px; tablets in portrait get the full-screen menu.

### SEO notes

- Every page has a unique title and description, one `<h1>`, canonical URL, Open Graph and Twitter tags.
- JSON-LD: `LocalBusiness` and `WebSite` on every page, plus `Service`, `ItemList`, `ImageGallery` and `BreadcrumbList` where relevant. Only facts supplied by the owner are included (name, number, area served, location). There are no ratings, review counts, awards or years in business.
- `/sitemap.xml` is generated at build time by `src/pages/sitemap.xml.ts` (no `lastmod`: file times are meaningless in a CI checkout), and `/robots.txt` (`src/pages/robots.txt.ts`) points to it. Do not add a `public/_redirects` rule for it: that file would shadow the real page.
- `/llms.txt` is generated at build time by `src/pages/llms.txt.ts` from the same content and domain as the site; it contains no hardcoded contact details or unverified claims.
- Service and location FAQs entered in Pages CMS also produce `FAQPage` structured data. Only questions and answers entered there are published.
- `site.config.mjs` is the only runtime domain definition; the sitemap, robots.txt, llms.txt, IndexNow and the enquiry form's From address all read it.
- All content is static and identical for every visitor - nothing is personalised by cookies.
- **After launch:** add the site to Google Search Console and submit `https://<your-domain>/sitemap.xml`; create or claim a Google Business Profile for the Leicester business and keep name/phone consistent with the site.

---

## 6. Things the owner still needs to supply

- Real photography (replace every "PLACEHOLDER IMAGE") - in progress as events are completed; the logo is already in
- Confirm the enquiry delivery inbox (`ENQUIRY_TO`) and verify it in Cloudflare Email Routing (currently defaults to `event.jnb@gmail.com`)
- Final domain name (see **Site domain** in section 2)
- Real testimonials (only if genuine and permitted)
- A read-through of the Privacy page wording
- Confirm the venue and capability statements on the location pages are accurate
- Set `QUOTE_PASSWORD` before the `/quote/` tool is usable

## Agent knowledge and skills

### Project Intelligence

This repository carries its own Git-backed project knowledge in [docs/project-intelligence/](docs/project-intelligence/README.md). It records the business rules, architecture, security, SEO, design system, decisions and outstanding work. Coding agents should start from [AGENTS.md](AGENTS.md), then load only the documents relevant to the task. It is developer documentation and is not part of the deployed website.

### Agent Skills

Reusable specialist workflows live in [.agents/skills/](.agents/skills/README.md) and follow the open [Agent Skills standard](https://agentskills.io/specification). Each skill is a directory containing a `SKILL.md`; only its `name` and `description` are discovered up front, and the instructions load when a task matches. The library README lists the current skills and what each is for.

Skills encode procedure and point back to Project Intelligence for requirements and decisions, so the knowledge base remains the single source of truth. Add or change a skill at `.agents/skills/<kebab-name>/SKILL.md`, keep its relative links valid, update the inventory in `AGENTS.md` and the library README, then run:

```bash
npm run validate:skills
```

`npm run verify` runs the skills validator alongside the knowledge-base validator before the Astro checks. Both directories travel with the repository, so a fresh clone has the same knowledge and workflows without a memory service or extra installation.

---

## Design notes (phase 3)

- **Gold is an accent.** Buttons are ink (cream on dark); gold is used for the "JNB" wordmark, hairlines, small running numbers and hover sweeps. Large numerals are a tint of the text colour.
- **Brand motif:** `src/components/Motif.astro` redraws the logo's ogee mandap arch (and its lotus, in the `floral` variant) as a hairline. It is only a quiet echo of the logo and is used sparingly - currently the 404 page. Don't add it to photographs or headings.
- **Photographs never hide.** Reveals use opacity, not `clip-path` (a clipped element has no area, so the observer never fires and the photo stays blank).
- **Page length budgets** are enforced by `check:layout`: homepage 8.5 viewport heights, inner pages 6, project pages 7 (phones get 1.6x). Nothing is collapsed or hidden behind a click; pages are shortened by composition (three-across features, ruled lists, fewer plates).
- Some project photos are generated placeholders. Their pages are public; replace the photos through Pages CMS when real event photography is ready.

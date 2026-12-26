# Work log

A concise record of significant changes. This is not a copy of the Git history; routine edits, dependency bumps and copy changes are omitted. Dates come from the repository history where available.

## 2026-12-26 — Quote builder: multi-package selection

- Replaced the single-package dropdown on `/quote/` with an accessible checkbox list of every active preset from `src/data/quote-packages.ts`. Each option shows the package name, an inclusion summary, an "Already in quotation" badge when applicable, a live selected count, and one action button whose label reflects the count (`Add 1 package`, `Add 3 packages`); the button is disabled with no selection. The list is responsive and every option has a 44px+ touch target.
- One click adds all selected packages as separate cards, resetting the selection afterwards. Existing cards are never overwritten, prices start blank per card, and each instance gets a unique sequential group id. Duplicates are supported intentionally: selecting a package already in the quotation explains that another independent card will be added, and the post-add status repeats this clearly.
- Added a per-card collapse/expand control for **What's included** with `aria-expanded` and `aria-controls`; collapsing hides only the inclusion list and never changes totals. Add/restore inclusion re-expands the card automatically. Package cards, inclusion rows, individual items, pence maths, discount/VAT order and the separate Package details / Additional items PDF sections are unchanged.
- Extended `scripts/check-quote.mjs` for selection counts, one-action multi-add, selection reset, duplicate badges and warnings, unique group ids for repeated presets, independent prices/titles/inclusions, collapse/expand, removing one package without touching others, unchanged Individual items, combined subtotal/discount/VAT and multi-package PDF pagination, plus updated phone tap-target checks. Verified with `npm run check`, `npm run build` (47 pages) and `npm run check:quote`.
- Updated `business-rules.md`, `architecture.md` and `README.md`.

## 2026-12-26 — Quote builder: searchable, collapsible package catalogue

- Added a full-width **Search packages...** field to the `/quote/` package picker with a visible label for assistive tech. Search filters package names and optional descriptions case-insensitively as the user types, displays a live match count and an empty state when nothing matches, and offers **Clear search** while a query is active. Searching shows all matching packages regardless of the collapsed limit, hides the show-all control, and never unchecks anything.
- The catalogue now starts collapsed to the first four active presets (single column on mobile, two columns from `sm`) with a real **Show all packages (X more)** button underneath, where X is `total - 4`. When expanded it reads **Show fewer packages**; both states expose `aria-expanded`/`aria-controls`. The control only appears when more than four active packages exist — the repository currently ships three active presets, so it is hidden today. Clearing search restores whichever expanded/collapsed state was active before. Selections in hidden or filtered-out rows remain checked, count toward the selected total and add normally.
- Client-side preset lookup now reads package id/name/inclusions from each rendered option row's `data-package-*` attributes instead of a separate bundled array, keeping the rendered picker as the single client source for additions. Package summary text shows both description and complimentary inclusion count when a preset defines a description.
- Extended `scripts/check-quote.mjs` with a seven-package fixture catalogue (three real presets plus four test-injected option rows): collapsed first four, show all/fewer counts and labels, search by name/description, case-insensitivity, match counts, empty state, clearing from both collapsed and expanded views, selection persistence, selecting/adding beyond the first four while collapsed, duplicate badge/warning, and unchanged Individual items. Existing package, multi-package, mobile tap-target/overflow, calculation and PDF tests still pass. Verified with `npm run check`, `npm run build` (47 pages), `npm run check:quote` and `npm run verify`.
- Updated `business-rules.md`, `architecture.md` and `README.md`.

## 2026-12-22 — GSC indexing remediation and technical SEO audit

- Triaged the 2026-12-22 Search Console coverage export (5 redirects, 2 noindex, 1 404, 2 alternative canonicals, 4 discovered-not-indexed): no crawl-blocking code defect was present, but each reason was traced to source/config or expected Cloudflare behaviour.
- Added `Disallow: /cdn-cgi/` to both permissive crawler groups in `src/pages/robots.txt.ts` so Cloudflare's `/cdn-cgi/l/email-protection` endpoint (expected 404 from Email Address Obfuscation) is not crawled. `scripts/seo-verify.mjs` now checks every allowing robots group carries that disallow.
- Kept thin gallery categories (`civil-ceremony`, `dance-floor-and-lighting`, `decor`, `haldi-ceremony`, `mehndi-decor`, `reception-and-centrepieces`, `special-effects`) `noindex, follow` and out of the sitemap while they have fewer than two published projects; only `/gallery/category/mandaps-and-stages/` is currently indexable and in the sitemap. Host/scheme variants 301 in one hop to `https://jnbevents.co.uk/`; internal links, canonicals and sitemap already use only the preferred host. Confirmed the legacy `_redirects` entries are single-hop 301s to built, indexable pages and added automated redirect/sitemap consistency checks.
- Strengthened the four Discovered – currently not indexed gallery pages: rewrote the bodies of `archway-mandap`, `blush-civil-ceremony`, `magenta-floral-carved-mandap` and `modern-gold-geometric-mandap` around the actual photographs, styling and ceremony details (no new claims), added a unique meta description for `blush-civil-ceremony`, and added contextual cross-links between mandap projects plus a reciprocal link from `modern-gold-aisle-mandap` (geometric project incoming internal links 2 → 5).
- Updated `scripts/audit-dist.mjs` to measure title/description lengths after HTML entity decoding (removes the false 185-character warning on the DJ page); all 47 pages remain unique with max decoded title 63 and description 169. `scripts/seo-verify.mjs` also checks sitemap exclusions (`/quote/`, `/404`, `/cdn-cgi/`), every indexable gallery project is linked from `/gallery/`, and redirects are 301, chain-free and not in the sitemap.
- Documented expected GSC exclusions in `seo/indexing.md` and `known-issues.md`; verification: `astro check` 0/0/0, build 47 pages, `audit-dist` pass (only home HTML size warning), `seo-verify` pass (46 routes, 38 sitemap URLs, 8 intentional noindex routes), intelligence/skills validators pass. Actual Google indexing remains to be confirmed in Search Console after deploy.

## 2026-12-21 — Quote builder: price required unless Free; discount unticked by default

- Cherry-picked the unmerged strict-price-validation work (`035ce59`, `a513a46`, `500f7d0` from `feat/quote-price-validation`) onto this branch — resolving test/work-log conflicts by keeping both branches' blocks — so the two-decimal GBP validation and the unticked-by-default discount switch (`quote.yaml` `discount.enabled: false`) now ship with the BASIC DJ PACKAGE preset. `feat/quote-price-validation` is superseded by this branch and can be deleted once merged.
- Tightened the blank-price rule at the owner's request: `priceInputError` now rejects an empty field, and the builder shows field-specific guidance ("Enter a price, or tick Free…" on rows; "Enter the package price…" on package cards). This applies across the whole quote page — default and added individual items, package prices and charged inclusions. An explicit £0.00 remains valid; Free rows are disabled/cleared and skipped. A freshly added package or line item therefore pauses totals and blocks the PDF until priced or freed, instead of silently counting as £0.
- Updated `check-quote.mjs` expectations that assumed blank meant £0 (totals now pause), added explicit-£0.00 acceptance assertions, and verified with `astro check`, `astro build` (47 pages) and `check:quote`.
- Updated `business-rules.md`, `README.md` and the work log.

## 2026-12-21 — Quote builder: BASIC DJ PACKAGE preset

- Added a third package preset, `basic-dj-package` ("BASIC DJ PACKAGE"), to `src/data/quote-packages.ts` with seven complimentary inclusions: digital sound system (2 bass bins/2 tops), basic DJ booth, 4x moving-head disco lights, Pioneer DDJ-FLX10 deck, 2x cordless microphones, haze machine, and professional DJ.
- As with the mandap presets, the definition carries no price: the owner types £750 in the package price field per quotation, and the title remains editable per quotation. Preset definitions are never modified by editing a quotation.
- Extended `scripts/check-quote.mjs`: the preset is offered in the dropdown, starts with a blank price and seven free/disabled inclusions with the exact descriptions, adds £750 to the subtotal when priced, and paginates correctly in the PDF.
- Verified with `astro check`, `astro build` (47 pages) and `check:quote`.

## 2026-12-14 — DJ & Entertainment service page SEO optimisation

- Retargeted `/services/dj-and-entertainment/` at Indian DJ hire in Leicester (title 59 chars; H1 "Indian & Asian Wedding DJ Hire in Leicester") with hero, "What we offer", intro, playlist and audio copy rewritten around Indian/Asian/Desi/Punjabi/Bollywood DJ hire, weddings, birthdays/private parties and the music genres played. Layout, styling, images, CTAs and URL are unchanged.
- The supplied meta description draft was 187 characters, over the enforced 170 cap, so it was tightened to 169 characters with the same meaning. Both hero image alts were replaced with the supplied descriptions.
- FAQs expanded from three to six (Leicester coverage, genres, birthday/private hire, areas covered, microphones/lighting, LED dance floors/effects) using the supplied questions and answers, with "corporate events" added to the party-hire answer so that service is explicitly covered. The existing FAQPage schema pattern is unchanged.
- Structured data needed no new types: the template already emits Service (provider reusing the site `#business` entity, `areaServed` from settings), BreadcrumbList (Home → Services → DJ & Entertainment) and FAQPage, plus LocalBusiness from the layout. The Service description follows the new meta description.
- Added optional per-service `heroEyebrow`/`heroNote` frontmatter (schema, Pages CMS fields, template with fallbacks to the previous shared strings) so this page can state its East Midlands coverage without changing any other service page. Verified the fallback still renders on another service page.
- Added three contextual internal links from the body copy to existing pages only: Areas index, Dance Floor & Lighting, and Packages. No DJ-specific area pages exist (area pages are mandap/décor), so city names in copy are not linked to mismatched mandap pages.
- Verified with `astro check`, build (47 pages), `audit-dist`, `seo-verify`, `check:fallbacks`, built-output metadata/schema inspection and desktop/phone screenshots. `check:layout --page=/services/dj-and-entertainment/` reports only page-height budgets (the mandated extra FAQs/copy make the page taller), with no overflow, hidden-image, tap-target or console problems.
- Note: "over a decade of experience" was already claimed in the previous page copy and is retained from that owner-approved text, not newly introduced.

## 2026-12-12 — IndexNow workflow: submit from a local build, not the production sitemap

- The first automated run after merging the IndexNow branch failed with `Fetching sitemap https://jnbevents.co.uk/sitemap.xml returned HTTP 403`: Cloudflare answers the script's fetch from GitHub Actions datacenter IPs with a bot challenge (the same fetch succeeds with curl/Node from a residential connection, and the workflow's key-file poll with curl passed). The workflow now runs `npm ci` + `npm run build` and submits from the generated `dist/sitemap.xml`, so CI never fetches production. The script's `--sitemap-url` fetch also sends a browser-like `User-Agent`/`Accept` for manual use.

## 2026-12-12 — IndexNow: rotated key, hardened submission script, post-deploy automation

- Rotated the IndexNow key to `658e10df975e425fb642e40fc446ce9c`: the old `public/3b9f4e2d….txt` is deleted and the new file contains exactly the key (32 bytes, no newline), so it serves at `https://jnbevents.co.uk/658e10df975e425fb642e40fc446ce9c.txt` after deploy. IndexNow keys are public by design; the script never logs the key value.
- Rewrote `scripts/indexnow.mjs` (Node standard library only): discovers URLs from `dist/sitemap.xml` or `--sitemap-url`, keeps only canonical https URLs on the `site.config.mjs` host (excluding `/quote/`, `/404`, other hosts and query/fragment variants), de-duplicates, batches at 10,000, always sends `keyLocation`, and retries 429/5xx with backoff (honouring `Retry-After`). Logs discovered/eligible/submitted/accepted/failed and per-batch statuses; exits non-zero if any batch fails, and refuses to submit from a local build whose key file does not match. `--changed-since <ref>` maps the git diff to affected pages (content → its page + listing index; templates/lib → full sitemap; deleted or draft projects never submitted).
- Added `.github/workflows/indexnow.yml`: on pushes to `main` touching `src/`/`public/` it waits for the key file to be live on production (Cloudflare Pages deploys independently of Actions), then submits only the changed pages; `workflow_dispatch` supports manual `changed` and `full` runs. Submission failures fail the workflow loudly but cannot break the completed deploy.
- Verified against a local mock endpoint (429-then-202 retry recovery, 403 visible failure, payload/filter/dedupe assertions), a temporary one-file commit proving changed-mode selects exactly that service page + index, local HTTP 200 + exact body for the key file, and the existing build/audit/SEO gates. Acceptance by IndexNow is treated as a discovery request only, never as proof of indexing.
- Updated `seo/indexing.md`, `README.md`, `MASTER_PROMPT.md` and the work log.

## 2026-12-11 — Quote builder: strict GBP price validation, discount off by default

- Typed prices previously went through `parseFloat` + `Math.round`, so `0.0002` silently became £0.00 and `12.345` became £12.35. `src/lib/quote.ts` now exports `priceInputError` (a human message or `null`) and a strict `parsePence` that returns `null` for anything invalid and builds pence digit-by-digit from the typed text — no floating-point rounding anywhere. Accepted: whole pounds, one or two decimal places, `0`, `0.01`, an optional £ sign and thousand separators. Rejected: more than two decimal places, negatives, letters, exponents and malformed numbers. `calculate()` throws on non-integer/negative pence instead of clamping.
- The builder validates every monetary field on each keystroke — default and added individual items, package prices, charged inclusions (free/disabled rows are skipped) and the discount percentage — using the same fields and styling, now with `maxlength="12"`, `aria-invalid`, an `aria-describedby` error line under the field, and the typed text left untouched on blur. Valid values still format to two decimals on blur.
- While anything is invalid the summary shows dashes rather than a silently-zeroed total, the Download PDF button is disabled, and the click handler re-validates and focuses the first bad field, so no PDF can be built from invalid money. Removed inclusions now restore their raw typed text and are re-validated, instead of a parsed amount.
- The discount switch now starts unticked (`quote.yaml` `discount.enabled: false`); calculation order is unchanged (subtotal → discount → VAT).
- Extended `scripts/check-quote.mjs` with a validation block (precision, negative, letters, malformed, one penny, blur formatting, Free interaction, package price, charged inclusion, discount percentage, PDF recovery), updated the totals that assumed a default-on discount, and verified `astro check`, `astro build` (47 pages) and `check:quote`.
- Updated `business-rules.md`, `README.md` and the work log.

## 2026-12-11 — Astro 7.5.0

- Upgraded `astro` from `7.4.14` to `7.5.0` with **npm** (`npm install astro@7.5.0`), because the repository is npm-managed (`package-lock.json`, CI runs `npm ci`). `package-lock.json` was regenerated and the Astro compiler, shiki and rolldown dependency chain moved with it; nothing outside Astro's tree changed.
- Why not `npx @astrojs/upgrade`: on this machine the upgrade tool detected pnpm (its `install-metadata` strategy) and ran `pnpm add astro@7.5.0`, which failed inside the tool. The project has no `pnpm-lock.yaml` and CI expects npm, so installing with pnpm would create the wrong lockfile. Use `npm install astro@x.y.z` for dependency upgrades here.
- Verified with a clean `npm ci` (node_modules rebuilt from the new lockfile), then `astro check`, `astro build` (47 pages), `audit-dist`, `seo-verify`, `check:quote` and `check:fallbacks`. `check:layout` still reports only the pre-existing page-height budgets, with no failed images, overflow, tap-target or console errors.
- `tech-stack.md` now records the Astro version.

## 2026-12-10 — Editable package titles

- The package name inside a card is now an editable **Package title** field, so the owner can label it for the quotation (for example "6 Pillar Mandap with white flowers") without adding a new preset.
- `readPackages()` takes the typed title and falls back to the preset name (stored in `data-preset-name`) if the field is cleared, so the PDF never loses the package identity. Editing the title never changes `src/data/quote-packages.ts` and never affects the totals.
- The PDF prints the edited title in the package heading, and long titles wrap there while the "— continued" label truncates rather than running into the corner decoration.
- Extended `scripts/check-quote.mjs`: editing a title leaves the subtotal and individual items untouched, and a freshly added package still starts with the preset title.
- Updated `business-rules.md`, `README.md` and the work log.

## 2026-12-10 — Extra inclusions inside a package

- Every package card now has **Add inclusion**, which appends a blank inclusion row using the same `QuoteRow` fields as the preset inclusions. It defaults to free (price disabled) and can be described, priced, marked chargeable or removed like any other inclusion.
- Extra inclusions live in `[data-inclusions]` inside the card, so they stay in the Packages section, count once in the combined subtotal, print inside the package panel and never touch the individual items list.
- Removed extras join the card's restore list, so **Restore removed inclusions** brings them back with their description, price and Free state intact.
- Extended `scripts/check-quote.mjs`: add an inclusion to a package with no presets, blank/free defaults, no effect on individual items, free and charged totals, PDF download, removal and restore.
- Updated `business-rules.md`, `README.md`, the on-page help text and the work log.

## 2026-12-10 — Quote builder: separate Packages and Individual items

- Section 02 is now two sections: **Packages** (dropdown, Add package, one card per selected package) above **Individual items** (the six `quote.yaml` defaults, manual services such as travel, Add line item).
- Added `src/components/QuotePackage.astro`, a card template cloned per package: package name, a blank manual price, the inclusions grouped underneath with the shared `QuoteRow` fields, a Restore removed inclusions control and a Remove package button. The six defaults and manual rows are unchanged and stay in the Individual items list.
- State is read separately: `readPackages()` returns each card's main item plus its inclusions with explicit `QuoteItem.group` metadata, `readIndividuals()` returns the existing rows, and `readItems()` concatenates both for the single pence-based `calculate()` used by the summary and the PDF. Complimentary inclusions and free items contribute £0; discount, then VAT, are unchanged.
- Adding a package only appends a card to the Packages section, removing one removes its card and inclusions together, and editing/removing individual items never touches packages. Preset definitions in `src/data/quote-packages.ts` are cloned, never mutated.
- The PDF Event Details page now prints a **Package details** section (grouped package panels as before) followed by an **Additional items** section, with guarded section markers and a repeated "— continued" label when a section spans pages. An individual-only quotation keeps its four pages and labels the list `Items`.
- Extended `scripts/check-quote.mjs` for the new structure: six defaults under Individual items, Packages above them, package additions not touching the individual list, grouped inclusions, multiple independent packages, editable price/descriptions, remove/restore, package/individual independence both ways, one combined subtotal with discount and VAT, preset immutability, PDF page counts and phone width.
- Updated `business-rules.md`, `architecture.md`, `README.md` and the work log.

## 2026-12-10 — Quote PDF package presentation

- Package rows now carry explicit `QuoteItem.group` metadata (`packageId`, `groupId`, `role`), written by the builder into the row dataset and read back by `readItems()`. Nothing is matched on descriptions.
- `quote-pdf.ts` groups consecutive rows of one package (`quoteBlocks()`) and draws the package as a block: a `PACKAGE` eyebrow, the name in Bodoni Moda, the manually entered price, then its inclusions on a warm cream panel with gold ticks, an `INCLUDED` label and one closing note ("All items included at no extra cost").
- Panels continue across pages with the package name repeated as "— continued"; a heading is never separated from its first inclusion, a split never leaves one inclusion alone, and the closing note prints once at the end.
- Charged inclusions show their price instead of `INCLUDED` and suppress the closing note. Packages with no inclusions print as a heading and price closed by a hairline.
- Standalone items, totals, branding, the four fixed pages and all maths are unchanged. `quote.yaml` lead and the on-page small print no longer promise a fixed four pages.
- Extended `scripts/check-quote.mjs`: row metadata for main/inclusion/manual rows, distinct group ids for two packages, a four-package quotation that paginates further, and the existing totals/PDF checks.

## 2026-12-10 — Quote builder package presets

- Added `src/data/quote-packages.ts`: price-free, typed package definitions (`6 Pillar Mandap` with its eight complimentary inclusions, `4 Pillar Mandap` with none yet) plus an `active` flag and an `ACTIVE_QUOTE_PACKAGES` list for the builder.
- Added an **Add a package** control above the line-item list on `/quote/`. Pressing **Add package** appends the package as a normal billable row with a blank price, then one free, editable row per inclusion — all cloned from the existing `QuoteRow` template, so descriptions, the Free toggle, Remove, renumbering, labels and the empty state behave exactly as before.
- The six `quote.yaml` defaults, manual add/remove, discount/VAT maths, the browser-side PDF and the Cloudflare password gate are unchanged.
- Extended `scripts/check-quote.mjs`: package dropdown contents, no accidental add, blank/editable package price, all eight inclusions free, charged inclusions, multiple packages, manual rows alongside packages, sequential IDs/labels, VAT after discount, PDF pagination and a phone-width overflow/tap-target check.
- Updated `business-rules.md`, `architecture.md`, `tech-stack.md`, `README.md` and the work log.

## 2026-12-10 — Git-backed Agent Skills library

- Added eight project skills under `.agents/skills/` using the open Agent Skills format: `astro-development`, `technical-seo`, `local-seo-content`, `geo-aeo-optimisation`, `jnb-brand-design`, `cloudflare-pages-security`, `performance-accessibility` and `code-review-release`.
- Added `.agents/skills/README.md` explaining the standard, inventory, activation, authoring and validation.
- Updated `AGENTS.md` with project-knowledge pointers, the skill inventory, activation guidance and conflict precedence.
- Added `scripts/validate-skills.mjs` and wired it into `npm run verify`.
- Added [ADR-0010](decisions/0010-git-backed-agent-skills.md).
- Verification: skills and Project Intelligence validators passed; the full site verification suite is recorded in the implementation report.

## 2026-12-09 — Git-backed Project Intelligence migration

- Removed the repository-scoped Agent Memory skills, lockfile entries, setup guide and README section.
- Added `docs/project-intelligence/` as the project knowledge base.
- Added a migration manifest and kept a private, out-of-repository backup of the original records.
- Rewrote `AGENTS.md` to point at the knowledge index and state the mandatory rules.
- Added `scripts/validate-intelligence.mjs` and wired it into `npm run verify`.
- Verification: knowledge-base validation passed; `astro check` reported 0 errors, 0 warnings and 0 hints; the build produced 47 pages; `audit-dist` and `seo-verify` passed (38 sitemap URLs, 8 intentional noindex routes). The validator also passed from a clean copy of the working tree without `node_modules`, `.git`, `dist` or local memory files.

## 2026-12-06 — Agent Memory skills added (later removed)

- Added shared Agent Memory skills and a setup guide. This integration was removed on 2026-12-09; see [migration-manifest.md](migration-manifest.md).

## 2026-11-28 — Gallery composition and SEO

- Preserved full photo composition on gallery images.
- Improved the wedding welcome decor page SEO.

## 2026-11-26 — Indexing and gallery publishing

- Improved SEO indexing and gallery publishing behaviour, including noindex handling for unpublished and thin pages.

## 2026-11-24 — Documentation, domain and CI

- Improved documentation, centralised the domain in `site.config.mjs`, completed CMS coverage and added the CI verification workflow.

## 2026-11-23 — Local SEO, indexing and AI search

- Added local SEO area landing pages and the `areas` collection.
- Enhanced multi-engine indexing, IndexNow and structured data.
- Added FAQ schemas, keyword targeting and AI-search visibility work.

## 2026-11-16 to 2026-11-19 — Technical SEO and real photography

- Fixed technical SEO audit findings and corrected `/sitemap.xml` being shadowed by a redirect.
- Added real ceremony mandap and welcome decor photos.

## 2026-11-09 to 2026-11-12 — Services, sitemap and enquiries

- Added the Haldi & Mehndi decor service and gallery project.
- Generated a production sitemap and updated robots.
- Linked the mandap explorer to gallery/service content.
- Added enquiry email delivery through Cloudflare Email Sending.

## 2026-11-07 — SEO, Cloudflare and quote PDF

- Optimised service pages, local metadata and photo SEO.
- Added `wrangler.jsonc` and the Pages compatibility date.
- Updated quotation notice, booking terms and PDF filename/date behaviour.

## 2026-11-01 — Quote builder, security and brand

- Added the `/quote/` builder with live discount/VAT totals and a client-side four-page PDF.
- Added the Cloudflare password gate with `QUOTE_PASSWORD`, a signed HttpOnly session cookie and fail-closed behaviour.
- Applied the supplied logo across the site, favicon, structured data and PDF.
- Redrew the brand motif from the logo's ogee arch and lotus.

## 2026-10-30 — Initial scaffold

- Scaffolded Astro 7 with Tailwind 4, static output and the sitemap.
- Added the placeholder image generator and initial media.

## Related

- [known-issues.md](known-issues.md)
- [roadmap.md](roadmap.md)
- [maintenance.md](maintenance.md)

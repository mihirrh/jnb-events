# Indexing

## Sitemap

`src/pages/sitemap.xml.ts` generates `/sitemap.xml` at build time. It lists:

- `/`
- `/about/`
- `/contact/`
- `/services/` and every service page
- `/areas/` and every area page
- `/gallery/`
- Category archives only when they contain at least two published projects
- Every published project page
- `/privacy/`
- `/terms/`

It deliberately excludes:

- `/quote/` (private, owner-only, `noindex`)
- `/404`
- Thin category archives with fewer than two published projects

It emits **no `<lastmod>`**. In a CI checkout, file modification times are reset and would falsely show the build date; search engines ignore a `lastmod` that does not track real content changes.

## Robots

`src/pages/robots.txt.ts` generates `/robots.txt` with:

- Search-engine crawlers allowed: Googlebot, Bingbot, DuckDuckBot, Slurp, Applebot, YandexBot, SeznamBot and the wildcard.
- AI crawlers allowed (see [geo-aeo.md](geo-aeo.md)).
- `Allow: /`
- A `Sitemap:` line pointing at the generated sitemap.

Do not add a static `public/robots.txt`; it would shadow the endpoint.

## noindex rules

| Page | Rule |
| --- | --- |
| `/quote/` | `noindex, follow` in the page, `X-Robots-Tag: noindex, nofollow` from the Function, excluded from the sitemap |
| `/404` | Not indexable, excluded from the sitemap |
| Unpublished project | `noindex` |
| Category with fewer than two published projects | `noindex` and excluded from the sitemap |
| `*.pages.dev` preview hosts | `X-Robots-Tag: noindex` via `public/_headers` |

`noindex` is **not** access control. The quote builder is protected by its Cloudflare Function, not by the tag.

## IndexNow

IndexNow notifies participating engines (Bing, DuckDuckGo, Yandex, Seznam) that URLs changed, so they can re-crawl sooner. It is a discovery request, **not** proof of indexing, and does not replace Google Search Console.

- **Key file:** `public/658e10df975e425fb642e40fc446ce9c.txt` is copied verbatim into every build and served at `https://jnbevents.co.uk/658e10df975e425fb642e40fc446ce9c.txt`. IndexNow keys are public by design (the file is how ownership is proven) — they are not secrets, but the script never prints the key value itself. To rotate the key: replace the file, update `KEY` in `scripts/indexnow.mjs` (the script also refuses to submit from a local build whose `dist/` key file does not match), deploy, then submit.
- **Script:** `scripts/indexnow.mjs` (standard library only) reads the sitemap (`dist/sitemap.xml` after a build, or `--sitemap-url`), keeps only canonical https URLs on the `site.config.mjs` host (dropping `/quote/`, `/404`, other hosts, query/fragment variants and duplicates), and POSTs batches of at most 10,000 to `https://api.indexnow.org/IndexNow` with `keyLocation` on every payload. HTTP 429 and 5xx are retried with backoff (honouring `Retry-After`, capped); other errors fail visibly with the status and a hint. Logs show discovered/eligible/submitted/accepted/failed counts and per-batch statuses. Exit code is non-zero when any batch ultimately fails.
- **Changed-only mode:** `--changed-since <git-ref>` diffs that ref against `HEAD` and maps changed files to the pages they affect (service/area/project content → its page plus the listing index; templates, layouts, components and lib code → the whole sitemap; deleted or draft (`published: false`) projects are never submitted). It works from git rather than the live sitemap, so it stays correct while a deploy is still rolling out.
- **Automation:** `.github/workflows/indexnow.yml` runs on pushes to `main` that touch `src/` or `public/` (docs-only pushes skip it). Cloudflare Pages deploys on push independently, so the workflow builds the site itself (submitting from the generated `dist/sitemap.xml` — fetching the production sitemap from a GitHub Actions runner earns a Cloudflare `403` bot challenge) and polls the production key file until the new deploy is serving it (up to ~9 minutes), then submits the pages changed by that push (`github.event.before` → `HEAD`). A failed submission fails the workflow run — loudly — but cannot break the already-completed deployment. Because the key file is live from the previous deploy on later pushes, the wait may pass immediately; the git-derived URLs do not depend on sitemap freshness, and engines fetch pages asynchronously, so a submission landing a minute before the deploy finishes is harmless.

```bash
npm run indexnow -- --dry-run                                  # preview a full submission (after a build)
npm run indexnow                                               # full submission from dist/sitemap.xml
npm run indexnow -- --changed-since HEAD~1                     # only pages changed since a ref
npm run indexnow -- --full --sitemap-url https://jnbevents.co.uk/sitemap.xml   # full, from the live sitemap
```

Manual full submission: Actions → **IndexNow** → Run workflow → mode `full` (or the commands above after confirming the deploy is live). Manual changed submission: same workflow with mode `changed` and an optional `changed_since` ref.

Verify after a run: the workflow log summary line (`submitted / accepted / failed`), `curl -i https://jnbevents.co.uk/658e10df975e425fb642e40fc446ce9c.txt` returning `200` with the key as the whole body, and — for actual indexing evidence — Bing Webmaster Tools / Google Search Console, never the submission response alone.

Common API responses: `200`/`202` accepted for discovery · `400` malformed payload or URL/host mismatch · `401` key not accepted (key/config mismatch) · `403` key file not verifiable at `keyLocation` (usually not deployed yet) · `404` wrong endpoint · `422` URL not valid for the host · `429` rate limited (the script backs off and retries).

Removed pages: IndexNow has no delete operation. Deleted URLs are simply no longer submitted (changed mode maps deletions to their listing index, never to the deleted page); engines drop the URL after crawling the resulting `404`/`301`.

## Search consoles

- `BaseLayout.astro` includes a Bing Webmaster verification meta tag.
- Google Search Console setup is still an owner task: add the site, submit the sitemap, and create/claim the Google Business Profile for the Leicester business.
- Keep the business name, phone number and service areas consistent between the site, the Google Business Profile and social profiles.

## Redirects

`public/_redirects` preserves three legacy URLs with `301`s. Add a redirect rather than deleting a previously public URL.

Do not add a redirect for `/sitemap.xml`; it would shadow the generated page.

## Evidence rule

Never claim that a page is indexed, ranking or receiving traffic without evidence from Google Search Console, Bing Webmaster Tools or the owner. IndexNow submission is not proof of indexing.

## Related

- [seo-strategy.md](seo-strategy.md)
- [local-seo.md](local-seo.md)
- [geo-aeo.md](geo-aeo.md)
- [../roadmap.md](../roadmap.md)

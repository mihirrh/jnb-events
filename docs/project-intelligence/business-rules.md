# Business rules

These are commercial and product requirements, not implementation preferences. Future agents must preserve them unless the owner explicitly changes the requirement.

## `/quote/` is owner-only

`/quote/` is an **internal administrative tool for the JNB Events owner**. It is not customer-facing, not a public quotation form, not a landing page and never a sales page.

- Its purpose is for the owner to build branded quotations and download client-ready PDFs.
- Customers and the public must never access the builder. They receive only the PDF the owner chooses to send.
- The owner is the sole permitted user and signs in with `QUOTE_PASSWORD` through the Cloudflare password gate.
- Do not link `/quote/` from public pages, navigation, the sitemap or marketing content.
- Do not promote it for SEO. It is `noindex` and excluded from the sitemap.
- `noindex` is **not** access control. The Cloudflare Pages Function is.

See [security.md](security.md) and [decisions/0003-owner-only-quote-tool.md](decisions/0003-owner-only-quote-tool.md).

## Quotation behaviour

- The owner enters the client name, event date and venue, and edits line items, prices, a percentage discount and VAT.
- Packages are optional shortcuts, never a requirement. Adding one appends a normal billable row (price deliberately blank, because the owner decides it per quotation) plus one free, editable row per complimentary inclusion. The owner can still build a quotation entirely by hand.
- Package definitions live in `src/data/quote-packages.ts` (code, not CMS content) and hold no prices: id, name, optional description, inclusions and an `active` flag.
- All money maths uses whole pence; `src/lib/quote.ts` is the single source of truth.
- The PDF is generated in the browser with PDFKit and is never uploaded or stored.
- Starting items, discount/VAT defaults and PDF wording are CMS-editable in `src/content/pages/quote.yaml`.
- The PDF is a branded A4 document with a Cover, About us and Important Notice page around the itemised Event Details. Long quotations continue onto extra pages.
- Packages are printed as one visual block: the package name and its manually entered price, then its complimentary inclusions on a warm cream panel with gold ticks and an INCLUDED label. The block is recognised from explicit row metadata (`QuoteItem.group`), never by matching descriptions.

Do not change the pence maths, the cookie contract or the password gate without explicit owner authorisation.

## Truthful marketing

- Never invent reviews, ratings, awards, years in business, insurance, risk assessments, venue relationships or credentials.
- Only publish owner-supplied facts.
- Testimonials must be genuine and permitted. The current sample is unpublished, so the section hides itself.
- Only claim a city or region when a project's `location` supports it, and only state venue capabilities that have been confirmed.
- Placeholder photography is public and should be replaced with real event photography; do not pretend it is real work.

## WhatsApp-first conversion

- WhatsApp is the primary call to action. Phone numbers and pre-filled messages are configured in `src/content/settings/site.yaml` and per-service/area content.
- The contact form is a secondary route. It must fail gracefully and point visitors to WhatsApp if email delivery is unavailable.
- Keep the business name, phone number and service areas consistent with the Google Business Profile and social profiles.

## No-code editing and no paid services

- The owner edits content through Pages CMS; changes must remain possible without code.
- The project deliberately avoids paid services, subscriptions and APIs. Do not introduce one without explicit approval.
- No analytics or tracking scripts, so no cookie banner is needed. Do not add tracking casually.

## Domain and configuration

- `site.config.mjs` is the single source of truth for the live domain. Never hardcode the hostname elsewhere.
- The current domain is an assumption (`https://jnbevents.co.uk`) and must be confirmed before launch.

## SEO guardrails

- SEO is implemented and still experimental. Inspect existing implementation before changing it.
- Keep unique titles and descriptions, one `<h1>`, self-canonicals with trailing slashes, and `lang="en-GB"`.
- Preserve canonical URLs, structured data and indexing controls.
- Do not create duplicate local landing pages or competing metadata.
- Treat SEO changes as measurable experiments and record meaningful results.
- Do not claim indexing or rankings without evidence.

See [seo/README.md](seo/README.md).

## Design guardrails

- Preserve the premium, editorial aesthetic.
- Gold is an accent, never a button fill.
- Keep photographs visible; never hide them behind reveal animations.
- Respect accessibility and reduced-motion requirements.
- Avoid generic templates, unnecessary redesigns and excessive animation.

## Secrets

Never commit secrets or credentials. This includes `QUOTE_PASSWORD`, `CF_ACCOUNT_ID`, `EMAIL_API_TOKEN`, `INSTAGRAM_ACCESS_TOKEN`, `ENQUIRY_TO` if treated as private, the Cloudflare deploy hook and any agent or server token. `.env` and `.dev.vars` stay git-ignored.

## Related

- [security.md](security.md)
- [project-context.md](project-context.md)
- [design-system.md](design-system.md)
- [seo/seo-strategy.md](seo/seo-strategy.md)

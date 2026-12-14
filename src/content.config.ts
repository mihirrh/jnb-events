import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PROJECT_CATEGORIES } from './lib/categories';

/**
 * Content model. Every collection here is editable in Pages CMS (see `.pages.yml`).
 * Image fields are written by the CMS as `/src/assets/media/...` paths; Astro's
 * `image()` resolves them so every photo is optimised at build time.
 */

const seo = z.object({
  title: z.string().max(65),
  description: z.string().max(170),
});

const cta = z.object({
  label: z.string(),
  message: z.string().optional(),
});

/* ---------------------------------- Global settings --------------------------------- */
const settings = defineCollection({
  loader: glob({ pattern: 'site.yaml', base: './src/content/settings' }),
  schema: ({ image }) =>
    z.object({
      siteName: z.string(),
      tagline: z.string(),
      description: z.string(),
      logo: image().optional(),
      logoAlt: z.string().optional(),
      contact: z.object({
        /** Shown to visitors exactly as typed, e.g. "07872 340258". */
        whatsappNumber: z.string(),
        /** Pre-filled text for WhatsApp chats opened from the site. */
        whatsappMessage: z.string(),
        /** Leave blank until the owner supplies an address. */
        email: z.string().optional().default(''),
        /** Optional form-handling URL (Formspree, Web3Forms, etc). Blank = enquiries open in WhatsApp/email. */
        formEndpoint: z.string().optional().default(''),
      }),
      location: z.object({
        locality: z.string(),
        region: z.string(),
        country: z.string(),
      }),
      serviceAreas: z.array(z.string()).min(1),
      serviceAreaNote: z.string(),
      social: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    }),
});

/* ------------------------------------- Home page ------------------------------------ */
const home = defineCollection({
  loader: glob({ pattern: 'home.yaml', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      seo,
      hero: z.object({
        eyebrow: z.string(),
        headline: z.string(),
        subheading: z.string(),
        image: image(),
        imageAlt: z.string().min(3),
        primaryCta: cta,
        secondaryCtaLabel: z.string(),
      }),
      intro: z.object({
        eyebrow: z.string(),
        heading: z.string(),
        body: z.string(),
        image: image(),
        imageAlt: z.string().min(3),
        secondImage: image(),
        secondImageAlt: z.string().min(3),
        linkLabel: z.string(),
      }),
      services: z.object({
        eyebrow: z.string(),
        heading: z.string(),
        intro: z.string(),
        ctaHeading: z.string(),
        ctaText: z.string(),
        ctaMessage: z.string().optional(),
      }),
      mandaps: z
        .object({
          eyebrow: z.string().optional(),
          heading: z.string().optional(),
          intro: z.string().optional(),
          serviceLinkText: z.string().optional(),
          galleryLinkText: z.string().optional(),
          items: z
            .array(
              z.object({
                id: z.string(),
                title: z.string(),
                subtitle: z.string(),
                image: image().optional(),
                imageAlt: z.string().min(3).optional(),
                description: z.string().optional(),
                whatsappMessage: z.string().optional(),
              }),
            )
            .optional(),
        })
        .optional(),
      featured: z.object({
        eyebrow: z.string(),
        heading: z.string(),
        intro: z.string(),
        linkLabel: z.string(),
      }),
      testimonials: z.object({
        eyebrow: z.string(),
        heading: z.string(),
      }),
      cta: z.object({
        eyebrow: z.string(),
        heading: z.string(),
        text: z.string(),
        image: image(),
        imageAlt: z.string().min(3),
        label: z.string(),
        message: z.string().optional(),
      }),
    }),
});

/* ------------------------------------- About page ----------------------------------- */
const about = defineCollection({
  loader: glob({ pattern: 'about.md', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      seo,
      eyebrow: z.string(),
      heading: z.string(),
      lead: z.string(),
      image: image(),
      imageAlt: z.string().min(3),
      secondImage: image(),
      secondImageAlt: z.string().min(3),
      highlightsHeading: z.string(),
      highlights: z.array(z.object({ title: z.string(), text: z.string() })).min(1),
      faqHeading: z.string(),
      faq: z.array(z.object({ question: z.string(), answer: z.string() })).min(1),
      ctaHeading: z.string(),
      ctaText: z.string(),
    }),
});

/* ------------------------------------ Contact page ---------------------------------- */
const contact = defineCollection({
  loader: glob({ pattern: 'contact.md', base: './src/content/pages' }),
  schema: z.object({
    seo,
    eyebrow: z.string(),
    heading: z.string(),
    lead: z.string(),
    whatsappHeading: z.string(),
    whatsappText: z.string(),
    areaHeading: z.string(),
    areaText: z.string(),
    formHeading: z.string(),
    formText: z.string(),
  }),
});

/* ------------------------- Simple pages: services, gallery, privacy ------------------ */
const pages = defineCollection({
  loader: glob({ pattern: '{services,gallery,privacy,terms}.md', base: './src/content/pages' }),
  schema: z.object({
    seo,
    eyebrow: z.string().optional(),
    heading: z.string(),
    lead: z.string().optional(),
  }),
});

/* ----------------------------------- Quote builder ---------------------------------- */
// Defaults for the unlisted /quote/ tool: starting line items, discount/VAT switches and the fixed
// wording of the quotation PDF. Client name, date and venue are typed in the tool each time.
const quote = defineCollection({
  loader: glob({ pattern: 'quote.yaml', base: './src/content/pages' }),
  schema: z.object({
    seo,
    heading: z.string(),
    lead: z.string(),
    items: z
      .array(
        z.object({
          description: z.string().max(140),
          price: z.number().min(0).default(0),
          free: z.boolean().default(false),
        }),
      )
      .default([]),
    discount: z.object({ enabled: z.boolean(), percent: z.number().min(0).max(100) }),
    vat: z.object({ enabled: z.boolean(), rate: z.number().min(0).max(100) }),
    pdf: z.object({
      aboutHeading: z.string(),
      aboutBody: z.string(),
      quoteHeading: z.string(),
      quoteSubheading: z.string(),
      packageLabel: z.string(),
      noticeHeading: z.string(),
      offerText: z.string(),
      bookingNote: z.string(),
      invitation: z.string(),
      thanks: z.string(),
    }),
  }),
});

/* ------------------------------------- Services ------------------------------------- */
const services = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/services' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** Optional custom H1 heading. Defaults to title. */
      h1: z.string().optional(),
      /** Lower numbers appear first. */
      order: z.number().int(),
      /** One-line summary used on cards and in meta descriptions. */
      summary: z.string().max(220),
      /** Larger intro paragraph on the service page. */
      lead: z.string(),
      /** Optional hero eyebrow line. Defaults to the shared "Based in … · Serving UK Venues". */
      heroEyebrow: z.string().optional(),
      /** Optional location note under the hero buttons. Defaults to the shared service-area note. */
      heroNote: z.string().optional(),
      image: image(),
      imageAlt: z.string().min(3),
      secondImage: image().optional(),
      secondImageAlt: z.string().optional(),
      /** Optional short video stored in the public directory, e.g. /videos/haldi-setup.mp4. */
      video: z.string().optional(),
      videoCaption: z.string().optional(),
      keyPoints: z.array(z.string()).min(1),
      /** Optional heading above the key points. Defaults to "What is included". */
      keyPointsHeading: z.string().optional(),
      /** Shows projects from this gallery category on the service page. */
      relatedCategory: z.enum(PROJECT_CATEGORIES).optional(),
      /** Pre-filled WhatsApp message for this service. */
      whatsappMessage: z.string().optional(),
      /** Optional FAQ items for on-page Q&A and FAQPage schema. */
      faq: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
      seo,
    }),
});

/* -------------------------------- Portfolio / gallery -------------------------------- */
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      category: z.enum(PROJECT_CATEGORIES),
      summary: z.string().max(220),
      /** Optional venue/area, e.g. "Leicestershire". Only add what is true. */
      location: z.string().optional(),
      /** Used for ordering (newest first). */
      date: z.coerce.date(),
      /** Featured projects appear on the homepage. */
      featured: z.boolean().default(false),
      /** Hide drafts/sample work from public listings and search until real project material is ready. */
      published: z.boolean().default(true),
      /** First image is the cover. */
      /** Each photo needs descriptive alt text (accessibility + SEO). */
      images: z.array(z.object({
        image: image(),
        alt: z.string().min(3),
        /** Optional width / height ratio override to preserve a photo's composition. */
        aspectRatio: z.number().positive().optional(),
      })).min(1),
      /** Optional short video stored in the public directory, e.g. /videos/haldi-setup.mp4. */
      video: z.string().optional(),
      videoCaption: z.string().optional(),
      seoDescription: z.string().max(170).optional(),
    }),
});

/* ------------------------------------ Testimonials ----------------------------------- */
const testimonials = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/testimonials' }),
  schema: z.object({
    quote: z.string(),
    name: z.string(),
    /** e.g. "Wedding" or "Corporate event". */
    event: z.string().optional(),
    /** e.g. "Google review". Shown beside the name when set. */
    source: z.string().optional(),
    order: z.number().int().default(100),
    /** Only published testimonials are shown. The section hides itself if none are published. */
    published: z.boolean().default(false),
  }),
});

/* -------------------------------- Location pages ------------------------------------- */
const areas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/areas' }),
  schema: ({ image }) =>
    z.object({
      city: z.string(),
      region: z.string(),
      serviceType: z.string(),
      h1: z.string(),
      eyebrow: z.string(),
      summary: z.string().max(220),
      lead: z.string(),
      distanceNote: z.string(),
      image: image(),
      imageAlt: z.string().min(3),
      secondImage: image().optional(),
      secondImageAlt: z.string().optional(),
      venues: z.array(z.object({ name: z.string(), description: z.string() })).min(1),
      keyFeatures: z.array(z.string()).min(1),
      faq: z.array(z.object({ question: z.string(), answer: z.string() })).min(1),
      whatsappMessage: z.string(),
      seo,
    }),
});

export const collections = { settings, home, about, contact, pages, quote, services, projects, testimonials, areas };

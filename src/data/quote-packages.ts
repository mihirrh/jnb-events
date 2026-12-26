/**
 * Predefined packages for the owner-only /quote/ builder.
 *
 * Adding a package to a quotation appends its main row as a normal billable
 * line item (the owner types the price) plus one free, editable line item per
 * inclusion. The definitions here never contain prices: every quotation is
 * priced individually.
 *
 * This file is code, not CMS content. Keep `quote.yaml` for the starting line
 * items, discount/VAT defaults and PDF wording.
 */

export interface QuotePackage {
  /** Stable identifier used by the package dropdown. */
  id: string;
  /** Name shown in the dropdown and used as the main line-item description. */
  name: string;
  /** Optional supporting text for future use in the builder. */
  description?: string;
  /** Complimentary items added as free, editable line items. */
  inclusions: readonly string[];
  /** Set to false to hide a package without deleting its definition. */
  active?: boolean;
}

export const QUOTE_PACKAGES = [
  {
    id: 'six-pillar-mandap',
    name: '6 Pillar Mandap',
    inclusions: [
      '6 Ornate Bridal Chairs',
      '2 Bajots & Patlas',
      '1 Havan Kund',
      '4 Choris',
      'Ganesh for Ever — Ornate Ganesh statue and welcome display.',
      'Entrance Gate — Decorative ceremony entrance archway.',
      'Pleated Backdrop for Mandap.',
      'Carpet for Mandap & Walkway.',
    ],
  },
  {
    id: 'four-pillar-mandap',
    name: '4 Pillar Mandap',
    inclusions: [],
  },
  {
    id: 'basic-dj-package',
    name: 'Basic DJ Package',
    inclusions: [
      'Digital Sound System - 2 Bass Bin/2 Top Speakers',
      'Basic DJ Booth',
      '4x Moving Head Disco Lights',
      '1x Pioneer DDJ FLX10 Professional DJ Deck',
      '2x Professional Cordless Microphones',
      '1x Haze Machine',
      '1x Professional DJ',
    ],
  },
] as const satisfies readonly QuotePackage[];

export type QuotePackageId = (typeof QUOTE_PACKAGES)[number]['id'];

/** Packages offered in the builder. Inactive entries stay defined but hidden. */
export const ACTIVE_QUOTE_PACKAGES: readonly QuotePackage[] = QUOTE_PACKAGES.filter(
  (pkg: QuotePackage) => pkg.active !== false,
);

/**
 * Quote maths and formatting, shared by the quote page (live totals) and the PDF.
 * All money is held as whole pence so totals never pick up floating-point drift.
 */

/**
 * Links a row to a package preset chosen in the builder. The UI sets this explicitly when it clones
 * a package into rows; nothing downstream ever infers package membership by matching descriptions.
 */
export interface QuoteItemGroup {
  /** Preset id from `src/data/quote-packages.ts`, e.g. `six-pillar-mandap`. */
  packageId: string;
  /** Instance id, so the same preset can appear in one quotation more than once. */
  groupId: string;
  /** `main` is the billable package row; `inclusion` is one of its complimentary rows. */
  role: 'main' | 'inclusion';
}

export interface QuoteItem {
  description: string;
  /** Price in pence. Ignored (treated as 0) when `free`. */
  pence: number;
  free: boolean;
  /** Present only on rows created from a package preset. */
  group?: QuoteItemGroup;
}

export interface QuoteSwitches {
  discountEnabled: boolean;
  /** 0-100, may have decimals. */
  discountPercent: number;
  vatEnabled: boolean;
  /** 0-100, may have decimals. */
  vatRate: number;
}

export interface QuoteTotals {
  subtotal: number;
  discount: number;
  afterDiscount: number;
  vat: number;
  total: number;
}

const clampPercent = (n: number) => (Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0);

export function calculate(items: QuoteItem[], s: QuoteSwitches): QuoteTotals {
  // Defence in depth: pence must already be whole numbers (parsePence guarantees this). Anything else is a
  // programming error, never something to round, clamp or silently treat as £0.00.
  for (const i of items) {
    if (!i.free && (!Number.isSafeInteger(i.pence) || i.pence < 0)) {
      throw new Error(`Invalid price amount for "${i.description || 'item'}": prices must be whole pence of £0.00 or more.`);
    }
  }
  const subtotal = items.reduce((sum, i) => sum + (i.free ? 0 : i.pence), 0);
  const discount = s.discountEnabled ? Math.round((subtotal * clampPercent(s.discountPercent)) / 100) : 0;
  const afterDiscount = subtotal - discount;
  const vat = s.vatEnabled ? Math.round((afterDiscount * clampPercent(s.vatRate)) / 100) : 0;
  return { subtotal, discount, afterDiscount, vat, total: afterDiscount + vat };
}

/**
 * Why a typed price is not acceptable GBP, or `null` when it is. A blank field is an error at this layer:
 * on a row that is not ticked Free, a price must be entered explicitly — £0.00 is a valid deliberate
 * entry, but silence is not. (The builder skips this check entirely for Free/disabled fields.) Anything
 * typed must be a whole number of pounds with at most two decimal places — excess precision is rejected
 * outright and never rounded or truncated into a different amount.
 */
export function priceInputError(input: string): string | null {
  if (input.trim() === '') return 'Enter a price of £0.00 or more.';
  const typed = input.trim().replace(/^£\s*/, '');
  if (typed === '') return 'Enter a valid price, for example 1250.00.';
  if (typed.startsWith('-')) return 'Enter a price of £0.00 or more — negative amounts are not allowed.';
  const cleaned = typed.replace(/[\s,]/g, '');
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) {
    return /[a-z]/i.test(cleaned)
      ? 'Enter a price using numbers only, for example 1250.00.'
      : 'Enter a valid price, for example 1250.00.';
  }
  const fraction = cleaned.split('.')[1] ?? '';
  if (fraction.length > 2) return 'Use at most two decimal places (pennies), for example 1250.55.';
  const whole = cleaned.split('.')[0] || '0';
  if (BigInt(whole) > BigInt(Number.MAX_SAFE_INTEGER) / 100n) return 'Enter a smaller price.';
  return null;
}

/**
 * Typed text such as "£1,250", "1250.5" or "1 250" -> pence, built digit by digit so no floating-point
 * rounding ever happens. Returns `null` for anything invalid, including a blank field (see
 * `priceInputError`); an explicit "0"/"0.00" returns 0. Callers must not silently substitute a value
 * for `null` in totals or the PDF.
 */
export function parsePence(input: string): number | null {
  if (priceInputError(input)) return null;
  const cleaned = input.trim().replace(/^£\s*/, '').replace(/[\s,]/g, '');
  const [wholePart = '', fractionPart = ''] = cleaned.split('.');
  const pence = BigInt(wholePart || '0') * 100n + BigInt((fractionPart + '00').slice(0, 2));
  return pence <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(pence) : null;
}

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
/** 125000 -> "£1,250.00" */
export const formatPence = (pence: number) => gbp.format(pence / 100);

/** 10 -> "10", 12.5 -> "12.5" (no trailing zeros, for "Special discount (10%)"). */
export const formatPercent = (n: number) => String(Number(clampPercent(n).toFixed(2)));

/** "2027-06-14" -> "14 June 2027". Empty or invalid input returns the fallback. */
export function formatDate(iso: string, fallback = 'To be confirmed'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return fallback;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime()) || date.getUTCMonth() !== m - 1) return fallback;
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
}

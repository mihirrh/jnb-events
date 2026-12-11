/**
 * Draws the JNB Events quotation onto a PDFKit document: cover, about, event details (flows onto extra
 * pages if the list is long) and the important notice.
 *
 * The drawing code is environment-neutral: the caller creates the document with `PDF_OPTIONS`, hands in the
 * font bytes, and collects the output (the browser uses `toBlob`, the review harness uses `toBytes`).
 * The JNB Events wordmark is drawn as vector outlines from `brand-paths.ts` (generated from brand/jnb_logo.svg).
 */
import type { PDFDocument } from 'pdfkit';
import { BRAND_FULL, BRAND_WORDMARK } from './brand-paths';
import { calculate, formatDate, formatPence, formatPercent, type QuoteItem, type QuoteSwitches } from './quote';

export const PDF_OPTIONS = { size: 'A4', margin: 0, font: null, autoFirstPage: false } as const;

export interface PdfWording {
  aboutHeading: string;
  aboutBody: string;
  quoteHeading: string;
  quoteSubheading: string;
  packageLabel: string;
  noticeHeading: string;
  /** May contain {percent}. */
  offerText: string;
  bookingNote: string;
  invitation: string;
  thanks: string;
}

export interface QuotePdfData {
  clientName: string;
  /** ISO date (yyyy-mm-dd) or empty. */
  eventDate: string;
  venue: string;
  items: QuoteItem[];
  switches: QuoteSwitches;
  wording: PdfWording;
  contact: { phone: string; email: string; website: string };
  fonts: { serif: Uint8Array; serifItalic: Uint8Array; sans: Uint8Array; sansBold: Uint8Array };
  /** PNG of the full logo (arch, lotus and wordmark) for the cover. */
  logo: Uint8Array;
}

/* ------------------------------------------------------------------ palette (same tokens as the site) */
const C = {
  cream: '#faf7f2',
  creamDeep: '#f1ebe0',
  ink: '#1f1b16',
  inkSoft: '#3a342c',
  muted: '#5f574c',
  gold: '#b8954a',
  logo: '#9d6c0c', // the gold in the supplied logo
  goldDeep: '#7f6428',
  line: '#ddd3c2',
} as const;

const F = { serif: 'Serif', serifItalic: 'SerifItalic', sans: 'Sans', sansBold: 'SansBold' } as const;
type FontKey = (typeof F)[keyof typeof F];

const W = 595.28;
const H = 841.89;
const M = 64; // side margin on content pages
const CW = W - M * 2;

/* ------------------------------------------------------------------ text helpers */

/** The embedded fonts are Latin subsets: keep what they can draw, fold accents to ASCII, drop the rest. */
export function clean(input: string): string {
  const ok = /[\u0020-\u007E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/;
  let out = '';
  for (const ch of input.replace(/[\r\t]+/g, ' ')) {
    if (ch === '\n' || ok.test(ch)) out += ch;
    else {
      const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (base !== ch && /^[\u0020-\u007E]+$/.test(base)) out += base;
    }
  }
  return out.replace(/ {2,}/g, ' ').trim();
}

function font(doc: PDFDocument, f: FontKey, size: number, color: string) {
  doc.font(f).fontSize(size).fillColor(color);
}

/** One line of upper-case, letter-spaced text. Centre alignment is corrected for the trailing space. */
function caps(
  doc: PDFDocument,
  text: string,
  x: number,
  y: number,
  o: { f?: FontKey; size: number; color: string; spacing: number; align?: 'left' | 'center' | 'right'; width?: number },
) {
  font(doc, o.f ?? F.sansBold, o.size, o.color);
  const align = o.align ?? 'left';
  const width = o.width ?? W;
  const shift = align === 'center' ? o.spacing / 2 : align === 'right' ? o.spacing : 0;
  doc.text(text.toUpperCase(), x + shift, y, { width, align, characterSpacing: o.spacing, lineBreak: false });
}

/** Paragraph helper that returns the height it used. */
function para(
  doc: PDFDocument,
  text: string,
  x: number,
  y: number,
  o: { f: FontKey; size: number; color: string; width: number; align?: 'left' | 'center' | 'right'; lineGap?: number },
): number {
  font(doc, o.f, o.size, o.color);
  const opts = { width: o.width, align: o.align ?? 'left', lineGap: o.lineGap ?? 0 };
  const h = doc.heightOfString(text, opts);
  doc.text(text, x, y, opts);
  return h;
}

/** A heading where *word* is set in italic. Wraps by word; returns the y after the last line. */
function rich(
  doc: PDFDocument,
  src: string,
  x: number,
  y: number,
  width: number,
  o: { size: number; lineHeight: number; color: string; align?: 'left' | 'center' },
): number {
  type Tok = { w: string; f: FontKey };
  const toks: Tok[] = [];
  for (const part of src.split(/(\*[^*]+\*)/)) {
    if (!part) continue;
    const italic = part.startsWith('*') && part.endsWith('*') && part.length > 2;
    const text = italic ? part.slice(1, -1) : part;
    for (const w of text.split(/\s+/)) if (w) toks.push({ w, f: italic ? F.serifItalic : F.serif });
  }
  const measure = (t: Tok) => {
    doc.font(t.f).fontSize(o.size);
    return doc.widthOfString(t.w);
  };
  doc.font(F.serif).fontSize(o.size);
  const space = doc.widthOfString(' ');
  const lines: { toks: Tok[]; w: number }[] = [];
  let cur: Tok[] = [];
  let curW = 0;
  for (const t of toks) {
    const w = measure(t);
    if (cur.length && curW + space + w > width) {
      lines.push({ toks: cur, w: curW });
      cur = [];
      curW = 0;
    }
    curW += (cur.length ? space : 0) + w;
    cur.push(t);
  }
  if (cur.length) lines.push({ toks: cur, w: curW });
  let ly = y;
  for (const ln of lines) {
    let lx = o.align === 'center' ? x + (width - ln.w) / 2 : x;
    for (const t of ln.toks) {
      font(doc, t.f, o.size, o.color);
      doc.text(t.w, lx, ly, { lineBreak: false });
      lx += measure(t) + space;
    }
    ly += o.lineHeight;
  }
  return ly;
}

const hairline = (doc: PDFDocument, x1: number, y: number, x2: number, color: string = C.line, w = 0.6) => {
  doc.save().lineWidth(w).strokeColor(color).moveTo(x1, y).lineTo(x2, y).stroke().restore();
};

/** "LABEL ———————" section marker, like the website's folio line. */
function folio(doc: PDFDocument, label: string, x: number, y: number, width: number) {
  caps(doc, label, x, y, { size: 8, color: C.goldDeep, spacing: 2.6 });
  font(doc, F.sansBold, 8, C.goldDeep);
  const tw = doc.widthOfString(label.toUpperCase(), { characterSpacing: 2.6 });
  hairline(doc, x + tw + 14, y + 4.2, x + width, C.line);
}

/* ------------------------------------------------------------------ brand drawing */

/** The JNB Events wordmark as vector outlines, centred on `cx`, `width` points wide. Returns its height. */
function drawWordmark(doc: PDFDocument, cx: number, top: number, width: number, color: string): number {
  const { x, y, w, h } = BRAND_WORDMARK.box;
  const s = width / w;
  doc.save().translate(cx - width / 2, top).scale(s).translate(-x, -y);
  doc.path(BRAND_WORDMARK.d).fill(color);
  doc.restore();
  return h * s;
}

/**
 * Flowing hairline ribbons that sweep out of a page corner. Drawn once for the top-right corner in local
 * coordinates (origin at the corner, x runs left, y runs down) and mirrored for the bottom-left.
 */
function cornerFlow(doc: PDFDocument, corner: 'tr' | 'bl', scale: number, opacity: number) {
  doc.save();
  if (corner === 'tr') doc.translate(W, 0);
  else doc.translate(0, H).scale(-1, -1);
  doc.scale(scale);
  doc.lineCap('round').lineWidth(0.7 / scale).strokeColor(C.gold);
  const n = 8;
  for (let i = 0; i < n; i++) {
    // Each ribbon enters on the top edge, sweeps into the page in a soft S and leaves through the right edge.
    // Spacing widens with i, so the family fans out like silk rather than reading as concentric rings.
    const a = 60 + i * 26 + i * i * 1.2;
    doc.strokeOpacity(opacity * (1 - (i / n) * 0.65));
    doc
      .moveTo(-a, -2)
      .bezierCurveTo(-a - 34, a * 0.34, -a * 0.52, a * 0.5 + 34, 3, a * 0.92 + 8)
      .stroke();
  }
  doc.restore();
}

function newPage(doc: PDFDocument) {
  doc.addPage();
  doc.save().rect(0, 0, W, H).fill(C.cream).restore();
}

function footer(doc: PDFDocument, n: number) {
  caps(doc, `JNB Events   \u00B7   ${String(n).padStart(2, '0')}`, 0, H - 42, { f: F.sans, size: 7.5, color: C.muted, spacing: 2.4, align: 'center', width: W });
}

/* ------------------------------------------------------------------ pages */

function cover(doc: PDFDocument, d: QuotePdfData) {
  newPage(doc);
  cornerFlow(doc, 'tr', 1, 0.8);
  cornerFlow(doc, 'bl', 1, 0.8);

  // The full logo (arch, lotus, wordmark and its own tagline), centred in the upper half.
  const logoW = 360;
  doc.image(d.logo, (W - logoW) / 2, 372 - (logoW * BRAND_FULL.height) / BRAND_FULL.width, { width: logoW });
  hairline(doc, W / 2 - 24, 436, W / 2 + 24, C.gold, 0.7);

  // Prepared for / Date / Venue: labels right-aligned to a shared colon, values flowing right of it.
  const rows: [string, string][] = [
    ['Prepared for', clean(d.clientName) || 'Our valued client'],
    ['Date', formatDate(d.eventDate)],
    ['Venue', clean(d.venue) || 'To be confirmed'],
  ];
  const colon = W / 2 - 22;
  let y = 476;
  for (const [label, value] of rows) {
    caps(doc, label, colon - 280, y + 3, { size: 8, color: C.muted, spacing: 2.4, align: 'right', width: 270 });
    font(doc, F.serif, 8, C.gold);
    doc.text(':', colon, y + 1, { lineBreak: false });
    const h = para(doc, value, colon + 16, y - 2, { f: F.serif, size: 15, color: C.ink, width: W / 2 - 22 - 40 + 22 });
    y += Math.max(h, 18) + 14;
  }
}

function about(doc: PDFDocument, d: QuotePdfData) {
  newPage(doc);
  cornerFlow(doc, 'tr', 0.62, 0.6);
  cornerFlow(doc, 'bl', 0.62, 0.6);
  const x = 84;
  const w = W - x * 2;
  folio(doc, 'About us', x, 150, w);
  let y = rich(doc, clean(d.wording.aboutHeading).replace(/ (Modern Elegance)$/, ' *$1*'), x, 190, w, { size: 36, lineHeight: 40, color: C.ink });
  y += 18;
  hairline(doc, x, y, x + 36, C.gold, 0.8);
  y += 34;
  const [lead, ...rest] = clean(d.wording.aboutBody).split(/\n\s*\n/);
  if (lead) y += para(doc, lead, x, y, { f: F.serifItalic, size: 16, color: C.ink, width: w, lineGap: 5 }) + 22;
  for (const p of rest) y += para(doc, p, x, y, { f: F.sans, size: 11, color: C.inkSoft, width: Math.min(w, 380), lineGap: 6 }) + 14;
  footer(doc, 2);
}

function quote(doc: PDFDocument, d: QuotePdfData): number {
  const t = calculate(d.items, d.switches);
  const sw = d.switches;
  let page = 3;
  const limit = H - 118;

  const decorate = () => {
    cornerFlow(doc, 'tr', 0.55, 0.55);
    cornerFlow(doc, 'bl', 0.55, 0.55);
  };

  const header = (continued: boolean) => {
    newPage(doc);
    decorate();
    caps(doc, d.wording.quoteHeading, 0, 92, { f: F.serif, size: 27, color: C.ink, spacing: 5, align: 'center', width: W });
    caps(doc, continued ? `${d.wording.quoteSubheading} (continued)` : d.wording.quoteSubheading, 0, 134, { size: 8, color: C.goldDeep, spacing: 2.6, align: 'center', width: W });
    const who = [clean(d.clientName), formatDate(d.eventDate, ''), clean(d.venue)].filter(Boolean).join('   \u00B7   ');
    if (who) {
      font(doc, F.sans, 9, C.muted);
      let line = who;
      while (line.length > 1 && doc.widthOfString(line) > CW) line = line.slice(0, -2).trimEnd() + '\u2026';
      doc.text(line, M, 156, { width: CW + 40, align: 'center', lineBreak: false });
    }
    hairline(doc, W / 2 - 24, 184, W / 2 + 24, C.gold, 0.7);
    footer(doc, page);
    return 226;
  };

  /**
   * "LABEL —————" section marker. Packages and individual items are printed as two labelled sections so the
   * client can tell a package (with its price and what it includes) from a plain additional service.
   */
  const section = (label: string, top: number) => {
    folio(doc, label, M, top, CW);
    return top + 24;
  };

  let y = header(false);
  const priceW = 110;
  const flow: QuoteFlow = {
    limit,
    nextPage: () => {
      page += 1;
      return header(true);
    },
  };

  const blocks = quoteBlocks(d.items);
  const packageBlocks = blocks.filter((block): block is Extract<QuoteBlock, { kind: 'package' }> => block.kind === 'package');
  const itemBlocks = blocks.filter((block): block is Extract<QuoteBlock, { kind: 'item' }> => block.kind === 'item');

  if (packageBlocks.length) {
    // Keep the section marker with the first package's heading and its first inclusion.
    if (y + 24 + 92 > limit) y = flow.nextPage();
    y = section(d.wording.packageLabel, y) + 8;
    packageBlocks.forEach((block, i) => {
      if (i > 0) y += 12; // air between packages, never leading at the top of a section
      y = packageBlock(doc, block, y, flow);
    });
  }

  if (itemBlocks.length) {
    const label = packageBlocks.length ? 'Additional items' : 'Items';
    if (packageBlocks.length) y += 8;
    // Start the section on a fresh page rather than leaving a lone item under the marker. A section that
    // does continue repeats its label at the top so later pages still read as intended.
    if (y + 24 + 102 > limit) y = flow.nextPage();
    y = section(label, y);

    let onPage = 0;
    for (const block of itemBlocks) {
      const item = block.item;
      const text = clean(item.description) || 'Untitled item';
      font(doc, F.sans, 10.5, C.ink);
      const h = Math.max(doc.heightOfString(text, { width: CW - priceW - 16, lineGap: 3 }), 14);
      if (y + h + 24 > limit) {
        y = flow.nextPage();
        if (onPage > 0) {
          caps(doc, `${label} \u2014 continued`, M, y, { size: 7.5, color: C.goldDeep, spacing: 2.2, width: CW });
          y += 22;
        }
        onPage = 0;
      }
      para(doc, text, M, y + 10, { f: F.sans, size: 10.5, color: C.ink, width: CW - priceW - 16, lineGap: 3 });
      if (item.free) caps(doc, 'Free', M + CW - priceW, y + 12, { size: 8.5, color: C.goldDeep, spacing: 2, align: 'right', width: priceW });
      else {
        font(doc, F.sansBold, 10.5, C.ink);
        doc.text(formatPence(item.pence), M + CW - priceW, y + 10, { width: priceW, align: 'right', lineBreak: false });
      }
      y += h + 20;
      hairline(doc, M, y, M + CW, C.line);
      onPage += 1;
    }
  }

  // Totals block (kept together; moves to a new page if it would not fit)
  const rows: { label: string; value: string; tone?: 'gold' }[] = [{ label: 'Subtotal', value: formatPence(t.subtotal) }];
  if (sw.discountEnabled && t.discount > 0) rows.push({ label: `Special discount (${formatPercent(sw.discountPercent)}%)`, value: `\u2013${formatPence(t.discount)}`, tone: 'gold' });
  if (sw.vatEnabled) rows.push({ label: `VAT (${formatPercent(sw.vatRate)}%)`, value: formatPence(t.vat) });
  const blockH = rows.length * 26 + 76;
  if (y + 22 + blockH > limit + 40) {
    page++;
    y = header(true);
  }
  y += 22;
  const lx = M + CW * 0.45;
  for (const r of rows) {
    caps(doc, r.label, lx, y + 3, { size: 8, color: C.muted, spacing: 2, width: CW * 0.55 - 100 + 40 });
    font(doc, F.sans, 11, r.tone === 'gold' ? C.goldDeep : C.ink);
    doc.text(r.value, M + CW - 110, y, { width: 110, align: 'right', lineBreak: false });
    y += 26;
  }
  hairline(doc, lx, y + 2, M + CW, C.gold, 0.8);
  y += 18;
  caps(doc, 'Final total', lx, y + 5, { size: 8.5, color: C.ink, spacing: 2.2, width: 160 });
  if (sw.vatEnabled) caps(doc, 'Including VAT', lx, y + 21, { f: F.sans, size: 7, color: C.muted, spacing: 1.8, width: 160 });
  font(doc, F.serif, 28, C.goldDeep);
  doc.text(formatPence(t.total), M + CW - 190, y, { width: 190, align: 'right', lineBreak: false });
  return page;
}

/* ------------------------------------------------------------------ package blocks */

export type QuoteBlock =
  | { kind: 'item'; item: QuoteItem }
  | { kind: 'package'; main: QuoteItem; inclusions: QuoteItem[] };

/**
 * Groups rows using the explicit `group` metadata the builder writes when it clones a package preset.
 * Descriptions are never inspected. Only consecutive rows of one group are joined, so a manual item
 * between two packages always keeps them apart. An inclusion whose main row has been removed is left
 * as an ordinary row rather than being attached to the wrong package.
 */
export function quoteBlocks(items: QuoteItem[]): QuoteBlock[] {
  const out: QuoteBlock[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const group = item.group;
    if (!group || group.role !== 'main') {
      out.push({ kind: 'item', item });
      continue;
    }
    const inclusions: QuoteItem[] = [];
    let next = i + 1;
    while (next < items.length) {
      const candidate = items[next];
      const candidateGroup = candidate.group;
      if (!candidateGroup || candidateGroup.groupId !== group.groupId || candidateGroup.role !== 'inclusion') break;
      inclusions.push(candidate);
      next += 1;
    }
    out.push({ kind: 'package', main: item, inclusions });
    i = next - 1;
  }
  return out;
}

/** Geometry of the tinted inclusions panel inside a package block (points). */
const PKG = {
  padX: 18,
  padTop: 15,
  padBottom: 15,
  rowGap: 6,
  tick: 8,
  tickGap: 10,
  labelW: 72,
  eyebrow: 14,
  noteGap: 10,
  noteH: 26,
} as const;

const PKG_HEAD_W = CW - 150;
const PKG_TEXT_W = CW - PKG.padX * 2 - PKG.tick - PKG.tickGap - PKG.labelW - 12;
const PKG_NOTE = 'All items included at no extra cost';

/** A small gold tick, baseline-aligned with 9.5pt body text. */
function tickMark(doc: PDFDocument, x: number, baseline: number) {
  doc
    .save()
    .lineWidth(0.85)
    .lineCap('round')
    .lineJoin('round')
    .strokeColor(C.gold)
    .moveTo(x, baseline + 2.1)
    .lineTo(x + 2.5, baseline + 4.7)
    .lineTo(x + 7.2, baseline - 1.3)
    .stroke()
    .restore();
}

function inclusionHeight(doc: PDFDocument, text: string): number {
  font(doc, F.sans, 9.5, C.inkSoft);
  return doc.heightOfString(text, { width: PKG_TEXT_W, lineGap: 2 });
}

/** Flow hooks the package drawing needs from the page it is laid out on. */
export interface QuoteFlow {
  /** y of the bottom-most usable point on a content page. */
  limit: number;
  /** Starts a "continued" page and returns the first usable y on it. */
  nextPage: () => number;
}

/**
 * Draws one package: a prominent name and price, then its complimentary inclusions on a warm cream panel.
 * Long inclusion lists continue onto further pages, each repeating the package name, and the closing note
 * is only printed once, at the end. Returns the y below the block.
 */
function packageBlock(doc: PDFDocument, block: Extract<QuoteBlock, { kind: 'package' }>, startY: number, flow: QuoteFlow): number {
  const name = clean(block.main.description) || 'Package';
  font(doc, F.serif, 16, C.ink);
  const nameH = doc.heightOfString(name, { width: PKG_HEAD_W });
  const rows = block.inclusions.map((item) => {
    const text = clean(item.description) || 'Included item';
    return { item, text, h: inclusionHeight(doc, text) };
  });
  const allFree = block.inclusions.length > 0 && block.inclusions.every((i) => i.free);
  const noteBlockH = allFree ? PKG.noteGap + PKG.noteH : 0;
  const headH = PKG.eyebrow + nameH + 12;

  const drawHeading = (top: number) => {
    caps(doc, 'Package', M, top, { size: 7, color: C.goldDeep, spacing: 2.6 });
    font(doc, F.serif, 16, C.ink);
    doc.text(name, M, top + PKG.eyebrow, { width: PKG_HEAD_W });
    const labelY = top + PKG.eyebrow + 2;
    if (block.main.free) {
      caps(doc, 'Free', M + CW - PKG_HEAD_W, labelY + 2, { size: 8.5, color: C.goldDeep, spacing: 2, align: 'right', width: PKG_HEAD_W });
    } else {
      font(doc, F.sansBold, 13, C.ink);
      doc.text(formatPence(block.main.pence), M + CW - PKG_HEAD_W, labelY, { width: PKG_HEAD_W, align: 'right', lineBreak: false });
    }
  };

  if (!rows.length) {
    let top = startY;
    if (top + headH + 8 > flow.limit) top = flow.nextPage();
    drawHeading(top);
    // No inclusions yet: close the block like a standalone row so the totals do not crowd the price.
    const end = top + headH + 8;
    hairline(doc, M, end, M + CW, C.line);
    return end + 12;
  }

  // Panels may use a little more of the page than a plain row would: the extra is still far clear of the
  // footer, and it keeps a typical package (heading plus eight inclusions) on one page instead of
  // stranding a single inclusion on the next.
  const panelLimit = Math.min(flow.limit + 10, H - 104);

  let cursor = startY;
  let index = 0;
  let first = true;

  while (index < rows.length) {
    // Never leave a heading at the foot of a page with no inclusion under it.
    if (first && cursor + headH + PKG.padTop + PKG.padBottom + rows[0].h > panelLimit) cursor = flow.nextPage();

    const panelTop = cursor + (first ? headH : 22);
    const avail = panelLimit - PKG.padBottom - (panelTop + PKG.padTop);

    let take = 0;
    let contentH = 0;
    for (let i = index; i < rows.length; i += 1) {
      const isLast = i === rows.length - 1;
      const add = rows[i].h + (take === 0 ? 0 : PKG.rowGap);
      if (take > 0 && contentH + add + (isLast ? noteBlockH : 0) > avail) break;
      contentH += add;
      take += 1;
      if (isLast) break;
    }

    // Balance a split: never leave one lonely inclusion on the following page.
    if (take > 1 && rows.length - (index + take) === 1) {
      take -= 1;
      contentH -= rows[index + take].h + PKG.rowGap;
    }

    if (first) drawHeading(cursor);
    else {
      // The title is editable, so keep a long "— continued" label inside the text column rather than
      // running into the page decoration.
      doc.font(F.sansBold).fontSize(7.5);
      let line = `${name} \u2014 continued`.toUpperCase();
      while (line.length > 1 && doc.widthOfString(line, { characterSpacing: 2.2 }) > CW) line = line.slice(0, -2).trimEnd() + '\u2026';
      caps(doc, line, M, cursor, { size: 7.5, color: C.goldDeep, spacing: 2.2, width: CW });
    }

    const lastChunk = index + take === rows.length;
    const panelH = PKG.padTop + contentH + (lastChunk ? noteBlockH : 0) + PKG.padBottom;
    doc.save().roundedRect(M, panelTop, CW, panelH, 3).fill(C.creamDeep).restore();

    let ry = panelTop + PKG.padTop;
    for (let k = 0; k < take; k += 1) {
      const row = rows[index + k];
      const textX = M + PKG.padX + PKG.tick + PKG.tickGap;
      tickMark(doc, M + PKG.padX, ry + 8.4);
      para(doc, row.text, textX, ry, { f: F.sans, size: 9.5, color: C.inkSoft, width: PKG_TEXT_W, lineGap: 2 });
      const labelX = M + CW - PKG.padX - PKG.labelW;
      if (row.item.free) {
        caps(doc, 'Included', labelX, ry + 1, { size: 6.5, color: C.goldDeep, spacing: 1.6, align: 'right', width: PKG.labelW });
      } else {
        font(doc, F.sansBold, 9.5, C.ink);
        doc.text(formatPence(row.item.pence), labelX, ry, { width: PKG.labelW, align: 'right', lineBreak: false });
      }
      ry += row.h + PKG.rowGap;
    }

    if (lastChunk && noteBlockH) {
      const ruleY = ry - PKG.rowGap + PKG.noteGap;
      hairline(doc, M + PKG.padX, ruleY, M + CW - PKG.padX, C.line, 0.5);
      caps(doc, PKG_NOTE, M, ruleY + 9, { size: 6.5, color: C.muted, spacing: 1.7, align: 'center', width: CW });
    }

    cursor = panelTop + panelH + 16;
    index += take;
    first = false;
    if (index < rows.length) cursor = flow.nextPage();
  }

  return cursor;
}

function notice(doc: PDFDocument, d: QuotePdfData, pageNo: number) {
  const t = calculate(d.items, d.switches);
  const sw = d.switches;
  const offer = sw.discountEnabled && sw.discountPercent > 0 && t.discount > 0;
  newPage(doc);
  cornerFlow(doc, 'tr', 0.62, 0.6);
  cornerFlow(doc, 'bl', 0.62, 0.6);

  let y = rich(doc, d.wording.noticeHeading, M, 75, CW, { size: 30, lineHeight: 34, color: C.ink, align: 'center' });
  y += 10;
  hairline(doc, W / 2 - 24, y, W / 2 + 24, C.gold, 0.8);
  y += 20;

  if (offer) {
    const boxW = 380;
    const bx = (W - boxW) / 2;
    const pct = formatPercent(sw.discountPercent);
    const text = clean(d.wording.offerText).replace(/\{percent\}/g, pct);
    font(doc, F.serif, 13, C.ink);
    const textH = doc.heightOfString(text, { width: boxW - 56, align: 'center', lineGap: 3 });
    const boxH = 20 + 12 + 16 + textH + 16 + 10 + 14 + 26 + 18;
    doc.save().lineWidth(0.7).strokeColor(C.gold).rect(bx, y, boxW, boxH).stroke().restore();
    doc.save().lineWidth(0.4).strokeColor(C.gold).strokeOpacity(0.5).rect(bx + 4, y + 4, boxW - 8, boxH - 8).stroke().restore();
    let by = y + 20;
    caps(doc, `Special offer \u2014 ${pct}% discount`, bx, by, { size: 8, color: C.goldDeep, spacing: 2.4, align: 'center', width: boxW });
    by += 12 + 16;
    para(doc, text, bx + 28, by, { f: F.serif, size: 13, color: C.ink, width: boxW - 56, align: 'center', lineGap: 3 });
    by += textH + 16;
    caps(doc, sw.vatEnabled ? 'Final price after discount (inc. VAT)' : 'Final price after discount', bx, by, { f: F.sans, size: 7, color: C.muted, spacing: 1.8, align: 'center', width: boxW });
    by += 14;
    font(doc, F.serif, 26, C.goldDeep);
    doc.text(formatPence(t.total), bx, by, { width: boxW, align: 'center', lineBreak: false });
    y += boxH + 20;
  } else {
    y += 30;
  }

  const noteW = Math.min(CW, 430);
  const noteX = (W - noteW) / 2;
  const noteH = para(doc, clean(d.wording.bookingNote), noteX, y, { f: F.sans, size: 9, color: C.inkSoft, width: noteW, align: 'center', lineGap: 4 });
  y += noteH + 16;

  const contact = [d.contact.phone, d.contact.email].filter(Boolean).join('   \u00B7   ');
  if (contact) {
    font(doc, F.sans, 9.5, C.ink);
    doc.text(clean(contact), M, y, { width: CW, align: 'center', lineBreak: false });
    y += 14;
  }
  if (d.contact.website) {
    font(doc, F.sans, 9.5, C.goldDeep);
    doc.text(d.contact.website, M, y, { width: CW, align: 'center', lineBreak: false, link: `https://${d.contact.website}` });
    y += 18;
  }

  // Draw wordmark and thank you sign-off directly underneath with clean spacing
  const wmH = drawWordmark(doc, W / 2, y, 115, C.logo);
  y += wmH + 12;
  font(doc, F.serifItalic, 15, C.ink);
  doc.text(clean(d.wording.thanks), M, y, { width: CW, align: 'center', lineBreak: false });
  footer(doc, pageNo);
}

export function filenameFor(d: Pick<QuotePdfData, 'clientName' | 'eventDate'>): string {
  const who = clean(d.clientName).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  // Event date as DD-MM-YYYY (UK format); the form value is YYYY-MM-DD
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d.eventDate);
  const when = m ? `${m[3]}-${m[2]}-${m[1]}` : '';
  return ['JNB-Events-Quotation', who, when].filter(Boolean).join('-') + '.pdf';
}

export function drawQuote(doc: PDFDocument, d: QuotePdfData): void {
  doc.registerFont(F.serif, d.fonts.serif);
  doc.registerFont(F.serifItalic, d.fonts.serifItalic);
  doc.registerFont(F.sans, d.fonts.sans);
  doc.registerFont(F.sansBold, d.fonts.sansBold);
  cover(doc, d);
  about(doc, d);
  const last = quote(doc, d);
  notice(doc, d, last + 1);
}

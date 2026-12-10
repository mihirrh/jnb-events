/**
 * End-to-end test of the quote builder in a real browser: live totals, discount and VAT switches,
 * add / remove line items, package presets and their free inclusions, and actual "Download PDF"
 * files (the default quotation is 4 pages; a package-heavy quotation must paginate further).
 *   node scripts/check-quote.mjs     (run `npm run build` first)
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { statSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PORT = 4397;
const BASE = `http://127.0.0.1:${PORT}`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = createServer((req, res) => {
  let file = normalize(join(DIST, decodeURIComponent(new URL(req.url, BASE).pathname)));
  if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const problems = [];
const expect = (cond, msg) => { if (!cond) problems.push(msg); };
const browser = await chromium.launch();

for (const vp of [{ name: 'phone', width: 390, height: 844 }, { name: 'desktop', width: 1440, height: 900 }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.locator(`#${id}`).innerText();
  const tag = (m) => `${vp.name}: ${m}`;

  await page.goto(`${BASE}/quote/`);
  expect((await page.locator('[data-row]').count()) === 6, tag('expected 6 starting rows'));
  expect((await t('q-subtotal')) === '£2,625.00', tag('start subtotal'));
  expect((await t('q-total')) === '£2,362.50', tag('start total with 10% discount'));
  expect(await page.locator('#q-vat-row').isHidden(), tag('VAT row hidden at start'));

  // VAT on: 20% of the discounted price
  await page.check('#q-vat-on');
  expect((await t('q-vat')) === '£472.50', tag('VAT amount'));
  expect((await t('q-total')) === '£2,835.00', tag('total with VAT'));

  // Discount percentage live
  await page.fill('#q-discount-pct', '20');
  expect((await t('q-discount')) === '–£525.00', tag('20% discount amount'));
  expect((await t('q-total')) === '£2,520.00', tag('total at 20% + VAT'));
  await page.uncheck('#q-discount-on');
  expect(await page.locator('#q-discount-row').isHidden(), tag('discount row hidden when off'));
  expect(await page.locator('#q-discount-pct').isDisabled(), tag('percent input disabled when off'));
  expect((await t('q-total')) === '£3,150.00', tag('total, discount off + VAT'));
  await page.check('#q-discount-on');
  await page.fill('#q-discount-pct', '10');
  await page.uncheck('#q-vat-on');

  // Edit a price, tick Free, add and remove
  await page.fill('#q-price-1', '1,500');
  expect((await t('q-subtotal')) === '£2,875.00', tag('edited price'));
  await page.check('[data-row]:nth-child(1) [data-free]');
  expect((await t('q-subtotal')) === '£1,375.00', tag('free item counts as zero'));
  await page.click('#q-add');
  expect((await page.locator('[data-row]').count()) === 7, tag('row added'));
  await page.fill('#q-desc-7', 'Extra uplighters');
  await page.fill('#q-price-7', '99.5');
  expect((await t('q-subtotal')) === '£1,474.50', tag('new row counted'));
  await page.click('[data-row]:nth-child(2) [data-remove]');
  expect((await page.locator('[data-row]').count()) === 6, tag('row removed'));
  const ids = await page.locator('[data-desc]').evaluateAll((els) => els.map((e) => e.id));
  expect(ids.join() === 'q-desc-1,q-desc-2,q-desc-3,q-desc-4,q-desc-5,q-desc-6', tag(`ids renumbered (${ids.join()})`));
  const orphan = await page.evaluate(() => [...document.querySelectorAll('label[for]')].filter((l) => !document.getElementById(l.htmlFor)).length);
  expect(orphan === 0, tag('every label points at a field'));

  // Real download, using the client's details
  await page.fill('#q-client', 'Priya & Raj Patel');
  await page.fill('#q-date', '2027-06-14');
  await page.fill('#q-venue', 'The Grand Hall, Leicester');
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#q-download')]);
  const name = download.suggestedFilename();
  expect(name === 'JNB-Events-Quotation-priya-raj-patel-14-06-2027.pdf', tag(`filename (${name})`));
  const path = await download.path();
  const bytes = readFileSync(path);
  expect(bytes.subarray(0, 5).toString() === '%PDF-', tag('file is a PDF'));
  const pageCount = (bytes.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
  expect(pageCount === 4, tag(`PDF has 4 pages (found ${pageCount})`));
  expect(bytes.length > 20000 && bytes.length < 400000, tag(`PDF size ${bytes.length}`));
  expect((await t('q-status')).includes('downloaded'), tag('status message'));
  expect(!(await page.locator('#q-download').isDisabled()), tag('button re-enabled'));

  // No horizontal overflow, tap targets
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow <= 0, tag(`horizontal overflow ${overflow}px`));
  // Tap targets: buttons and the label that wraps each checkbox must be at least 44px tall (the caption labels above fields are not tapped).
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('#quote-form button, #quote-form label:has(input[type=checkbox])')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43 || r.width < 43); }).length,
  );
  expect(small === 0, tag(`${small} tap targets under 44px`));
  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// Package presets: one manual-priced main row plus free, editable inclusion rows.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.locator(`#${id}`).innerText();
  const tag = (m) => `packages: ${m}`;

  await page.goto(`${BASE}/quote/`);
  const options = await page.locator('#q-package option').allTextContents();
  expect(options[0].includes('Select a package'), tag(`placeholder option (${options[0]})`));
  expect(options.includes('6 Pillar Mandap'), tag('6 Pillar Mandap is offered'));
  expect(options.includes('4 Pillar Mandap'), tag('4 Pillar Mandap is offered'));

  // Selecting a package alone, or pressing Add with nothing selected, must not add anything.
  expect((await page.locator('[data-row]').count()) === 6, tag('six defaults before a package'));
  await page.click('#q-add-package');
  expect((await page.locator('[data-row]').count()) === 6, tag('empty selection adds nothing'));
  expect((await t('q-package-status')).includes('Select a package'), tag('empty selection prompts for a package'));
  await page.selectOption('#q-package', 'six-pillar-mandap');
  expect((await page.locator('[data-row]').count()) === 6, tag('selecting does not add a package'));
  await page.click('#q-add-package');
  expect((await page.locator('[data-row]').count()) === 15, tag('main package + eight inclusions added'));

  const main = page.locator('[data-row]').nth(6);
  expect((await main.locator('[data-desc]').inputValue()) === '6 Pillar Mandap', tag('main package description'));
  expect((await main.locator('[data-price]').inputValue()) === '', tag('package price starts blank'));
  expect(!(await main.locator('[data-price]').isDisabled()), tag('package price is editable'));
  expect((await t('q-subtotal')) === '£2,625.00', tag('free inclusions add zero before pricing'));

  const inclusions = [
    '6 Ornate Bridal Chairs',
    '2 Bajots & Patlas',
    '1 Havan Kund',
    '4 Choris',
    'Ganesh for Ever — Ornate Ganesh statue and welcome display.',
    'Entrance Gate — Decorative ceremony entrance archway.',
    'Pleated Backdrop for Mandap.',
    'Carpet for Mandap & Walkway.',
  ];
  for (let i = 0; i < inclusions.length; i += 1) {
    const row = page.locator('[data-row]').nth(7 + i);
    expect((await row.locator('[data-desc]').inputValue()) === inclusions[i], tag(`inclusion ${i + 1} description`));
    expect(await row.locator('[data-free]').isChecked(), tag(`inclusion ${i + 1} is free`));
    expect(await row.locator('[data-price]').isDisabled(), tag(`inclusion ${i + 1} price disabled`));
  }

  // Grouping is carried as explicit row metadata (never matched from descriptions), so the PDF can lay
  // the package out as one block.
  const meta = await page.locator('[data-row]').evaluateAll((els) =>
    els.map((e) => ({
      group: e.dataset.groupId ?? '',
      role: e.dataset.role ?? '',
      pkg: e.dataset.packageId ?? '',
      free: e.querySelector('[data-free]').checked,
    })),
  );
  expect(meta.slice(0, 6).every((r) => !r.group && !r.role), tag('default rows carry no package metadata'));
  expect((await main.getAttribute('data-role')) === 'main', tag('main row marked as the package head'));
  expect((await main.getAttribute('data-package-id')) === 'six-pillar-mandap', tag('main row names its preset'));
  expect(!meta[6].free, tag('main package row is chargeable'));
  expect(new Set(meta.slice(6, 15).map((r) => r.group)).size === 1 && meta[6].group !== '', tag('main and inclusions share one group id'));
  expect(meta.slice(7, 15).every((r) => r.role === 'inclusion' && r.free), tag('inclusions marked as free group members'));

  // The owner decides the package price.
  await main.locator('[data-price]').fill('1500');
  expect((await t('q-subtotal')) === '£4,125.00', tag('package price updates subtotal'));
  expect((await t('q-discount')) === '–£412.50', tag('discount recalculated'));
  expect((await t('q-total')) === '£3,712.50', tag('total after package price and discount'));

  // Inclusions stay ordinary rows: edit one, then charge for it.
  const firstInclusion = page.locator('[data-row]').nth(7);
  await firstInclusion.locator('[data-desc]').fill('6 Ornate Bridal Chairs (upgraded)');
  expect((await firstInclusion.locator('[data-desc]').inputValue()).includes('upgraded'), tag('inclusion description editable'));
  await firstInclusion.locator('[data-free]').uncheck();
  await firstInclusion.locator('[data-price]').fill('25.50');
  expect((await t('q-subtotal')) === '£4,150.50', tag('charged inclusion updates subtotal'));

  // VAT is still calculated after discount.
  await page.check('#q-vat-on');
  expect((await t('q-vat')) === '£747.09', tag('VAT after discount'));
  expect((await t('q-total')) === '£4,482.54', tag('total with VAT'));
  await page.uncheck('#q-vat-on');

  // Removing a package inclusion leaves the configuration untouched.
  await page.locator('[data-row]').nth(8).locator('[data-remove]').click();
  expect((await page.locator('[data-row]').count()) === 14, tag('inclusion removed'));
  expect((await t('q-subtotal')) === '£4,150.50', tag('removing a free inclusion leaves subtotal'));

  // A second package adds its own main row; 4 Pillar Mandap has no inclusions yet.
  await page.selectOption('#q-package', 'four-pillar-mandap');
  await page.click('#q-add-package');
  expect((await page.locator('[data-row]').count()) === 15, tag('second package added'));
  const secondMain = page.locator('[data-row]').nth(14);
  expect((await secondMain.locator('[data-desc]').inputValue()) === '4 Pillar Mandap', tag('second package description'));
  expect((await secondMain.locator('[data-price]').inputValue()) === '', tag('second package price starts blank'));
  expect((await secondMain.getAttribute('data-role')) === 'main', tag('second package is its own group'));
  expect((await secondMain.getAttribute('data-group-id')) !== (await main.getAttribute('data-group-id')), tag('second package has a different group id'));
  await secondMain.locator('[data-price]').fill('800');
  expect((await t('q-subtotal')) === '£4,950.50', tag('second package price updates subtotal'));

  // Manual line items still work alongside packages.
  await page.click('#q-add');
  expect((await page.locator('[data-row]').count()) === 16, tag('manual row still added'));
  await page.fill('#q-desc-16', 'Travel costs');
  await page.fill('#q-price-16', '50');
  expect((await page.locator('[data-row]').nth(15).getAttribute('data-role')) === null, tag('manual row stays outside any package'));
  expect((await page.locator('[data-row]').nth(15).getAttribute('data-group-id')) === null, tag('manual row has no group id'));
  expect((await t('q-subtotal')) === '£5,000.50', tag('manual row counted with packages'));
  expect((await t('q-total')) === '£4,500.45', tag('discount still applies to the mixed quotation'));

  // IDs and labels remain sequential after package and manual changes.
  const ids = await page.locator('[data-desc]').evaluateAll((els) => els.map((e) => e.id));
  expect(ids.every((id, i) => id === `q-desc-${i + 1}`), tag(`ids renumbered (${ids.join()})`));
  const orphan = await page.evaluate(() => [...document.querySelectorAll('label[for]')].filter((l) => !document.getElementById(l.htmlFor)).length);
  expect(orphan === 0, tag('every label points at a field'));

  // The package-heavy PDF stays valid and paginates beyond the four default pages.
  await page.fill('#q-client', 'Priya & Raj Patel');
  await page.fill('#q-date', '2027-06-14');
  await page.fill('#q-venue', 'The Grand Hall, Leicester');

  const download = async () => {
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#q-download')]);
    const buf = readFileSync(await file.path());
    return { name: file.suggestedFilename(), buf, pages: (buf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length };
  };

  const first = await download();
  expect(first.name === 'JNB-Events-Quotation-priya-raj-patel-14-06-2027.pdf', tag('PDF filename'));
  expect(first.buf.subarray(0, 5).toString() === '%PDF-', tag('package PDF is a PDF'));
  expect(first.pages >= 5, tag(`package PDF paginates (found ${first.pages} pages)`));
  expect(first.buf.length > 20000, tag(`package PDF size ${first.buf.length}`));
  expect((await t('q-status')).includes('downloaded'), tag('package PDF status message'));

  // Three packages with eight inclusions each must stay on clearly separated, continued pages without
  // losing the notice page.
  for (let i = 0; i < 2; i += 1) {
    const before = await page.locator('[data-row]').count();
    await page.selectOption('#q-package', 'six-pillar-mandap');
    await page.click('#q-add-package');
    await page.locator('[data-row]').nth(before).locator('[data-price]').fill('1200');
  }
  const groups = await page.locator('[data-row]').evaluateAll((els) => [...new Set(els.map((e) => e.dataset.groupId).filter(Boolean))]);
  expect(groups.length === 4, tag(`four package groups (${groups.join(', ')})`));
  const many = await download();
  expect(many.pages > first.pages, tag(`more packages add pages (${first.pages} -> ${many.pages})`));
  expect(many.pages <= 10, tag(`pagination stays reasonable (${many.pages} pages)`));
  expect(many.buf.subarray(0, 5).toString() === '%PDF-', tag('multi-package PDF is a PDF'));
  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// The package control must remain usable and overflow-free on a phone.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/quote/`);
  await page.selectOption('#q-package', 'six-pillar-mandap');
  await page.click('#q-add-package');
  expect((await page.locator('[data-row]').count()) === 15, 'packages mobile: rows added');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow <= 0, `packages mobile: horizontal overflow ${overflow}px`);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('#quote-form select, #quote-form button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43 || r.width < 43); }).length,
  );
  expect(small === 0, `packages mobile: ${small} controls under 44px`);
  await ctx.close();
}

// Without JavaScript the page must still read sensibly (server-rendered defaults)
{
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/quote/`);
  expect((await page.locator('#q-total').innerText()) === '£2,362.50', 'no-JS: default total is rendered');
  expect((await page.locator('noscript').count()) >= 1, 'no-JS: explanatory notice present');
  await ctx.close();
}

await browser.close();
server.close();
if (problems.length) {
  console.error('\nQuote builder problems:\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('Quote builder check passed: totals, toggles, add/remove, package presets, real PDF downloads (phone + desktop), no-JS fallback.');

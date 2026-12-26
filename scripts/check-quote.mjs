/**
 * End-to-end test of the quote builder in a real browser: live totals, discount and VAT switches,
 * add / remove line items, multi-package selection (checkboxes, counts, duplicate warnings, per-card
 * collapse and independent inclusions), package presets and their free inclusions, and actual
 * "Download PDF" files (the default quotation is 4 pages; a package-heavy quotation must paginate further).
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
  expect((await page.locator('#q-rows [data-row]').count()) === 6, tag('expected 6 starting rows'));
  expect((await t('q-subtotal')) === '£2,625.00', tag('start subtotal'));
  expect((await t('q-total')) === '£2,625.00', tag('start total with discount off by default'));
  expect(await page.locator('#q-vat-row').isHidden(), tag('VAT row hidden at start'));
  expect(!(await page.locator('#q-discount-on').isChecked()), tag('discount unticked by default'));
  expect(await page.locator('#q-discount-pct').isDisabled(), tag('discount percent disabled by default'));

  // VAT on: 20% of the full (undiscounted) price
  await page.check('#q-vat-on');
  expect((await t('q-vat')) === '£525.00', tag('VAT amount'));
  expect((await t('q-total')) === '£3,150.00', tag('total with VAT'));

  // Discount percentage live (switch it on first)
  await page.check('#q-discount-on');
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
  expect((await page.locator('#q-rows [data-row]').count()) === 7, tag('row added'));
  await page.fill('#q-desc-7', 'Extra uplighters');
  await page.fill('#q-price-7', '99.5');
  expect((await t('q-subtotal')) === '£1,474.50', tag('new row counted'));
  await page.click('[data-row]:nth-child(2) [data-remove]');
  expect((await page.locator('#q-rows [data-row]').count()) === 6, tag('row removed'));
  const ids = await page.locator('#q-rows [data-desc]').evaluateAll((els) => els.map((e) => e.id));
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
  const searchBox = await page.locator('#q-package-search').boundingBox();
  expect(!!searchBox && searchBox.height >= 44 && searchBox.width >= 200, tag('package search spans the available width with a 44px+ target'));
  expect((await page.locator('#q-package-search').getAttribute('placeholder')) === 'Search packages...', tag('package search placeholder'));
  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// Packages and individual items are two separate sections of Section 02.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.locator(`#${id}`).innerText();
  const tag = (m) => `packages: ${m}`;
  const card = (n) => page.locator('#q-packages [data-package]').nth(n);

  await page.goto(`${BASE}/quote/`);

  // 1. The six quote.yaml defaults live under Individual items, untouched.
  const defaults = [
    'Curved shape stage setup with LED lighting',
    'Walkway carpet and flowers',
    '40 mix-and-match centrepieces',
    'Low fog – dancing on the clouds effect',
    'Sparkler effects',
    'Gold mirror entrance feature with vinyl',
  ];
  const individualRows = page.locator('#q-rows [data-row]');
  expect((await individualRows.count()) === 6, tag('six defaults in the individual items list'));
  for (let i = 0; i < defaults.length; i += 1) {
    expect((await individualRows.nth(i).locator('[data-desc]').inputValue()) === defaults[i], tag(`default ${i + 1} kept its description`));
    expect((await individualRows.nth(i).locator('[data-desc]').getAttribute('id')) === `q-desc-${i + 1}`, tag(`default ${i + 1} keeps its id`));
  }
  expect((await page.locator('#q-packages [data-package]').count()) === 0, tag('no package cards at start'));
  expect(!(await page.locator('#q-packages-empty').isHidden()), tag('packages empty state shown'));

  // 2. Packages come before Individual items in the browser.
  const order = await page.evaluate(() => {
    const packages = document.getElementById('q-packages');
    const items = document.getElementById('q-rows');
    return !!(packages && items) && (packages.compareDocumentPosition(items) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
  expect(order, tag('Packages section appears above Individual items'));

  // The multi-package picker lists every active preset with accessible checkboxes.
  const option = (id) => page.locator(`#q-package-options input[data-package-option][value="${id}"]`);
  expect((await page.locator('#q-package-options input[data-package-option]').count()) === 3, tag('three package checkboxes offered'));
  const optionText = await page.locator('#q-package-options').innerText();
  expect(optionText.includes('6 Pillar Mandap'), tag('6 Pillar Mandap is offered'));
  expect(optionText.includes('4 Pillar Mandap'), tag('4 Pillar Mandap is offered'));
  expect(optionText.includes('BASIC DJ PACKAGE'), tag('BASIC DJ PACKAGE is offered'));
  expect(optionText.includes('8 complimentary inclusions'), tag('inclusion summary shown'));
  expect(await page.locator('#q-add-package').isDisabled(), tag('Add button starts disabled'));
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add packages', tag('Add button starts with generic label'));
  expect((await page.locator('#q-package-selected-count').innerText()) === '0 packages selected', tag('zero selection count'));

  // Selecting a package alone does not add anything; the count and button label follow the selection.
  await option('six-pillar-mandap').check();
  expect((await page.locator('#q-packages [data-package]').count()) === 0, tag('selecting does not add a package'));
  expect((await page.locator('#q-package-selected-count').innerText()) === '1 package selected', tag('one selected count'));
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add 1 package', tag('button reflects one selection'));
  await option('four-pillar-mandap').check();
  expect((await page.locator('#q-package-selected-count').innerText()) === '2 packages selected', tag('two selected count'));
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add 2 packages', tag('button reflects two selections'));
  await option('four-pillar-mandap').uncheck();
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add 1 package', tag('button label drops when deselected'));

  // 3. Adding a package touches only the Packages section; selection resets afterwards.
  await page.click('#q-add-package');
  expect((await page.locator('#q-packages [data-package]').count()) === 1, tag('one package card'));
  expect((await page.locator('#q-rows [data-row]').count()) === 6, tag('package did not enter individual items'));
  expect((await page.locator('#q-packages [data-inclusion]').count()) === 8, tag('eight inclusions in the card'));
  expect(await page.locator('#q-packages-empty').isHidden(), tag('packages empty state hidden'));
  expect(!(await option('six-pillar-mandap').isChecked()), tag('selection clears after adding'));
  expect(await page.locator('#q-add-package').isDisabled(), tag('Add button disables after selection clears'));
  expect((await page.locator('#q-package-selected-count').innerText()) === '0 packages selected', tag('selection count resets to zero'));
  expect((await t('q-package-status')).includes('6 Pillar Mandap added with 8 complimentary items'), tag('status confirms the added package'));

  // 4. Inclusions are grouped inside their own package card, never beside individual items.
  expect((await page.locator('#q-rows [data-inclusion]').count()) === 0, tag('no inclusion outside a package card'));
  expect((await card(0).locator('[data-inclusion]').count()) === 8, tag('all inclusions belong to the card'));
  expect((await card(0).locator('[data-package-name]').inputValue()) === '6 Pillar Mandap', tag('card shows the package name'));

  // The title is editable per quotation without touching the preset or the totals.
  await card(0).locator('[data-package-name]').fill('6 Pillar Mandap with white flowers');
  expect((await t('q-total')) === '—', tag('blank package price pauses totals (title edit changes nothing)'));
  expect((await page.locator('#q-rows [data-row]').count()) === 6, tag('editing the package title leaves individual items alone'));

  // 6. The package price starts blank and is the owner's to type.
  const price = card(0).locator('[data-package-price]');
  expect((await price.inputValue()) === '', tag('package price starts blank'));
  expect(!(await price.isDisabled()), tag('package price is editable'));
  expect((await t('q-total')) === '—', tag('10. totals pause until the blank package price is entered'));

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
    const row = card(0).locator('[data-inclusion]').nth(i);
    expect((await row.locator('[data-desc]').inputValue()) === inclusions[i], tag(`inclusion ${i + 1} description`));
    expect(await row.locator('[data-free]').isChecked(), tag(`inclusion ${i + 1} is free`));
    expect(await row.locator('[data-price]').isDisabled(), tag(`inclusion ${i + 1} price disabled`));
  }

  // Grouping is explicit card metadata, never matched from descriptions.
  const groups = await page.locator('#q-packages [data-package]').evaluateAll((els) => els.map((e) => ({ pkg: e.dataset.packageId, group: e.dataset.groupId })));
  expect(groups[0].pkg === 'six-pillar-mandap' && groups[0].group !== '', tag('card names its preset and group'));

  await price.fill('1500');
  expect((await t('q-subtotal')) === '£4,125.00', tag('11. package price joins the shared subtotal'));
  expect(await page.locator('#q-discount-row').isHidden(), tag('discount stays off until ticked'));
  expect((await t('q-total')) === '£4,125.00', tag('total with discount off'));

  // Inclusions stay ordinary rows inside the card: edit one, then charge for it.
  const firstInclusion = card(0).locator('[data-inclusion]').nth(0);
  await firstInclusion.locator('[data-desc]').fill('6 Ornate Bridal Chairs (upgraded)');
  expect((await firstInclusion.locator('[data-desc]').inputValue()).includes('upgraded'), tag('inclusion description editable'));
  await firstInclusion.locator('[data-free]').uncheck();
  await firstInclusion.locator('[data-price]').fill('25.50');
  expect((await t('q-subtotal')) === '£4,150.50', tag('charged inclusion updates subtotal'));

  // 12. VAT is still calculated after discount.
  await page.check('#q-discount-on');
  await page.fill('#q-discount-pct', '10');
  await page.check('#q-vat-on');
  expect((await t('q-vat')) === '£747.09', tag('VAT after discount'));
  expect((await t('q-total')) === '£4,482.54', tag('total with VAT'));
  await page.uncheck('#q-vat-on');

  // Removing an inclusion leaves the quotation configuration untouched, and it can be restored.
  await card(0).locator('[data-inclusion]').nth(1).locator('[data-remove]').click();
  expect((await card(0).locator('[data-inclusion]').count()) === 7, tag('inclusion removed from its card'));
  expect((await t('q-subtotal')) === '£4,150.50', tag('removing a free inclusion leaves subtotal'));
  expect(!(await card(0).locator('[data-restore]').isHidden()), tag('restore button appears'));
  await card(0).locator('[data-restore]').click();
  expect((await card(0).locator('[data-inclusion]').count()) === 8, tag('inclusions restored'));
  expect(await card(0).locator('[data-restore]').isHidden(), tag('restore button hides again'));

  // 5. A second, independent package. 4 Pillar Mandap has no inclusions yet.
  await option('four-pillar-mandap').check();
  await page.click('#q-add-package');
  expect((await page.locator('#q-packages [data-package]').count()) === 2, tag('second package card'));
  expect((await card(1).locator('[data-inclusion]').count()) === 0, tag('second package starts with no inclusions'));
  expect((await card(1).locator('[data-package-name]').inputValue()) === '4 Pillar Mandap', tag('second package name'));
  expect((await card(1).locator('[data-package-price]').inputValue()) === '', tag('second package price starts blank'));
  expect((await card(1).locator('[data-inclusions-empty]').innerText()).includes('No inclusions'), tag('empty package explains it has no inclusions'));
  const cardGroups = await page.locator('#q-packages [data-package]').evaluateAll((els) => els.map((e) => e.dataset.groupId));
  expect(cardGroups[0] !== cardGroups[1], tag('packages have distinct group ids'));
  await card(1).locator('[data-package-price]').fill('800');
  expect((await t('q-subtotal')) === '£4,950.50', tag('11. both package prices counted once'));

  // 7. Individual items still add, edit and remove independently.
  await page.click('#q-add');
  expect((await page.locator('#q-rows [data-row]').count()) === 7, tag('manual individual row added'));
  await page.fill('#q-desc-7', 'Travel costs');
  await page.fill('#q-price-7', '50');
  expect((await page.locator('#q-rows [data-row]').nth(6).getAttribute('data-inclusion')) === null, tag('manual row is not a package inclusion'));
  expect((await t('q-subtotal')) === '£5,000.50', tag('11. packages and individual items share one subtotal'));
  expect((await t('q-total')) === '£4,500.45', tag('discount applies to the combined quotation'));

  // 9. Removing an individual item leaves the packages alone.
  await page.locator('#q-rows [data-row]').nth(6).locator('[data-remove]').click();
  expect((await page.locator('#q-packages [data-package]').count()) === 2, tag('packages survive removing an individual item'));
  expect((await t('q-subtotal')) === '£4,950.50', tag('subtotal drops only the individual item'));
  await page.click('#q-add');
  await page.fill('#q-desc-7', 'Travel costs');
  await page.fill('#q-price-7', '50');
  expect((await t('q-subtotal')) === '£5,000.50', tag('manual row re-added'));

  // 8. Removing a package leaves every individual item in place.
  await card(0).locator('[data-remove-package]').click();
  expect((await page.locator('#q-packages [data-package]').count()) === 1, tag('package card removed'));
  expect((await page.locator('#q-rows [data-row]').count()) === 7, tag('individual items survive removing a package'));
  expect((await t('q-subtotal')) === '£3,475.00', tag('subtotal drops only the removed package'));

  // IDs and labels remain sequential and valid across both sections.
  const rowIds = await page.locator('#q-rows [data-desc]').evaluateAll((els) => els.map((e) => e.id));
  expect(rowIds.every((id, i) => id === `q-desc-${i + 1}`), tag(`individual ids renumbered (${rowIds.join()})`));
  const incIds = await page.locator('#q-packages [data-desc]').evaluateAll((els) => els.map((e) => e.id));
  expect(new Set(incIds).size === incIds.length, tag('inclusion ids are unique'));
  const orphan = await page.evaluate(() => [...document.querySelectorAll('label[for]')].filter((l) => !document.getElementById(l.htmlFor)).length);
  expect(orphan === 0, tag('every label points at a field'));

  await page.fill('#q-client', 'Priya & Raj Patel');
  await page.fill('#q-date', '2027-06-14');
  await page.fill('#q-venue', 'The Grand Hall, Leicester');

  const download = async () => {
    const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#q-download')]);
    const buf = readFileSync(await file.path());
    return { name: file.suggestedFilename(), buf, pages: (buf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length };
  };

  // 13–15. The PDF distinguishes packages from additional items and keeps paginating.
  await option('six-pillar-mandap').check();
  await page.click('#q-add-package');
  await page.locator('#q-packages [data-package]').nth(1).locator('[data-package-price]').fill('1200');
  // A fresh package always starts from the untouched preset, not from an edited quotation.
  expect((await page.locator('#q-packages [data-package]').nth(1).locator('[data-inclusion]').first().locator('[data-desc]').inputValue()) === '6 Ornate Bridal Chairs', tag('package presets unchanged by edits'));
  expect((await page.locator('#q-packages [data-package]').nth(1).locator('[data-package-name]').inputValue()) === '6 Pillar Mandap', tag('package preset title unchanged by edits'));
  const first = await download();
  expect(first.name === 'JNB-Events-Quotation-priya-raj-patel-14-06-2027.pdf', tag('PDF filename'));
  expect(first.buf.subarray(0, 5).toString() === '%PDF-', tag('package PDF is a PDF'));
  expect(first.pages >= 5, tag(`package PDF paginates (found ${first.pages} pages)`));
  expect(first.buf.length > 20000, tag(`package PDF size ${first.buf.length}`));
  expect((await t('q-status')).includes('downloaded'), tag('package PDF status message'));

  for (let i = 0; i < 2; i += 1) {
    await option('six-pillar-mandap').check();
    expect((await page.locator('[data-package-option-row="six-pillar-mandap"] [data-package-present]').textContent()).includes('Already in quotation'), tag('already-present package is marked before adding'));
    expect((await t('q-package-status')).includes('already in the quotation'), tag('duplicate selection is explained before adding'));
    await page.click('#q-add-package');
    expect((await option('six-pillar-mandap').isChecked()) === false, tag('selection resets after duplicate addition'));
    await page.locator('#q-packages [data-package]').nth(2 + i).locator('[data-package-price]').fill('1200');
  }
  expect((await page.locator('#q-packages [data-package]').count()) === 4, tag('four package cards'));
  expect((await page.locator('#q-rows [data-row]').count()) === 7, tag('individual items still separate with four packages'));
  const many = await download();
  expect(many.pages > first.pages, tag(`more packages add pages (${first.pages} -> ${many.pages})`));
  expect(many.pages <= 10, tag(`pagination stays reasonable (${many.pages} pages)`));
  expect(many.buf.subarray(0, 5).toString() === '%PDF-', tag('multi-package PDF is a PDF'));

  // Extra inclusions can be added inside a package, including one whose preset lists none.
  const firstCard = page.locator('#q-packages [data-package]').first();
  expect((await firstCard.locator('[data-inclusion]').count()) === 0, tag('first card has no preset inclusions'));
  await firstCard.locator('[data-add-inclusion]').click();
  expect((await firstCard.locator('[data-inclusion]').count()) === 1, tag('extra inclusion added to the card'));
  expect((await page.locator('#q-rows [data-row]').count()) === 7, tag('extra inclusion stayed out of individual items'));
  const extra = firstCard.locator('[data-inclusion]').first();
  expect((await extra.locator('[data-desc]').inputValue()) === '', tag('extra inclusion starts blank'));
  expect(await extra.locator('[data-free]').isChecked(), tag('extra inclusion starts free'));
  expect(await extra.locator('[data-price]').isDisabled(), tag('extra inclusion price starts disabled'));
  await extra.locator('[data-desc]').fill('Extra fairy lights');
  expect((await t('q-subtotal')) === '£7,075.00', tag('free extra inclusion adds no cost'));
  await extra.locator('[data-free]').uncheck();
  await extra.locator('[data-price]').fill('40');
  expect((await t('q-subtotal')) === '£7,115.00', tag('charged extra inclusion counted once'));
  const withExtra = await download();
  expect(withExtra.buf.subarray(0, 5).toString() === '%PDF-', tag('PDF with an extra inclusion downloads'));
  await extra.locator('[data-remove]').click();
  expect((await firstCard.locator('[data-inclusion]').count()) === 0, tag('extra inclusion removable'));
  expect((await firstCard.locator('[data-inclusions-empty]').innerText()).includes('Every inclusion'), tag('empty note explains the removal'));
  expect((await t('q-subtotal')) === '£7,075.00', tag('removing the extra inclusion drops its charge'));
  await firstCard.locator('[data-restore]').click();
  expect((await firstCard.locator('[data-inclusion]').count()) === 1, tag('extra inclusion restored'));
  expect((await t('q-subtotal')) === '£7,115.00', tag('restored extra inclusion keeps its charge'));

  // Emptying the Packages section never touches the individual items.
  while ((await page.locator('#q-packages [data-remove-package]').count()) > 0) {
    await page.locator('#q-packages [data-remove-package]').first().click();
  }
  expect((await page.locator('#q-packages [data-package]').count()) === 0, tag('all packages removed'));
  expect(!(await page.locator('#q-packages-empty').isHidden()), tag('empty state returns'));
  expect((await page.locator('#q-rows [data-row]').count()) === 7, tag('individual items unaffected by emptying packages'));
  expect((await t('q-subtotal')) === '£2,675.00', tag('subtotal falls back to individual items only'));

  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// Multi-package selection: select several packages at once, add duplicates deliberately and keep
// every card, inclusion group, price and calculation independent.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.locator(`#${id}`).innerText();
  const tag = (m) => `multi-package: ${m}`;
  const option = (id) => page.locator(`#q-package-options input[data-package-option][value="${id}"]`);
  const cards = () => page.locator('#q-packages [data-package]');
  const card = (n) => cards().nth(n);

  await page.goto(`${BASE}/quote/`);
  const individualBefore = await page.locator('#q-rows [data-row]').evaluateAll((rows) => rows.map((row) => ({
    desc: row.querySelector('[data-desc]').value,
    price: row.querySelector('[data-price]').value,
    free: row.querySelector('[data-free]').checked,
  })));

  // 1-2. Select all three active packages together; count, label and disabled state follow selection.
  expect((await t('q-package-selected-count')) === '0 packages selected', tag('starts at zero selected'));
  expect(await page.locator('#q-add-package').isDisabled(), tag('Add disabled with no selection'));
  await option('six-pillar-mandap').check();
  await option('four-pillar-mandap').check();
  await option('basic-dj-package').check();
  expect((await t('q-package-selected-count')) === '3 packages selected', tag('count shows three selected'));
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add 3 packages', tag('button says Add 3 packages'));
  expect(!(await page.locator('#q-add-package').isDisabled()), tag('Add enabled with selection'));
  expect((await cards().count()) === 0, tag('selection alone adds nothing'));

  // 3-4. Add all selected packages in one action; selection resets afterwards.
  await page.click('#q-add-package');
  expect((await cards().count()) === 3, tag('three cards added in one action'));
  expect((await page.locator('#q-package-options input[data-package-option]:checked').count()) === 0, tag('selection resets after add'));
  expect((await t('q-package-selected-count')) === '0 packages selected', tag('count resets after add'));
  expect(await page.locator('#q-add-package').isDisabled(), tag('Add disabled after reset'));
  expect((await t('q-package-status')).includes('3 packages added'), tag('status confirms all three packages'));
  expect((await t('q-package-status')).includes('6 Pillar Mandap') && (await t('q-package-status')).includes('BASIC DJ PACKAGE'), tag('status names added packages'));

  // 6. Multiple different packages each get their own card and grouped inclusions.
  expect((await card(0).locator('[data-package-name]').inputValue()) === '6 Pillar Mandap', tag('first card name'));
  expect((await card(1).locator('[data-package-name]').inputValue()) === '4 Pillar Mandap', tag('second card name'));
  expect((await card(2).locator('[data-package-name]').inputValue()) === 'BASIC DJ PACKAGE', tag('third card name'));
  expect((await card(0).locator('[data-inclusion]').count()) === 8, tag('first package has eight inclusions'));
  expect((await card(1).locator('[data-inclusion]').count()) === 0, tag('second package has no preset inclusions'));
  expect((await card(2).locator('[data-inclusion]').count()) === 7, tag('third package has seven inclusions'));
  for (const n of [0, 1, 2]) expect((await card(n).locator('[data-package-price]').inputValue()) === '', tag(`card ${n + 1} price starts blank`));
  expect((await t('q-total')) === '—', tag('blank package prices pause totals'));

  // 10. Inclusions stay grouped inside their own card.
  const firstInclusions = await card(0).locator('[data-inclusion] [data-desc]').evaluateAll((els) => els.map((e) => e.value));
  expect(firstInclusions.length === 8 && firstInclusions[0] === '6 Ornate Bridal Chairs', tag('first card owns its own inclusions'));
  const basicInclusions = await card(2).locator('[data-inclusion] [data-desc]').evaluateAll((els) => els.map((e) => e.value));
  expect(basicInclusions.length === 7 && basicInclusions[0] === 'Digital Sound System - 2 Bass Bin/2 Top Speakers', tag('third card owns its own inclusions'));

  // 5, 7-8. Duplicate protection marks existing packages, explains the extra instance and still allows it.
  const badge = page.locator('[data-package-option-row="six-pillar-mandap"] [data-package-present]');
  expect(!(await badge.isHidden()), tag('existing package badge visible'));
  expect((await badge.textContent()).includes('Already in quotation'), tag('badge says already in quotation'));
  await option('six-pillar-mandap').check();
  expect((await t('q-package-status')).includes('already in the quotation'), tag('selecting duplicate warns before adding'));
  expect((await cards().count()) === 3, tag('duplicate warning does not add a card'));
  await page.click('#q-add-package');
  expect((await cards().count()) === 4, tag('duplicate package added intentionally as a fourth card'));
  expect((await card(3).locator('[data-package-name]').inputValue()) === '6 Pillar Mandap', tag('duplicate card uses preset name'));
  expect((await card(3).locator('[data-inclusion]').count()) === 8, tag('duplicate card gets its own inclusions'));
  expect((await t('q-package-status')).includes('additional independent card'), tag('status explains the duplicate instance'));
  expect((await badge.textContent()).includes('(2)'), tag('badge counts both instances'));
  expect((await card(0).locator('[data-inclusion] [data-desc]').first().inputValue()) === '6 Ornate Bridal Chairs', tag('first card untouched by duplicate add'));
  expect((await page.locator('#q-rows [data-row]').count()) === 6, tag('individual items still six after adds'));

  const instances = await cards().evaluateAll((els) => els.map((e) => ({ pkg: e.dataset.packageId, group: e.dataset.groupId })));
  expect(instances.length === 4, tag('four instances present'));
  expect(new Set(instances.map((i) => i.group)).size === 4 && instances.every((i) => i.group), tag('all group ids are unique'));
  expect(instances[0].pkg === instances[3].pkg && instances[0].group !== instances[3].group, tag('duplicate preset ids keep distinct group ids'));
  expect(instances[0].group === 'pkg-1' && instances[3].group === 'pkg-4', tag(`group ids continue uniquely (${instances.map((i) => i.group).join()})`));

  // 9, 11. Prices, titles and inclusions stay editable per instance; collapse/expand works independently.
  await card(0).locator('[data-package-price]').fill('1500');
  await card(1).locator('[data-package-price]').fill('800');
  await card(2).locator('[data-package-price]').fill('750');
  await card(3).locator('[data-package-price]').fill('1100');
  expect((await t('q-subtotal')) === '£6,775.00', tag(`combined subtotal with four packages (${await t('q-subtotal')})`));
  expect(Number(await card(0).locator('[data-package-price]').inputValue()) === 1500, tag('first package price preserved'));
  expect((await card(3).locator('[data-package-price]').inputValue()) === '1100', tag('duplicate package price independent'));
  await card(3).locator('[data-package-name]').fill('6 Pillar Mandap — second booking');
  expect((await card(0).locator('[data-package-name]').inputValue()) === '6 Pillar Mandap', tag('editing duplicate title leaves original'));
  await card(3).locator('[data-inclusion]').first().locator('[data-desc]').fill('Second booking bridal chairs');
  await card(3).locator('[data-inclusion]').first().locator('[data-free]').uncheck();
  await card(3).locator('[data-inclusion]').first().locator('[data-price]').fill('25.50');
  expect((await t('q-subtotal')) === '£6,800.50', tag('charged inclusion on duplicate updates combined subtotal'));
  expect((await card(0).locator('[data-inclusion]').first().locator('[data-desc]').inputValue()) === '6 Ornate Bridal Chairs', tag('original card inclusion unaffected'));
  expect(await card(0).locator('[data-inclusion]').first().locator('[data-free]').isChecked(), tag('original inclusion still free'));

  const toggle0 = card(0).locator('[data-toggle-inclusions]');
  const body0 = card(0).locator('[data-inclusions-body]');
  expect((await toggle0.getAttribute('aria-expanded')) === 'true', tag('card starts expanded'));
  expect(!(await body0.isHidden()), tag('inclusions body visible initially'));
  await toggle0.click();
  expect((await toggle0.getAttribute('aria-expanded')) === 'false', tag('collapse updates aria-expanded'));
  expect(await body0.isHidden(), tag('collapse hides inclusions body'));
  expect((await toggle0.textContent()).includes('Show inclusions'), tag('collapse label says Show inclusions'));
  expect(!(await card(3).locator('[data-inclusions-body]').isHidden()), tag('collapsing one card leaves another expanded'));
  expect((await t('q-subtotal')) === '£6,800.50', tag('collapse does not change totals'));
  expect((await card(0).locator('[data-inclusion]').count()) === 8, tag('collapsed inclusions remain in the card'));
  await toggle0.click();
  expect((await toggle0.getAttribute('aria-expanded')) === 'true', tag('expand updates aria-expanded'));
  expect(!(await body0.isHidden()), tag('expand shows inclusions body'));

  // 12-13. Removing one package leaves every other package and every individual item intact.
  const removedGroup = instances[1].group;
  await card(1).locator('[data-remove-package]').click();
  expect((await cards().count()) === 3, tag('one package removed'));
  const afterRemoval = await cards().evaluateAll((els) => els.map((e) => ({ pkg: e.dataset.packageId, group: e.dataset.groupId })));
  expect(!afterRemoval.some((i) => i.group === removedGroup), tag('removed instance is gone'));
  expect(new Set(afterRemoval.map((i) => i.group)).size === 3, tag('remaining group ids still unique'));
  expect((await t('q-subtotal')) === '£6,000.50', tag(`subtotal drops only removed package (${await t('q-subtotal')})`));
  expect(Number(await card(0).locator('[data-package-price]').inputValue()) === 1500, tag('first package unaffected by removal'));
  expect((await card(1).locator('[data-package-name]').inputValue()) === 'BASIC DJ PACKAGE', tag('third card shifts into place intact'));
  expect(Number(await card(2).locator('[data-package-price]').inputValue()) === 1100, tag('duplicate package unaffected by removal'));
  expect((await card(2).locator('[data-inclusion]').first().locator('[data-desc]').inputValue()) === 'Second booking bridal chairs', tag('duplicate inclusions unaffected by removal'));
  expect((await card(2).locator('[data-inclusion]').first().locator('[data-price]').inputValue()) === '25.50', tag('duplicate charged inclusion stays priced'));
  expect((await card(0).locator('[data-inclusion]').count()) === 8, tag('first package inclusions intact'));
  expect((await card(1).locator('[data-inclusion]').count()) === 7, tag('BASIC DJ inclusions intact'));

  const individualAfter = await page.locator('#q-rows [data-row]').evaluateAll((rows) => rows.map((row) => ({
    desc: row.querySelector('[data-desc]').value,
    price: row.querySelector('[data-price]').value,
    free: row.querySelector('[data-free]').checked,
  })));
  expect(JSON.stringify(individualAfter) === JSON.stringify(individualBefore), tag('individual items unchanged through all package actions'));
  expect((await page.locator('#q-rows [data-inclusion]').count()) === 0, tag('no package inclusions leaked into individual items'));

  // 14. Combined subtotal, discount and VAT (VAT after discount) stay exact.
  await page.check('#q-discount-on');
  await page.fill('#q-discount-pct', '10');
  await page.check('#q-vat-on');
  expect((await t('q-discount')) === '–£600.05', tag('discount on combined subtotal'));
  expect((await t('q-vat')) === '£1,080.09', tag('VAT after discount'));
  expect((await t('q-total')) === '£6,480.54', tag('final total'));

  // 15. The PDF prints the multiple package instances and stays within pagination bounds.
  await page.fill('#q-client', 'Priya & Raj Patel');
  await page.fill('#q-date', '2027-06-14');
  await page.fill('#q-venue', 'The Grand Hall, Leicester');
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#q-download')]);
  const buf = readFileSync(await file.path());
  const pages = (buf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
  expect(buf.subarray(0, 5).toString() === '%PDF-', tag('multi-package PDF is valid'));
  expect(file.suggestedFilename() === 'JNB-Events-Quotation-priya-raj-patel-14-06-2027.pdf', tag('PDF filename'));
  expect(pages >= 5, tag(`multi-package PDF includes package detail pages (found ${pages})`));
  expect(pages <= 10, tag(`multi-package PDF pagination stays reasonable (${pages})`));
  expect((await t('q-status')).includes('downloaded'), tag('PDF status message'));
  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// Searchable, expandable package catalogue. The repo currently defines three active presets, so the
// >4 package behaviour is exercised by appending fixture option rows with the same data attributes
// the server renders; all live interactions (search, toggle, add) use the real page script.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.locator(`#${id}`).innerText();
  const tag = (m) => `catalogue: ${m}`;
  const option = (id) => page.locator(`#q-package-options input[data-package-option][value="${id}"]`);
  const row = (id) => page.locator(`#q-package-options [data-package-option-row="${id}"]`);
  const visibleRows = () => page.locator('#q-package-options [data-package-option-row]:visible');
  const search = page.locator('#q-package-search');
  const toggle = page.locator('#q-package-toggle');
  const clearSearch = page.locator('#q-clear-package-search');
  const cards = () => page.locator('#q-packages [data-package]');

  await page.goto(`${BASE}/quote/`);
  const individualBefore = await page.locator('#q-rows [data-row]').evaluateAll((rows) => rows.map((r) => ({
    desc: r.querySelector('[data-desc]').value,
    price: r.querySelector('[data-price]').value,
    free: r.querySelector('[data-free]').checked,
  })));

  expect((await search.getAttribute('placeholder')) === 'Search packages...', tag('search placeholder'));
  expect((await page.locator('label[for="q-package-search"]').count()) === 1, tag('search has an accessible label'));
  expect((await page.locator('#q-package-options [data-package-option-row]').count()) === 3, tag('three active presets rendered'));
  expect((await visibleRows().count()) === 3, tag('all presets visible when four or fewer exist'));
  expect(await toggle.isHidden(), tag('Show all control hidden when four or fewer packages'));
  expect(await clearSearch.isHidden(), tag('Clear search hidden initially'));
  expect(await page.locator('#q-package-search-empty').isHidden(), tag('empty search state hidden initially'));

  // Simulate a larger growing catalogue (7 packages) using the same option data attributes.
  const fixtures = [
    { id: 'fixture-led-dancefloor', name: 'LED Dance Floor', description: 'Glowing starlit dance floor for receptions', inclusions: ['Starlit LED dance floor'] },
    { id: 'fixture-cold-sparklers', name: 'Cold Sparkler Fountains', description: 'Indoor cold spark effects for entrances', inclusions: ['2 Cold sparkler fountains'] },
    { id: 'fixture-lounge', name: 'Luxury Lounge Set', description: 'Soft seating for guests', inclusions: ['Lounge sofas', 'Coffee tables'] },
    { id: 'fixture-outdoor-lighting', name: 'Outdoor Lighting', description: 'Garden and facade lighting', inclusions: ['Facade uplighters'] },
  ];
  await page.evaluate((fixtures) => {
    const wrap = document.getElementById('q-package-options');
    for (const pkg of fixtures) {
      const label = document.createElement('label');
      label.className = 'flex min-h-11 cursor-pointer items-start gap-3 border border-line bg-cream p-4';
      label.dataset.packageOptionRow = pkg.id;
      label.dataset.packageName = pkg.name;
      label.dataset.packageDescription = pkg.description;
      label.dataset.packageInclusions = JSON.stringify(pkg.inclusions);
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'q-package-option';
      input.value = pkg.id;
      input.dataset.packageOption = '';
      input.className = 'mt-0.5 size-5 shrink-0';
      const text = document.createElement('span');
      text.className = 'min-w-0 flex-1';
      const title = document.createElement('span');
      title.className = 'block text-[1.02rem] leading-snug text-ink';
      title.textContent = pkg.name;
      const summary = document.createElement('span');
      summary.className = 'mt-0.5 block text-sm leading-snug text-muted';
      const inclusionSummary = pkg.inclusions.length
        ? `${pkg.inclusions.length} complimentary inclusion${pkg.inclusions.length === 1 ? '' : 's'}`
        : '';
      summary.textContent = [pkg.description, inclusionSummary].filter(Boolean).join(' \u00b7 ');
      const badge = document.createElement('span');
      badge.dataset.packagePresent = '';
      badge.className = 'mt-1.5 block text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-gold-deep';
      badge.hidden = true;
      text.append(title, summary, badge);
      label.append(input, text);
      wrap.append(label);
    }
    document.getElementById('q-package-search').dispatchEvent(new Event('input', { bubbles: true }));
  }, fixtures);

  expect((await page.locator('#q-package-options [data-package-option-row]').count()) === 7, tag('seven package rows in the larger catalogue'));
  // 1. Initial collapsed view shows the first four active packages only.
  expect((await visibleRows().count()) === 4, tag('collapsed view shows first four packages'));
  expect(await row('six-pillar-mandap').isVisible(), tag('first package visible when collapsed'));
  expect(await row('fixture-led-dancefloor').isVisible(), tag('fourth package visible when collapsed'));
  const fourthSummary = await row('fixture-led-dancefloor').innerText();
  expect(fourthSummary.includes('Glowing starlit dance floor for receptions'), tag('option summary keeps package description'));
  expect(fourthSummary.includes('1 complimentary inclusion'), tag('option summary keeps inclusion count alongside description'));
  expect(await row('fixture-cold-sparklers').isHidden(), tag('fifth package hidden when collapsed'));
  expect(await row('fixture-outdoor-lighting').isHidden(), tag('seventh package hidden when collapsed'));
  expect(!(await toggle.isHidden()), tag('Show all control shown when more than four packages'));
  expect((await toggle.textContent()).trim() === 'Show all packages (3 more)', tag('Show all calculates remaining count'));
  expect((await toggle.getAttribute('aria-expanded')) === 'false', tag('Show all aria-expanded false'));
  expect((await toggle.getAttribute('aria-controls')) === 'q-package-options', tag('Show all targets package grid'));

  // 2-3. Show all reveals the rest; Show fewer restores the first-four view.
  await toggle.click();
  expect((await visibleRows().count()) === 7, tag('Show all reveals remaining packages'));
  expect(await row('fixture-cold-sparklers').isVisible(), tag('fifth package visible when expanded'));
  expect(await row('fixture-outdoor-lighting').isVisible(), tag('seventh package visible when expanded'));
  expect((await toggle.textContent()).trim() === 'Show fewer packages', tag('expanded label says Show fewer packages'));
  expect((await toggle.getAttribute('aria-expanded')) === 'true', tag('Show fewer aria-expanded true'));
  await toggle.click();
  expect((await visibleRows().count()) === 4, tag('Show fewer restores first-four view'));
  expect(await row('fixture-cold-sparklers').isHidden(), tag('fifth package hidden again'));
  expect((await toggle.textContent()).trim() === 'Show all packages (3 more)', tag('collapsed label restores count'));
  expect((await toggle.getAttribute('aria-expanded')) === 'false', tag('collapsed aria-expanded false'));

  // 9, 11. Select packages beyond the first four, then collapse: selections and count persist.
  await toggle.click();
  await option('fixture-cold-sparklers').check();
  await option('fixture-outdoor-lighting').check();
  expect((await t('q-package-selected-count')) === '2 packages selected', tag('count includes packages beyond first four'));
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add 2 packages', tag('Add label counts hidden-capable selection'));
  expect((await option('fixture-cold-sparklers').isChecked()) && (await option('fixture-outdoor-lighting').isChecked()), tag('beyond-four selections checked'));
  await toggle.click();
  expect(await row('fixture-cold-sparklers').isHidden(), tag('selected fifth package hidden on collapse'));
  expect(await option('fixture-cold-sparklers').isChecked(), tag('collapsed selection remains checked'));
  expect(await option('fixture-outdoor-lighting').isChecked(), tag('collapsed seventh selection remains checked'));
  expect((await t('q-package-selected-count')) === '2 packages selected', tag('selected count includes hidden selected packages'));
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add 2 packages', tag('Add button count includes hidden selections'));
  expect(!(await page.locator('#q-add-package').isDisabled()), tag('Add remains enabled with hidden selections'));

  // 4-6. Search filters names and descriptions case-insensitively, shows all matches, counts them,
  // hides Show all while searching, and shows a clear empty state with no matches.
  await search.fill('a');
  expect((await visibleRows().count()) === 7, tag('active search shows all matches, not just the first four'));
  expect((await t('q-package-search-status')) === '7 packages match', tag('search bypasses collapsed limit and counts all matches'));
  expect(await toggle.isHidden(), tag('Show all stays hidden while all matches are shown'));

  await search.fill('MANDAP');
  expect((await visibleRows().count()) === 2, tag('search is case-insensitive and matches names'));
  expect(await row('six-pillar-mandap').isVisible(), tag('MANDAP matches 6 Pillar Mandap'));
  expect(await row('four-pillar-mandap').isVisible(), tag('MANDAP matches 4 Pillar Mandap'));
  expect(await row('fixture-led-dancefloor').isHidden(), tag('non-matching package hidden during search'));
  expect((await t('q-package-search-status')) === '2 packages match', tag('search reports matching count'));
  expect(await toggle.isHidden(), tag('Show all control hidden during active search'));
  expect(!(await clearSearch.isHidden()), tag('Clear search shown while searching'));
  expect(await page.locator('#q-package-search-empty').isHidden(), tag('empty state hidden when there are matches'));
  expect((await t('q-package-selected-count')) === '2 packages selected', tag('searching keeps hidden selections selected'));
  expect(await option('fixture-cold-sparklers').isChecked(), tag('searching does not clear checked package'));
  expect((await page.locator('#q-add-package').textContent()).trim() === 'Add 2 packages', tag('searching does not reset Add count'));

  await search.fill('receptions');
  expect((await visibleRows().count()) === 1, tag('search matches package descriptions'));
  expect(await row('fixture-led-dancefloor').isVisible(), tag('description search finds LED Dance Floor'));
  expect((await t('q-package-search-status')) === '1 package matches', tag('singular search result count'));

  await search.fill('no-such-package');
  expect((await visibleRows().count()) === 0, tag('no packages visible for unmatched query'));
  expect(!(await page.locator('#q-package-search-empty').isHidden()), tag('empty state shown when no packages match'));
  expect((await page.locator('#q-package-search-empty').innerText()).includes('No packages match'), tag('empty state explains no matches'));
  expect((await t('q-package-search-status')) === '0 packages match', tag('zero match count status'));
  expect((await t('q-package-selected-count')) === '2 packages selected', tag('zero results keeps selection count'));
  expect(await option('fixture-cold-sparklers').isChecked(), tag('zero results keeps hidden selection'));

  // 7. Clearing search restores the previous collapsed state and preserves selections.
  await clearSearch.click();
  expect((await search.inputValue()) === '', tag('Clear search empties the field'));
  expect((await visibleRows().count()) === 4, tag('clearing search restores collapsed view'));
  expect(!(await toggle.isHidden()), tag('Show all control returns after clearing search'));
  expect((await toggle.textContent()).trim() === 'Show all packages (3 more)', tag('cleared search restores collapsed Show all label'));
  expect((await toggle.getAttribute('aria-expanded')) === 'false', tag('cleared search restores collapsed aria-expanded'));
  expect((await t('q-package-search-status')) === '', tag('search result status clears with query'));
  expect(await page.locator('#q-package-search-empty').isHidden(), tag('empty state hidden after clearing search'));
  expect(await clearSearch.isHidden(), tag('Clear search hidden after clearing'));
  expect((await t('q-package-selected-count')) === '2 packages selected', tag('selection count survives search and clear'));
  expect(await option('fixture-cold-sparklers').isChecked() && await option('fixture-outdoor-lighting').isChecked(), tag('selections survive search and clear'));

  // Clearing an active search from an expanded view restores the expanded view, not the collapsed one.
  await toggle.click();
  await search.fill('lounge');
  expect((await visibleRows().count()) === 1, tag('lounge search shows one matching package'));
  expect(await toggle.isHidden(), tag('Show all hidden while searching from expanded view'));
  await page.click('#q-clear-package-search');
  expect((await visibleRows().count()) === 7, tag('clearing search restores expanded view'));
  expect(!(await toggle.isHidden()) && (await toggle.getAttribute('aria-expanded')) === 'true', tag('restored expanded view keeps toggle state'));
  expect((await t('q-package-selected-count')) === '2 packages selected', tag('expanded search keeps selection count'));
  expect(await option('fixture-cold-sparklers').isChecked() && await option('fixture-outdoor-lighting').isChecked(), tag('expanded search keeps selections checked'));

  // 10, 12. Collapse again and add: selected beyond-four packages are still added as independent cards.
  await toggle.click();
  expect((await visibleRows().count()) === 4, tag('collapsed again before adding'));
  await page.click('#q-add-package');
  expect((await cards().count()) === 2, tag('two hidden selected packages added together'));
  expect((await cards().nth(0).locator('[data-package-name]').inputValue()) === 'Cold Sparkler Fountains', tag('first added beyond-four package name'));
  expect((await cards().nth(1).locator('[data-package-name]').inputValue()) === 'Outdoor Lighting', tag('second added beyond-four package name'));
  expect((await cards().nth(0).locator('[data-inclusion]').count()) === 1, tag('first added package kept its inclusion'));
  expect((await cards().nth(1).locator('[data-inclusion]').count()) === 1, tag('second added package kept its inclusion'));
  expect((await cards().nth(0).locator('[data-inclusion] [data-desc]').inputValue()) === '2 Cold sparkler fountains', tag('first added package inclusion text'));
  expect((await cards().nth(1).locator('[data-inclusion] [data-desc]').inputValue()) === 'Facade uplighters', tag('second added package inclusion text'));
  expect((await cards().nth(0).locator('[data-package-price]').inputValue()) === '' && (await cards().nth(1).locator('[data-package-price]').inputValue()) === '', tag('added package prices start blank'));
  const groups = await cards().evaluateAll((els) => els.map((e) => e.dataset.groupId));
  expect(groups.length === 2 && groups[0] !== groups[1] && groups.every(Boolean), tag('added instances have unique group ids'));
  expect((await page.locator('#q-package-options input[data-package-option]:checked').count()) === 0, tag('selection clears after adding hidden packages'));
  expect((await t('q-package-selected-count')) === '0 packages selected', tag('count resets after adding hidden packages'));
  expect(await page.locator('#q-add-package').isDisabled(), tag('Add disabled after hidden-package add'));
  expect((await t('q-package-status')).includes('2 packages added'), tag('status confirms both added packages'));
  expect((await t('q-package-status')).includes('Cold Sparkler Fountains') && (await t('q-package-status')).includes('Outdoor Lighting'), tag('status names hidden selected packages'));

  // 13. Duplicate protection still marks added packages and warns before another duplicate add.
  const duplicateBadge = row('fixture-cold-sparklers').locator('[data-package-present]');
  const duplicateState = await duplicateBadge.evaluate((el) => ({ hidden: el.hidden, text: el.textContent }));
  expect(!duplicateState.hidden && duplicateState.text.includes('Already in quotation'), tag('duplicate badge appears on added fixture package'));
  await search.fill('cold sparkler');
  expect(!(await duplicateBadge.isHidden()) && (await duplicateBadge.textContent()).includes('Already in quotation'), tag('duplicate badge visible when its package is shown by search'));
  await option('fixture-cold-sparklers').check();
  expect((await t('q-package-status')).includes('already in the quotation'), tag('duplicate warning still explains a repeat add'));
  expect((await t('q-package-selected-count')) === '1 package selected', tag('duplicate selection still counted'));
  await option('fixture-cold-sparklers').uncheck();
  await page.click('#q-clear-package-search');

  // 14. Individual Items remain untouched by catalogue search, collapse and hidden-package additions.
  const individualAfter = await page.locator('#q-rows [data-row]').evaluateAll((rows) => rows.map((r) => ({
    desc: r.querySelector('[data-desc]').value,
    price: r.querySelector('[data-price]').value,
    free: r.querySelector('[data-free]').checked,
  })));
  expect(JSON.stringify(individualAfter) === JSON.stringify(individualBefore), tag('individual items unchanged through catalogue interactions'));
  expect((await page.locator('#q-rows [data-row]').count()) === 6, tag('six default individual items intact'));
  expect((await page.locator('#q-rows [data-inclusion]').count()) === 0, tag('packages stayed out of individual items'));
  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// The BASIC DJ PACKAGE preset: seven complimentary inclusions, blank price (the owner types £750).
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.locator(`#${id}`).innerText();
  const tag = (m) => `basic-dj: ${m}`;

  await page.goto(`${BASE}/quote/`);
  await page.check('#q-package-options input[value="basic-dj-package"]');
  await page.click('#q-add-package');
  const card = page.locator('#q-packages [data-package]').first();
  expect((await page.locator('#q-packages [data-package]').count()) === 1, tag('one package card'));
  expect((await card.locator('[data-package-name]').inputValue()) === 'BASIC DJ PACKAGE', tag('card shows the package name'));
  expect((await page.locator('#q-rows [data-row]').count()) === 6, tag('package did not enter individual items'));
  expect((await card.locator('[data-inclusion]').count()) === 7, tag('seven inclusions in the card'));
  const expected = [
    'Digital Sound System - 2 Bass Bin/2 Top Speakers',
    'Basic DJ Booth',
    '4x Moving Head Disco Lights',
    '1x Pioneer DDJ FLX10 Professional DJ Deck',
    '2x Professional Cordless Microphones',
    '1x Haze Machine',
    '1x Professional DJ',
  ];
  for (let i = 0; i < expected.length; i += 1) {
    const row = card.locator('[data-inclusion]').nth(i);
    expect((await row.locator('[data-desc]').inputValue()) === expected[i], tag(`inclusion ${i + 1} description`));
    expect(await row.locator('[data-free]').isChecked(), tag(`inclusion ${i + 1} is free`));
    expect(await row.locator('[data-price]').isDisabled(), tag(`inclusion ${i + 1} price disabled`));
  }
  expect((await card.locator('[data-package-price]').inputValue()) === '', tag('package price starts blank'));
  expect((await t('q-total')) === '—', tag('totals pause until the blank package price is entered'));
  await card.locator('[data-package-price]').fill('750');
  expect((await t('q-subtotal')) === '£3,375.00', tag('£750 package price joins the subtotal'));
  await page.fill('#q-client', 'Priya & Raj Patel');
  await page.fill('#q-date', '2027-06-14');
  await page.fill('#q-venue', 'The Grand Hall, Leicester');
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#q-download')]);
  const buf = readFileSync(await file.path());
  const pages = (buf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
  expect(buf.subarray(0, 5).toString() === '%PDF-', tag('PDF is a PDF'));
  expect(pages >= 5, tag(`package PDF paginates (found ${pages} pages)`));
  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// Price validation: GBP amounts accept at most two decimal places. Invalid text is flagged on its own
// field, never rounded or cleared, totals pause (no silent £0.00), and the PDF cannot be generated.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t = (id) => page.locator(`#${id}`).innerText();
  const tag = (m) => `validation: ${m}`;
  const price1Error = () => page.locator('#q-price-1-error');

  await page.goto(`${BASE}/quote/`);
  expect(!(await page.locator('#q-download').isDisabled()), tag('download enabled with valid defaults'));

  // Too much precision on a default individual item.
  await page.fill('#q-price-1', '0.0002');
  expect((await page.locator('#q-price-1').getAttribute('aria-invalid')) === 'true', tag('0.0002 flagged aria-invalid'));
  expect((await price1Error().innerText()).includes('two decimal places'), tag('0.0002 explains two decimal places'));
  expect((await t('q-total')) === '—', tag('totals pause instead of showing a rounded figure'));
  expect(await page.locator('#q-download').isDisabled(), tag('download blocked while invalid'));
  expect((await t('q-status')).includes('correct the highlighted'), tag('status explains the pause'));
  await page.locator('#q-desc-1').click();
  expect((await page.locator('#q-price-1').inputValue()) === '0.0002', tag('invalid text kept exactly as typed on blur'));

  // Negative, alphabetic and malformed amounts.
  await page.fill('#q-price-1', '-50');
  expect((await price1Error().innerText()).includes('negative'), tag('negative amount explained'));
  await page.fill('#q-price-1', 'abc');
  expect((await price1Error().innerText()).includes('numbers only'), tag('letters explained'));
  await page.fill('#q-price-1', '12.34.56');
  expect((await price1Error().innerText()).includes('valid price'), tag('malformed amount explained'));
  expect((await t('q-total')) === '—', tag('totals still paused'));

  // One penny is valid; one decimal place formats to two on blur.
  await page.fill('#q-price-1', '0.01');
  expect((await page.locator('#q-price-1').getAttribute('aria-invalid')) === null, tag('0.01 accepted'));
  expect((await t('q-subtotal')) === '£1,375.01', tag('one penny counted exactly'));
  await page.fill('#q-price-1', '1250.5');
  await page.locator('#q-desc-1').click();
  expect((await page.locator('#q-price-1').inputValue()) === '1250.50', tag('valid value formatted to two decimals on blur'));
  expect((await t('q-subtotal')) === '£2,625.50', tag('one decimal place counted exactly'));
  await page.fill('#q-price-1', '1250');

  // Free untick/tick: ticking Free clears the flag and the amount; unticking leaves a blank field, which
  // is an error until a price is typed — but an explicit £0.00 is a valid deliberate entry.
  await page.fill('#q-price-1', '9.999');
  expect((await page.locator('#q-price-1').getAttribute('aria-invalid')) === 'true', tag('9.999 flagged before Free'));
  await page.check('#q-rows [data-row]:nth-child(1) [data-free]');
  expect(await price1Error().isHidden(), tag('Free clears the price error'));
  expect((await t('q-subtotal')) === '£1,375.00', tag('free item excluded rather than flagged'));
  await page.uncheck('#q-rows [data-row]:nth-child(1) [data-free]');
  expect((await page.locator('#q-price-1').getAttribute('aria-invalid')) === 'true', tag('blank price after unticking Free is flagged'));
  expect((await price1Error().innerText()).includes('tick Free'), tag('blank price explains the Free option'));
  expect((await t('q-total')) === '—', tag('totals paused for blank price'));
  await page.fill('#q-price-1', '0.00');
  expect((await page.locator('#q-price-1').getAttribute('aria-invalid')) === null, tag('explicit 0.00 accepted'));
  expect((await t('q-subtotal')) === '£1,375.00', tag('explicit £0.00 counted as zero'));
  await page.fill('#q-price-1', '1250');

  // Package main price follows the same rules.
  await page.check('#q-package-options input[value="six-pillar-mandap"]');
  await page.click('#q-add-package');
  const pkg = page.locator('#q-packages [data-package]').first();
  await pkg.locator('[data-package-price]').fill('10.999');
  expect((await pkg.locator('[data-package-price]').getAttribute('aria-invalid')) === 'true', tag('package price flagged'));
  expect((await pkg.locator('[data-package-price-error]').innerText()).includes('two decimal places'), tag('package price explains the problem'));
  expect((await t('q-total')) === '—', tag('totals paused for package price'));
  await pkg.locator('[data-package-price]').fill('2000');
  expect((await t('q-subtotal')) === '£4,625.00', tag('valid package price counted'));

  // A charged inclusion follows the same rules; a free one is not validated.
  const inclusion = pkg.locator('[data-inclusion]').first();
  await inclusion.locator('[data-free]').uncheck();
  await inclusion.locator('[data-price]').fill('9.999');
  expect((await inclusion.locator('[data-price]').getAttribute('aria-invalid')) === 'true', tag('charged inclusion flagged'));
  expect((await t('q-total')) === '—', tag('totals paused for inclusion price'));
  await inclusion.locator('[data-price]').fill('25.50');
  expect((await t('q-subtotal')) === '£4,650.50', tag('valid inclusion price counted'));

  // The discount percentage is validated before it can reach a total or the PDF.
  await page.check('#q-discount-on');
  await page.fill('#q-discount-pct', '150');
  expect((await page.locator('#q-discount-error').innerText()).includes('between 0 and 100'), tag('discount over 100 explained'));
  expect((await t('q-total')) === '—', tag('totals paused for bad discount'));
  expect(await page.locator('#q-download').isDisabled(), tag('download blocked for bad discount'));
  await page.fill('#q-discount-pct', '10');
  expect((await t('q-total')) === '£4,185.45', tag('discount applies again once valid'));

  // Editing one field does not flag the others, and the PDF works again once everything is valid.
  const flagged = await page.locator('#quote-form [aria-invalid="true"]').count();
  expect(flagged === 0, tag(`no fields flagged once valid (found ${flagged})`));
  await page.fill('#q-client', 'Priya & Raj Patel');
  await page.fill('#q-date', '2027-06-14');
  await page.fill('#q-venue', 'The Grand Hall, Leicester');
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#q-download')]);
  const buf = readFileSync(await file.path());
  expect(buf.subarray(0, 5).toString() === '%PDF-', tag('PDF downloads again once valid'));
  expect(errors.length === 0, tag(`console/page errors: ${errors.join(' | ')}`));
  await ctx.close();
}

// The package controls must remain usable and overflow-free on a phone.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/quote/`);
  await page.check('#q-package-options input[value="six-pillar-mandap"]');
  await page.click('#q-add-package');
  expect((await page.locator('#q-packages [data-package]').count()) === 1, 'packages mobile: card added');
  expect((await page.locator('#q-packages [data-inclusion]').count()) === 8, 'packages mobile: inclusions grouped');
  expect((await page.locator('#q-rows [data-row]').count()) === 6, 'packages mobile: individual items unchanged');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow <= 0, `packages mobile: horizontal overflow ${overflow}px`);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('#quote-form button, #quote-form label:has(input[type=checkbox])')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43 || r.width < 43); }).length,
  );
  expect(small === 0, `packages mobile: ${small} controls under 44px`);
  // The picker itself must be tappable on a phone too.
  const pickerSmall = await page.evaluate(() =>
    [...document.querySelectorAll('#q-package-options label')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.height < 43 || r.width < 43); }).length,
  );
  expect(pickerSmall === 0, `packages mobile: ${pickerSmall} picker options under 44px`);
  await ctx.close();
}

// Without JavaScript the page must still read sensibly (server-rendered defaults)
{
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/quote/`);
  expect((await page.locator('#q-total').innerText()) === '£2,625.00', 'no-JS: default total is rendered');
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

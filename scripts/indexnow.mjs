/**
 * IndexNow submission for JNB Events (Bing, DuckDuckGo, Yandex, Seznam, …).
 *
 * Discovers canonical production URLs from the generated sitemap, filters them to indexable
 * same-host https URLs, de-duplicates, and submits them in batches of at most 10,000 to the
 * official IndexNow endpoint (with retries on 429/temporarary 5xx). The host comes from
 * site.config.mjs — the single source of truth for the domain — and the key file it points at
 * is served from the site root (public/<key>.txt). The key itself is public by design (it is
 * hosted in plain text for verification) and is never printed to the log.
 *
 * Usage:
 *   node scripts/indexnow.mjs [--dry-run] [--full] [--changed-since <git-ref>]
 *                             [--sitemap <path>] [--sitemap-url <url>]
 *   npm run indexnow -- --dry-run                    # preview a full submission
 *   npm run indexnow                                 # submit every sitemap URL (after a build)
 *   npm run indexnow -- --changed-since HEAD~1       # submit only pages changed since a ref
 *   npm run indexnow -- --full --sitemap-url https://jnbevents.co.uk/sitemap.xml
 *
 * INDEXNOW_ENDPOINT may override the endpoint (local mock servers in tests only); production
 * always defaults to https://api.indexnow.org/IndexNow. Submission is a request for faster
 * discovery — it is not proof that any search engine indexed a URL.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from '../site.config.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const HOST = new URL(SITE).hostname;
const KEY = '658e10df975e425fb642e40fc446ce9c';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = process.env.INDEXNOW_ENDPOINT || 'https://api.indexnow.org/IndexNow';
const MAX_PER_REQUEST = 10_000;
const MAX_ATTEMPTS = 3;
const RETRYABLE = (s) => s === 429 || (s >= 500 && s <= 599);

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const dryRun = has('--dry-run');
const changedSince = has('--changed-since') ? opt('--changed-since') : undefined;
if (has('--changed-since') && !changedSince) { console.error('IndexNow: --changed-since needs a git ref (for example HEAD~1).'); process.exit(2); }
const sitemapPath = opt('--sitemap') || join(DIST, 'sitemap.xml');
const sitemapUrl = opt('--sitemap-url');

/* ---------------------------------- URL discovery ---------------------------------- */

/** Only canonical, indexable production URLs are eligible — never /quote/, /404, other hosts or query variants. */
function eligible(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.hostname !== HOST) return null;
  if (u.search || u.hash) return null;
  if (u.pathname.startsWith('/quote') || u.pathname.startsWith('/404')) return null;
  return u.href;
}

async function discover() {
  let xml;
  if (sitemapUrl) {
    // A browser-like UA: Cloudflare commonly answers scripted low-entropy fetches (especially from
    // datacenter IPs such as GitHub Actions) with a 403 bot challenge. CI builds the site and uses
    // dist/sitemap.xml instead of fetching production — see .github/workflows/indexnow.yml.
    const res = await fetch(sitemapUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'application/xml,text/xml;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) throw new Error(`Fetching sitemap ${sitemapUrl} returned HTTP ${res.status}.`);
    xml = await res.text();
  } else {
    if (!existsSync(sitemapPath)) throw new Error(`${sitemapPath} not found. Run "npm run build" first, or pass --sitemap-url.`);
    xml = readFileSync(sitemapPath, 'utf8');
  }
  const found = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const seen = new Set();
  const urls = [];
  let duplicates = 0;
  let excluded = 0;
  for (const raw of found) {
    const href = eligible(raw);
    if (!href) { excluded += 1; continue; }
    if (seen.has(href)) { duplicates += 1; continue; }
    seen.add(href);
    urls.push(href);
  }
  console.log(`IndexNow: discovered ${found.length} sitemap URLs; ${urls.length} eligible production URLs (${duplicates} duplicates and ${excluded} ineligible removed).`);
  return urls;
}

/* ------------------------------- Changed-URL selection ------------------------------ */

const PAGE_URLS = {
  home: '/', about: '/about/', contact: '/contact/', services: '/services/',
  gallery: '/gallery/', privacy: '/privacy/', terms: '/terms/',
  // quote.yaml drives /quote/ only, which is never submitted.
};

/** Maps one git-changed file to the canonical paths it can affect. `all: true` means "resubmit the sitemap". */
function pathsFor(file, status) {
  const ext = file.replace(/\.(md|mdx|yaml|yml|json|astro|ts|js|mjs|css)$/, '');
  const none = { all: false, paths: [] };
  const all = { all: true, paths: [] };
  const one = (...paths) => ({ all: false, paths });

  if (file.startsWith('src/content/areas/')) return one(`${ext.replace('src/content/', '/')}/`, '/areas/');
  if (file.startsWith('src/content/services/')) return one(`/services/${ext.split('/').at(-1)}/`, '/services/');
  if (file.startsWith('src/content/projects/')) {
    // Deleted or unpublished (draft) projects are not indexable and must never be submitted.
    if (status !== 'D' && existsSync(join(ROOT, file)) && /^published:\s*false/m.test(readFileSync(join(ROOT, file), 'utf8'))) return one('/gallery/');
    return one(`/gallery/${ext.split('/').at(-1)}/`, '/gallery/');
  }
  if (file.startsWith('src/content/pages/')) {
    const name = ext.split('/').at(-1);
    return PAGE_URLS[name] ? one(PAGE_URLS[name]) : none;
  }
  if (file.startsWith('src/content/settings/') || file.startsWith('src/content/testimonials/')) return all;
  if (file.startsWith('src/content/')) return all;

  if (file === 'src/pages/quote.astro' || file === 'src/data/quote-packages.ts') return none;
  if (file === 'public/_headers' || file === 'public/_redirects') return all;
  if (file.startsWith('src/pages/robots.txt') || file.startsWith('src/pages/llms.txt')) return none;
  if (/^(src\/(layouts|components|lib)\/|src\/pages\/|src\/content\.config\.ts|astro\.config\.mjs|site\.config\.mjs|src\/data\/)/.test(file)) return all;
  if (/^(src\/styles\/|src\/assets\/|public\/|scripts\/|docs\/|\.github\/|[^/]+\.md|package(-lock)?\.json$)/.test(file)) return none;
  return all; // Unknown territory: submit the whole sitemap rather than guess.
}

function gitChanged(ref) {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim();
  let base = ref;
  try {
    git('rev-parse', '--verify', `${ref}^{commit}`);
  } catch {
    console.warn(`IndexNow: ref "${ref}" is not available here; falling back to HEAD~1.`);
    base = 'HEAD~1';
    git('rev-parse', '--verify', 'HEAD~1'); // throws with a clear message if there is no parent
  }
  const out = git('diff', '--name-status', '-M', `${base}..HEAD`);
  return out ? out.split('\n').map((line) => {
    const [status, a, b] = line.split('\t');
    return b ? { status: status[0], file: b } : { status, file: a };
  }).filter((e) => e.file) : [];
}

/** Eligible sitemap URLs restricted to what changed since `ref` (plus git-derived URLs the sitemap may not list yet). */
function selectChanged(base, sitemapUrls) {
  const entries = gitChanged(base);
  if (!entries.length) return [];
  const wanted = new Set();
  for (const { status, file } of entries) {
    const r = pathsFor(file, status);
    if (r.all) return sitemapUrls;
    for (const p of r.paths) wanted.add(`https://${HOST}${p}`);
  }
  // Sitemap URLs are authoritative; git-derived paths are added so a newly published page is not
  // missed when this runs while the production sitemap is still the previous deploy's.
  return [...new Set([...sitemapUrls.filter((u) => wanted.has(u)), ...[...wanted].filter((u) => eligible(u))])];
}

/* ----------------------------------- Submission ------------------------------------ */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function hint(status) {
  return {
    400: 'The payload was malformed or URLs did not belong to the declared host.',
    401: 'The API key was not accepted — check the key matches the hosted key file.',
    403: 'The key file could not be verified at keyLocation — confirm it is deployed and reachable.',
    404: 'The endpoint or key location was not found.',
    422: 'A URL was not valid for this host (check the sitemap only contains canonical production URLs).',
    429: 'Rate limited — retries with backoff were attempted.',
  }[status] || (status >= 500 ? 'Temporary server error — retries with backoff were attempted.' : '');
}

async function submitBatch(batch, n, total) {
  const payload = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: batch };
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'User-Agent': 'JNB-Events-IndexNow/1.0' },
        body: JSON.stringify(payload),
      });
      if (res.ok || res.status === 202) {
        console.log(`IndexNow: batch ${n}/${total} accepted (HTTP ${res.status}, attempt ${attempt}) — ${batch.length} URLs.`);
        return true;
      }
      const body = (await res.text()).slice(0, 300).replace(/\s+/g, ' ').trim();
      console.warn(`IndexNow: batch ${n}/${total} returned HTTP ${res.status} (attempt ${attempt}${body ? `: ${body}` : ''}). ${hint(res.status)}`);
      if (!RETRYABLE(res.status) || attempt === MAX_ATTEMPTS) return false;
      const retryAfter = Number(res.headers.get('retry-after'));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 30_000) : 1000 * 2 ** (attempt - 1));
    } catch (err) {
      console.warn(`IndexNow: batch ${n}/${total} request failed (attempt ${attempt}): ${err.message}`);
      if (attempt === MAX_ATTEMPTS) return false;
      await sleep(1000 * 2 ** (attempt - 1));
    }
  }
  return false;
}

/* --------------------------------------- Main -------------------------------------- */

let allUrls;
try {
  allUrls = await discover();
} catch (err) {
  console.error(`IndexNow: ${err.message}`);
  process.exit(1);
}
if (!allUrls.length) { console.error('IndexNow: no eligible URLs found; nothing to submit.'); process.exit(1); }

let urls = allUrls;
if (changedSince) {
  try {
    urls = selectChanged(changedSince, allUrls);
  } catch (err) {
    console.error(`IndexNow: could not determine changed URLs (${String(err.message).split('\n')[0]}). Re-run with --full to submit the whole sitemap.`);
    process.exit(1);
  }
  console.log(`IndexNow: ${urls.length} of ${allUrls.length} sitemap URLs changed since ${changedSince}.`);
}

// When submitting from a local build, the key file must be part of that build.
if (!sitemapUrl && !dryRun) {
  const distKey = join(DIST, `${KEY}.txt`);
  const deployed = existsSync(distKey) && readFileSync(distKey, 'utf8').trim() === KEY;
  if (!deployed) {
    console.error(`IndexNow: ${distKey} is missing or does not contain the key — rebuild so the key file is deployed before submitting.`);
    process.exit(1);
  }
}

if (!urls.length) {
  console.log('IndexNow: nothing changed; no submission made.');
  process.exit(0);
}

const batches = [];
for (let i = 0; i < urls.length; i += MAX_PER_REQUEST) batches.push(urls.slice(i, i + MAX_PER_REQUEST));

if (dryRun) {
  console.log(`[DRY RUN] Would POST ${urls.length} URL(s) in ${batches.length} batch(es) to ${ENDPOINT}`);
  console.log(`[DRY RUN] host: ${HOST}`);
  console.log(`[DRY RUN] keyLocation: ${KEY_LOCATION}`);
  console.log('[DRY RUN] key: (hosted in plain text at keyLocation; omitted from logs)');
  for (const u of urls) console.log(`[DRY RUN]   ${u}`);
  process.exit(0);
}

console.log(`IndexNow: submitting ${urls.length} URLs in ${batches.length} batch(es) to ${ENDPOINT} ...`);
let succeeded = 0;
let failed = 0;
for (const [i, batch] of batches.entries()) {
  if (await submitBatch(batch, i + 1, batches.length)) succeeded += batch.length;
  else failed += batch.length;
}
console.log(`IndexNow summary: ${urls.length} submitted, ${succeeded} accepted, ${failed} failed.`);
console.log('IndexNow: acceptance means the engines received the URLs for discovery — it is not proof of indexing.');
process.exit(failed ? 1 : 0);

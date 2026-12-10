#!/usr/bin/env node
/**
 * Lightweight Project Intelligence validator.
 *
 * Checks that the Git-backed knowledge base is present, internally linked,
 * structurally consistent, free of the retired Agent Memory integration and
 * free of obvious secrets. Uses only Node's standard library.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const ok = [];

const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const TEXT_EXTENSIONS = new Set([
  '.md', '.mjs', '.js', '.cjs', '.ts', '.tsx', '.astro', '.json', '.jsonc',
  '.yml', '.yaml', '.txt', '.css', '.html', '.toml', '.sh', '.xml',
]);

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.astro', '.scratch', 'coverage', '.cache']);
const SKIP_FILES = new Set(['package-lock.json', 'scripts/validate-intelligence.mjs']);
const SKIP_NAMES = new Set(['.env', '.env.local', '.env.production', '.dev.vars']);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    const rel = relative(root, full).replaceAll('\\', '/');
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, files);
    } else if (entry.isFile()) {
      if (SKIP_FILES.has(rel) || SKIP_NAMES.has(entry.name)) continue;
      files.push(full);
    }
  }
  return files;
}

function readText(file) {
  if (extname(file) && !TEXT_EXTENSIONS.has(extname(file))) return null;
  try {
    if (statSync(file).size > 1_500_000) return null;
    const text = readFileSync(file, 'utf8');
    if (text.includes('\u0000')) return null;
    return text;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* 1. Required files                                                   */
/* ------------------------------------------------------------------ */
const required = [
  'docs/project-intelligence/README.md',
  'docs/project-intelligence/project-context.md',
  'docs/project-intelligence/architecture.md',
  'docs/project-intelligence/tech-stack.md',
  'docs/project-intelligence/design-system.md',
  'docs/project-intelligence/business-rules.md',
  'docs/project-intelligence/security.md',
  'docs/project-intelligence/seo/README.md',
  'docs/project-intelligence/seo/seo-strategy.md',
  'docs/project-intelligence/seo/local-seo.md',
  'docs/project-intelligence/seo/geo-aeo.md',
  'docs/project-intelligence/seo/indexing.md',
  'docs/project-intelligence/decisions/README.md',
  'docs/project-intelligence/decisions/decision-template.md',
  'docs/project-intelligence/work-log.md',
  'docs/project-intelligence/known-issues.md',
  'docs/project-intelligence/roadmap.md',
  'docs/project-intelligence/maintenance.md',
  'docs/project-intelligence/migration-manifest.md',
  'AGENTS.md',
  'README.md',
];

for (const rel of required) {
  if (existsSync(join(root, rel))) ok.push(`exists: ${rel}`);
  else fail(`missing required file: ${rel}`);
}

/* ------------------------------------------------------------------ */
/* 2. AGENTS.md points at the knowledge index                          */
/* ------------------------------------------------------------------ */
const agentsPath = join(root, 'AGENTS.md');
if (existsSync(agentsPath)) {
  const agents = readFileSync(agentsPath, 'utf8');
  if (agents.includes('docs/project-intelligence/README.md')) {
    ok.push('AGENTS.md references the knowledge index');
  } else {
    fail('AGENTS.md does not reference docs/project-intelligence/README.md');
  }
}

/* ------------------------------------------------------------------ */
/* 3. Internal Markdown links resolve                                  */
/* ------------------------------------------------------------------ */
const MD_DIRS = ['docs/project-intelligence'];
const mdFiles = [];
for (const dir of MD_DIRS) {
  const abs = join(root, dir);
  if (existsSync(abs)) {
    for (const file of walk(abs)) if (extname(file) === '.md') mdFiles.push(file);
  }
}
if (existsSync(agentsPath)) mdFiles.push(agentsPath);

const LINK_RE = /(?<!!)\[[^\]]*\]\(([^)]+)\)/g;
for (const file of mdFiles) {
  const text = readFileSync(file, 'utf8');
  const relFile = relative(root, file);
  for (const match of text.matchAll(LINK_RE)) {
    let target = match[1].trim();
    if (target.startsWith('<') && target.endsWith('>')) target = target.slice(1, -1);
    target = target.split(/\s+["']/)[0];
    if (!target || target.startsWith('#') || target.startsWith('/')) continue;
    if (/^(https?:|mailto:|tel:)/i.test(target)) continue;
    const clean = target.split('#')[0].split('?')[0];
    if (!clean) continue;
    const resolved = resolve(dirname(file), clean);
    if (!existsSync(resolved)) {
      fail(`broken link in ${relFile}: ${target}`);
    }
  }
}
ok.push(`checked internal links in ${mdFiles.length} Markdown files`);

/* ------------------------------------------------------------------ */
/* 4. Decision records follow the expected structure                   */
/* ------------------------------------------------------------------ */
const decisionsDir = join(root, 'docs/project-intelligence/decisions');
if (existsSync(decisionsDir)) {
  const indexText = existsSync(join(decisionsDir, 'README.md'))
    ? readFileSync(join(decisionsDir, 'README.md'), 'utf8')
    : '';
  const records = readdirSync(decisionsDir)
    .filter((name) => /^\d{4}-.+\.md$/.test(name))
    .sort();
  if (records.length === 0) fail('no decision records found');
  const requiredSections = [
    '## Context',
    '## Decision',
    '## Reasoning',
    '## Alternatives considered',
    '## Consequences',
  ];
  for (const name of records) {
    const text = readFileSync(join(decisionsDir, name), 'utf8');
    for (const section of requiredSections) {
      if (!text.includes(section)) fail(`decision ${name} is missing "${section}"`);
    }
    if (!/\*\*Date:\*\*/.test(text)) fail(`decision ${name} is missing a Date field`);
    if (!/\*\*Status:\*\*/.test(text)) fail(`decision ${name} is missing a Status field`);
    if (indexText && !indexText.includes(name)) {
      warn(`decision ${name} is not listed in decisions/README.md`);
    }
  }
  ok.push(`checked ${records.length} decision records`);
}

/* ------------------------------------------------------------------ */
/* 5. No Agent Memory integration remains                              */
/* ------------------------------------------------------------------ */
const INTEGRATION_ALLOWLIST = new Set([
  'docs/project-intelligence/migration-manifest.md',
  'docs/project-intelligence/decisions/0008-git-backed-project-intelligence.md',
  'scripts/validate-skills.mjs',
]);
const integrationPatterns = [
  /agentmemory/i,
  /@agentmemory/i,
  /localhost:3111/i,
  /skills-lock\.json/i,
  /agentmemory\s+connect/i,
];

for (const file of walk(root)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  if (INTEGRATION_ALLOWLIST.has(rel)) continue;
  const text = readText(file);
  if (text === null) continue;
  for (const pattern of integrationPatterns) {
    if (pattern.test(text)) {
      fail(`retired Agent Memory integration reference in ${rel} (${pattern})`);
      break;
    }
  }
}
ok.push('scanned repository for retired Agent Memory integration references');

/* ------------------------------------------------------------------ */
/* 6. No obvious secrets                                               */
/* ------------------------------------------------------------------ */
const secretPatterns = [
  { name: 'OpenAI-style key', re: /sk-[A-Za-z0-9_-]{20,}/ },
  { name: 'GitHub token', re: /(?:ghp_|github_pat_|gho_|ghu_|ghs_|ghr_)[A-Za-z0-9_]{20,}/ },
  { name: 'Slack token', re: /xox[baprs]-[A-Za-z0-9-]{10,}/ },
  { name: 'AWS access key', re: /AKIA[0-9A-Z]{16}/ },
  { name: 'Google API key', re: /AIza[0-9A-Za-z_-]{35}/ },
  { name: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'bearer token', re: /Bearer\s+[A-Za-z0-9._~+/-]{20,}/ },
];

for (const file of walk(root)) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const text = readText(file);
  if (text === null) continue;
  for (const { name, re } of secretPatterns) {
    if (re.test(text)) fail(`possible ${name} in ${rel}`);
  }
}
ok.push('scanned repository for obvious secrets');

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */
for (const line of ok) console.log(`  ok  ${line}`);
for (const line of warnings) console.warn(`  warn  ${line}`);
for (const line of errors) console.error(`  FAIL  ${line}`);

if (errors.length > 0) {
  console.error(`\nProject Intelligence validation failed with ${errors.length} error(s).`);
  process.exit(1);
}

console.log(`\nProject Intelligence validation passed${warnings.length ? ` with ${warnings.length} warning(s)` : ''}.`);

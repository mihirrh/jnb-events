#!/usr/bin/env node
/**
 * Lightweight Agent Skills validator.
 *
 * Checks the project skill library against the Agent Skills specification
 * (https://agentskills.io/specification) without installing anything:
 * required skills, SKILL.md frontmatter, naming rules, duplicate names,
 * relative references, Project Intelligence links, size limits and basic
 * safety checks. Uses only Node's standard library.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const skillsDir = join(root, '.agents/skills');
const errors = [];
const warnings = [];
const ok = [];

const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

const EXPECTED = [
  'astro-development',
  'technical-seo',
  'local-seo-content',
  'geo-aeo-optimisation',
  'jnb-brand-design',
  'cloudflare-pages-security',
  'performance-accessibility',
  'code-review-release',
];

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_NAME = 64;
const MAX_DESCRIPTION = 1024;
const MAX_LINES = 500;
const SOFT_CHARS = 20_000;

function read(file) {
  return readFileSync(file, 'utf8');
}

function parseFrontmatter(text, rel) {
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trim() !== '---') {
    fail(`${rel}: SKILL.md must start with YAML frontmatter (---)`);
    return null;
  }
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) {
    fail(`${rel}: frontmatter is not closed with ---`);
    return null;
  }
  const front = lines.slice(1, end);
  const fields = {};
  let current = null;
  for (const line of front) {
    if (line.includes('\t')) fail(`${rel}: frontmatter must not contain tab indentation`);
    if (/^\s/.test(line) && current) {
      fields[current] = `${fields[current]} ${line.trim()}`.trim();
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) {
      if (line.trim() !== '') fail(`${rel}: unsupported frontmatter line "${line.trim()}"`);
      continue;
    }
    const [, key, raw] = match;
    if (Object.hasOwn(fields, key)) fail(`${rel}: duplicate frontmatter key "${key}"`);
    current = key;
    fields[key] = raw.trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return { fields, bodyLines: lines.length - end - 1, body: lines.slice(end + 1).join('\n') };
}

/* ------------------------------------------------------------------ */
/* 1. Directory and expected skills                                    */
/* ------------------------------------------------------------------ */
if (!existsSync(skillsDir)) {
  fail('missing .agents/skills directory');
} else {
  const entries = readdirSync(skillsDir, { withFileTypes: true });
  if (!entries.some((entry) => entry.isFile() && entry.name === 'README.md')) {
    fail('missing .agents/skills/README.md');
  }
  const found = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  const missing = EXPECTED.filter((name) => !found.includes(name));
  const extra = found.filter((name) => !EXPECTED.includes(name));
  for (const name of missing) fail(`missing expected skill directory: ${name}`);
  for (const name of extra) warn(`unexpected skill directory (not in the expected list): ${name}`);
  ok.push(`checked ${found.length} skill director${found.length === 1 ? 'y' : 'ies'}`);
}

/* ------------------------------------------------------------------ */
/* 2. Each SKILL.md: frontmatter, naming, description, size            */
/* ------------------------------------------------------------------ */
const seenNames = new Map();
const skillFiles = [];

for (const name of EXPECTED) {
  const dir = join(skillsDir, name);
  const file = join(dir, 'SKILL.md');
  const rel = relative(root, file).replaceAll('\\', '/');
  if (!existsSync(dir)) continue;
  if (!existsSync(file)) {
    fail(`missing ${rel}`);
    continue;
  }
  skillFiles.push(file);
  const text = read(file);
  const parsed = parseFrontmatter(text, rel);
  if (!parsed) continue;
  const { fields, bodyLines, body } = parsed;

  const skillName = fields.name;
  const description = fields.description;

  if (!skillName) fail(`${rel}: missing "name"`);
  if (!description) fail(`${rel}: missing "description"`);

  if (skillName) {
    if (skillName.length > MAX_NAME) fail(`${rel}: name exceeds ${MAX_NAME} characters`);
    if (!NAME_RE.test(skillName)) {
      fail(`${rel}: name "${skillName}" must be lowercase kebab-case (a-z, 0-9, single hyphens)`);
    }
    if (skillName !== name) fail(`${rel}: name "${skillName}" does not match directory "${name}"`);
    if (seenNames.has(skillName)) {
      fail(`${rel}: duplicate skill name "${skillName}" also used by ${seenNames.get(skillName)}`);
    } else {
      seenNames.set(skillName, rel);
    }
  }

  if (description) {
    if (description.length > MAX_DESCRIPTION) {
      fail(`${rel}: description exceeds ${MAX_DESCRIPTION} characters`);
    }
    if (description.length < 40 || description.split(/\s+/).length < 5) {
      fail(`${rel}: description is too short to be meaningful`);
    }
    if (!/use when|activate|when working|before committing/i.test(description)) {
      warn(`${rel}: description does not clearly say when to activate the skill`);
    }
  }

  if (bodyLines > MAX_LINES) {
    fail(`${rel}: body is ${bodyLines} lines (limit ${MAX_LINES}); move detail into references/`);
  }
  if (text.length > SOFT_CHARS) {
    warn(`${rel}: file is ${text.length} characters; keep the main skill small and move detail into references/`);
  }
  if (fields['allowed-tools']) {
    warn(`${rel}: "allowed-tools" is experimental and should only be used when genuinely required`);
  }

  if (!body.includes('docs/project-intelligence/')) {
    fail(`${rel}: does not reference any Project Intelligence document`);
  }
}

/* ------------------------------------------------------------------ */
/* 3. Relative links resolve                                           */
/* ------------------------------------------------------------------ */
const LINK_RE = /(?<!!)\[[^\]]*\]\(([^)]+)\)/g;
let linkCount = 0;
for (const file of skillFiles) {
  const text = read(file);
  const rel = relative(root, file).replaceAll('\\', '/');
  for (const match of text.matchAll(LINK_RE)) {
    let target = match[1].trim();
    if (target.startsWith('<') && target.endsWith('>')) target = target.slice(1, -1);
    target = target.split(/\s+["']/)[0];
    if (!target || target.startsWith('#') || target.startsWith('/')) continue;
    if (/^(https?:|mailto:|tel:)/i.test(target)) continue;
    const clean = target.split('#')[0].split('?')[0];
    if (!clean) continue;
    linkCount += 1;
    if (!existsSync(resolve(dirname(file), clean))) {
      fail(`${rel}: broken relative reference "${target}"`);
    }
  }
}
ok.push(`checked ${linkCount} relative reference${linkCount === 1 ? '' : 's'}`);

/* ------------------------------------------------------------------ */
/* 4. No retired integration or secrets                                */
/* ------------------------------------------------------------------ */
const INTEGRATION_PATTERNS = [/agentmemory/i, /@agentmemory/i, /localhost:3111/i, /skills-lock\.json/i];
const SECRET_PATTERNS = [
  { name: 'OpenAI-style key', re: /sk-[A-Za-z0-9_-]{20,}/ },
  { name: 'GitHub token', re: /(?:ghp_|github_pat_|gho_|ghu_|ghs_|ghr_)[A-Za-z0-9_]{20,}/ },
  { name: 'Slack token', re: /xox[baprs]-[A-Za-z0-9-]{10,}/ },
  { name: 'AWS access key', re: /AKIA[0-9A-Z]{16}/ },
  { name: 'Google API key', re: /AIza[0-9A-Za-z_-]{35}/ },
  { name: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'bearer token', re: /Bearer\s+[A-Za-z0-9._~+/-]{20,}/ },
];

function walk(dir, files = []) {
  if (!existsSync(dir)) return files;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

if (existsSync(join(root, 'skills-lock.json'))) {
  fail('skills-lock.json exists; the retired third-party skill integration must not be reintroduced');
}

for (const file of walk(skillsDir)) {
  if (extname(file) !== '.md') continue;
  const rel = relative(root, file).replaceAll('\\', '/');
  const text = read(file);
  for (const pattern of INTEGRATION_PATTERNS) {
    if (pattern.test(text)) fail(`${rel}: retired integration reference (${pattern})`);
  }
  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(text)) fail(`${rel}: possible ${name}`);
  }
}
ok.push('scanned skills for retired integration references and obvious secrets');

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */
for (const line of ok) console.log(`  ok  ${line}`);
for (const line of warnings) console.warn(`  warn  ${line}`);
for (const line of errors) console.error(`  FAIL  ${line}`);

if (errors.length > 0) {
  console.error(`\nAgent Skills validation failed with ${errors.length} error(s).`);
  process.exit(1);
}

console.log(`\nAgent Skills validation passed${warnings.length ? ` with ${warnings.length} warning(s)` : ''}.`);

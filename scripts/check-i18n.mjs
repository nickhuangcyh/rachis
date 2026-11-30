#!/usr/bin/env node
// Keep translated READMEs (docs/i18n/README.<lang>.md) structurally in sync with README.md.
//
//   node scripts/check-i18n.mjs
//
// Errors (exit 1):
//   - translation missing
//   - different number of `##` / `###` headings than README.md
//   - different number of fenced code blocks, or a non-`text` block whose content differs
//     (commands, JSON and spec examples must stay verbatim; only `text` blocks may be translated)
//   - language switcher missing a link, or any relative link pointing to a file that doesn't exist
//   - missing `<!-- i18n-source: README.md @ <hash> -->` marker
// Warnings (exit 0):
//   - the marker's hash differs from the current README.md, i.e. the English source changed since
//     the translation was last updated

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE = 'README.md';
export const I18N_DIR = 'docs/i18n';

/** Every language, in switcher order. `en` is the source README. */
export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'zh-TW', label: '繁體中文' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'es', label: 'Español' },
  { code: 'pt-BR', label: 'Português (BR)' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
];

export function readmePath(code) {
  return code === 'en' ? SOURCE : `${I18N_DIR}/README.${code}.md`;
}

export function sourceHash(text) {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 12);
}

const MARKER_RE = /<!--\s*i18n-source:\s*README\.md\s*@\s*([0-9a-f]+)\s*-->/;

/**
 * Split markdown into headings and fenced code blocks (fences are skipped for heading detection).
 * @param {string} text
 */
export function parseMarkdown(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const headings = [];
  const blocks = [];
  let fence = null;
  for (const line of lines) {
    const open = line.match(/^(\s*)(`{3,}|~{3,})\s*([\w-]*)/);
    if (fence) {
      if (open && open[2][0] === fence.marker[0] && open[2].length >= fence.marker.length && !open[3]) {
        blocks.push({ lang: fence.lang, content: fence.lines.join('\n') });
        fence = null;
      } else {
        fence.lines.push(line);
      }
      continue;
    }
    if (open) {
      fence = { marker: open[2], lang: open[3] || '', lines: [] };
      continue;
    }
    const h = line.match(/^(#{2,3})\s+\S/);
    if (h) headings.push({ level: h[1].length, text: line.trim() });
  }
  return { headings, blocks };
}

/** Relative link targets (no scheme, no pure anchors), outside code blocks/spans. */
export function relativeLinks(text) {
  const stripped = text
    .replace(/^(\s*)(`{3,}|~{3,})[\s\S]*?^\1\2\s*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
  const out = [];
  for (const m of stripped.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const href = m[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#')) continue;
    out.push(href.split('#')[0]);
  }
  return out;
}

/**
 * @param {{ root?: string }} opts
 * @returns {{ errors: string[], warnings: string[], checked: string[] }}
 */
export function checkI18n({ root = REPO_ROOT } = {}) {
  const errors = [];
  const warnings = [];
  const checked = [];

  const srcText = fs.readFileSync(path.join(root, SOURCE), 'utf8');
  const src = parseMarkdown(srcText);
  const hash = sourceHash(srcText);

  for (const { code } of LANGS) {
    const rel = readmePath(code);
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) {
      errors.push(`${rel}: missing`);
      continue;
    }
    const text = fs.readFileSync(abs, 'utf8');
    checked.push(rel);

    // Language switcher: every other language linked; all relative links resolve.
    // POSIX paths so messages are identical on every OS; fs accepts `/` on Windows too.
    const links = relativeLinks(text).map((href) => path.posix.join(path.posix.dirname(rel), href));
    for (const other of LANGS) {
      if (other.code === code) continue;
      if (!links.includes(readmePath(other.code))) {
        errors.push(`${rel}: language switcher has no link to ${readmePath(other.code)}`);
      }
    }
    for (const target of new Set(links)) {
      if (target && !fs.existsSync(path.join(root, target))) {
        errors.push(`${rel}: broken relative link -> ${target}`);
      }
    }

    if (code === 'en') continue;

    const tr = parseMarkdown(text);
    for (const level of [2, 3]) {
      const a = src.headings.filter((h) => h.level === level).length;
      const b = tr.headings.filter((h) => h.level === level).length;
      if (a !== b) errors.push(`${rel}: ${'#'.repeat(level)} headings ${b}, expected ${a}`);
    }
    if (src.blocks.length !== tr.blocks.length) {
      errors.push(`${rel}: ${tr.blocks.length} code blocks, expected ${src.blocks.length}`);
    } else {
      src.blocks.forEach((b, i) => {
        const t = tr.blocks[i];
        if (b.lang !== t.lang) {
          errors.push(`${rel}: code block #${i + 1} is \`${t.lang || '(none)'}\`, expected \`${b.lang || '(none)'}\``);
        } else if (b.lang !== 'text' && b.content !== t.content) {
          errors.push(`${rel}: code block #${i + 1} (\`${b.lang}\`) must match README.md verbatim`);
        }
      });
    }

    const marker = text.match(MARKER_RE);
    if (!marker) {
      errors.push(`${rel}: missing <!-- i18n-source: README.md @ ${hash} --> marker`);
    } else if (marker[1] !== hash) {
      warnings.push(`${rel}: may be outdated (translated from ${marker[1]}, README.md is now ${hash})`);
    }
  }
  return { errors, warnings, checked };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href;

if (isMain) {
  try {
    const r = checkI18n();
    for (const w of r.warnings) console.warn(`warning: ${w}`);
    if (r.errors.length) {
      console.error(`i18n check failed:\n  ${r.errors.join('\n  ')}`);
      process.exitCode = 1;
    } else {
      console.log(`All ${r.checked.length} READMEs are structurally in sync (${r.warnings.length} warning(s)).`);
    }
  } catch (err) {
    console.error(`check-i18n: ${err.message}`);
    process.exitCode = 1;
  }
}

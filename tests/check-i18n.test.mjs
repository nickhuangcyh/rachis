import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  checkI18n,
  parseMarkdown,
  relativeLinks,
  sourceHash,
  readmePath,
  LANGS,
  REPO_ROOT,
} from '../scripts/check-i18n.mjs';

function tmpDir() {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'rachis-i18n-')));
}

function write(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function switcher(code) {
  const fromDir = path.posix.dirname(readmePath(code));
  return LANGS.map((l) =>
    l.code === code ? `**${l.label}**` : `[${l.label}](${path.posix.relative(fromDir, readmePath(l.code))})`,
  ).join(' · ');
}

const FENCE = '```';

function sourceReadme() {
  return [
    '# Demo',
    '',
    switcher('en'),
    '',
    '## Intro',
    '',
    'See [LICENSE](LICENSE).',
    '',
    `${FENCE}bash`,
    'npm test   # run tests',
    FENCE,
    '',
    '### Example',
    '',
    `${FENCE}text`,
    'you > hello',
    FENCE,
    '',
    `${FENCE}markdown`,
    '## Not a heading (inside a fence)',
    FENCE,
    '',
  ].join('\n');
}

function translation(code, hash, { heading = '### Beispiel', bash = 'npm test   # run tests', text = 'you > hallo' } = {}) {
  return [
    `<!-- i18n-source: README.md @ ${hash} -->`,
    '',
    '# Demo',
    '',
    switcher(code),
    '',
    '## Einleitung',
    '',
    'Siehe [LICENSE](../../LICENSE).',
    '',
    `${FENCE}bash`,
    bash,
    FENCE,
    '',
    heading,
    '',
    `${FENCE}text`,
    text,
    FENCE,
    '',
    `${FENCE}markdown`,
    '## Not a heading (inside a fence)',
    FENCE,
    '',
  ].join('\n');
}

function fixture(overrides = {}) {
  const root = tmpDir();
  const src = sourceReadme();
  write(root, 'README.md', src);
  write(root, 'LICENSE', 'MIT');
  const hash = sourceHash(src);
  for (const { code } of LANGS) {
    if (code === 'en') continue;
    const content = code in overrides ? overrides[code] : translation(code, hash);
    if (content !== null) write(root, readmePath(code), content);
  }
  return { root, hash };
}

describe('check-i18n', () => {
  test('parseMarkdown ignores headings inside fences', () => {
    const p = parseMarkdown(sourceReadme());
    assert.deepEqual(p.headings.map((h) => h.text), ['## Intro', '### Example']);
    assert.deepEqual(p.blocks.map((b) => b.lang), ['bash', 'text', 'markdown']);
  });

  test('relativeLinks skips URLs, anchors and inline code', () => {
    const links = relativeLinks('[a](https://x.y) [b](#top) `[c](nope.md)` [d](docs/x.md#s) [e](LICENSE "t")');
    assert.deepEqual(links, ['docs/x.md', 'LICENSE']);
  });

  test('passes a consistent fixture with no warnings', () => {
    const { root } = fixture();
    const r = checkI18n({ root });
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.warnings, []);
    assert.equal(r.checked.length, LANGS.length);
  });

  test('translated text blocks are allowed, changed bash blocks are not', () => {
    const { root, hash } = fixture();
    write(root, readmePath('de'), translation('de', hash, { bash: 'npm test   # Tests ausführen' }));
    const r = checkI18n({ root });
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0], /README\.de\.md: code block #1 \(`bash`\) must match/);
  });

  test('reports heading count mismatch, missing files and broken links', () => {
    const { root, hash } = fixture({ ja: null });
    write(root, readmePath('fr'), translation('fr', hash, { heading: 'Exemple' }));
    write(root, readmePath('ko'), translation('ko', hash).replace('../../LICENSE', 'LICENSE'));
    const errors = checkI18n({ root }).errors.join('\n');
    assert.match(errors, /README\.ja\.md: missing/);
    assert.match(errors, /README\.fr\.md: ### headings 0, expected 1/);
    assert.match(errors, /README\.ko\.md: broken relative link -> docs\/i18n\/LICENSE/);
  });

  test('missing marker is an error, stale marker only a warning', () => {
    const { root, hash } = fixture();
    write(root, readmePath('es'), translation('es', hash).replace(/^<!--.*-->\n/, ''));
    write(root, readmePath('zh-TW'), translation('zh-TW', '000000000000'));
    const r = checkI18n({ root });
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0], /README\.es\.md: missing <!-- i18n-source/);
    assert.equal(r.warnings.length, 1);
    assert.match(r.warnings[0], /README\.zh-TW\.md: may be outdated/);
  });

  test('switcher must link every other language', () => {
    const { root, hash } = fixture();
    write(root, readmePath('pt-BR'), translation('pt-BR', hash).replace(' · [Deutsch](README.de.md)', ''));
    const errors = checkI18n({ root }).errors;
    assert.deepEqual(errors, ['docs/i18n/README.pt-BR.md: language switcher has no link to docs/i18n/README.de.md']);
  });

  test('the real repository READMEs pass', () => {
    assert.deepEqual(checkI18n({ root: REPO_ROOT }).errors, []);
  });
});

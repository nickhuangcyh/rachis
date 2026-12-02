import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  parseFrontmatter,
  globToRegExp,
  matchGlob,
  toPosix,
  buildIndex,
  runIndex,
  runDiff,
  runAudit,
  runStatus,
  renderSpecsReadme,
  extractPointers,
  isPathPointer,
  README_MARKER,
  AUDIT_COMMIT_LIMIT,
  countTasks,
  parseArgs,
} from '../src/rachis-tool.mjs';
import { syncDist, DIST_MAP } from '../scripts/sync-dist.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TOOL = path.join(REPO_ROOT, 'src', 'rachis-tool.mjs');

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function tmpDir(prefix = 'rachis-test-') {
  return fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
}

function write(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Rachis Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Rachis Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

function git(root, ...args) {
  return execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args], {
    cwd: root,
    env: GIT_ENV,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function initRepo() {
  const root = tmpDir();
  git(root, 'init', '-q');
  git(root, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  return root;
}

function commitAll(root, msg = 'commit') {
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', msg);
}

function spec(id, scope, extra = '') {
  const scopeYaml = scope.map((s) => `  - "${s}"`).join('\n');
  return `---\nid: ${id}\ntype: domain\nsummary: "${id} summary"\nscope:\n${scopeYaml}\n${extra}---\n\n# ${id}\n`;
}

const DAY = 24 * 60 * 60 * 1000;

function card(id, extra = '') {
  return `---\nid: ${id}\ntitle: "${id}"\nstage: 2-tech\n${extra}updated_at: "2026-11-30"\n---\n`;
}

function runCli(args, cwd = REPO_ROOT) {
  return spawnSync(process.execPath, [TOOL, ...args], { cwd, encoding: 'utf8', env: GIT_ENV });
}

/** A repo with an auth spec, a checkout flow spec and some code, all committed on main. */
function seededRepo() {
  const root = initRepo();
  write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**', 'src/middleware/require-auth.*']));
  write(root, 'specs/flows/checkout.md', spec('checkout', ['src/cart/**', 'src/payment/**']));
  write(root, 'src/auth/login.ts', 'export const login = 1;\n');
  write(root, 'src/auth/sub/token.ts', 'export const token = 1;\n');
  write(root, 'src/cart/cart.ts', 'export const cart = 1;\n');
  write(root, 'src/utils/date.ts', 'export const date = 1;\n');
  write(root, 'README.md', '# app\n');
  runIndex({ root });
  commitAll(root, 'seed');
  return root;
}

// ---------------------------------------------------------------------------
// frontmatter
// ---------------------------------------------------------------------------

describe('parseFrontmatter', () => {
  test('returns null without a frontmatter block', () => {
    assert.equal(parseFrontmatter('# Title\n\ntext'), null);
    assert.equal(parseFrontmatter('---\nid: x\nno closing fence'), null);
  });

  test('parses quoted, unquoted and commented scalars', () => {
    const fm = parseFrontmatter(
      [
        '---',
        'id: auth',
        'type: domain          # domain | flow',
        'summary: "Handles \\"login\\" & sessions # not a comment"',
        "title: 'It''s quoted'",
        'stage: 1-requirements   # comment',
        'url: http://x.y/#anchor',
        '---',
        'body',
      ].join('\n'),
    );
    assert.deepEqual(fm.data, {
      id: 'auth',
      type: 'domain',
      summary: 'Handles "login" & sessions # not a comment',
      title: "It's quoted",
      stage: '1-requirements',
      url: 'http://x.y/#anchor',
    });
    assert.equal(fm.body, 'body');
  });

  test('parses block lists, inline lists and empty lists', () => {
    const fm = parseFrontmatter(
      [
        '---',
        'scope:',
        '  - "src/auth/**"',
        "  - 'src/a b/*.ts'",
        '  - src/plain/**   # trailing comment',
        'inline: ["a, b", \'c\', d]',
        'empty: []',
        'nothing:',
        'related_specs: [] # none yet',
        '---',
      ].join('\n'),
    );
    assert.deepEqual(fm.data.scope, ['src/auth/**', 'src/a b/*.ts', 'src/plain/**']);
    assert.deepEqual(fm.data.inline, ['a, b', 'c', 'd']);
    assert.deepEqual(fm.data.empty, []);
    assert.equal(fm.data.nothing, null);
    assert.deepEqual(fm.data.related_specs, []);
  });

  test('handles CRLF line endings and a BOM', () => {
    const fm = parseFrontmatter('﻿---\r\nid: win\r\nscope:\r\n  - "src/**"\r\n---\r\nbody\r\n');
    assert.equal(fm.data.id, 'win');
    assert.deepEqual(fm.data.scope, ['src/**']);
  });

  test('ignores nested maps without failing', () => {
    const fm = parseFrontmatter('---\nid: x\nmeta:\n  owner: bob\n  team: core\ntype: flow\n---\n');
    assert.equal(fm.data.id, 'x');
    assert.equal(fm.data.type, 'flow');
    assert.equal(fm.data.meta, null);
  });
});

// ---------------------------------------------------------------------------
// glob
// ---------------------------------------------------------------------------

describe('glob matching', () => {
  const cases = [
    ['src/auth/**', 'src/auth/a.ts', true],
    ['src/auth/**', 'src/auth/sub/b.ts', true],
    ['src/auth/**', 'src/auth/sub/deep/c.ts', true],
    ['src/auth/**', 'src/authx/a.ts', false],
    ['src/auth/**', 'lib/src/auth/a.ts', false],
    ['src/auth/', 'src/auth/sub/b.ts', true],
    ['**/*.ts', 'a.ts', true],
    ['**/*.ts', 'src/x/y/a.ts', true],
    ['**/*.ts', 'src/a.tsx', false],
    ['*.ts', 'a.ts', true],
    ['*.ts', 'src/a.ts', false],
    ['src/*.ts', 'src/a.ts', true],
    ['src/*.ts', 'src/sub/a.ts', false],
    ['src/**/test/*.ts', 'src/test/a.ts', true],
    ['src/**/test/*.ts', 'src/x/y/test/a.ts', true],
    ['src/middleware/require-auth.*', 'src/middleware/require-auth.ts', true],
    ['src/middleware/require-auth.*', 'src/middleware/require-authXts', false],
    ['src/v?.ts', 'src/v1.ts', true],
    ['src/v?.ts', 'src/v10.ts', false],
    ['src/v?.ts', 'src/v/.ts', false],
    ['src/(legacy)/+page.ts', 'src/(legacy)/+page.ts', true],
    ['./src/auth/**', 'src/auth/a.ts', true],
    ['/src/auth/**', 'src/auth/a.ts', true],
    ['src\\auth\\**', 'src/auth/a.ts', true],
    ['src/[id]/page.ts', 'src/[id]/page.ts', true],
    ['**', 'anything/at/all.md', true],
  ];
  for (const [pattern, file, expected] of cases) {
    test(`${pattern} ${expected ? 'matches' : 'does not match'} ${file}`, () => {
      assert.equal(matchGlob(file, pattern), expected);
    });
  }

  test('normalizes Windows paths before matching', () => {
    assert.equal(matchGlob('src\\auth\\sub\\b.ts', 'src/auth/**'), true);
    assert.equal(toPosix('.\\src\\\\a.ts'), 'src/a.ts');
  });

  test('produces anchored regular expressions', () => {
    const rx = globToRegExp('src/*.ts');
    assert.equal(rx.test('src/a.ts'), true);
    assert.equal(rx.test('x/src/a.ts'), false);
    assert.equal(rx.test('src/a.tsx'), false);
  });
});

// ---------------------------------------------------------------------------
// index
// ---------------------------------------------------------------------------

describe('index', () => {
  test('reports exists:false when specs/ is missing and writes nothing', () => {
    const root = tmpDir();
    assert.deepEqual(runIndex({ root }), { exists: false, count: 0, specs: [] });
    assert.equal(fs.existsSync(path.join(root, 'specs')), false);
  });

  test('scans recursively, sorts by id, skips files without frontmatter', () => {
    const root = tmpDir();
    write(root, 'specs/flows/checkout.md', spec('checkout', ['src/cart/**']));
    write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**']));
    write(root, 'specs/domains/nested/zeta.md', spec('zeta', ['src/zeta/**']));
    write(root, 'specs/README.md', '# Specs\n');
    write(root, 'specs/notes.txt', 'ignored');
    write(root, 'specs/domains/no-id.md', '---\ntype: domain\n---\n');

    const out = runIndex({ root });
    assert.equal(out.exists, true);
    assert.equal(out.count, 3);
    assert.deepEqual(out.specs.map((s) => s.id), ['auth', 'checkout', 'zeta']);
    assert.deepEqual(out.specs[0], {
      id: 'auth',
      type: 'domain',
      summary: 'auth summary',
      scope: ['src/auth/**'],
      reviewed: null,
      path: 'specs/domains/auth.md',
    });
    // A hand-written specs/README.md is neither a spec nor overwritten.
    assert.ok(out.warnings.some((w) => w.startsWith('specs/README.md: not generated')));
    assert.equal(fs.readFileSync(path.join(root, 'specs/README.md'), 'utf8'), '# Specs\n');
    assert.ok(out.warnings.some((w) => w.includes('no-id.md')));

    const onDisk = JSON.parse(fs.readFileSync(path.join(root, 'specs/index.json'), 'utf8'));
    assert.equal(onDisk.version, 1);
    assert.deepEqual(onDisk.specs.map((s) => s.id), ['auth', 'checkout', 'zeta']);
  });

  test('output is byte-stable across runs and only rewritten on change', () => {
    const root = tmpDir();
    write(root, 'specs/domains/b.md', spec('b', ['src/b/**']));
    write(root, 'specs/domains/a.md', spec('a', ['src/a/**']));
    const first = runIndex({ root });
    const bytes1 = fs.readFileSync(path.join(root, 'specs/index.json'), 'utf8');
    const second = runIndex({ root });
    const bytes2 = fs.readFileSync(path.join(root, 'specs/index.json'), 'utf8');
    assert.equal(first.updated, true);
    assert.equal(second.updated, false);
    assert.equal(bytes1, bytes2);
    assert.ok(bytes1.endsWith('}\n'));
  });

  test('infers type from folder, accepts single-string scope, warns on duplicates and long specs', () => {
    const root = tmpDir();
    write(root, 'specs/flows/pay.md', '---\nid: pay\nscope: "src/pay/**"\n---\n');
    write(root, 'specs/domains/dup1.md', spec('dup', ['a/**']));
    write(root, 'specs/domains/dup2.md', spec('dup', ['b/**']));
    write(root, 'specs/domains/long.md', spec('long', ['l/**']) + 'line\n'.repeat(130));
    const out = buildIndex(root);
    const pay = out.specs.find((s) => s.id === 'pay');
    assert.equal(pay.type, 'flow');
    assert.deepEqual(pay.scope, ['src/pay/**']);
    assert.ok(out.warnings.some((w) => w.startsWith('duplicate spec id "dup"')));
    assert.ok(out.warnings.some((w) => w.includes('long.md') && w.includes('soft limit')));
  });

  test('writes a grouped specs/README.md map that is byte-stable and not itself a spec', () => {
    const root = tmpDir();
    write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**', 'src/middleware/require-auth.*']));
    write(root, 'specs/flows/checkout.md', '---\nid: checkout\ntype: flow\nsummary: "Cart | payment"\nscope: ["src/cart/**"]\n---\n');
    write(root, 'specs/misc/my glossary.md', '---\nid: glossary\ntype: reference\nscope: ["docs/**"]\n---\n');
    const first = runIndex({ root });
    assert.equal(first.count, 3);
    assert.equal(first.readme_path, 'specs/README.md');
    assert.equal(first.readme_updated, true);
    assert.equal(
      fs.readFileSync(path.join(root, 'specs/README.md'), 'utf8'),
      [
        README_MARKER,
        '',
        '# Living Specs',
        '',
        "A map of this project's Living Specs. Each one is the thin, current truth for one capability:",
        'boundaries, invariants, external contracts and key decisions. Implementation detail lives in the code.',
        'To see which specs may be out of date, ask your agent to "audit specs" (or run `node <skill-dir>/scripts/rachis-tool.mjs audit`,',
        'where `<skill-dir>` is any installed Rachis skill folder, e.g. `.agents/skills/rachis-sync`).',
        '',
        '## Domains',
        '',
        '| Spec | Summary | Scope |',
        '| :--- | :--- | :--- |',
        '| [auth](domains/auth.md) | auth summary | `src/auth/**`, `src/middleware/require-auth.*` |',
        '',
        '## Flows',
        '',
        '| Spec | Summary | Scope |',
        '| :--- | :--- | :--- |',
        '| [checkout](flows/checkout.md) | Cart \\| payment | `src/cart/**` |',
        '',
        '## Other',
        '',
        '| Spec | Summary | Scope |',
        '| :--- | :--- | :--- |',
        '| [glossary (reference)](misc/my%20glossary.md) | — | `docs/**` |',
        '',
      ].join('\n'),
    );
    const second = runIndex({ root });
    assert.equal(second.readme_updated, false);
    assert.equal(second.count, 3);
    assert.ok(!second.warnings.some((w) => w.includes('README')));
    assert.match(renderSpecsReadme([]), /_No specs yet\._\n$/);
  });

  test('reads `reviewed` but keeps it out of index.json and specs/README.md', () => {
    const root = tmpDir();
    write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**']));
    runIndex({ root });
    const indexBefore = fs.readFileSync(path.join(root, 'specs/index.json'), 'utf8');
    write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**'], 'reviewed: 2026-12-01\n'));
    const out = runIndex({ root });
    assert.equal(out.specs[0].reviewed, '2026-12-01');
    assert.equal(out.updated, false);
    assert.equal(out.readme_updated, false);
    assert.equal(fs.readFileSync(path.join(root, 'specs/index.json'), 'utf8'), indexBefore);
  });
});

// ---------------------------------------------------------------------------
// diff
// ---------------------------------------------------------------------------

describe('diff', () => {
  test('clean tree reports nothing', () => {
    const root = seededRepo();
    const out = runDiff({ root });
    assert.deepEqual(out.changed_files, []);
    assert.deepEqual(out.drift_candidates, []);
    assert.deepEqual(out.uncovered_files, []);
    assert.equal(out.index_stale, false);
  });

  test('classifies drift, synced and uncovered across working tree, staged and untracked', () => {
    const root = seededRepo();
    // working tree modification (auth code, spec untouched) -> drift
    write(root, 'src/auth/login.ts', 'export const login = 2;\n');
    // staged change to checkout code + checkout spec -> synced
    write(root, 'src/cart/cart.ts', 'export const cart = 2;\n');
    write(root, 'specs/flows/checkout.md', spec('checkout', ['src/cart/**', 'src/payment/**']) + '\nmore\n');
    git(root, 'add', 'src/cart/cart.ts', 'specs/flows/checkout.md');
    // untracked new files
    write(root, 'src/middleware/require-auth.ts', 'x\n');
    write(root, 'src/utils/new-helper.ts', 'x\n');
    // ignored by diff
    write(root, '.ai/wip/some-task.md', '---\nid: some-task\n---\n');

    const out = runDiff({ root });
    assert.deepEqual(out.changed_files, [
      'specs/flows/checkout.md',
      'src/auth/login.ts',
      'src/cart/cart.ts',
      'src/middleware/require-auth.ts',
      'src/utils/new-helper.ts',
    ]);
    assert.deepEqual(out.drift_candidates, [
      {
        id: 'auth',
        spec_path: 'specs/domains/auth.md',
        matched_files: ['src/auth/login.ts', 'src/middleware/require-auth.ts'],
      },
    ]);
    assert.deepEqual(out.synced_specs, [
      { id: 'checkout', spec_path: 'specs/flows/checkout.md', matched_files: ['src/cart/cart.ts'] },
    ]);
    assert.deepEqual(out.uncovered_files, ['src/utils/new-helper.ts']);
    assert.deepEqual(out.changed_specs, ['specs/flows/checkout.md']);
  });

  test('deleted files and both sides of a rename are reported', () => {
    const root = seededRepo();
    fs.mkdirSync(path.join(root, 'src/session'));
    git(root, 'mv', 'src/auth/login.ts', 'src/session/login.ts');
    fs.rmSync(path.join(root, 'src/utils/date.ts'));
    const out = runDiff({ root });
    assert.ok(out.changed_files.includes('src/auth/login.ts'));
    assert.ok(out.changed_files.includes('src/session/login.ts'));
    assert.ok(out.changed_files.includes('src/utils/date.ts'));
    assert.deepEqual(out.drift_candidates.map((d) => d.id), ['auth']);
    assert.deepEqual(out.uncovered_files, ['src/session/login.ts', 'src/utils/date.ts']);
  });

  test('--base includes committed branch work plus working tree', () => {
    const root = seededRepo();
    git(root, 'checkout', '-q', '-b', 'feature');
    write(root, 'src/auth/sub/token.ts', 'export const token = 2;\n');
    commitAll(root, 'feature work');
    write(root, 'src/utils/date.ts', 'export const date = 2;\n');

    const withoutBase = runDiff({ root });
    assert.deepEqual(withoutBase.changed_files, ['src/utils/date.ts']);

    const withBase = runDiff({ root, base: 'main' });
    assert.equal(withBase.base, 'main');
    assert.deepEqual(withBase.changed_files, ['src/auth/sub/token.ts', 'src/utils/date.ts']);
    assert.deepEqual(withBase.drift_candidates.map((d) => d.id), ['auth']);
    assert.deepEqual(withBase.uncovered_files, ['src/utils/date.ts']);
  });

  test('--base with an unknown ref throws', () => {
    const root = seededRepo();
    assert.throws(() => runDiff({ root, base: 'does-not-exist' }), /unknown git ref/);
  });

  test('works in a repository with no commits', () => {
    const root = initRepo();
    write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**']));
    write(root, 'src/auth/a.ts', 'x\n');
    write(root, 'src/staged.ts', 'x\n');
    git(root, 'add', 'src/staged.ts');
    const out = runDiff({ root });
    assert.equal(out.has_commits, false);
    assert.equal(out.index_stale, true); // index.json not generated yet
    assert.deepEqual(out.changed_files, ['specs/domains/auth.md', 'src/auth/a.ts', 'src/staged.ts']);
    assert.deepEqual(out.synced_specs.map((s) => s.id), ['auth']);
    assert.deepEqual(out.uncovered_files, ['src/staged.ts']);
    assert.throws(() => runDiff({ root, base: 'main' }), /no commits/);
  });

  test('works without any specs (lazy adoption cold start)', () => {
    const root = initRepo();
    write(root, 'a.ts', 'x\n');
    commitAll(root);
    write(root, 'a.ts', 'y\n');
    const out = runDiff({ root });
    assert.equal(out.specs_exist, false);
    assert.equal(out.index_stale, false);
    assert.deepEqual(out.uncovered_files, ['a.ts']);
  });

  test('uses a fresh in-memory index and flags a stale index.json', () => {
    const root = seededRepo();
    // Widen auth scope without regenerating index.json.
    write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**', 'src/utils/**']));
    commitAll(root, 'widen scope');
    write(root, 'src/utils/date.ts', 'export const date = 3;\n');
    const out = runDiff({ root });
    assert.equal(out.index_stale, true);
    assert.deepEqual(out.drift_candidates.map((d) => d.id), ['auth']);
    assert.deepEqual(out.uncovered_files, []);
  });

  test('handles non-ASCII and space-containing file names', () => {
    const root = seededRepo();
    write(root, 'src/auth/登入 流程.ts', 'x\n');
    const out = runDiff({ root });
    assert.deepEqual(out.drift_candidates[0].matched_files, ['src/auth/登入 流程.ts']);
  });

  test('--root inside a monorepo package scopes paths to that package', () => {
    const repo = initRepo();
    write(repo, 'packages/api/specs/domains/users.md', spec('users', ['src/users/**']));
    write(repo, 'packages/api/src/users/u.ts', 'x\n');
    write(repo, 'packages/web/src/page.ts', 'x\n');
    commitAll(repo);
    write(repo, 'packages/api/src/users/u.ts', 'y\n');
    write(repo, 'packages/web/src/page.ts', 'y\n');
    const out = runDiff({ root: path.join(repo, 'packages/api') });
    assert.deepEqual(out.changed_files, ['src/users/u.ts']);
    assert.deepEqual(out.drift_candidates.map((d) => d.id), ['users']);
  });

  test('throws outside a git work tree', () => {
    const root = tmpDir();
    assert.throws(() => runDiff({ root }), /not a git work tree/);
  });

  test('ignores the generated specs/README.md and index.json', () => {
    const root = seededRepo();
    write(root, 'specs/domains/billing.md', spec('billing', ['src/billing/**']));
    const idx = runIndex({ root });
    assert.equal(idx.updated, true);
    assert.equal(idx.readme_updated, true);
    const out = runDiff({ root });
    assert.deepEqual(out.changed_files, ['specs/domains/billing.md']);
    assert.deepEqual(out.changed_specs, ['specs/domains/billing.md']);
  });

  test('--task limits the diff to the card scope and reports the rest', () => {
    const root = seededRepo();
    write(root, '.ai/wip/fix-login.md', card('fix-login', 'scope: ["src/auth/**"]\n'));
    write(root, 'src/auth/login.ts', 'changed\n');
    write(root, 'src/cart/cart.ts', 'changed\n');
    write(root, 'src/utils/date.ts', 'changed\n');

    const out = runDiff({ root, task: 'fix-login' });
    assert.equal(out.task, 'fix-login');
    assert.deepEqual(out.drift_candidates.map((d) => d.id), ['auth']);
    assert.deepEqual(out.uncovered_files, []);
    assert.deepEqual(out.out_of_task_files, ['src/cart/cart.ts', 'src/utils/date.ts']);
    assert.equal(out.warnings, undefined);

    const plain = runDiff({ root });
    assert.equal(plain.task, null);
    assert.deepEqual(plain.out_of_task_files, []);
    assert.deepEqual(plain.drift_candidates.map((d) => d.id), ['auth', 'checkout']);
    assert.equal('task_card_changed' in plain, false);
  });

  test('--task reports a requirements-only edit to the card', () => {
    const root = seededRepo();
    write(root, '.ai/wip/fix-login.md', card('fix-login', 'scope: ["src/auth/**"]\n'));
    commitAll(root, 'card');
    assert.equal(runDiff({ root, task: 'fix-login' }).task_card_changed, false);

    write(root, '.ai/wip/fix-login.md', `${card('fix-login', 'scope: ["src/auth/**"]\n')}\n- new acceptance criterion\n`);
    const out = runDiff({ root, task: 'fix-login' });
    assert.equal(out.task_card_changed, true);
    assert.deepEqual([out.changed_files, out.drift_candidates], [[], []]);
  });

  test('--base auto resolves the default branch, or warns when there is none', () => {
    const root = seededRepo();
    git(root, 'checkout', '-q', '-b', 'feature');
    write(root, 'src/auth/login.ts', 'committed on feature\n');
    commitAll(root, 'feature work');
    const out = runDiff({ root, base: 'auto' });
    assert.equal(out.base, 'main');
    assert.deepEqual(out.drift_candidates.map((d) => d.id), ['auth']);

    git(root, 'branch', '-q', '-m', 'main', 'trunk');
    const none = runDiff({ root, base: 'auto' });
    assert.equal(none.base, null);
    assert.deepEqual(none.changed_files, []);
    assert.match(none.warnings[0], /--base auto: no default branch found/);
  });

  test('--task with an empty scope covers everything and warns; unknown task throws', () => {
    const root = seededRepo();
    write(root, '.ai/wip/no-scope.md', card('no-scope'));
    write(root, 'src/cart/cart.ts', 'changed\n');
    const out = runDiff({ root, task: 'no-scope' });
    assert.deepEqual(out.drift_candidates.map((d) => d.id), ['checkout']);
    assert.ok(out.warnings[0].includes('has no scope'));
    assert.throws(() => runDiff({ root, task: 'missing' }), /unknown task: missing/);
  });
});

// ---------------------------------------------------------------------------
// audit
// ---------------------------------------------------------------------------

const AUTH_SCOPE = ['src/auth/**', 'src/middleware/require-auth.*'];

/** seededRepo() plus files for every scope glob, so both specs start out healthy. */
function auditRepo() {
  const root = seededRepo();
  write(root, 'src/middleware/require-auth.ts', 'x\n');
  write(root, 'src/payment/pay.ts', 'x\n');
  commitAll(root, 'fill scopes');
  return root;
}

describe('audit', () => {
  test('a repo whose specs were touched after their code is healthy; empty scopes are dead globs', () => {
    const seeded = seededRepo();
    const broken = runAudit({ root: seeded });
    assert.deepEqual(broken.counts, { ok: 0, stale: 0, broken: 2 });
    assert.deepEqual(
      broken.specs.map((s) => [s.id, s.dead_globs]),
      [
        ['auth', ['src/middleware/require-auth.*']],
        ['checkout', ['src/payment/**']],
      ],
    );

    const root = auditRepo();
    const out = runAudit({ root });
    assert.equal(out.has_commits, true);
    assert.equal(out.specs_exist, true);
    // 'fill scopes' changed scoped code after the seed commit touched the specs.
    assert.deepEqual(out.counts, { ok: 0, stale: 2, broken: 0 });
    const auth = out.specs[0];
    assert.equal(auth.anchor_state, 'committed');
    assert.match(auth.anchor, /^[0-9a-f]{12}$/);
    assert.ok(Date.parse(auth.anchor_date));
    assert.deepEqual(auth.unreviewed_commits.map((c) => [c.subject, c.files]), [
      ['fill scopes', ['src/middleware/require-auth.ts']],
    ]);
  });

  test('flags scope changes committed after the spec was last touched, until the spec is touched again', () => {
    const root = auditRepo();
    write(root, 'specs/domains/auth.md', spec('auth', AUTH_SCOPE, 'reviewed: 2026-11-01\n'));
    write(root, 'specs/flows/checkout.md', spec('checkout', ['src/cart/**', 'src/payment/**'], 'reviewed: 2026-11-01\n'));
    commitAll(root, 'review specs');
    assert.deepEqual(runAudit({ root }).counts, { ok: 2, stale: 0, broken: 0 });

    write(root, 'src/auth/login.ts', 'export const login = 2;\n');
    commitAll(root, 'fix: login edge case');
    write(root, 'src/utils/date.ts', 'export const date = 2;\n'); // uncovered: no spec impact
    commitAll(root, 'chore: date');
    let out = runAudit({ root });
    assert.deepEqual(out.counts, { ok: 1, stale: 1, broken: 0 });
    const auth = out.specs.find((s) => s.id === 'auth');
    assert.equal(auth.health, 'stale');
    assert.equal(auth.reviewed, '2026-11-01');
    assert.equal(auth.unreviewed_count, 1);
    assert.equal(auth.truncated, false);
    assert.deepEqual(auth.unreviewed_commits.map((c) => [c.subject, c.files]), [
      ['fix: login edge case', ['src/auth/login.ts']],
    ]);

    // An uncommitted spec edit is flagged, but the review point stays at the last committed version
    // until the edit is committed, so the unreviewed commits stay visible.
    const committedAnchor = auth.anchor;
    write(root, 'specs/domains/auth.md', spec('auth', AUTH_SCOPE, 'reviewed: 2026-12-01\n'));
    out = runAudit({ root, specs: ['auth'] });
    assert.deepEqual(
      [out.specs[0].anchor_state, out.specs[0].health, out.specs[0].anchor, out.specs[0].reviewed],
      ['uncommitted', 'stale', committedAnchor, '2026-12-01'],
    );
    assert.equal(out.specs[0].unreviewed_count, 1);

    commitAll(root, 'docs(specs): auth reviewed');
    out = runAudit({ root });
    assert.deepEqual(out.counts, { ok: 2, stale: 0, broken: 0 });
  });

  test('a second review on the same day still moves the review point (reviewed carries a time)', () => {
    const root = auditRepo();
    write(root, 'specs/domains/auth.md', spec('auth', AUTH_SCOPE, 'reviewed: 2026-12-02T09:15\n'));
    commitAll(root, 'review auth');
    write(root, 'src/auth/login.ts', 'export const login = 4;\n');
    commitAll(root, 'refactor: login');
    assert.equal(runAudit({ root, specs: ['auth'] }).specs[0].health, 'stale');

    // Same day, later: the bump is a real edit because the time differs.
    write(root, 'specs/domains/auth.md', spec('auth', AUTH_SCOPE, 'reviewed: 2026-12-02T16:40\n'));
    assert.notEqual(git(root, 'status', '--porcelain', '--', 'specs/domains/auth.md').trim(), '');
    commitAll(root, 'docs(specs): auth reviewed again');
    const auth = runAudit({ root, specs: ['auth'] }).specs[0];
    assert.deepEqual([auth.health, auth.reviewed, auth.unreviewed_count], ['ok', '2026-12-02T16:40', 0]);
  });

  test('a never-committed spec has no anchor and nothing unreviewed', () => {
    const root = auditRepo();
    write(root, 'specs/domains/billing.md', spec('billing', ['src/auth/**']));
    const s = runAudit({ root, specs: ['billing'] }).specs[0];
    assert.deepEqual([s.anchor_state, s.anchor, s.unreviewed_count], ['uncommitted', null, 0]);
  });

  test('a review on one branch does not hide unreviewed work merged from another', () => {
    const root = auditRepo();
    write(root, 'specs/domains/auth.md', spec('auth', AUTH_SCOPE, 'reviewed: 2026-11-01\n'));
    commitAll(root, 'review auth');
    git(root, 'checkout', '-q', '-b', 'feature');
    write(root, 'src/auth/login.ts', 'export const login = 3;\n');
    commitAll(root, 'feat: unreviewed login change');
    git(root, 'checkout', '-q', 'main');
    write(root, 'specs/domains/auth.md', spec('auth', AUTH_SCOPE, 'reviewed: 2026-11-02\n'));
    commitAll(root, 'review auth again');
    git(root, 'merge', '-q', '--no-ff', '-m', 'merge feature', 'feature');

    const auth = runAudit({ root, specs: ['auth'] }).specs[0];
    assert.equal(auth.health, 'stale');
    assert.deepEqual(auth.unreviewed_commits.map((c) => c.subject), ['feat: unreviewed login change']);
  });

  test('reports dead file pointers and globs that no longer match any file', () => {
    const root = auditRepo();
    const body = [
      '## 2. Invariants',
      '- Lockout after 5 failures. — `tests/auth/lockout.test.ts`',
      '## 3. External Contracts',
      '- **Code pointers**: `src/auth/login.ts:12`, `src/auth/sub/token.ts#L3-L9`, `src/auth/missing.ts`, `src/auth/`, `src/gone/`',
      '- **Routes and events**: `POST /api/login`, `/api/logout`, `user.locked`, `application/json`',
      '- Not pointers: `src/auth/**`, `src/<id>/x.ts`, `https://example.com/a.md`, `a, b/c.ts`',
      '<!-- `src/in-comment.ts` -->',
      '```text',
      'src/in-fence.ts `src/in-fence.ts`',
      '```',
    ].join('\n');
    write(root, 'specs/domains/auth.md', spec('auth', AUTH_SCOPE) + body + '\n');
    commitAll(root, 'auth pointers');

    let auth = runAudit({ root, specs: ['auth'] }).specs[0];
    assert.equal(auth.health, 'broken');
    assert.deepEqual(auth.dead_globs, []);
    assert.deepEqual(auth.dead_pointers, ['src/auth/missing.ts', 'src/gone/', 'tests/auth/lockout.test.ts']);

    // Moving the module away (not even committed yet) kills the glob and the pointers into it.
    fs.renameSync(path.join(root, 'src/auth'), path.join(root, 'src/identity'));
    auth = runAudit({ root, specs: ['auth'] }).specs[0];
    assert.deepEqual(auth.dead_globs, ['src/auth/**']);
    assert.ok(auth.dead_pointers.includes('src/auth/login.ts'));
    assert.ok(auth.dead_pointers.includes('src/auth/'));
  });

  test('path pointer heuristics favour precision', () => {
    for (const yes of ['src/a.ts', 'app/[id]/page.tsx', 'src/(group)/+page.svelte', '.github/workflows/ci.yml', 'config/.eslintrc', 'src/auth/', '../shared/x.go']) {
      assert.equal(isPathPointer(yes), true, yes);
    }
    for (const no of ['a.ts', 'src/auth', '/api/login', 'GET /x', 'src/*.ts', 'src/<id>.ts', 'http://x/y.md', 'text/csv', '~/x/y.md', 'C:/x/y.ts']) {
      assert.equal(isPathPointer(no), false, no);
    }
    assert.deepEqual(extractPointers('`b/c.md` and `a/b.ts:10-20` and `a/b.ts`'), ['a/b.ts', 'b/c.md']);
  });

  test('caps the listed commits, newest first, and filters by --spec', () => {
    assert.equal(AUDIT_COMMIT_LIMIT, 30);
    const root = auditRepo();
    for (let i = 0; i < 2; i++) {
      write(root, 'src/cart/cart.ts', `export const cart = ${i};\n`);
      commitAll(root, `cart ${i}`);
    }
    const out = runAudit({ root, specs: ['checkout'], limit: 2 });
    assert.deepEqual(out.specs.map((s) => s.id), ['checkout']);
    const c = out.specs[0];
    // 'fill scopes' (src/payment/pay.ts) + 2 cart commits
    assert.equal(c.unreviewed_count, 3);
    assert.deepEqual(c.unreviewed_commits.map((x) => x.subject), ['cart 1', 'cart 0']);
    assert.equal(c.truncated, true);
    assert.throws(() => runAudit({ root, specs: ['nope'] }), /unknown spec id: nope/);
  });

  test('--root inside a monorepo package only sees that package', () => {
    const repo = initRepo();
    write(repo, 'packages/api/specs/domains/users.md', spec('users', ['src/users/**']));
    write(repo, 'packages/api/src/users/u.ts', 'x\n');
    write(repo, 'packages/web/src/page.ts', 'x\n');
    commitAll(repo, 'seed');
    write(repo, 'packages/api/src/users/u.ts', 'y\n');
    write(repo, 'packages/web/src/page.ts', 'y\n');
    commitAll(repo, 'touch both packages');
    const users = runAudit({ root: path.join(repo, 'packages/api') }).specs[0];
    assert.deepEqual(users.unreviewed_commits.map((c) => c.files), [['src/users/u.ts']]);
    assert.deepEqual(users.dead_globs, []);
  });

  test('works before the first commit, without specs, and throws outside git', () => {
    const root = initRepo();
    assert.deepEqual(runAudit({ root }), {
      has_commits: false,
      specs_exist: false,
      counts: { ok: 0, stale: 0, broken: 0 },
      specs: [],
    });
    write(root, 'specs/domains/auth.md', spec('auth', ['src/auth/**']));
    write(root, 'src/auth/a.ts', 'x\n');
    const out = runAudit({ root });
    assert.equal(out.has_commits, false);
    assert.deepEqual([out.specs[0].anchor_state, out.specs[0].health], ['no-commits', 'ok']);
    assert.throws(() => runAudit({ root: tmpDir() }), /not a git work tree/);
  });
});

// ---------------------------------------------------------------------------
// status
// ---------------------------------------------------------------------------

describe('status', () => {
  test('returns an empty list when .ai/wip is missing', () => {
    assert.deepEqual(runStatus({ root: tmpDir() }), { count: 0, current_branch: null, suggested: null, tasks: [] });
  });

  test('lists cards most recent first with task counts from section 4 only', () => {
    const root = tmpDir();
    write(
      root,
      '.ai/wip/fix-oauth-retry.md',
      [
        '---',
        'id: fix-oauth-retry',
        'title: "修正 OAuth 重試"',
        'stage: 5-implement',
        'related_specs: [auth]',
        'updated_at: "2026-11-30"',
        '---',
        '',
        '## 1. Requirements Analysis (Done)',
        '- [x] not counted',
        '## 4. Task Breakdown (In Progress)',
        '- [x] one',
        '- [X] two',
        '  - [ ] nested three',
        '* [ ] four',
        '```md',
        '- [ ] inside a code fence, not counted',
        '```',
        '### Sub heading stays inside section 4',
        '- [x] five',
        '## 5. Implementation Notes (Pending)',
        '- [ ] not counted either',
      ].join('\n'),
    );
    write(
      root,
      '.ai/wip/add-export-csv.md',
      '---\nid: add-export-csv\ntitle: "Export CSV"\nstage: 1-requirements\nrelated_specs:\n  - reports\n  - export\nupdated_at: 2026-11-29\n---\n',
    );
    write(root, '.ai/wip/notes.txt', 'ignored');

    // Outside git, last activity is the file mtime: make fix-oauth-retry the most recent.
    const now = Date.now();
    fs.utimesSync(path.join(root, '.ai/wip/add-export-csv.md'), (now - 2 * DAY) / 1000, (now - 2 * DAY) / 1000);
    fs.utimesSync(path.join(root, '.ai/wip/fix-oauth-retry.md'), (now - DAY) / 1000, (now - DAY) / 1000);

    const out = runStatus({ root, now });
    assert.equal(out.count, 2);
    assert.equal(out.current_branch, null);
    assert.equal(out.suggested, 'fix-oauth-retry');
    assert.deepEqual(out.tasks.map((t) => t.id), ['fix-oauth-retry', 'add-export-csv']);
    const { last_activity: lastActivity, ...rest } = out.tasks[1];
    assert.match(lastActivity, /^\d{4}-\d{2}-\d{2}T/);
    assert.deepEqual(rest, {
      id: 'add-export-csv',
      title: 'Export CSV',
      stage: '1-requirements',
      state: 'active',
      related_specs: ['reports', 'export'],
      branches: [],
      scope: [],
      updated_at: '2026-11-29',
      idle_days: 2,
      stale: false,
      on_current_branch: false,
      path: '.ai/wip/add-export-csv.md',
      tasks_done: 0,
      tasks_total: 0,
    });
    assert.equal(out.tasks[0].title, '修正 OAuth 重試');
    assert.equal(out.tasks[0].tasks_done, 3);
    assert.equal(out.tasks[0].tasks_total, 5);
    assert.equal(out.warnings, undefined);
  });

  test('falls back to the file name as id and warns on bad stage', () => {
    const root = tmpDir();
    write(root, '.ai/wip/quick-note.md', '# just notes\n## 4. Task Breakdown\n- [ ] a\n');
    write(root, '.ai/wip/odd.md', '---\nid: odd\nstage: 9-done\n---\n');
    const out = runStatus({ root });
    const quick = out.tasks.find((t) => t.id === 'quick-note');
    assert.equal(quick.tasks_total, 1);
    assert.ok(out.warnings.some((w) => w.includes('quick-note.md')));
    assert.ok(out.warnings.some((w) => w.includes('unknown stage "9-done"')));
  });

  test('suggests the active card on the current branch over a more recent one', () => {
    const root = initRepo();
    write(root, 'README.md', '# app\n');
    write(root, '.ai/wip/on-main.md', card('on-main', 'branches: [main]\n'));
    write(root, '.ai/wip/paused-main.md', card('paused-main', 'state: paused\nbranches: [main]\n'));
    commitAll(root, 'cards');
    // A newer, uncommitted card on another branch is listed first but not suggested.
    write(root, '.ai/wip/elsewhere.md', card('elsewhere', 'branches: [feat/x]\n'));

    const out = runStatus({ root });
    assert.equal(out.current_branch, 'main');
    assert.equal(out.suggested, 'on-main');
    assert.deepEqual(out.tasks.map((t) => t.id), ['elsewhere', 'on-main', 'paused-main']);
    assert.equal(out.tasks[1].on_current_branch, true);
    assert.equal(out.tasks[2].state, 'paused');
  });

  test('falls back to the most recent active card and never suggests paused ones', () => {
    const root = initRepo();
    write(root, '.ai/wip/a.md', card('a', 'state: paused\n'));
    commitAll(root, 'a');
    assert.equal(runStatus({ root }).suggested, null);
    write(root, '.ai/wip/b.md', card('b'));
    assert.equal(runStatus({ root }).suggested, 'b');
  });

  test('uses the last commit time of a clean card and flags stale cards', () => {
    const root = initRepo();
    write(root, '.ai/wip/old.md', card('old'));
    git(root, 'add', '-A');
    execFileSync('git', ['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'old'], {
      cwd: root,
      env: { ...GIT_ENV, GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z', GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z' },
    });
    const out = runStatus({ root, now: Date.parse('2026-02-01T00:00:00Z') });
    assert.equal(out.tasks[0].last_activity, '2026-01-01T00:00:00.000Z');
    assert.equal(out.tasks[0].idle_days, 31);
    assert.equal(out.tasks[0].stale, true);
    assert.ok(out.warnings.some((w) => w.includes('no activity for 31 days')));
  });

  test('warns on an unknown state', () => {
    const root = tmpDir();
    write(root, '.ai/wip/x.md', card('x', 'state: done\n'));
    assert.ok(runStatus({ root }).warnings.some((w) => w.includes('unknown state "done"')));
  });

  test('--all-refs reports card ids that only exist on other branches', () => {
    const root = initRepo();
    write(root, 'README.md', '# app\n');
    write(root, '.ai/wip/shared.md', card('shared'));
    commitAll(root, 'base');
    git(root, 'checkout', '-q', '-b', 'feat/other');
    write(root, '.ai/wip/add-export-csv.md', card('add-export-csv'));
    commitAll(root, 'other');
    git(root, 'checkout', '-q', 'main');

    const out = runStatus({ root, allRefs: true });
    assert.deepEqual(out.tasks.map((t) => t.id), ['shared']);
    assert.deepEqual(out.ids_elsewhere, [{ id: 'add-export-csv', refs: ['feat/other'] }]);
    assert.equal(runStatus({ root }).ids_elsewhere, undefined);
  });

  test('countTasks matches a localized heading only by "## 4." prefix', () => {
    assert.deepEqual(countTasks('## 4. 任務拆分\n- [x] a\n- [ ] b\n'), { done: 1, total: 2 });
    assert.deepEqual(countTasks('## Task Breakdown\n1. [x] a\n'), { done: 1, total: 1 });
    assert.deepEqual(countTasks('## 3. Design\n- [x] a\n'), { done: 0, total: 0 });
  });

  test('a fresh card from the WIP template counts no tasks', () => {
    const tpl = fs.readFileSync(path.join(REPO_ROOT, 'templates', 'wip-template.md'), 'utf8');
    assert.deepEqual(countTasks(tpl), { done: 0, total: 0 });
  });
});

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

describe('CLI', () => {
  test('prints JSON for each subcommand', () => {
    const root = seededRepo();
    write(root, 'src/auth/login.ts', 'changed\n');
    const idx = runCli(['index', '--root', root]);
    assert.equal(idx.status, 0, idx.stderr);
    assert.equal(JSON.parse(idx.stdout).count, 2);

    const diff = runCli(['diff', `--root=${root}`, '--base', 'main']);
    assert.equal(diff.status, 0, diff.stderr);
    assert.deepEqual(JSON.parse(diff.stdout).drift_candidates.map((d) => d.id), ['auth']);

    const audit = runCli(['audit', '--root', root, '--spec', 'auth']);
    assert.equal(audit.status, 0, audit.stderr);
    assert.deepEqual(JSON.parse(audit.stdout).specs.map((s) => s.id), ['auth']);

    const unknownSpec = runCli(['audit', '--root', root, '--spec', 'nope']);
    assert.equal(unknownSpec.status, 2);
    assert.match(unknownSpec.stderr, /unknown spec id: nope/);

    const status = runCli(['status'], root);
    assert.equal(status.status, 0, status.stderr);
    const st = JSON.parse(status.stdout);
    assert.equal(st.count, 0);
    assert.deepEqual(st.tasks, []);
  });

  test('errors go to stderr with a non-zero exit code', () => {
    const notRepo = tmpDir();
    const r1 = runCli(['diff', '--root', notRepo]);
    assert.notEqual(r1.status, 0);
    assert.equal(r1.stdout, '');
    assert.match(r1.stderr, /^rachis-tool: not a git work tree/);

    const r2 = runCli(['bogus']);
    assert.equal(r2.status, 2);
    assert.match(r2.stderr, /unknown command: bogus/);

    const r3 = runCli(['index', '--root']);
    assert.equal(r3.status, 2);
    assert.match(r3.stderr, /--root requires a value/);

    const r4 = runCli(['index', '--root', path.join(notRepo, 'missing')]);
    assert.equal(r4.status, 2);

    const r5 = runCli([]);
    assert.equal(r5.status, 2);
    assert.match(r5.stderr, /Usage:/);
  });

  test('rejects options a subcommand does not use, and empty option values', () => {
    const root = seededRepo();
    const r1 = runCli(['status', '--root', root, '--base', 'missing-ref']);
    assert.equal(r1.status, 2);
    assert.match(r1.stderr, /status does not accept --base \(allowed: --root, --all-refs\)/);

    const r2 = runCli(['diff', '--root', root, '--base=']);
    assert.equal(r2.status, 2);
    assert.match(r2.stderr, /--base requires a value/);

    const r3 = runCli(['index', '--root', root, '--all-refs']);
    assert.equal(r3.status, 2);
    assert.match(r3.stderr, /index does not accept --all-refs/);

    const r4 = runCli(['audit', '--root', root, '--task', 'x']);
    assert.equal(r4.status, 2);
    assert.match(r4.stderr, /audit does not accept --task/);
  });

  test('a skill name used as a subcommand points to the skill', () => {
    const r = runCli(['finish']);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /unknown command: finish\n"finish" is a skill, not a tool subcommand: ask your agent to "rachis finish"/);
  });

  test('a missing git executable is reported as such, not as "not a git work tree"', () => {
    const root = seededRepo();
    const r = spawnSync(process.execPath, [TOOL, 'diff', '--root', root], {
      encoding: 'utf8',
      env: { ...GIT_ENV, PATH: path.join(tmpDir(), 'no-bin') },
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /git executable not found on PATH/);
  });

  test('--help exits 0', () => {
    const r = runCli(['--help']);
    assert.equal(r.status, 0);
    assert.match(r.stdout, /Usage:/);
  });

  test('parseArgs supports both --flag value and --flag=value', () => {
    assert.deepEqual(parseArgs(['diff', '--base=origin/main', '--root', '/x']), {
      command: 'diff',
      root: '/x',
      base: 'origin/main',
      task: null,
      specs: [],
      allRefs: false,
      help: false,
    });
    assert.deepEqual(parseArgs(['diff', '--task=add-x']).task, 'add-x');
    assert.deepEqual(parseArgs(['audit', '--spec', 'auth, checkout', '--spec=billing']).specs, [
      'auth',
      'checkout',
      'billing',
    ]);
    assert.equal(parseArgs(['status', '--all-refs']).allRefs, true);
  });
});

// ---------------------------------------------------------------------------
// distribution
// ---------------------------------------------------------------------------

describe('sync-dist', () => {
  function fakeRepo() {
    const root = tmpDir('rachis-dist-');
    for (const src of Object.keys(DIST_MAP)) {
      write(root, src, fs.readFileSync(path.join(REPO_ROOT, src)));
    }
    return root;
  }

  test('writes every copy, then --check passes', () => {
    const root = fakeRepo();
    assert.ok(syncDist({ root, check: true }).mismatched.length > 0);
    const r = syncDist({ root });
    const expected = Object.values(DIST_MAP).flat();
    assert.deepEqual(r.written.sort(), [...expected].sort());
    assert.deepEqual(syncDist({ root, check: true }).mismatched, []);
    assert.deepEqual(syncDist({ root }).written, []);
  });

  test('--check detects a hand-edited copy and sync repairs it', () => {
    const root = fakeRepo();
    syncDist({ root });
    const target = DIST_MAP['src/rachis-tool.mjs'][0];
    fs.appendFileSync(path.join(root, target), '// drift\n');
    assert.deepEqual(syncDist({ root, check: true }).mismatched, [target]);
    syncDist({ root });
    assert.deepEqual(syncDist({ root, check: true }).mismatched, []);
  });

  test('every distributed copy in this repo is byte-identical to its source', () => {
    for (const [src, targets] of Object.entries(DIST_MAP)) {
      const srcBuf = fs.readFileSync(path.join(REPO_ROOT, src));
      for (const target of targets) {
        const abs = path.join(REPO_ROOT, target);
        assert.ok(fs.existsSync(abs), `${target} missing — run \`npm run sync\``);
        assert.ok(fs.readFileSync(abs).equals(srcBuf), `${target} differs from ${src} — run \`npm run sync\``);
      }
    }
  });

  test('every skill has a SKILL.md with name matching its folder and a description', () => {
    const skillsDir = path.join(REPO_ROOT, 'skills');
    const names = fs.readdirSync(skillsDir).filter((n) => fs.statSync(path.join(skillsDir, n)).isDirectory());
    assert.deepEqual(names.sort(), [
      'rachis-explain',
      'rachis-finish',
      'rachis-grill',
      'rachis-next',
      'rachis-start',
      'rachis-sync',
    ]);
    for (const name of names) {
      const fm = parseFrontmatter(fs.readFileSync(path.join(skillsDir, name, 'SKILL.md'), 'utf8'));
      assert.ok(fm, `${name}/SKILL.md has no frontmatter`);
      assert.equal(fm.data.name, name);
      assert.ok(String(fm.data.description || '').length > 40, `${name} needs a meaningful description`);
      assert.ok(String(fm.data.description).length <= 1024, `${name} description too long`);
      // Unquoted YAML scalars break strict parsers on ': ' or ' #'.
      assert.ok(!/: | #/.test(fm.data.description), `${name} description must not contain ': ' or ' #'`);
    }
  });

  test('the tool has zero external dependencies', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    assert.equal(pkg.dependencies, undefined);
    assert.equal(pkg.devDependencies, undefined);
    const src = fs.readFileSync(TOOL, 'utf8');
    const imports = [...src.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]);
    assert.ok(imports.length > 0);
    for (const spec of imports) assert.ok(spec.startsWith('node:'), `non-builtin import: ${spec}`);
  });
});

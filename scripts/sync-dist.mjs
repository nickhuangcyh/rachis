#!/usr/bin/env node
// Copy the single sources of truth (src/rachis-tool.mjs, templates/*.md) into every skill that
// needs them, so each skill folder is self-contained when installed on its own via `npx skills`.
//
//   node scripts/sync-dist.mjs           # write copies
//   node scripts/sync-dist.mjs --check   # verify copies are byte-identical; exit 1 on mismatch

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const DIST_MAP = {
  'src/rachis-tool.mjs': [
    'skills/rachis-start/scripts/rachis-tool.mjs',
    'skills/rachis-next/scripts/rachis-tool.mjs',
    'skills/rachis-sync/scripts/rachis-tool.mjs',
    'skills/rachis-finish/scripts/rachis-tool.mjs',
    'skills/rachis-explain/scripts/rachis-tool.mjs',
  ],
  'templates/wip-template.md': ['skills/rachis-start/references/wip-template.md'],
  'templates/living-spec-template.md': [
    'skills/rachis-start/references/living-spec-template.md',
    'skills/rachis-sync/references/living-spec-template.md',
    'skills/rachis-finish/references/living-spec-template.md',
  ],
};

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readOrNull(p) {
  try {
    return fs.readFileSync(p);
  } catch {
    return null;
  }
}

/**
 * @param {{ root?: string, check?: boolean }} opts
 * @returns {{ written: string[], unchanged: string[], mismatched: string[] }}
 */
export function syncDist({ root = REPO_ROOT, check = false } = {}) {
  const written = [];
  const unchanged = [];
  const mismatched = [];
  for (const [src, targets] of Object.entries(DIST_MAP)) {
    const srcBuf = readOrNull(path.join(root, src));
    if (srcBuf === null) throw new Error(`source missing: ${src}`);
    for (const target of targets) {
      const abs = path.join(root, target);
      const cur = readOrNull(abs);
      if (cur !== null && cur.equals(srcBuf)) {
        unchanged.push(target);
        continue;
      }
      if (check) {
        mismatched.push(target);
        continue;
      }
      fs.mkdirSync(path.dirname(abs), { recursive: true });
      fs.writeFileSync(abs, srcBuf);
      written.push(target);
    }
  }
  return { written, unchanged, mismatched };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href;

if (isMain) {
  const check = process.argv.includes('--check');
  try {
    const r = syncDist({ check });
    if (check) {
      if (r.mismatched.length) {
        console.error(`Out of sync (run \`npm run sync\`):\n  ${r.mismatched.join('\n  ')}`);
        process.exitCode = 1;
      } else {
        console.log(`All ${r.unchanged.length} distributed copies are in sync.`);
      }
    } else {
      for (const f of r.written) console.log(`synced  ${f}`);
      console.log(`${r.written.length} written, ${r.unchanged.length} already up to date.`);
    }
  } catch (err) {
    console.error(`sync-dist: ${err.message}`);
    process.exitCode = 1;
  }
}

// Baseline gate.
//
// `node --test --test-reporter=tap test/` failures must equal EXACTLY the set
// pinned in test/known-failures.txt. The comparison is by NAME, never by count:
// two failures against two pinned lines pass only when they are the same two
// names, so a new failure can never hide behind an old one.
//
// Exits:
//   equal sets          -> "baseline: N known failure(s), 0 new"    exit 0
//   pinned now passes   -> names the stale pin line                exit 1
//   new failure appears -> names each new failure                  exit 1
//   run itself broken   -> names what went wrong                   exit 1
//
// Zero dependencies, Node >= 18. Paths are resolved from this file, so the
// script works from any cwd and under forward- or back-slash paths.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const TEST_DIR = path.join(REPO_ROOT, 'test');
const BASELINE_FILE = path.join(TEST_DIR, 'known-failures.txt');
const JOIN_SEP = ' > ';

function readPinnedNames() {
  if (!fs.existsSync(BASELINE_FILE)) return [];
  return fs.readFileSync(BASELINE_FILE, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
}

// Node's TAP reporter indents a nested subtest under its `# Subtest:` marker,
// and reports a parent as `not ok ... # subtestsFailed` after its children have
// already been named. So: keep a marker stack, and report a failing result only
// when no deeper marker was pushed inside it - the leaf, named exactly once.
function parseTAP(text) {
  const stack = []; // {indent, name, children}
  const failures = [];
  const bail = [];

  for (const line of text.split(/\r?\n/)) {
    const indent = line.length - line.replace(/^ +/, '').length;

    if (/^Bail out!/.test(line.trimStart())) {
      bail.push(line.trim());
      continue;
    }

    const marker = /^(\s*)# Subtest: (.*)$/.exec(line);
    if (marker) {
      while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
      if (stack.length) stack[stack.length - 1].children = true;
      stack.push({ indent, name: marker[2].trim(), children: false });
      continue;
    }

    const result = /^(\s*)not ok\s+(\d+\s+)?(.*)$/.exec(line);
    if (!result) continue;
    // # SKIP and # TODO are directives, not failures.
    if (/^(\s*)not ok\b.*#\s*(SKIP|TODO)\b/.test(line)) continue;

    while (stack.length && stack[stack.length - 1].indent > indent) stack.pop();
    if (stack.length && stack[stack.length - 1].indent === indent) {
      const entry = stack.pop();
      if (entry.children) continue; // parent of an already-named leaf failure
      failures.push([...stack.map((s) => s.name), entry.name]);
    } else {
      // No marker for it: take the name off the line as-is.
      const name = result[3].replace(/\s*#.*$/, '').trim();
      failures.push([...stack.map((s) => s.name), name]);
    }
  }

  return {
    failures: [...new Set(failures)].map((parts) => parts.join(JOIN_SEP)),
    bail,
  };
}

const pinned = readPinnedNames();
const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', TEST_DIR], {
  cwd: REPO_ROOT,
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});

if (run.stdout) process.stdout.write(run.stdout);
if (run.stderr) process.stderr.write(run.stderr);

const report = (text) => console.log(text);

if (run.error) {
  report(`baseline: could not run the suite (${run.error.message})`);
  process.exit(1);
}

const { failures, bail } = parseTAP(run.stdout || '');
if (!/TAP version/.test(run.stdout || '')) {
  report('baseline: no TAP output from the runner - treat as a broken run, not a green one');
  process.exit(1);
}

const pinnedSet = new Set(pinned);
const failureSet = new Set(failures);
const stale = pinned.filter((name) => !failureSet.has(name)); // pinned, now passing
const fresh = failures.filter((name) => !pinnedSet.has(name)); // failing, unpinned
const unexpected = fresh.length + bail.length;

if (unexpected === 0 && stale.length === 0) {
  report(`baseline: ${pinned.length} known failure(s), 0 new`);
  process.exit(0);
}

for (const name of stale) {
  report(`known failure fixed — remove ${name} from known-failures.txt`);
}
for (const name of fresh) {
  report(`new failure: ${name}`);
}
for (const line of bail) {
  report(`new failure: ${line}`);
}
report(`baseline: ${pinned.length} known failure(s), ${unexpected} new`);
process.exit(1);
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
//   TAP run incomplete  -> names the missing closing block         exit 1
//
// `--from-tap <file>` replays a saved TAP stream instead of running the
// suite - a verification seam for the truncation guard (a stream cut
// mid-suite must exit 1). CI never uses it: CI always spawns the suite.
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

// The test files, named explicitly rather than as a directory.
//
// `node --test <dir>` stopped meaning "run everything under it": the newer
// runners resolve a bare directory as the program entry point instead and exit
// "Cannot find module '.../test'" - Node 22 (22.23.5 on the runner) and Node 24
// both do, while 18 and 20 accept it, which is how the first ci run failed six
// matrix jobs and zero-dep. File arguments are the one form every version from
// 18 up takes, so the gate names them; the walk is what the directory argument
// used to mean (recursive, js/cjs/mjs), so the same suite runs everywhere.
function testFiles(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...testFiles(full));
    } else if (/\.[cm]?js$/.test(entry.name)) {
      found.push(full);
    }
  }
  return found.sort();
}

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
// Node's TAP reporter closes its stream with a root-level plan line
// (`1..N`) and a summary block (`# tests N`, `# pass N`, `# fail N`); both
// sit at indent 0, so a line-start anchor can key on them. A stream cut off
// early - an OOM kill or an external kill, neither of which writes
// `Bail out!` - still parses as a prefix that can hold every pinned failure
// and read green. The gate therefore treats a missing closing signal as a
// broken run and refuses to judge the surviving prefix.
function hasClosingBlock(text) {
  return /^1\.\.\d+/m.test(text) || /^# tests\s+\d+/m.test(text);
}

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
    complete: hasClosingBlock(text),
  };
}

// Verification seam only (the truncation proof replays a saved stream):
// `node scripts/check-baseline.mjs --from-tap <file>`.
const fromTapArg = process.argv.indexOf('--from-tap');
const fromTapPath = fromTapArg === -1 ? null : process.argv[fromTapArg + 1];
if (fromTapArg !== -1 && !fromTapPath) {
  console.error('baseline: --from-tap needs a file path');
  process.exit(1);
}

const pinned = readPinnedNames();

let run;
if (fromTapPath) {
  try {
    run = { stdout: fs.readFileSync(fromTapPath, 'utf8'), stderr: '', error: null };
  } catch (err) {
    console.error(`baseline: could not read TAP stream file (${err.message})`);
    process.exit(1);
  }
} else {
  const files = testFiles(TEST_DIR);
  if (files.length === 0) {
    console.error(`baseline: no test files under ${TEST_DIR} - the suite cannot be empty, so treat this as a broken run`);
    process.exit(1);
  }
  run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...files], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

if (!fromTapPath && run.stdout) process.stdout.write(run.stdout);
if (!fromTapPath && run.stderr) process.stderr.write(run.stderr);

const report = (text) => console.log(text);

if (run.error) {
  report(`baseline: could not run the suite (${run.error.message})`);
  process.exit(1);
}

const { failures, bail, complete } = parseTAP(run.stdout || '');
if (!/TAP version/.test(run.stdout || '')) {
  report('baseline: no TAP output from the runner - treat as a broken run, not a green one');
  process.exit(1);
}
if (!complete) {
  report('baseline: incomplete run - the TAP stream has no closing 1..N plan or "# tests N" summary, so the suite was cut short; not reading a partial run');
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
'use strict';

// Task 7: the native-fixture audit, pinned per file and durable.
//
// test/fork.test.js compares the forked engine with the vendored one directory
// by directory, re-scoped to the 45 fork-original rule ids. That is the oracle
// for the whole rule set, but it does not answer the one question Task 6 moved
// the risk onto: the eight impeccable ports are gated to the web platform, and a
// gate is only as honest as the project kind the engine infers for the file in
// front of it. This file pins the native side of that question three ways:
//
//  1. Classification, derived and asserted. Which fixtures under
//     vendor/unslop/test/fixtures are native content and which are web-only,
//     decided by file extension and, for JavaScript, by the stack the nearest
//     package.json declares (the same signals detect.js reads, so this is the
//     engine's own answer, not a guess). The derived list is compared against a
//     pinned list: a new or renamed fixture fails the test instead of being
//     re-sorted silently.
//
//  2. Per-file parity with the vendored engine. For every native fixture FILE -
//     not directory, because a per-file oracle catches a port that only fires on
//     one file of a mixed directory - both CLIs are spawned on that file and the
//     fork's fork-original finding records (rule id, file, line, message,
//     severity, in scan order) must equal the vendored engine's records on the
//     same file. And no ported rule id from
//     skills/tastecheck/scripts/engine/rules-impeccable.mjs may appear in the
//     fork's findings for a native fixture: a web-only rule reaching phone code
//     through the project-kind inference is a REVIEW-FOCUS-#1 violation, so it
//     fails by that name.
//
//  3. The Task 3 baseline, pinned as literals. The per-directory counts Task 3
//     recorded with the vendored CLI (files scanned / findings / exit code) are
//     written out below, so the native rows survive even if vendor/ is later
//     removed, and their arithmetic is cross-checked against a live fork scan.
//
// Node 18, zero dependencies, no engine edits, vendor/ and the fixtures are only
// ever read: the CLI's read path is all this test uses (no --sarif, no writes).

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const REPO_ROOT = path.join(__dirname, '..');
const VENDOR_SCRIPT = path.join(REPO_ROOT, 'vendor', 'unslop', 'skills', 'unslop-anything', 'scripts', 'detect.js');
const FORK_SCRIPT = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine', 'detect.js');
const PORTS_MODULE = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine', 'rules-impeccable.mjs');
const FIXTURES_DIR = path.join(REPO_ROOT, 'vendor', 'unslop', 'test', 'fixtures');

const { stackForFile } = require(FORK_SCRIPT);
// The 45 fork-original rule ids: the vendored engine knows exactly these, so
// they are the id space the oracle comparison is allowed to span.
const FORK_RULE_IDS = new Set(require(FORK_SCRIPT).rules.map((rule) => rule.id));
const portsPromise = import(pathToFileURL(PORTS_MODULE).href);

// ---------- the native/web classification ----------

// A project's kind, read exactly as detect.js reads it (projectKind,
// detect.js:7420): the nearest package.json at or above the file, walking up
// until one names a platform, "unknown" when none does. Matching the engine's
// own regexes is the point - the classification below then answers the same
// question the platform gate answers at scan time.
const MOBILE_DEP = /^(?:react-native(?:-|$)|expo(?:-|$)|@capacitor\/|@ionic\/|nativescript|@nativescript\/)/;
const UNIVERSAL_DEP = /^(?:react-native-web|@expo\/metro-runtime)$/;
const WEB_DEP = /^(?:react-dom|next|vue|nuxt|svelte|@sveltejs\/kit|astro|@angular\/core|solid-js|@remix-run\/.+|vite|preact|gatsby)$/;
const NATIVE_KINDS = new Set(['mobile', 'universal']);

function declaredKind(dir) {
  let pkg = null;
  try {
    pkg = fs.readFileSync(path.join(dir, 'package.json'), 'utf8');
  } catch {
    // No package.json here.
  }
  if (pkg !== null) {
    const json = (() => {
      try {
        return JSON.parse(pkg);
      } catch {
        return {};
      }
    })();
    const deps = Object.keys({ ...json.dependencies, ...json.devDependencies, ...json.peerDependencies });
    const has = (re) => deps.some((dep) => re.test(dep));
    const mobile = has(MOBILE_DEP);
    const universal = has(UNIVERSAL_DEP);
    const web = has(WEB_DEP);
    if (mobile || universal || web) return mobile ? (universal ? 'universal' : 'mobile') : 'web';
    // A package.json that names no platform says nothing: keep looking upward.
  }
  const parent = path.dirname(dir);
  return parent === dir ? 'unknown' : declaredKind(parent);
}

// One of "native", "web" or "config" (a file the engine does not scan at all).
function classifyFile(file) {
  const stack = stackForFile(file);
  if (!stack) return 'config'; // package.json, config.json, assets: not source
  if (stack === 'swift' || stack === 'kotlin' || stack === 'dart' || stack === 'xml') return 'native';
  if (stack === 'web' || stack === 'css') return 'web'; // .html, .astro, .vue, .css, ...
  // JavaScript (.ts/.tsx/.js/.jsx/...): the extension decides nothing. The
  // fixture's nearest package.json declares the stack it ships to, so that
  // decides here too. A .tsx under a package.json that names no platform is
  // classified web: it is no evidence of a native stack, and "unknown" is the
  // kind under which the ports' web platform gate would not hold either.
  return NATIVE_KINDS.has(declaredKind(path.dirname(file))) ? 'native' : 'web';
}

function relFromRepo(file) {
  return path.relative(REPO_ROOT, file).split(path.sep).join('/');
}

// Every file under a directory, recursively, skipping what the engine's walk
// skips (dot-directories, node_modules) so the count below matches filesScanned.
function filesUnder(dir) {
  const out = [];
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      out.push(...filesUnder(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out.sort();
}

// The 14 native fixture files, derived. Asserted against the pinned list below.
const NATIVE_FILES = filesUnder(FIXTURES_DIR).filter((file) => classifyFile(file) === 'native');

// The native set, pinned. SwiftUI (.swift), Jetpack Compose (.kt), Flutter
// (.dart) and Android layout/manifest XML are native by extension; the React
// Native .tsx files are native because the fixture tree's own package.json
// declares react-native (vendor/unslop/test/fixtures/package.json), which is
// the kind "mobile". clean/web-*.tsx and slop/web/.tsx are excluded: their own
// package.json declares next/react/react-dom, a web project, where T6's ports
// legitimately fire.
const NATIVE_FILES_PINNED = [
  'vendor/unslop/test/fixtures/clean/Dashboard.swift',
  'vendor/unslop/test/fixtures/clean/HomeScreen.tsx',
  'vendor/unslop/test/fixtures/clean/MainScreen.kt',
  'vendor/unslop/test/fixtures/clean/ViewController.swift',
  'vendor/unslop/test/fixtures/clean/home.dart',
  'vendor/unslop/test/fixtures/slop/Breadcrumbs.tsx',
  'vendor/unslop/test/fixtures/slop/Dashboard.swift',
  'vendor/unslop/test/fixtures/slop/HomeScreen.tsx',
  'vendor/unslop/test/fixtures/slop/MainScreen.kt',
  'vendor/unslop/test/fixtures/slop/ViewController.swift',
  'vendor/unslop/test/fixtures/slop/android/AndroidManifest.xml',
  'vendor/unslop/test/fixtures/slop/android/activity_main.xml',
  'vendor/unslop/test/fixtures/slop/android/strings.xml',
  'vendor/unslop/test/fixtures/slop/home.dart',
];

// ---------- the pinned Task 3 baseline ----------

// Source: Task 3, "Fork the engine and smoke it"
// (.superpowers/sdd/2026-12-10-one-skill/task-3-report.md, section 3, the
// baseline table as printed by test/fork.test.js at that commit). Every row is
// the vendored CLI on that fixture directory: files scanned / findings /
// exit code (0 clean, 2 findings at or above the default --fail-on minor,
// 1 nothing scannable) / distinct fork-original rule ids. Written out as
// literals so the numbers survive the removal of vendor/.
const TASK3_BASELINE = [
  { path: 'vendor/unslop/test/fixtures', files: 29, findings: 113, exit: 2, rules: 45 },
  { path: 'vendor/unslop/test/fixtures/.unslop-anything', files: 0, findings: 0, exit: 1, rules: 0 },
  { path: 'vendor/unslop/test/fixtures/clean', files: 5, findings: 0, exit: 0, rules: 0 },
  { path: 'vendor/unslop/test/fixtures/clean-web', files: 6, findings: 0, exit: 0, rules: 0 },
  { path: 'vendor/unslop/test/fixtures/slop', files: 18, findings: 113, exit: 2, rules: 45 },
  { path: 'vendor/unslop/test/fixtures/slop/android', files: 3, findings: 3, exit: 2, rules: 3 },
  { path: 'vendor/unslop/test/fixtures/slop/web', files: 9, findings: 50, exit: 2, rules: 27 },
];

// The native rows of that table, per fixture file: fork-original findings and
// exit code. 14 files, 63 findings, every finding from a fork-original rule id.
// The 63 split as 60 in slop/ plus 3 in slop/android/: 60 + 3 + the web row's
// 50 = the slop row's 113 findings, and 6 + 3 + 9 = its 18 files.
const NATIVE_BASELINE = {
  'vendor/unslop/test/fixtures/clean/Dashboard.swift': { findings: 0, exit: 0 },
  'vendor/unslop/test/fixtures/clean/HomeScreen.tsx': { findings: 0, exit: 0 },
  'vendor/unslop/test/fixtures/clean/MainScreen.kt': { findings: 0, exit: 0 },
  'vendor/unslop/test/fixtures/clean/ViewController.swift': { findings: 0, exit: 0 },
  'vendor/unslop/test/fixtures/clean/home.dart': { findings: 0, exit: 0 },
  'vendor/unslop/test/fixtures/slop/Breadcrumbs.tsx': { findings: 1, exit: 2 },
  'vendor/unslop/test/fixtures/slop/Dashboard.swift': { findings: 15, exit: 2 },
  'vendor/unslop/test/fixtures/slop/HomeScreen.tsx': { findings: 21, exit: 2 },
  'vendor/unslop/test/fixtures/slop/MainScreen.kt': { findings: 10, exit: 2 },
  'vendor/unslop/test/fixtures/slop/ViewController.swift': { findings: 3, exit: 2 },
  'vendor/unslop/test/fixtures/slop/home.dart': { findings: 10, exit: 2 },
  'vendor/unslop/test/fixtures/slop/android/AndroidManifest.xml': { findings: 1, exit: 2 },
  'vendor/unslop/test/fixtures/slop/android/activity_main.xml': { findings: 1, exit: 2 },
  'vendor/unslop/test/fixtures/slop/android/strings.xml': { findings: 1, exit: 2 },
};

// The native subset per directory, as the Task 3 table records it per path.
// slop/ holds 6 native files (60 findings) beside its android/ (3 files, 3
// findings) and web/ (9 files, 50 findings) subdirectories: 6 + 3 + 9 = 18
// files and 60 + 3 + 50 = 113 findings, which is the whole slop row.
const NATIVE_DIR_BASELINE = {
  'vendor/unslop/test/fixtures/clean': { files: 5, findings: 0, exit: 0 },
  'vendor/unslop/test/fixtures/slop': { files: 6, findings: 60, exit: 2 },
  'vendor/unslop/test/fixtures/slop/android': { files: 3, findings: 3, exit: 2 },
};

// The native total, pinned: 63 fork-original findings across the 14 native
// fixture files (60 in slop/, 3 in slop/android/, none in clean/). One literal,
// used by the pinned-arithmetic test and by the live union test alike.
const NATIVE_FINDINGS_PINNED = 63;

// ---------- the CLI, both of them ----------

// `node <script> <target> --json` prints the scan result as JSON and exits 0
// (clean), 2 (findings at or above the default --fail-on minor) or 1 (error).
// A single file is a valid target: walk() accepts a file when stackForFile
// knows its extension, so no fixture directory needs a package.json in it for
// the per-file runs below - the kind and the config are both resolved upward
// from the file, exactly as in a directory scan.
function runEngine(script, target) {
  const run = spawnSync(process.execPath, [script, target, '--json'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.equal(run.error, undefined, `could not spawn node ${relFromRepo(script)}: ${run.error}`);
  let result;
  try {
    result = JSON.parse(run.stdout);
  } catch (err) {
    throw new Error(
      `${relFromRepo(script)} on ${relFromRepo(target)} printed no JSON (exit ${run.status}): ${err.message}\n` +
      `stdout: ${run.stdout}\nstderr: ${run.stderr}`,
    );
  }
  return { status: run.status, result, stderr: run.stderr };
}

// The compared record: the whole finding minus the fields either engine is
// allowed to add (family, fix, snippet). Rule id, file, line, message and
// severity must match the reference oracle exactly, in scan order.
function findingRecords(findings) {
  return findings.map((finding) => ({
    rule: finding.rule,
    file: finding.file,
    line: finding.line,
    message: finding.message,
    severity: finding.severity,
  }));
}

function forkOriginalRecords(findings) {
  return findingRecords(findings.filter((finding) => FORK_RULE_IDS.has(finding.rule)));
}

// The exit code a scoped record set implies: every severity the engine emits is
// at or above the default --fail-on minor, so any record fails the scan.
const scopedExit = (records) => (records.length ? 2 : 0);

function countsText(findings) {
  const counts = {};
  for (const finding of findings) counts[finding.rule] = (counts[finding.rule] || 0) + 1;
  const entries = Object.keys(counts).sort();
  return entries.length ? entries.map((rule) => `${rule}=${counts[rule]}`).join(' ') : '(none)';
}

// ---------- the tests ----------

test('the native fixtures are exactly the pinned list, and every source file is classified', () => {
  const classified = filesUnder(FIXTURES_DIR).map((file) => ({ file: relFromRepo(file), kind: classifyFile(file) }));
  const derived = classified.filter((entry) => entry.kind === 'native').map((entry) => entry.file);
  assert.deepEqual(derived, NATIVE_FILES_PINNED, 'the derived native fixture set differs from the pinned list');

  // Every file the engine scans is classified native or web, and the two sets
  // together are the Task 3 filesScanned count for the fixtures root (29).
  const native = classified.filter((entry) => entry.kind === 'native').length;
  const web = classified.filter((entry) => entry.kind === 'web').length;
  const config = classified.filter((entry) => entry.kind === 'config').length;
  const scanned = TASK3_BASELINE.find((row) => row.path === 'vendor/unslop/test/fixtures').files;
  assert.equal(native + web, scanned, `native ${native} + web ${web} != the ${scanned} files the engine scans under the fixtures root`);
  assert.ok(config > 0, 'expected the config files (package.json, config.json) to be classified as non-source');

  console.log('NATIVE FIXTURES — classified by extension, and for JavaScript by the nearest package.json');
  for (const entry of classified) {
    console.log(`  ${entry.kind.padEnd(6)} ${entry.file}`);
  }
  console.log(`  ${native} native, ${web} web-only, ${config} config (not scanned)`);
});

test('every native fixture file matches the vendored engine record for record', async () => {
  // REVIEW-FOCUS-#1 guard, per file: a ported rule id from
  // rules-impeccable.mjs reaching phone code through the project-kind
  // inference is a violation, not a finding to be explained away.
  const { impeccablePorts } = await portsPromise;
  const portedIds = new Set(impeccablePorts.map((port) => port.id));
  // The two ids the fork already implements (gradient-text, nested-cards) are
  // fork rules that legitimately fire on native fixtures; they are recorded as
  // covered-by in the ports module and must never be read as ports here.
  const coveredBy = impeccablePorts.filter((port) => typeof port.implemented === 'string').map((port) => port.id);
  for (const id of coveredBy) {
    assert.ok(FORK_RULE_IDS.has(id), `${id}: a covered-by id must also be a fork rule id`);
    portedIds.delete(id);
  }
  assert.equal(portedIds.size, 60, `expected 60 ported ids that may never fire on a native fixture, found ${portedIds.size}`);
  assert.equal(
    impeccablePorts.filter((port) => port.implemented === true).every((port) => portedIds.has(port.id)),
    true,
    'an implemented port is missing from the must-never-fire set',
  );

  for (const file of NATIVE_FILES) {
    const rel = relFromRepo(file);
    const fork = runEngine(FORK_SCRIPT, file);
    const vendored = runEngine(VENDOR_SCRIPT, file);

    assert.equal(fork.result.filesScanned, 1, `${rel}: the fork scanned ${fork.result.filesScanned} files, expected 1`);
    assert.deepEqual(fork.result.unreadable, [], `${rel}: unreadable files in the fork scan`);
    assert.deepEqual(fork.result.skipped, [], `${rel}: skipped files in the fork scan`);
    assert.deepEqual(vendored.result.unreadable, [], `${rel}: unreadable files in the vendored scan`);
    assert.deepEqual(vendored.result.skipped, [], `${rel}: skipped files in the vendored scan`);
    assert.equal(vendored.result.filesScanned, 1, `${rel}: the vendored engine scanned ${vendored.result.filesScanned} files, expected 1`);

    // 1. No ported rule fires on a native fixture - the REVIEW-FOCUS-#1 bar.
    const ported = fork.result.findings.filter((finding) => portedIds.has(finding.rule));
    assert.deepEqual(
      ported,
      [],
      `REVIEW-FOCUS-#1: a ported impeccable rule fired on the native fixture ${rel} ` +
      `(${ported.map((finding) => finding.rule).join(', ')}). The ports are web-platform-gated; ` +
      `a native fixture must never reach them.`,
    );

    // 2. The fork-original records equal the vendored engine's records on the
    //    same file, in scan order.
    const forkRecords = forkOriginalRecords(fork.result.findings);
    const vendoredRecords = forkOriginalRecords(vendored.result.findings);
    assert.deepEqual(
      forkRecords,
      vendoredRecords,
      `fork-original records (rule, file, line, message, severity, in scan order) differ on ${rel}:\n` +
      `forked  ${JSON.stringify(forkRecords, null, 1)}\n` +
      `vendored ${JSON.stringify(vendoredRecords, null, 1)}`,
    );
    assert.equal(
      fork.status === 0 ? scopedExit(forkRecords) : fork.status,
      vendored.status,
      `exit code differs on ${rel}: forked ${fork.status}, vendored ${vendored.status}`,
    );
    if (vendored.result.message) assert.equal(fork.result.message, vendored.result.message, `message differs on ${rel}`);

    // 3. The pinned Task 3 number for this file.
    const expected = NATIVE_BASELINE[rel];
    assert.ok(expected, `${rel}: no pinned baseline row for this native fixture`);
    assert.equal(forkRecords.length, expected.findings,
      `${rel}: ${forkRecords.length} fork-original findings, the Task 3 baseline pins ${expected.findings}`);
    assert.equal(fork.status, expected.exit, `${rel}: exit ${fork.status}, the Task 3 baseline pins ${expected.exit}`);
    console.log(`${rel}  findings=${forkRecords.length}  exit=${fork.status}  ${countsText(fork.result.findings)}`);
  }
  console.log(`${NATIVE_FILES.length} native fixture files: records identical to the vendored engine on every one, no ported rule id in sight`);
});

test('the pinned native baseline is internally consistent (Task 3 rows, arithmetic)', () => {
  // Literals only: this test reads no fixture and needs no vendor/, so the
  // Task 3 table survives the removal of vendor/ from this repo.
  const byPath = new Map(TASK3_BASELINE.map((row) => [row.path, row]));

  // Every native file has a pinned row, and the rows sum to the per-directory
  // native subset. The grouping is by the file's own directory, so a directory
  // row never absorbs a subdirectory's files (slop/ is 6, slop/android/ is 3).
  const nativeIn = (dir) => NATIVE_FILES_PINNED.filter((file) => path.posix.dirname(file) === dir);
  for (const [dir, expected] of Object.entries(NATIVE_DIR_BASELINE)) {
    const files = nativeIn(dir);
    assert.equal(files.length, expected.files, `${dir}: ${files.length} native files, the baseline pins ${expected.files}`);
    const findings = files.reduce((sum, file) => sum + NATIVE_BASELINE[file].findings, 0);
    assert.equal(findings, expected.findings, `${dir}: ${findings} native findings, the baseline pins ${expected.findings}`);
    const exits = new Set(files.map((file) => NATIVE_BASELINE[file].exit));
    assert.deepEqual([...exits], [expected.exit], `${dir}: native file exit codes ${[...exits]}, the baseline pins ${expected.exit}`);
  }

  // The native subset, plus the web row, is the whole slop row; the clean and
  // clean-web rows are entirely native and entirely web respectively. Task 3
  // recorded: root 29/113/2, clean 5/0/0, clean-web 6/0/0, slop 18/113/2,
  // slop/android 3/3/2, slop/web 9/50/2.
  const root = byPath.get('vendor/unslop/test/fixtures');
  const clean = byPath.get('vendor/unslop/test/fixtures/clean');
  const cleanWeb = byPath.get('vendor/unslop/test/fixtures/clean-web');
  const slop = byPath.get('vendor/unslop/test/fixtures/slop');
  const android = byPath.get('vendor/unslop/test/fixtures/slop/android');
  const web = byPath.get('vendor/unslop/test/fixtures/slop/web');
  for (const row of [root, clean, cleanWeb, slop, android, web]) assert.ok(row, 'a pinned baseline row is missing');

  const nativeSlop = NATIVE_DIR_BASELINE['vendor/unslop/test/fixtures/slop'];
  const nativeAndroid = NATIVE_DIR_BASELINE['vendor/unslop/test/fixtures/slop/android'];
  assert.equal(nativeSlop.files + nativeAndroid.files + web.files, slop.files,
    'native slop + android + web files != the slop row');
  assert.equal(nativeSlop.findings + nativeAndroid.findings + web.findings, slop.findings,
    'native slop + android + web findings != the slop row');
  assert.equal(clean.files + cleanWeb.files + slop.files, root.files,
    'clean + clean-web + slop != the fixtures root row');
  assert.equal(clean.findings + cleanWeb.findings + slop.findings, root.findings,
    'the directory rows do not sum to the fixtures root row');
  assert.equal(NATIVE_FILES_PINNED.length, clean.files + nativeSlop.files + nativeAndroid.files,
    'the pinned native file list is not the clean + slop + android native rows');
  assert.equal(NATIVE_FILES_PINNED.reduce((sum, file) => sum + NATIVE_BASELINE[file].findings, 0), NATIVE_FINDINGS_PINNED,
    `the pinned per-file native findings do not sum to ${NATIVE_FINDINGS_PINNED}`);

  console.log('\nTASK 3 BASELINE — vendored CLI, per fixture directory (files / findings / exit / distinct rules)');
  for (const row of TASK3_BASELINE) {
    console.log(`  ${row.path}  files=${row.files}  findings=${row.findings}  exit=${row.exit}  rules=${row.rules}`);
  }
  console.log('NATIVE SUBSET OF THAT TABLE');
  for (const [dir, row] of Object.entries(NATIVE_DIR_BASELINE)) {
    console.log(`  ${dir} (native files only)  files=${row.files}  findings=${row.findings}  exit=${row.exit}`);
  }
  console.log(`  native findings by file: ${NATIVE_FILES_PINNED.map((file) => `${path.posix.basename(file)}=${NATIVE_BASELINE[file].findings}`).join(' ')}`);
});

test('the union of the native-fixture findings is the native subset of the baseline', () => {
  // The live half of the pin: the fork's own scan of every native file,
  // aggregated by directory, must reproduce the Task 3 native numbers - and the
  // web row must still hold on fork-original records, which is what ties the
  // native subset (63) to the whole slop row (113).
  const union = new Map();
  const grouped = new Map();
  for (const file of NATIVE_FILES) {
    const rel = relFromRepo(file);
    const fork = runEngine(FORK_SCRIPT, file);
    const ported = fork.result.findings.filter((finding) => !FORK_RULE_IDS.has(finding.rule));
    assert.deepEqual(ported, [], `${rel}: ported findings leaked into the union run: ${JSON.stringify(ported)}`);
    const records = forkOriginalRecords(fork.result.findings);
    for (const record of records) {
      const key = JSON.stringify(record);
      assert.ok(!union.has(key), `${rel}: the union counted the same finding twice`);
      union.set(key, record);
    }
    grouped.set(path.dirname(file), [...(grouped.get(path.dirname(file)) || []), { file, records, exit: fork.status }]);
  }
  assert.equal(union.size, NATIVE_FINDINGS_PINNED,
    `the native union holds ${union.size} fork-original findings, the baseline pins ${NATIVE_FINDINGS_PINNED}`);

  for (const [dir, files] of grouped) {
    const rel = relFromRepo(dir);
    const expected = NATIVE_DIR_BASELINE[rel];
    assert.ok(expected, `${rel}: a native directory with no pinned baseline row`);
    assert.equal(files.length, expected.files, `${rel}: ${files.length} native files, expected ${expected.files}`);
    const findings = files.reduce((sum, entry) => sum + entry.records.length, 0);
    assert.equal(findings, expected.findings, `${rel}: ${findings} native findings, expected ${expected.findings}`);
    for (const entry of files) {
      assert.equal(entry.exit, expected.exit,
        `${relFromRepo(entry.file)}: exit ${entry.exit}, expected ${expected.exit}`);
    }
  }

  // The web row, on fork-original records only: the ports legitimately add
  // findings there (T6), so the count that must hold is the scoped one.
  const web = runEngine(FORK_SCRIPT, path.join(FIXTURES_DIR, 'slop', 'web'));
  assert.equal(web.result.filesScanned, 9, `slop/web scanned ${web.result.filesScanned} files, expected 9`);
  assert.equal(forkOriginalRecords(web.result.findings).length, 50,
    `slop/web holds ${forkOriginalRecords(web.result.findings).length} fork-original findings, the baseline pins 50`);
  console.log(`native union: ${union.size} fork-original findings, native directories match the pinned rows, slop/web still 50 fork-original findings (60 native + 3 android + 50 web = the 113 of the slop row)`);
});
'use strict';

// Ledger ruling (Task 4 review, controller): the fork-vs-vendor SHA-256
// byte-identity guard is RETIRED. From this task on the fork legitimately
// diverges from the vendored engine as a file — it carries the merged rule
// schema (family, severity, platforms, criticalOnSight) and an explicit
// platform-vocabulary map at the emission gate — so a hash equality assertion
// can no longer hold. Parity is asserted at the behavioural level instead: the
// vendored CLI stays the reference oracle and every fixture row must match on
// full finding records (rule id, file, line, message, severity), exit codes,
// filesScanned, unreadable and skipped. This stays green through later tasks
// until behaviour is deliberately changed. vendor/ is never modified.
//
// Ruling (Task 6 review, controller): from this task on the fork also emits
// findings the vendored engine does not have, on the ported impeccable rules.
// The comparison is therefore re-scoped to the 45 fork-original rule ids:
// findings whose rule id is a port are excluded from BOTH sides, and the exit
// code is compared on the scoped record set too (a ported finding legitimately
// fails the forked scan on a web project where the oracle stays clean — that is
// the deliberate behaviour change). The vendored engine stays the untouched
// oracle for the fork's own 45 rules; the ported rules carry their own per-rule
// evidence in test/ports.test.js.
//
// Ruling (Task V4-4, controller): the fork is independently released.
// scripts/release.mjs bumps the fork's own PACKAGE_VERSION literal beside
// package.json's version and SKILL.md's frontmatter line - the skill folder
// travels without the root package.json, so the engine keeps its own copy,
// pinned to package.json by cli-contract.test.js - while vendor/ is never
// modified and stays frozen at its own version. The smoke test below therefore
// compares the SHAPE of both --version prints, each semver, not their equality:
// the two engines printed the same number before V4-4 only because the
// vendored engine and the repo happened to sit on the same version. The other
// smoke assertions (both run as a CLI, findings parity per fixture row) are
// untouched.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO_ROOT = path.join(__dirname, '..');
const VENDOR_SCRIPT = path.join(REPO_ROOT, 'vendor', 'unslop', 'skills', 'unslop-anything', 'scripts', 'detect.js');
const FORK_SCRIPT = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine', 'detect.js');
const FIXTURES_DIR = path.join(REPO_ROOT, 'vendor', 'unslop', 'test', 'fixtures');
// The ported fixtures live outside vendor/: one pair per implemented port, plus
// the react-native-web project that keeps the universal kind honest.
const WEB_FIXTURES_DIR = path.join(REPO_ROOT, 'test', 'fixtures', 'web');
// The version shape both engines must print: three numeric components with an
// optional prerelease and build. Equality is deliberately NOT required - see
// the Task V4-4 ruling at the top of this file.
const SEMVER_SHAPE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

// The 45 fork-original rule ids: the oracle comparison covers exactly these.
const FORK_RULE_IDS = new Set(require(FORK_SCRIPT).rules.map((rule) => rule.id));

const baseline = [];

function relFromRepo(file) {
  return path.relative(REPO_ROOT, file).split(path.sep).join('/');
}

// Every fixture directory: recurse and keep the directories that hold files
// directly, so a nested fixture (slop/web) is covered on its own as well as
// through its parent.
function fixtureDirs(from) {
  const dirs = [];
  let holdsFile = false;
  let entries;
  try {
    entries = fs.readdirSync(from, { withFileTypes: true });
  } catch {
    return dirs;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) dirs.push(...fixtureDirs(path.join(from, entry.name)));
    else if (entry.isFile()) holdsFile = true;
  }
  if (holdsFile) dirs.push(from);
  return dirs.sort();
}

// The engine CLI: `node <script> <dir> --json` prints the scan result as JSON
// and exits 0 (clean), 2 (findings at or above the default --fail-on minor)
// or 1 (error, e.g. a directory with no supported source files).
// `platform` is passed through as `--platform <kind>` for the forced-kind runs
// (the universal-kind regression guard, Task 4 review follow-up).
function runEngine(script, dir, opts = {}) {
  const extra = opts.platform ? ['--platform', opts.platform] : [];
  const run = spawnSync(process.execPath, [script, dir, '--json', ...extra], {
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
      `${relFromRepo(script)} on ${relFromRepo(dir)} printed no JSON (exit ${run.status}): ${err.message}\n` +
      `stdout: ${run.stdout}\nstderr: ${run.stderr}`,
    );
  }
  return { status: run.status, result, stderr: run.stderr };
}

// The compared record: the whole finding minus the fields the merged schema is
// allowed to add (family, fix) and the echoed source line (snippet). Rule id,
// file, line, message and severity must match the reference oracle exactly,
// in scan order.
function findingRecords(findings) {
  return findings.map((finding) => ({
    rule: finding.rule,
    file: finding.file,
    line: finding.line,
    message: finding.message,
    severity: finding.severity,
  }));
}

// The re-scoped comparison set: the fork's own 45 rules only. A rule id that is
// a port is dropped from both engines' records, so a ported finding (fork-only
// by design from Task 6 on) can never masquerade as a parity break, and a port
// silently going quiet can never hide one either — ports.test.js owns that.
function forkOriginalRecords(findings) {
  return findingRecords(findings.filter((finding) => FORK_RULE_IDS.has(finding.rule)));
}

function ruleCounts(findings) {
  const counts = {};
  for (const finding of findings) counts[finding.rule] = (counts[finding.rule] || 0) + 1;
  return counts;
}

function countsText(counts) {
  const entries = Object.keys(counts).sort();
  return entries.length ? entries.map((rule) => `${rule}=${counts[rule]}`).join(' ') : '(none)';
}

// The exit code the scoped record set implies: a finding at or above the default
// --fail-on minor fails the scan, and every severity level the engine emits is
// at or above minor.
const scopedExit = (records) => (records.length ? 2 : 0);

if (require.main === module) {
  test('the forked engine runs as a CLI (smoke)', () => {
    // The Task V4-4 re-scope (see the ruling at the top of this file): the fork
    // prints its own PACKAGE_VERSION, bumped by the release beside package.json
    // and SKILL.md; vendor/ is frozen at its own. So both prints must be
    // semver-shaped, and they need not - after a release, must not - be equal.
    const version = (script) => spawnSync(process.execPath, [script, '--version'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    const vendored = version(VENDOR_SCRIPT);
    const fork = version(FORK_SCRIPT);
    assert.equal(fork.status, 0, `fork --version exited ${fork.status}: ${fork.stderr}`);
    assert.equal(vendored.status, 0, `vendored --version exited ${vendored.status}: ${vendored.stderr}`);
    assert.match(fork.stdout.trim(), SEMVER_SHAPE, `the fork does not print a semver version: ${fork.stdout}`);
    assert.match(vendored.stdout.trim(), SEMVER_SHAPE, `the vendored engine does not print a semver version: ${vendored.stdout}`);
    console.log(`engine --version: fork ${fork.stdout.trim()}, vendored ${vendored.stdout.trim()} - both semver, independently released`);
  });

  for (const dir of [...fixtureDirs(FIXTURES_DIR), ...fixtureDirs(WEB_FIXTURES_DIR)]) {
    const relative = relFromRepo(dir);
    test(`fork parity on ${relative}`, () => {
      const vendored = runEngine(VENDOR_SCRIPT, dir);
      const fork = runEngine(FORK_SCRIPT, dir);

      assert.equal(
        fork.status === 0 ? scopedExit(forkOriginalRecords(fork.result.findings)) : fork.status,
        vendored.status,
        `exit code differs on ${relative}: forked ${fork.status}, vendored ${vendored.status}`,
      );
      assert.equal(
        fork.result.filesScanned,
        vendored.result.filesScanned,
        `filesScanned differs on ${relative}: forked ${fork.result.filesScanned}, vendored ${vendored.result.filesScanned}`,
      );
      assert.deepEqual(fork.result.unreadable, vendored.result.unreadable, `unreadable files differ on ${relative}`);
      assert.deepEqual(fork.result.skipped, vendored.result.skipped, `skipped files differ on ${relative}`);

      const vendoredRecords = forkOriginalRecords(vendored.result.findings);
      const forkRecords = forkOriginalRecords(fork.result.findings);
      // The behaviour bar: identical fork-original finding records, in scan order.
      assert.deepEqual(
        forkRecords,
        vendoredRecords,
        `fork-original finding records (rule, file, line, message, severity, in scan order) differ on ${relative}:\n` +
        `forked ${JSON.stringify(forkRecords, null, 1)}\n` +
        `vendored ${JSON.stringify(vendoredRecords, null, 1)}`,
      );
      if (vendored.result.message) assert.equal(fork.result.message, vendored.result.message, `message differs on ${relative}`);

      const counts = ruleCounts(vendored.result.findings);
      baseline.push({
        dir: relative,
        files: vendored.result.filesScanned,
        findings: vendored.result.findings.length,
        exit: vendored.status,
        counts,
      });
    });
  }

  test('fixture rows never lost: the re-scope dropped no row', () => {
    // The per-row parity assertions above are what prove "the oracle plus the
    // ports, never minus"; this test guards the re-scope itself - that it did
    // not quietly delete fixture rows (a re-scope that filters everything would
    // still pass every parity assertion above, so the row count is pinned).
    const rows = baseline.length;
    const withFindings = baseline.filter((row) => row.findings > 0);
    const clean = baseline.filter((row) => row.findings === 0 && row.exit === 0);
    assert.ok(withFindings.length > 0, 'expected fixture directories with findings');
    assert.ok(clean.length > 0, 'expected fixture directories with zero findings');
    assert.ok(rows >= 10, `expected at least 10 fixture rows, found ${rows}`);
    console.log(`${rows} rows compared, ${withFindings.length} with findings, ${clean.length} clean`);
  });

  test('baseline table', () => {
    const rows = baseline.map((row) => ({
      ...row,
      rules: Object.keys(row.counts).length,
    }));
    console.log('\nFORK BASELINE — vendored vs forked engine, one row per fixture directory');
    console.log('(exit 0 clean, 2 findings at or above --fail-on minor, 1 nothing scannable)');
    console.log('(parity asserted per row on fork-original finding records: rule, file, line, message, severity)\n');
    for (const row of rows) {
      console.log(`${row.dir}  files=${row.files}  findings=${row.findings}  exit=${row.exit}  rules=${row.rules}`);
      console.log(`    ${countsText(row.counts)}`);
    }
  });

  test('universal kind: the vendored engine and the fork agree record for record', () => {
    // Task 4 review follow-up, made permanent. A react-native + react-native-web
    // project is kind "universal": the phone rules and the web rules each run
    // their half. The vendored engine and the fork must agree on every
    // fork-original record, on every fixture directory, with the kind forced.
    const rows = [];
    for (const dir of [...fixtureDirs(FIXTURES_DIR), ...fixtureDirs(WEB_FIXTURES_DIR)]) {
      const relative = relFromRepo(dir);
      const vendored = runEngine(VENDOR_SCRIPT, dir, { platform: 'universal' });
      const fork = runEngine(FORK_SCRIPT, dir, { platform: 'universal' });
      assert.equal(
        fork.result.filesScanned,
        vendored.result.filesScanned,
        `filesScanned differs on --platform universal ${relative}`,
      );
      const vendoredRecords = forkOriginalRecords(vendored.result.findings);
      assert.deepEqual(
        forkOriginalRecords(fork.result.findings),
        vendoredRecords,
        `fork-original records differ on --platform universal ${relative}:\n` +
        `forked ${JSON.stringify(forkOriginalRecords(fork.result.findings), null, 1)}\n` +
        `vendored ${JSON.stringify(vendoredRecords, null, 1)}`,
      );
      assert.equal(fork.status === 0 ? scopedExit(forkOriginalRecords(fork.result.findings)) : fork.status, vendored.status,
        `exit code differs on --platform universal ${relative}: forked ${fork.status}, vendored ${vendored.status}`);
      // A web port must never fire under the universal kind: the platform map
      // reserves that image for the shared-code and hybrid-shell tokens.
      const ported = fork.result.findings.filter((finding) => !FORK_RULE_IDS.has(finding.rule));
      assert.deepEqual(ported, [], `ported rules fired on --platform universal ${relative}: ${JSON.stringify(ported)}`);
      rows.push(`${relative} findings=${vendored.result.findings.length}`);
    }
    console.log(`--platform universal: ${rows.length} dirs, fork-original records identical to the oracle, no ported rule fires`);
  });

  test('the react-native-web fixture fires native rules, proving the universal kind is exercised', () => {
    // The guard is only real if the fixture actually produces universal-kind
    // findings: the fixture's package.json (react-native + react-native-web)
    // makes the project universal without --platform, and the file inside fires
    // native-fit rules (nested-cards, unvirtualized-list).
    const dir = path.join(WEB_FIXTURES_DIR, 'universal');
    const run = runEngine(FORK_SCRIPT, dir);
    const ids = run.result.findings.map((finding) => finding.rule);
    for (const expected of ['nested-cards', 'unvirtualized-list']) {
      assert.ok(ids.includes(expected), `${expected} did not fire on ${relFromRepo(dir)}: ${ids.join(', ')}`);
    }
    assert.equal(run.status, 2, `exit ${run.status} on ${relFromRepo(dir)}, expected 2`);
    console.log(`${relFromRepo(dir)} fires ${[...new Set(ids)].join(', ')} under its own detected kind (universal)`);
  });
}

module.exports = { fixtureDirs, runEngine, ruleCounts, findingRecords, relFromRepo, FORK_RULE_IDS, forkOriginalRecords };
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO_ROOT = path.join(__dirname, '..');
const VENDOR_SCRIPT = path.join(REPO_ROOT, 'vendor', 'unslop', 'skills', 'unslop-anything', 'scripts', 'detect.js');
const FORK_SCRIPT = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine', 'detect.js');
const FIXTURES_DIR = path.join(REPO_ROOT, 'vendor', 'unslop', 'test', 'fixtures');

const baseline = [];

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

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
function runEngine(script, dir) {
  const run = spawnSync(process.execPath, [script, dir, '--json'], {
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

function ruleCounts(findings) {
  const counts = {};
  for (const finding of findings) counts[finding.rule] = (counts[finding.rule] || 0) + 1;
  return counts;
}

function countsText(counts) {
  const entries = Object.keys(counts).sort();
  return entries.length ? entries.map((rule) => `${rule}=${counts[rule]}`).join(' ') : '(none)';
}

if (require.main === module) {
  test('the forked engine is a byte-identical copy of the vendored one', () => {
    const vendorHash = sha256(VENDOR_SCRIPT);
    const forkHash = sha256(FORK_SCRIPT);
    assert.equal(
      forkHash,
      vendorHash,
      `skills/tastecheck/scripts/engine/detect.js drifted from the vendored engine: sha256 ${forkHash} vs ${vendorHash}`,
    );
    const size = fs.statSync(FORK_SCRIPT).size;
    assert.equal(size, fs.statSync(VENDOR_SCRIPT).size);
    console.log(`engine sha256 ${vendorHash} (vendored and forked identical, ${size} bytes)`);
  });

  test('the forked engine runs as a CLI (smoke)', () => {
    const version = (script) => spawnSync(process.execPath, [script, '--version'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    const vendored = version(VENDOR_SCRIPT);
    const fork = version(FORK_SCRIPT);
    assert.equal(fork.status, 0, `fork --version exited ${fork.status}: ${fork.stderr}`);
    assert.equal(vendored.status, 0, `vendored --version exited ${vendored.status}: ${vendored.stderr}`);
    assert.equal(fork.stdout.trim(), vendored.stdout.trim());
    console.log(`engine --version ${fork.stdout.trim()} on both CLIs`);
  });

  for (const dir of fixtureDirs(FIXTURES_DIR)) {
    const relative = relFromRepo(dir);
    test(`fork parity on ${relative}`, () => {
      const vendored = runEngine(VENDOR_SCRIPT, dir);
      const fork = runEngine(FORK_SCRIPT, dir);

      assert.equal(
        fork.status,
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

      const vendoredFindings = vendored.result.findings;
      const forkFindings = fork.result.findings;
      assert.equal(
        forkFindings.length,
        vendoredFindings.length,
        `finding count differs on ${relative}: forked ${forkFindings.length}, vendored ${vendoredFindings.length}`,
      );
      assert.deepEqual(
        forkFindings.map((finding) => finding.rule),
        vendoredFindings.map((finding) => finding.rule),
        `rule ids (in scan order) differ on ${relative}`,
      );
      assert.deepEqual(
        ruleCounts(forkFindings),
        ruleCounts(vendoredFindings),
        `per-rule finding counts differ on ${relative}: forked ${countsText(ruleCounts(forkFindings))}, ` +
        `vendored ${countsText(ruleCounts(vendoredFindings))}`,
      );
      if (vendored.result.message) assert.equal(fork.result.message, vendored.result.message, `message differs on ${relative}`);

      const counts = ruleCounts(vendoredFindings);
      baseline.push({
        dir: relative,
        files: vendored.result.filesScanned,
        findings: vendoredFindings.length,
        exit: vendored.status,
        counts,
      });
    });
  }

  test('baseline table', () => {
    const rows = baseline.map((row) => ({
      ...row,
      rules: Object.keys(row.counts).length,
    }));
    console.log('\nFORK BASELINE — vendored vs forked engine, one row per fixture directory');
    console.log('(exit 0 clean, 2 findings at or above --fail-on minor, 1 nothing scannable)\n');
    for (const row of rows) {
      console.log(`${row.dir}  files=${row.files}  findings=${row.findings}  exit=${row.exit}  rules=${row.rules}`);
      console.log(`    ${countsText(row.counts)}`);
    }
    const withFindings = rows.filter((row) => row.findings > 0);
    const clean = rows.filter((row) => row.findings === 0 && row.exit === 0);
    assert.ok(withFindings.length > 0, 'expected fixture directories with findings');
    assert.ok(clean.length > 0, 'expected fixture directories with zero findings');
  });
}

module.exports = { fixtureDirs, runEngine, ruleCounts, sha256, relFromRepo };
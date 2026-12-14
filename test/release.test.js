'use strict';

// Task V3-6b: the release script's version-source refusal is order-dependent.
//
// The V3-6 review found that scripts/release.mjs checked `bump` inside the
// bump branch but only `target` inside the `--to` branch, so the refusal was
// order-dependent:
//
//   node scripts/release.mjs --dry-run --to 4.0.0 --minor   # refuses (covered)
//   node scripts/release.mjs --dry-run --minor --to 4.0.0   # the hole:
//     target is set, then the bump computation at the decision point overwrites
//     it with the computed 3.6.0 - without --dry-run the script would have
//     released 3.6.0 and silently discarded the version the user asked for.
//
// So: the two version sources must be refused together at ONE decision point,
// in ANY order, and the refusal must not need a source that is still null.
// Proved here by spawning the real script through argv (house style, no shell),
// plus the two-bump-flags refusal and a clean --to still planning that exact
// version. Node 18, zero dependencies, Windows-safe: node with no shell, and
// every invocation is --dry-run or an exit-1 refusal, so the repo is inert.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO_ROOT = path.join(__dirname, '..');
const RELEASE = path.join(REPO_ROOT, 'scripts', 'release.mjs');
const CURRENT = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')).version;
// The version --minor computes from CURRENT: whatever the user explicitly
// named, a bug that lets the bump win would print THIS instead.
const [maj, min] = CURRENT.replace(/[-+].*$/, '').split('.').map(Number);
const WRONG_BUMP = `${maj}.${min + 1}.0`;
const TARGET = '4.0.0';

const runRelease = (args) =>
  spawnSync(process.execPath, [RELEASE, ...args], { cwd: REPO_ROOT, encoding: 'utf8' });

const bothStreams = (run) => `${run.stdout ?? ''}${run.stderr ?? ''}`;

test('the release script refuses --to plus a bump flag in either order', () => {
  for (const args of [
    ['--dry-run', '--to', TARGET, '--minor'],
    ['--dry-run', '--minor', '--to', TARGET],
  ]) {
    const run = runRelease(args);
    const label = args.join(' ');
    assert.notEqual(run.status, 0, `${label} must refuse; plan printed:\n${run.stdout}`);
    const out = bothStreams(run);
    assert.match(out, /one version source/, `${label} does not name the conflict:\n${out}`);
    assert.ok(out.includes(`--to ${TARGET}`), `${label} must name the --to value:\n${out}`);
    assert.ok(out.includes('--minor'), `${label} must name the bump flag:\n${out}`);
  }
});

test('the release script refuses two bump flags and names both', () => {
  const run = runRelease(['--dry-run', '--patch', '--minor']);
  assert.notEqual(run.status, 0, 'two bump flags must refuse');
  const out = bothStreams(run);
  assert.match(out, /--patch.*--minor|--minor.*--patch/, `does not name both flags:\n${out}`);
});

test('a clean dry-run --to plans that exact version, not the computed bump', () => {
  const run = runRelease(['--dry-run', '--to', TARGET]);
  assert.equal(run.status, 0, `must plan cleanly:\n${bothStreams(run)}`);
  assert.ok(run.stdout.includes(`plan for ${TARGET}`), `plan does not name ${TARGET}:\n${run.stdout}`);
  assert.ok(!run.stdout.includes(WRONG_BUMP), `plan prints the computed bump ${WRONG_BUMP}:\n${run.stdout}`);
});

test('the help text says a bare --to performs the real run and --dry-run only plans', () => {
  const run = runRelease(['--help']);
  assert.equal(run.status, 0, `--help must exit 0:\n${bothStreams(run)}`);
  const out = run.stdout;
  // The V3-6 review's Important note: neither fact may be left to inference.
  assert.match(out, /--dry-run/i, 'help must document --dry-run');
  assert.ok(/real run|really runs|performs the release|without --dry-run/i.test(out),
    `help must say a bare --to performs the real run:\n${out}`);
});
'use strict';

// Task V3-6b: the release script's version-source refusal is order-dependent.
//
// The V3-6 review found that scripts/release.mjs checked `bump` inside the
// bump branch but only `target` inside the `--to` branch, so the refusal was
// order-dependent:
//
//   node scripts/release.mjs --dry-run --to <target> --minor   # refuses (covered)
//   node scripts/release.mjs --dry-run --minor --to <target>   # the hole:
//     target is set, then the bump computation at the decision point overwrites
//     it with the computed bump - without --dry-run the script would have
//     released the bump and silently discarded the version the user asked for.
//
// So: the two version sources must be refused together at ONE decision point,
// in ANY order, and the refusal must not need a source that is still null.
// Proved here by spawning the real script through argv (house style, no shell),
// plus the two-bump-flags refusal and a clean --to still planning that exact
// version. Node 18, zero dependencies, Windows-safe: node with no shell, and
// every invocation is --dry-run or an exit-1 refusal, so the repo is inert.

const { test, after } = require('node:test');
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
// The explicit target for the clean-plan and refusal tests, DERIVED from the
// live version rather than pinned: it must differ from CURRENT (or the script
// rightly refuses it as equals-current) and from every single-step bump
// (patch/minor/major), or the test would pass for the wrong reason. Five minor
// steps ahead satisfies both, forever, and no release will ever have created a
// tag for it. Pinning this constant is what broke the suite on the 4.0.0 cut.
const TARGET = `${maj}.${min + 5}.0`;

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

// --- Task V4-4 ------------------------------------------------------------
//
// A release used to touch package.json and CHANGELOG.md only. The skill now
// carries its version in two more places - SKILL.md's frontmatter (v4-3) and
// the forked engine's own PACKAGE_VERSION literal, because the skill folder
// ships without the root package.json - so a release that misses them leaves a
// distributed skill claiming a version that no longer exists. Keep a Changelog
// also says the `## [Unreleased]` bullets belong INSIDE the released section
// once tagged, not stranded under an empty heading.
//
// Each behaviour below runs against a scratch release: a throwaway copy of the
// release surface in a temp dir with its own git repo, cut by the real script
// through its real argv (house style, no shell). The scratch version is
// deliberately one this repo has never claimed, so no real tag or real release
// can be disturbed; the temp repo starts committed because the real-run
// preflight refuses a dirty tree.

const os = require('node:os');

const SCRATCH = '99.99.99';
const SCRATCH_SUMMARY = 'scratch rehearsal line';
// The release surface: what the script edits, plus the script itself and the
// two engine directories the fork's --version smoke runs (both engines require
// their sibling modules, so the directories come along whole).
const RELEASE_SURFACE = [
  'scripts/release.mjs',
  'package.json',
  'CHANGELOG.md',
  'skills/tastecheck/SKILL.md',
  'skills/tastecheck/scripts/engine',
  'vendor/unslop/skills/unslop-anything/scripts',
];
const SEMVER_SHAPE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

let scratchDir = null;
let scratchRun = null;

const gitIn = (dir, args) =>
  spawnSync('git', args, { cwd: dir, encoding: 'utf8' });

// The scratch changelog is a FIXTURE, not the repo's file. The first version of
// this test read the bullets back out of the repo's CHANGELOG.md, and the
// 9.9.9 rehearsal proved why that cannot hold: a release FOLDS those bullets
// into the released section, so on an already-released tree (the rehearsal's
// own state, and every tree after the real 4.0.0 cut) there are none left to
// move and the test failed for the wrong reason. The fixture pins the fold's
// contract on known text instead - and it carries a previous release section
// below `## [Unreleased]`, so the fold's "the section below stays untouched"
// half is pinned too, which the repo's single-section changelog never proved.
const FIXTURE_BULLETS = ['- the first moved bullet', '- the second moved bullet'];
const PREVIOUS_SECTION = '## [3.4.0] - 2026-01-01';
const PREVIOUS_BULLETS = ['- an older release that must stay untouched', '- and its second bullet'];
const SCRATCH_CHANGELOG = [
  '# Changelog',
  '',
  'All notable changes to tastecheck are recorded here, newest first.',
  '',
  '## [Unreleased]',
  '',
  ...FIXTURE_BULLETS,
  '',
  PREVIOUS_SECTION,
  '',
  ...PREVIOUS_BULLETS,
  '',
].join('\n');

const scratchRelease = () => {
  if (scratchDir) return scratchRun;
  scratchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-release-'));
  for (const rel of RELEASE_SURFACE) {
    const src = path.join(REPO_ROOT, rel);
    const dest = path.join(scratchDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (fs.statSync(src).isDirectory()) fs.cpSync(src, dest, { recursive: true });
    else fs.copyFileSync(src, dest);
  }
  // The fixture replaces the copied file BEFORE the seed commit, so the
  // scratch repo starts from the fixture as its committed state - exactly the
  // clean-tree preflight a real run demands.
  fs.writeFileSync(path.join(scratchDir, 'CHANGELOG.md'), SCRATCH_CHANGELOG);
  // The scratch repo carries its OWN identity, set locally on the throwaway
  // clone - never --global, never the real repo. A rehearsal must not depend
  // on the machine's git config: CI runners (GitHub's included) configure no
  // author identity, so without this the seed commit dies with "Author
  // identity unknown" (exit 128). The local config also covers the release
  // commit and the annotated tag the real script writes into this repo.
  for (const args of [
    ['init', '-q'],
    ['config', 'user.name', 'tastecheck scratch rehearsal'],
    ['config', 'user.email', 'rehearsal@example.invalid'],
    ['add', '-A'],
    ['commit', '-q', '-m', 'seed'],
  ]) {
    const run = gitIn(scratchDir, args);
    assert.equal(run.status, 0, `scratch git ${args[0]} failed: ${run.stderr}`);
  }
  scratchRun = spawnSync(
    process.execPath,
    [path.join(scratchDir, 'scripts', 'release.mjs'), '--to', SCRATCH, '--summary', SCRATCH_SUMMARY],
    { cwd: scratchDir, encoding: 'utf8' },
  );
  return scratchRun;
};

after(() => {
  if (scratchDir) fs.rmSync(scratchDir, { recursive: true, force: true });
});

test('a real run bumps package.json, SKILL.md and detect.js in one commit', () => {
  const run = scratchRelease();
  assert.equal(run.status, 0, `the scratch release failed:\n${bothStreams(run)}`);
  assert.ok(run.stdout.includes(`released ${SCRATCH}`), `no release line:\n${run.stdout}`);

  const pkg = JSON.parse(fs.readFileSync(path.join(scratchDir, 'package.json'), 'utf8'));
  assert.equal(pkg.version, SCRATCH, `package.json reads ${pkg.version}, wanted ${SCRATCH}`);

  const skill = fs.readFileSync(path.join(scratchDir, 'skills', 'tastecheck', 'SKILL.md'), 'utf8');
  const escaped = SCRATCH.replace(/\./g, '\\.');
  assert.match(skill, new RegExp(`^version: ${escaped}$`, 'm'),
    `SKILL.md's version line does not read ${SCRATCH}:\n${skill.split(/\r?\n/).slice(0, 5).join('\n')}`);
  assert.doesNotMatch(skill, new RegExp(`^version: ${CURRENT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'), `SKILL.md still names the pre-release version ${CURRENT}`);

  const detect = fs.readFileSync(path.join(scratchDir, 'skills', 'tastecheck', 'scripts', 'engine', 'detect.js'), 'utf8');
  assert.match(detect, new RegExp(`const PACKAGE_VERSION = "${escaped}";`),
    'detect.js:40 does not carry the released version');

  const names = gitIn(scratchDir, ['show', '--name-only', '--format=', 'HEAD']).stdout
    .split(/\r?\n/).filter((line) => line.length > 0);
  for (const rel of [
    'package.json',
    'CHANGELOG.md',
    'skills/tastecheck/SKILL.md',
    'skills/tastecheck/scripts/engine/detect.js',
  ]) {
    assert.ok(names.includes(rel), `the release commit does not contain ${rel}: ${names.join(', ')}`);
  }

  const tag = gitIn(scratchDir, ['tag', '-l', `v${SCRATCH}`]).stdout.trim();
  assert.equal(tag, `v${SCRATCH}`, 'the annotated tag was not written');
});

test('the Unreleased bullets move into the released section, leaving an empty heading', () => {
  scratchRelease();
  const date = new Date().toISOString().slice(0, 10);

  const text = fs.readFileSync(path.join(scratchDir, 'CHANGELOG.md'), 'utf8');
  const releaseHeading = `## [${SCRATCH}] - ${date}`;
  const releaseAt = text.indexOf(releaseHeading);
  assert.notEqual(releaseAt, -1, `CHANGELOG.md has no "${releaseHeading}" section:\n${text}`);
  const unreleasedAt = text.indexOf('## [Unreleased]');
  assert.notEqual(unreleasedAt, -1, 'CHANGELOG.md lost its ## [Unreleased] heading');
  assert.ok(releaseAt < unreleasedAt, 'the released section must sit above ## [Unreleased]');

  // The exact shape: the released heading, a blank line, the summary line, then
  // the moved bullets in their original order, a blank line, and nothing else
  // before the ## [Unreleased] heading.
  const section = text.slice(releaseAt, unreleasedAt);
  assert.deepEqual(
    section,
    `${releaseHeading}\n\n- ${SCRATCH_SUMMARY}\n${FIXTURE_BULLETS.map((bullet) => `${bullet}\n`).join('')}\n`,
    `the released section is not the fold shape:\n${JSON.stringify(section)}`,
  );

  // An empty ## [Unreleased]: no bullet between its heading and the next one.
  const after = text.slice(unreleasedAt);
  const nextHeading = /\n#{1,6} /.exec(after);
  const unreleasedBody = nextHeading ? after.slice(0, nextHeading.index) : after;
  assert.ok(!unreleasedBody.split(/\r?\n/).some((line) => line.startsWith('- ')),
    `## [Unreleased] still holds bullets:\n${unreleasedBody}`);

  // The section below the fold - a previous release - survives, in place, below
  // the empty heading, bullets and all.
  const previousAt = text.indexOf(PREVIOUS_SECTION, unreleasedAt);
  assert.notEqual(previousAt, -1, `the previous release section did not survive the fold:\n${text}`);
  for (const bullet of PREVIOUS_BULLETS) {
    assert.ok(text.indexOf(bullet) > previousAt, `a previous release bullet was lost or moved: ${bullet}`);
  }
});

test('the re-scoped fork smoke: after the scratch release both engines print a semver version, and they differ', () => {
  // The carried V4-3 decision: the fork is independently released (its own
  // PACKAGE_VERSION, bumped beside package.json and SKILL.md), while vendor/
  // stays frozen at its own version. fork.test.js's smoke test therefore
  // compares the SHAPE of both --version prints, not their equality.
  scratchRelease();
  const version = (rel) =>
    spawnSync(process.execPath, [path.join(scratchDir, rel), '--version'], { cwd: scratchDir, encoding: 'utf8' });
  const fork = version('skills/tastecheck/scripts/engine/detect.js');
  const vendored = version('vendor/unslop/skills/unslop-anything/scripts/detect.js');
  assert.equal(fork.status, 0, `fork --version exited ${fork.status}: ${fork.stderr}`);
  assert.equal(vendored.status, 0, `vendored --version exited ${vendored.status}: ${vendored.stderr}`);
  assert.equal(fork.stdout.trim(), SCRATCH, `the fork does not print the released version: ${fork.stdout}`);
  assert.match(vendored.stdout.trim(), SEMVER_SHAPE, `the vendored version is not semver: ${vendored.stdout}`);
  assert.notEqual(fork.stdout.trim(), vendored.stdout.trim(),
    'the fork and the vendored engine claim the same release; the fork now ships its own version');
});
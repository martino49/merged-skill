// Release path.
//
// One command cuts a versioned release. Nothing is ever written, committed or
// tagged unless a version target is passed without --dry-run:
//
//   node scripts/release.mjs                        # usage + the current version
//   node scripts/release.mjs --help                 # usage, exit 0
//   node scripts/release.mjs --dry-run --to 4.0.0   # the plan, changed nothing
//   node scripts/release.mjs --dry-run --minor      # the plan for a computed bump
//   node scripts/release.mjs --to 4.0.0             # do it
//   node scripts/release.mjs --patch | --minor | --major   # bump and release
//   node scripts/release.mjs --to 4.0.0-rc.1 --summary "the line for the changelog"
//
// A real run: rewrites the version in all THREE places the skill ships it -
// package.json, SKILL.md's frontmatter `version:` line (the distributed skill's
// own metadata), and the forked engine's PACKAGE_VERSION literal at
// detect.js (the skill folder travels without the root package.json, so the
// engine keeps its own copy; cli-contract.test.js pins it to package.json) -
// folds the `## [Unreleased]` bullets into a new `## [<version>] - <date>`
// CHANGELOG.md section prepended directly above the `## [Unreleased]` heading
// (Keep a Changelog: once tagged, the bullets belong to the released section,
// and the heading stays behind, empty), commits all four files, and writes the
// annotated tag v<version>. Dry-run prints every planned action and touches
// nothing.
//
// Refusals - each prints its reason and exits 1, having changed nothing:
//   --help                             -> usage, exit 0 (the only non-failure)
//   no version source                  -> usage plus the current version
//   an unknown argument                -> usage
//   --to without a value               -> named
//   --to and a bump flag together, either order
//                                  -> named (one version source)
//   two bump flags together            -> named
//   --summary with an empty or multi-line value -> named
//   a value that is not semver         -> names the value and the wanted shape
//   a bump from a prerelease current   -> "pass --to <exact>"; semver's bumping
//                                         rules for a prerelease are not decided here
//   tag v<version> already resolves    -> names the tag
//   target == current version          -> names both versions
//   a CHANGELOG.md without `## [Unreleased]` -> names the missing marker
//   a real run with uncommitted tracked changes -> lists the first entries
//                                         (untracked files are ignored: they
//                                         cannot enter the pathspec add)
//
// The tag check runs BEFORE the equals-current check, so a second release of
// the same version refuses naming the tag: the tag is the durable copy of the
// fact, while the version number is what the script itself just wrote into
// package.json.
//
// Only the dirty-tree refusal is real-run only. Dry-run must stay readable on
// a tree that cannot be committed yet - everything it checks is a preflight
// of the plan itself, and the plan does not depend on the tree.
//
// Zero dependencies, Node >= 18. Windows-first: git is spawned with argv
// arrays (spawnSync), never through a shell string, so nothing here needs
// POSIX tooling.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const PACKAGE_JSON = path.join(REPO_ROOT, 'package.json');
const CHANGELOG = path.join(REPO_ROOT, 'CHANGELOG.md');
// The other two places the released version must be written, both inside the
// distributed skill folder: the frontmatter line a host reads, and the engine's
// own copy printed by --version.
const SKILL_MD = path.join(REPO_ROOT, 'skills', 'tastecheck', 'SKILL.md');
const DETECT_JS = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine', 'detect.js');
const UNRELEASED_HEADING = '## [Unreleased]';
const DIRTY_LIMIT = 10;
// The four files the release commit contains, relative to the repo root, as
// `git add --` names them.
const RELEASE_PATHS = ['package.json', 'CHANGELOG.md', 'skills/tastecheck/SKILL.md', 'skills/tastecheck/scripts/engine/detect.js'];
// The semver.org grammar, verbatim: three numeric components without leading
// zeros, then optional prerelease and build metadata.
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

const USAGE = [
  'usage: node scripts/release.mjs [--dry-run] (--to <semver> | --patch | --minor | --major) [--summary "<one line>"]',
  '',
  '  --dry-run              plan only: print every planned action and change nothing',
  '  --to <semver>          release this exact version (the only way to a prerelease);',
  '                        WITHOUT --dry-run a bare --to is the real run - it writes,',
  '                        commits and tags',
  '  --patch/--minor/--major   bump from the current version instead, same real-run rule',
  '  --summary "..."        the changelog line; defaults to "Version <semver>."',
  '',
  'with no version source this prints the current version and releases nothing',
].join('\n');

function fail(line) {
  console.error(`release: ${line}`);
  process.exit(1);
}

function git(args) {
  const run = spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' });
  if (run.error) fail(`could not run git (${run.error.message})`);
  return run;
}

function relFromRoot(file) {
  return path.relative(REPO_ROOT, file).split(path.sep).join('/');
}

function readPackage() {
  let text;
  try {
    text = fs.readFileSync(PACKAGE_JSON, 'utf8');
  } catch (err) {
    fail(`could not read package.json (${err.message})`);
  }
  let pkg;
  try {
    pkg = JSON.parse(text);
  } catch (err) {
    fail(`package.json is not JSON (${err.message})`);
  }
  return { text, pkg };
}

// --- arguments -----------------------------------------------------------

const argv = process.argv.slice(2);
let target = null;
let bump = null;
let summary = null;
let dryRun = false;

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === '--dry-run') {
    dryRun = true;
  } else if (arg === '--help' || arg === '-h') {
    console.log(USAGE);
    process.exit(0);
  } else if (arg === '--patch' || arg === '--minor' || arg === '--major') {
    if (bump) fail(`give one bump flag, not --${bump} and ${arg}`);
    bump = arg.slice(2);
  } else if (arg === '--to' || arg.startsWith('--to=')) {
    const value = arg === '--to' ? argv[++i] : arg.slice('--to='.length);
    if (!value) fail('--to needs a semver value, e.g. --to 4.0.0');
    if (target !== null) fail(`give one version source: --to ${target} or --to ${value}, not both`);
    target = value;
  } else if (arg === '--summary' || arg.startsWith('--summary=')) {
    const value = arg === '--summary' ? argv[++i] : arg.slice('--summary='.length);
    if (!value || !value.trim()) fail('--summary needs the one-line changelog summary, e.g. --summary "probe pipeline lands"');
    if (/\r?\n/.test(value)) fail('--summary must be a single line, not several');
    summary = value;
  } else {
    fail(`unknown argument ${arg}\n${USAGE}`);
  }
}

// --- the target ----------------------------------------------------------

// One version source, checked here and nowhere else: after the whole argv is
// parsed. A per-branch check inside the argument loop cannot see the other
// source when it arrives later, which is how `--minor --to 4.0.0` used to get
// past the refusal and let the bump computation below overwrite the requested
// 4.0.0 with the computed 3.6.0 - silently releasing the wrong version without
// --dry-run. Both branches were named; the order was not.
if (bump && target !== null) {
  fail(`give one version source: --to ${target} or --${bump}, not both`);
}

const { pkg } = readPackage();
const current = pkg.version;
if (typeof current !== 'string' || !SEMVER.test(current)) {
  fail(`package.json version ${JSON.stringify(current)} is not semver; --to <exact version> is the only way out`);
}

if (bump) {
  if (/[+-]/.test(current)) {
    fail(`--${bump} from a prerelease (${current}) is not decided here; pass --to <exact version>`);
  }
  const m = SEMVER.exec(current);
  const [maj, min, pat] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (bump === 'major') target = `${maj + 1}.0.0`;
  else if (bump === 'minor') target = `${maj}.${min + 1}.0`;
  else target = `${maj}.${min}.${pat + 1}`;
}

if (target === null) {
  console.log(USAGE);
  console.log(`current version: ${current}`);
  process.exit(1);
}

if (!SEMVER.test(target)) fail(`${target} is not semver - wanted X.Y.Z, optional -prerelease and +build`);

// --- preflight refusals (dry-run included: a plan that cannot run is not a plan)

const tagName = `v${target}`;
const tagCheck = git(['rev-parse', '--verify', '--quiet', `refs/tags/${tagName}`]);
if (tagCheck.status === 0) fail(`tag ${tagName} already exists - pick another version, or delete the tag deliberately`);

if (target === current) fail(`${target} is already the current version in package.json`);

let changelog;
try {
  changelog = fs.readFileSync(CHANGELOG, 'utf8');
} catch (err) {
  fail(`could not read CHANGELOG.md (${err.message})`);
}
if (!changelog.includes(UNRELEASED_HEADING)) {
  fail(`CHANGELOG.md has no "${UNRELEASED_HEADING}" heading to prepend the entry above`);
}

// The other two version sites are checked here, beside the changelog marker: a
// release that cannot write every place the version lives must refuse before
// it writes any of them, or it leaves a half-released tree behind.
let skillText;
try {
  skillText = fs.readFileSync(SKILL_MD, 'utf8');
} catch (err) {
  fail(`could not read ${relFromRoot(SKILL_MD)} (${err.message})`);
}
if (!/^version: [^\r\n]*$/m.test(skillText)) {
  fail(`${relFromRoot(SKILL_MD)} has no frontmatter "version:" line to rewrite`);
}
let detectText;
try {
  detectText = fs.readFileSync(DETECT_JS, 'utf8');
} catch (err) {
  fail(`could not read ${relFromRoot(DETECT_JS)} (${err.message})`);
}
if (!/const PACKAGE_VERSION = "[^"]*";/.test(detectText)) {
  fail(`${relFromRoot(DETECT_JS)} has no PACKAGE_VERSION literal to rewrite`);
}

// --- the plan ------------------------------------------------------------

const date = new Date().toISOString().slice(0, 10);
const line = summary || `Version ${target}.`;

// Keep a Changelog: the bullets under `## [Unreleased]` move INTO the released
// section, so the heading stays behind empty rather than stranding them. The
// section below the heading (the previous releases, if any) is left untouched.
const foldChangelog = () => {
  const at = changelog.indexOf(UNRELEASED_HEADING);
  const headingEnd = changelog.indexOf('\n', at) + 1;
  const rest = changelog.slice(headingEnd);
  const below = /\n#{1,6} /.exec(rest);
  const body = below ? rest.slice(0, below.index) : rest;
  const tail = below ? rest.slice(below.index + 1) : '';
  const bullets = body
    .split(/\r?\n/)
    .map((row) => row.trimEnd())
    .filter((row) => row.startsWith('- '));
  const entry = `## [${target}] - ${date}\n\n- ${line}\n${bullets.map((bullet) => `${bullet}\n`).join('')}`;
  return { bullets, text: `${changelog.slice(0, at)}${entry}\n${UNRELEASED_HEADING}\n\n${tail}` };
};

const fold = foldChangelog();

console.log(`plan for ${target}${dryRun ? ' (dry run - nothing below has happened)' : ''}:`);
console.log(`  1. package.json: version ${current} -> ${target}`);
console.log(`  2. skills/tastecheck/SKILL.md: version ${current} -> ${target}`);
console.log(`  3. skills/tastecheck/scripts/engine/detect.js: PACKAGE_VERSION "${current}" -> "${target}"`);
console.log(`  4. CHANGELOG.md: fold the ${UNRELEASED_HEADING} bullets (${fold.bullets.length}) into the new section, prepended directly above ${UNRELEASED_HEADING}`);
console.log(`     ## [${target}] - ${date}`);
console.log(`     - ${line}`);
for (const bullet of fold.bullets) console.log(`     ${bullet}`);
console.log(`     ## [Unreleased] holds no bullet after the fold`);
console.log(`  5. commit: release: ${target} (${RELEASE_PATHS.join(', ')})`);
console.log(`  6. tag: ${tagName} annotated, message "${target}"`);

if (dryRun) {
  console.log('dry run: nothing was written, committed or tagged; re-run without --dry-run to perform these steps');
  process.exit(0);
}

// --- real run ------------------------------------------------------------

// Untracked files are deliberately not counted: `git add -- <the release
// paths>` cannot pick them up, so they cannot dirty the release commit.
// What matters is tracked work in flight - a release should start from a tree
// whose committed state is what the release claims to be.
const status = git(['status', '--porcelain', '--untracked-files=no']);
const dirty = (status.stdout || '').split(/\r?\n/).filter((entry) => entry.length > 0);
if (dirty.length > 0) {
  const shown = dirty.slice(0, DIRTY_LIMIT).map((entry) => `  ${entry}`).join('\n');
  const more = dirty.length > DIRTY_LIMIT ? `\n  ... and ${dirty.length - DIRTY_LIMIT} more` : '';
  fail(`the working tree has uncommitted changes in tracked files - a release must start from committed work\n${shown}${more}`);
}

// JSON.stringify(pkg, null, 2) is package.json's own layout (2-space, key
// order preserved, trailing newline), so the release diff is the version
// line alone when the file was written that way to begin with.
pkg.version = target;
try {
  fs.writeFileSync(PACKAGE_JSON, `${JSON.stringify(pkg, null, 2)}\n`);
} catch (err) {
  fail(`could not write package.json (${err.message})`);
}

// The other two version sites: a targeted rewrite that leaves the rest of each
// file byte-identical, so the release diff is the version line alone here too.
for (const [file, text, next] of [
  [SKILL_MD, skillText, skillText.replace(/^version: [^\r\n]*$/m, `version: ${target}`)],
  [DETECT_JS, detectText, detectText.replace(/const PACKAGE_VERSION = "[^"]*";/, `const PACKAGE_VERSION = "${target}";`)],
]) {
  if (next === text) fail(`could not rewrite the version in ${relFromRoot(file)} - the edit matched nothing`);
  try {
    fs.writeFileSync(file, next);
  } catch (err) {
    fail(`could not write ${relFromRoot(file)} (${err.message})`);
  }
}

try {
  fs.writeFileSync(CHANGELOG, fold.text);
} catch (err) {
  fail(`could not write CHANGELOG.md (${err.message})`);
}

for (const [label, args] of [
  ['add', ['add', '--', ...RELEASE_PATHS]],
  ['commit', ['commit', '-m', `release: ${target}`]],
  ['tag', ['tag', '-a', tagName, '-m', target]],
]) {
  const run = git(args);
  if (run.status !== 0) fail(`git ${label} failed: ${(run.stderr || run.stdout || '').trim()}`);
}

const head = git(['rev-parse', '--short', 'HEAD']);
const tagSha = git(['rev-parse', '--short', `refs/tags/${tagName}`]);
console.log(`released ${target}`);
console.log(`  commit ${(head.stdout || '').trim()} - release: ${target}`);
console.log(`  tag ${tagName} (${(tagSha.stdout || '').trim()})`);
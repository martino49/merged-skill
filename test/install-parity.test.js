'use strict';

// Task V2-1: the install-parity guard.
//
// The repository is the source of truth: `skills/tastecheck/` is the skill, and
// what an agent actually runs is the installed copy at
// `~/.config/opencode/skills/tastecheck/`. v1 ended with an install re-sync
// claimed but not done, and nothing in the suite could catch it: from inside
// the repository a stale install looks exactly like a fresh one. This file is
// that check. Two halves:
//
//  1. The skill folder carries its own attribution (Task V2-1 ruling 1): the
//     repository's `LICENSE` and `ATTRIBUTIONS.md` are copied into
//     `skills/tastecheck/`, so any install or redistribution of the folder takes
//     them with it. The copies are the originals, not rewrites - the one
//     documented exception is a single line in the attribution copy saying it is
//     the copy inside the skill folder.
//  2. The installed copy is the repository copy: SHA-256 per file, and the file
//     sets equal, so an added, removed or edited file on either side fails by
//     name instead of shipping silently the way v1's fix wave did.
//
// Skip rule: where the skill is not installed - a fresh clone, another machine,
// a CI checkout without a skills directory - the parity check skips with the
// reason printed, rather than failing the suite for something that is not a
// defect. Where the directory exists and the trees differ, the test fails.
//
// Node 18, zero dependencies, Windows-safe: node:test's own t.skip(),
// os.homedir() for the default install location, and every path built with
// path.join. Set TASTECHECK_INSTALLED_DIR to point the check at a different
// skills directory: another agent's, or a scratch copy to exercise the skip and
// the fail paths without touching the real installation.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const REPO_ROOT = path.join(__dirname, '..');
const SKILL_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck');
const REPO_LICENSE = path.join(REPO_ROOT, 'LICENSE');
const REPO_ATTRIBUTIONS = path.join(REPO_ROOT, 'ATTRIBUTIONS.md');
const DEFAULT_INSTALLED_SKILL_DIR = path.join(os.homedir(), '.config', 'opencode', 'skills', 'tastecheck');
const INSTALLED_SKILL_DIR = process.env.TASTECHECK_INSTALLED_DIR
  ? path.resolve(process.env.TASTECHECK_INSTALLED_DIR)
  : DEFAULT_INSTALLED_SKILL_DIR;

// Line endings are normalized: the repository checks out with either, and a
// document is its text, not its newline style.
const text = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

// Every file under a skill folder, keyed by its path relative to that folder
// with forward slashes, each mapped to the SHA-256 of its bytes, so two trees
// can be compared file by file and by content.
function digestTree(root) {
  const files = new Map();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      files.set(
        path.relative(root, full).split(path.sep).join('/'),
        crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex'),
      );
    }
  };
  walk(root);
  return files;
}

// The lines the copy has that the original does not, walked as a subsequence:
// every line of the original must appear in the copy, in order, or the copy is
// a rewrite of the original rather than a copy of it.
function linesAdded(original, copy) {
  const added = [];
  const missing = [];
  let at = 0;
  for (const line of copy) {
    if (at < original.length && original[at] === line) {
      at += 1;
      continue;
    }
    added.push(line);
  }
  return { added, missing: missing.concat(original.slice(at)) };
}

test('the skill folder carries its attribution, verbatim from the repository', () => {
  const licenseCopy = path.join(SKILL_DIR, 'LICENSE');
  const attributionsCopy = path.join(SKILL_DIR, 'ATTRIBUTIONS.md');

  assert.equal(text(licenseCopy), text(REPO_LICENSE),
    'skills/tastecheck/LICENSE must be the repository LICENSE byte for byte');

  const { added, missing } = linesAdded(text(REPO_ATTRIBUTIONS).split('\n'), text(attributionsCopy).split('\n'));
  assert.deepEqual(missing, [],
    'skills/tastecheck/ATTRIBUTIONS.md must carry every line of the repository ATTRIBUTIONS.md: it is a copy of it, not a rewrite');
  assert.ok(added.length <= 1,
    `the skill folder's ATTRIBUTIONS.md may add one line about being the copy inside the skill folder, nothing more; it added: ${JSON.stringify(added)}`);
  if (added.length === 1) {
    assert.match(added[0], /skills\/tastecheck\/ATTRIBUTIONS\.md/,
      'the one added line must say it is the copy that ships inside the skill folder, so it stays accurate wherever the file is read from');
  }

  console.log(`the skill folder carries the repository's LICENSE byte for byte and its ATTRIBUTIONS.md verbatim (${added.length} added line(s): ${JSON.stringify(added)})`);
});

test('the installed skill copy is byte-identical to the repository copy', (t) => {
  if (!fs.existsSync(INSTALLED_SKILL_DIR)) {
    t.skip(`no installed skill folder at ${INSTALLED_SKILL_DIR}: this machine has not installed the skill (a fresh clone, or another agent's skills directory), so the parity guard skips instead of failing. Set TASTECHECK_INSTALLED_DIR to point it at a skills directory.`);
    return;
  }

  const repo = digestTree(SKILL_DIR);
  const installed = digestTree(INSTALLED_SKILL_DIR);

  const onlyInRepo = [...repo.keys()].filter((rel) => !installed.has(rel));
  const onlyInstalled = [...installed.keys()].filter((rel) => !repo.has(rel));
  const differing = [...repo.keys()].filter((rel) => installed.has(rel) && installed.get(rel) !== repo.get(rel));

  assert.deepEqual(onlyInRepo, [],
    `files in skills/tastecheck/ that the installed copy at ${INSTALLED_SKILL_DIR} does not have, so the install is stale: ${onlyInRepo.join(', ')}`);
  assert.deepEqual(onlyInstalled, [],
    `files in the installed copy at ${INSTALLED_SKILL_DIR} that skills/tastecheck/ does not have: copy them back or delete them: ${onlyInstalled.join(', ')}`);
  assert.deepEqual(differing, [],
    `files whose installed copy is not the repository's, SHA-256 differs: ${differing.join(', ')}`);

  console.log(`the installed copy at ${INSTALLED_SKILL_DIR} is byte-identical to the repository copy: ${repo.size} files, SHA-256 equal on each`);
});
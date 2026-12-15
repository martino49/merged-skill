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
//  2. The installed copy is the repository copy: the file sets equal, and each
//     shared file's text equal once line endings are normalized (CRLF and bare
//     CR to LF), with the raw bytes still required to match wherever both sides
//     already agree on endings - so an added, removed or edited file on either
//     side fails by name instead of shipping silently the way v1's fix wave did.
//     Line endings are the one axis that is forgiven, and the reason is written
//     down next to the comparison: the repository checks out with either (a
//     CRLF clone happens), and a document is its text, not its newline style.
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

// The same document with every newline LF, CRLF and bare CR alike, so a file
// checked out CRLF and the same file installed LF are one text. It is the
// equality the parity claim makes: the installed copy carries what the
// repository carries, whatever either side's newline style.
const normalizedText = (file) => text(file).replace(/\r/g, '\n');

// Which line endings a file's bytes carry: 'lf' (every newline LF), 'crlf'
// (every newline CRLF), 'cr' (every newline CR), 'mixed' (some of each) or
// 'none' (no newline at all). Two sides that carry the same kind must be equal
// byte for byte, because nothing about the endings explains a difference - which
// is why the comparison keeps that assertion.
function endingKind(file) {
  const raw = fs.readFileSync(file);
  let lf = 0;
  let crlf = 0;
  for (let i = 0; i < raw.length; i += 1) {
    if (raw[i] !== 0x0a) {
      continue;
    }
    lf += 1;
    if (raw[i - 1] === 0x0d) {
      crlf += 1;
    }
  }
  if (lf === 0) {
    return raw.includes(0x0d) ? 'cr' : 'none';
  }
  if (crlf === lf) {
    return 'crlf';
  }
  return crlf === 0 ? 'lf' : 'mixed';
}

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

test('the installed skill copy carries the repository copy\'s text, byte for byte wherever the endings agree', (t) => {
  if (!fs.existsSync(INSTALLED_SKILL_DIR)) {
    t.skip(`no installed skill folder at ${INSTALLED_SKILL_DIR}: this machine has not installed the skill (a fresh clone, or another agent's skills directory), so the parity guard skips instead of failing. Set TASTECHECK_INSTALLED_DIR to point it at a skills directory.`);
    return;
  }

  const repo = digestTree(SKILL_DIR);
  const installed = digestTree(INSTALLED_SKILL_DIR);

  const onlyInRepo = [...repo.keys()].filter((rel) => !installed.has(rel));
  const onlyInstalled = [...installed.keys()].filter((rel) => !repo.has(rel));

  // Two buckets, because there are two claims to make. Where both sides carry
  // the same line endings the difference cannot be the endings, so the bytes
  // must be equal - a content drift fails there, loudly, on SHA-256. Where the
  // endings differ, the equality claim is made on the text: both sides must
  // carry the same document once CRLF and CR are folded to LF.
  const strictByte = [];
  const notSameText = [];
  const endingsOnly = [];
  let byteIdentical = 0;
  for (const rel of repo.keys()) {
    if (!installed.has(rel)) {
      continue;
    }
    if (repo.get(rel) === installed.get(rel)) {
      byteIdentical += 1;
      continue;
    }
    const side = (root) => path.join(root, ...rel.split('/'));
    const repoFile = side(SKILL_DIR);
    const installedFile = side(INSTALLED_SKILL_DIR);
    const repoEnding = endingKind(repoFile);
    const installedEnding = endingKind(installedFile);
    if (repoEnding === installedEnding) {
      strictByte.push(`${rel} (both ${repoEnding})`);
      continue;
    }
    if (normalizedText(repoFile) === normalizedText(installedFile)) {
      endingsOnly.push(`${rel} (repo ${repoEnding}, installed ${installedEnding})`);
      continue;
    }
    notSameText.push(rel);
  }

  assert.deepEqual(onlyInRepo, [],
    `files in skills/tastecheck/ that the installed copy at ${INSTALLED_SKILL_DIR} does not have, so the install is stale: ${onlyInRepo.join(', ')}`);
  assert.deepEqual(onlyInstalled, [],
    `files in the installed copy at ${INSTALLED_SKILL_DIR} that skills/tastecheck/ does not have: copy them back or delete them: ${onlyInstalled.join(', ')}`);
  assert.deepEqual(strictByte, [],
    `files whose installed copy is not the repository's, SHA-256 differs, while both carry the same line endings - so it is not the newline style: ${strictByte.join(', ')}`);
  assert.deepEqual(notSameText, [],
    `files whose installed copy is not the repository's text, line endings aside: ${notSameText.join(', ')}`);

  const endings = endingsOnly.length
    ? `; ${endingsOnly.length} differ only in line endings: ${endingsOnly.join(', ')}`
    : '';
  console.log(`the installed copy at ${INSTALLED_SKILL_DIR} carries the repository copy's text: ${repo.size} files, ${byteIdentical} byte-identical${endings}`);
});
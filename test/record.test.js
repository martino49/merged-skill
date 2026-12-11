'use strict';

// Task 10: the wiring record (skills/tastecheck/scripts/engine/record.js) and
// the edit hook (skills/tastecheck/scripts/hook.js), both ported from the
// vendored unslop skill with one rename: the state directory is the merged
// skill's own, .tastecheck/ (the record lives at .tastecheck/wiring.json), and
// the hook looks for that directory to know a project opted in.
//
// Scope, per the plan's interface split: this file proves record's own
// contract (snapshot location and shape; --check exits 2 and lists what went
// missing) and the hook's invocation and argument pass-through. It does NOT
// assert the detector CLI's exit codes, thresholds or SARIF - Task 11 owns
// those. The hook is only proved to run, to report what the detector found,
// and to honour --always; nothing here claims a verdict about its exit status.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO_ROOT = path.join(__dirname, '..');
const RECORD_SCRIPT = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine', 'record.js');
const CLI_SCRIPT = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'cli.js');
const HOOK_SCRIPT = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'hook.js');
const FIXTURE = path.join(__dirname, 'fixtures', 'project');
const FIXTURE_FILE = path.join('src', 'App.tsx');
const UPSTREAM_STATE_DIR = '.unslop-anything';

// An implemented impeccable port id: a rule the record can only validate against
// the ports registry, which is the whole point of the tests at the end of this
// file. all-caps-body is one of the eight the fork does not implement.
const PORTED_ID = 'all-caps-body';

const { extract } = require(RECORD_SCRIPT);

// The fixture project as a throwaway copy, so a run can record, edit and check
// inside it without touching the fixture itself. The copy itself runs before
// the caller's try, so it cleans up after itself: a cpSync failure rethrows
// with the half-made directory removed, or every caller would leak a temp dir
// it never got the chance to delete.
function fixtureCopy(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `tastecheck-record-${name}-`));
  try {
    fs.cpSync(FIXTURE, dir, { recursive: true });
  } catch (err) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw err;
  }
  return dir;
}

const runRecord = (cwd, args = []) =>
  spawnSync(process.execPath, [RECORD_SCRIPT, ...args], { cwd, encoding: 'utf8' });

// Through the front door: the record is step 10 of SKILL.md, and the command a
// person or a hook types is the CLI's.
const runCliRecord = (cwd, args = []) =>
  spawnSync(process.execPath, [CLI_SCRIPT, 'record', ...args], { cwd, encoding: 'utf8' });

const writeFile = (root, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), text);
};

// A throwaway project with a .tastecheck state directory the caller fills, so
// the record validates a real waiver the way a live project does. Everything
// under the OS temp directory, cleaned up by the caller's finally.
function waiverProject(name) {
  const root = fixtureCopy(name);
  fs.mkdirSync(path.join(root, '.tastecheck'), { recursive: true });
  return root;
}

const runHook = (payload, args = []) =>
  spawnSync(process.execPath, [HOOK_SCRIPT, ...args], {
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    encoding: 'utf8',
  });

const readWiring = (root) => JSON.parse(fs.readFileSync(path.join(root, '.tastecheck', 'wiring.json'), 'utf8'));

const at = (record, kind, value) =>
  (record.items || []).find((item) => item.kind === kind && item.value === value);

test('extract reads the fixture project\'s wiring: a link, a field, handlers, a test id, ids and a route', () => {
  const items = extract(fs.readFileSync(path.join(FIXTURE, FIXTURE_FILE), 'utf8'), FIXTURE_FILE);
  // extract() is the per-file reader: the file item itself is collect()'s, and
  // is asserted through the snapshot in the next test.
  assert.deepEqual(
    items.map((item) => `${item.kind} ${item.value}`).sort(),
    [
      'field query',
      'handler onClick openDrawer',
      'handler onClick save',
      'handler onChange setQuery',
      'handler onSubmit save',
      'id invoice-form',
      'id invoice-nav',
      'link /invoices/new',
      'route /invoices',
      'testid save-button',
    ].sort(),
  );
  // The fixture keeps at least one of every kind the snapshot is about, so a
  // silently broken matcher cannot pass this test by accident.
  for (const kind of ['link', 'field', 'handler', 'testid', 'id', 'route']) {
    assert.ok(items.some((item) => item.kind === kind), `the fixture has no ${kind} to snapshot`);
  }
});

test('record snapshots the wiring into .tastecheck/wiring.json, and not the upstream state dir', () => {
  const root = fixtureCopy('snapshot');
  try {
    const run = runRecord(root);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /Wiring recorded: 1 links, 1 fields, 4 handlers, 1 test ids, 2 ids, 1 routes, 1 files/);
    assert.match(run.stdout, /Saved to \.tastecheck[\\/]wiring\.json/);

    const record = readWiring(root);
    assert.equal(record.version, 1);
    assert.deepEqual(record.targets, ['.']);
    // Each kind lands in the snapshot with where it was.
    assert.deepEqual(at(record, 'link', '/invoices/new'), {
      kind: 'link', value: '/invoices/new', line: 9, file: 'src/App.tsx',
    });
    assert.equal(at(record, 'field', 'query').file, 'src/App.tsx');
    assert.equal(at(record, 'testid', 'save-button').line, 16);
    assert.equal(at(record, 'route', '/invoices').value, '/invoices');
    assert.equal(at(record, 'file', 'src/App.tsx').line, 1);
    // The snapshot never records the state directory it lives in.
    assert.ok(!record.items.some((item) => item.value.includes('wiring.json')),
      'the record walked its own state directory');
    assert.ok(!fs.existsSync(path.join(root, UPSTREAM_STATE_DIR)),
      'the port wrote the upstream state directory');

    // Right after recording, --check is clean: the record's own contract.
    const check = runRecord(root, ['--check']);
    assert.equal(check.status, 0, check.stdout);
    assert.match(check.stdout, /Wiring kept: 1\/1 links, 1\/1 fields, 4\/4 handlers/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('record --check exits 2 and lists the missing link by value and location', () => {
  const root = fixtureCopy('missing-link');
  try {
    assert.equal(runRecord(root).status, 0);
    const before = readWiring(root);
    assert.ok(at(before, 'link', '/invoices/new'), 'the fixture link was not recorded');

    // The link is deleted between the two snapshots: the treatment dropped it.
    const app = path.join(root, FIXTURE_FILE);
    fs.writeFileSync(app, fs.readFileSync(app, 'utf8').split(/\r?\n/).filter((line) => !line.includes('<a href=')).join('\n'));

    const lost = runRecord(root, ['--check']);
    assert.equal(lost.status, 2, `--check exited ${lost.status}, expected 2`);
    assert.match(lost.stdout, /Wiring kept: 0\/1 links/);
    assert.match(lost.stdout, /link\s+\/invoices\/new\s+was at src\/App\.tsx:9/,
      'the missing item is listed by value and by where it was');
    assert.match(lost.stdout, /Ask first/);

    const json = JSON.parse(runRecord(root, ['--check', '--json']).stdout);
    assert.deepEqual(json.missing.map((m) => `${m.kind} ${m.value}`), ['link /invoices/new']);
    assert.equal(json.missing[0].was[0], 'src/App.tsx:9');

    // Restoring the line takes --check back to clean, which is what the failure
    // message asks for.
    fs.cpSync(path.join(FIXTURE, FIXTURE_FILE), app);
    assert.equal(runRecord(root, ['--check']).status, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the hook runs the detector on the edited file and hands the findings back', () => {
  const root = fixtureCopy('hook-project');
  try {
    fs.mkdirSync(path.join(root, '.tastecheck'));
    const file = path.join(root, FIXTURE_FILE);
    const out = runHook({ tool_name: 'Edit', tool_input: { file_path: file } });
    const context = JSON.parse(out.stdout).hookSpecificOutput;
    assert.equal(context.hookEventName, 'PostToolUse');
    // The finding the detector really makes on this file, and the way out of a
    // false positive under the merged skill's own name.
    assert.match(context.additionalContext, /tastecheck checked App\.tsx after the edit: 1 finding\./);
    assert.match(context.additionalContext, /line 7, clickable-div \(noticeable\)/);
    assert.match(context.additionalContext, /tastecheck-ignore/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('--always passes through: the hook runs outside a project when it is given', () => {
  const root = fixtureCopy('hook-always');
  try {
    assert.ok(!fs.existsSync(path.join(root, '.tastecheck')), 'the fixture copy should not opt in');
    const file = path.join(root, FIXTURE_FILE);
    const quiet = runHook({ tool_input: { file_path: file } });
    assert.equal(quiet.stdout, '', 'without --always the hook stayed quiet outside a project');

    const forced = runHook({ tool_input: { file_path: file } }, ['--always']);
    const context = JSON.parse(forced.stdout).hookSpecificOutput;
    assert.equal(context.hookEventName, 'PostToolUse');
    assert.match(context.additionalContext, /clickable-div/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('the hook stays quiet on a clean file, a non-UI file, a missing file and a bad payload', () => {
  // Invocation behaviour only: no output means no findings handed back. Exit
  // codes and SARIF are Task 11's, so nothing is asserted about them here.
  const root = fixtureCopy('hook-quiet');
  try {
    fs.writeFileSync(path.join(root, 'Clean.html'), '<p>Saved</p>\n');
    fs.writeFileSync(path.join(root, 'notes.md'), 'Click handler on a div\n');
    for (const name of ['Clean.html', 'notes.md', 'gone.html']) {
      const out = runHook({ tool_input: { file_path: path.join(root, name) } }, ['--always']);
      assert.equal(out.stdout, '', `${name}: the hook reported something`);
    }
    for (const bad of ['not json', '{}', JSON.stringify({ tool_input: { file_path: 3 } })]) {
      const out = runHook(bad, ['--always']);
      assert.equal(out.stdout, '', `a ${JSON.stringify(bad)} payload was not ignored`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ---------- the registry the record validates against ----------

// The pre-edit snapshot is SKILL.md step 10, and it cannot refuse a project the
// detector itself scans happily: a waiver naming an implemented impeccable port
// (the eight ported rules) is a waiver the detector honours, so the record must
// validate against the same registry detect runs - the fork rules plus the
// ports - or every project carrying one is locked out of the step.
test('record accepts a context waiver of a ported rule id, through the front door', () => {
  const root = waiverProject('waiver-port');
  try {
    writeFile(root, '.tastecheck/context.md',
      '## Product\n\n- product: Ledger\n\n## Waivers\n\n'
      + `- ${PORTED_ID}: all-caps section headers are the brand voice\n`);

    const recorded = runCliRecord(root);
    assert.equal(recorded.status, 0, recorded.stderr);
    assert.match(recorded.stdout, /Wiring recorded/);
    assert.ok(fs.existsSync(path.join(root, '.tastecheck', 'wiring.json')),
      'the record must be written even when the project waived a ported rule');

    // And --check works right after it, which is step 11's check.
    const checked = runCliRecord(root, ['--check']);
    assert.equal(checked.status, 0, checked.stdout);
    assert.match(checked.stdout, /Wiring kept/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('record accepts a config ignoreRules entry naming a ported rule id, through the front door', () => {
  const root = waiverProject('waiver-port-config');
  try {
    writeFile(root, '.tastecheck/config.json', `{ "ignoreRules": ["${PORTED_ID}"] }\n`);

    const recorded = runCliRecord(root);
    assert.equal(recorded.status, 0, recorded.stderr);
    assert.match(recorded.stdout, /Wiring recorded/);
    assert.ok(fs.existsSync(path.join(root, '.tastecheck', 'wiring.json')));

    const checked = runCliRecord(root, ['--check']);
    assert.equal(checked.status, 0, checked.stdout);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('record still refuses a waiver naming a rule that is not in the registry, and names the id', () => {
  // The negative stays exactly what it was: a typo'd or invented id is an error
  // that names the id, because a waiver that silently waives nothing is worse
  // than one that fails.
  const root = waiverProject('waiver-unknown');
  try {
    writeFile(root, '.tastecheck/context.md', '## Waivers\n\n- not-a-real-rule-id: a typo\n');

    const recorded = runCliRecord(root);
    assert.equal(recorded.status, 1, recorded.stdout);
    assert.match(recorded.stderr, /Unknown rule|unknown rule/);
    assert.match(recorded.stderr, /not-a-real-rule-id/, 'the error must name the id it refused');
    assert.equal(fs.existsSync(path.join(root, '.tastecheck', 'wiring.json')), false,
      'a refused project must leave no record behind');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
'use strict';

// Task 11: the CLI and the CI contract. scripts/cli.js is the single front
// door (detect, record, hook, list-rules) and action.yml is the CI surface
// built on it. What is proved here is the contract those two surfaces make
// with a caller, end to end through the real CLI - no engine internals are
// mocked, so a promise the code does not keep fails here:
//
//  1. Exit codes: 0 clean, 1 unscanable target, 2 findings - and --fail-on
//     filters by severity without hiding what it filtered out.
//  2. SARIF 2.1.0: shape (version, results array), no partialFingerprints, a
//     clean scan still writes a real log, and an exit-1 scan can never be
//     read as a clean one (Review Focus #5).
//  3. Stale waivers: --report-unused-ignores exits 2 on a waiver that no
//     longer swallows anything - inline comment, config ignoreRules and
//     context brand waiver alike - and stays silent on a live one (Review
//     Focus #3).
//  4. A reason-less inline ignore is refused, and its behaviour without the
//     flag is exactly what it was (parity).
//  5. The hook runs through the CLI, so it scans with the full registry: a
//     web slop fixture now reports a ported rule id.
//
// Node 18, zero dependencies, Windows-safe: every path is built with
// path.join, every subprocess is node with no shell, and the fixtures are
// throwaway copies under the OS temp directory, so the committed fixtures are
// only ever read.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const REPO_ROOT = path.join(__dirname, '..');
const ENGINE_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine');
const CLI = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'cli.js');
const HOOK = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'hook.js');
const PORTS_MODULE = path.join(ENGINE_DIR, 'rules-impeccable.mjs');
const WEB_FIXTURES = path.join(__dirname, 'fixtures', 'web');
const PROJECT_FIXTURE = path.join(__dirname, 'fixtures', 'project');
const CONTEXT_FIXTURE = path.join(__dirname, 'fixtures', 'context');

const { rules: forkRules, scan } = require(path.join(ENGINE_DIR, 'detect.js'));
const portsPromise = import(pathToFileURL(PORTS_MODULE).href);

// The eight implemented impeccable ports (Task 6): a rule id from this list
// can only reach a scan through the ports loader, which the hook now goes
// through the CLI to reach.
const PORTED_IDS = [
  'overused-font', 'ai-color-palette', 'icon-tile-stack', 'gray-on-color',
  'side-tab', 'border-accent-on-rounded', 'oversized-h1', 'all-caps-body',
];
const FORK_RULE_IDS = new Set(forkRules.map((rule) => rule.id));
const SEVERITY_RANK = { critical: 0, noticeable: 1, minor: 2 };

// The all-caps body copy the ported all-caps-body rule needs: a text node of
// 80+ letters that is at least 90% capitals.
const CAPS_COPY = 'WE BUILD SOFTWARE THAT HELPS TEAMS COLLABORATE ACROSS TIMEZONES AND SHIP FASTER THAN EVER BEFORE ANYWHERE';

const runCli = (args, options = {}) =>
  spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, ...options });

const runHook = (payload, args = []) =>
  spawnSync(process.execPath, [HOOK, ...args], {
    input: typeof payload === 'string' ? payload : JSON.stringify(payload),
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });

// A throwaway project in the OS temp directory, copied from a committed
// fixture, so a run can edit inside it without touching the fixture.
function fixtureCopy(from, name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `tastecheck-cli-${name}-`));
  fs.cpSync(from, dir, { recursive: true });
  return dir;
}

const write = (root, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), text);
};

// A small project with one source file, the way a scan target is set up: no
// package.json of its own, so the platform gate reads the same "unknown" a
// fresh checkout would.
function slopProject(name, body) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `tastecheck-cli-${name}-`));
  write(root, 'src/Note.tsx', body);
  return root;
}

const CLEAN_COMPONENT = (caps) => `export default function Note() {
  return (
    <section className="px-6 py-10">
      <p>${caps ? CAPS_COPY : 'One dashboard for every edge location your team owns.'}</p>
    </section>
  );
}
`;

// The live/stale pair for inline directives: the same file with and without
// the pattern the directive names, so "used" and "stale" are proved against
// each other rather than argued.
const INLINE_STALE = CLEAN_COMPONENT(false).replace(
  '      <p>One dashboard',
  '      {/* tastecheck-ignore all-caps-body: marketing caps are the house voice */}\n      <p>One dashboard',
);
const INLINE_LIVE = CLEAN_COMPONENT(true).replace(
  '      <p>' + CAPS_COPY,
  '      {/* tastecheck-ignore all-caps-body: marketing caps are the house voice */}\n      <p>' + CAPS_COPY,
);
const INLINE_REASONLESS = CLEAN_COMPONENT(true).replace(
  '      <p>' + CAPS_COPY,
  '      {/* tastecheck-ignore all-caps-body */}\n      <p>' + CAPS_COPY,
);

// The exit code the --fail-on threshold implies for the findings a scan found:
// a finding fails when its rank is at most the threshold's rank.
const expectedCode = (findings, failOn) =>
  findings.some((finding) => SEVERITY_RANK[finding.severity] <= SEVERITY_RANK[failOn]) ? 2 : 0;

const jsonOf = (run) => JSON.parse(run.stdout);

// ---------- 1. the exit-code matrix, through the CLI ----------

test('the exit-code matrix: 0 clean, 2 findings, 1 unscanable', () => {
  const clean = runCli(['detect', path.join(WEB_FIXTURES, 'clean')]);
  assert.equal(clean.status, 0, clean.stderr);
  // The fixture count is the port fixtures' own pair count: one pair per
  // implemented port, so a batch that ports rules and adds pairs moves it. The
  // authored batch (Task V3-8) added four clean pairs with it.
  assert.match(clean.stdout, /found nothing in 48 files/);

  const findings = runCli(['detect', path.join(WEB_FIXTURES, 'slop')]);
  assert.equal(findings.status, 2);
  assert.match(findings.stdout, /\d+ findings in \d+ of 48 files/);

  // An unscanable target two ways: a path that is not there, and a directory
  // that holds no supported source at all. Neither may read as a pass.
  const missing = runCli(['detect', path.join(WEB_FIXTURES, 'no-such-dir')]);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Cannot read/);

  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-empty-'));
  fs.writeFileSync(path.join(empty, 'notes.txt'), 'no source here\n');
  const nothing = runCli(['detect', empty]);
  assert.equal(nothing.status, 1, nothing.stdout);
  assert.match(nothing.stderr, /The scan checked nothing/);
});

test('--fail-on filters by severity, and the filtered-out findings are still printed', () => {
  // overused-font-slop.tsx holds two minor findings and nothing above them,
  // so the three thresholds land on three different answers.
  const target = path.join(WEB_FIXTURES, 'slop', 'overused-font-slop.tsx');
  const codes = {};
  for (const failOn of ['critical', 'noticeable', 'minor']) {
    const run = runCli(['detect', target, '--json', '--fail-on', failOn]);
    const result = jsonOf(run);
    codes[failOn] = run.status;
    assert.deepEqual(result.findings.map((finding) => finding.rule).sort(), ['default-font', 'overused-font']);
    assert.equal(run.status, expectedCode(result.findings, failOn), `exit code must match the threshold for ${failOn}`);
  }
  assert.deepEqual(codes, { critical: 0, noticeable: 0, minor: 2 });
});

test('the whole slop fixture exercises the matrix end to end: every threshold agrees with the findings', () => {
  const target = path.join(WEB_FIXTURES, 'slop');
  const seen = new Set();
  for (const failOn of ['critical', 'noticeable', 'minor']) {
    const run = runCli(['detect', target, '--json', '--fail-on', failOn]);
    const result = jsonOf(run);
    assert.equal(run.status, expectedCode(result.findings, failOn));
    seen.add(run.status);
  }
  // Non-vacuity: the fixture really does straddle the boundary, so both a
  // passing and a failing threshold were observed.
  assert.deepEqual([...seen].sort(), [0, 2]);
});

// ---------- 2. the SARIF 2.1.0 shape ----------

test('a clean scan still writes a real SARIF log: empty results, successful invocation, no fingerprints', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-sarif-'));
  const log = path.join(dir, 'clean.sarif');
  const run = runCli(['detect', path.join(WEB_FIXTURES, 'clean'), '--sarif', log]);
  assert.equal(run.status, 0, run.stderr);
  assert.ok(fs.existsSync(log), 'a clean scan must still write its log');

  const sarif = JSON.parse(fs.readFileSync(log, 'utf8'));
  assert.equal(sarif.version, '2.1.0');
  assert.equal(sarif.runs.length, 1);
  const [invocation] = sarif.runs[0].invocations;
  assert.ok(Array.isArray(sarif.runs[0].results));
  assert.equal(sarif.runs[0].results.length, 0, 'a clean scan reports an empty results array');
  assert.equal(invocation.executionSuccessful, true);
  assert.ok(invocation.toolExecutionNotifications === undefined, 'a clean scan carries no failure notification');
  assert.ok(sarif.runs[0].tool.driver.rules.length > 0, 'the log is not vacuous: the driver declares the registry');
  // partialFingerprints must never appear: GitHub would read a stale
  // fingerprint as the same finding on a different line.
  assert.equal(JSON.stringify(sarif).includes('partialFingerprints'), false);
});

test('a findings scan writes an uploadable SARIF log: results resolve against the driver rules', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-sarif-'));
  const log = path.join(dir, 'slop.sarif');
  const run = runCli(['detect', path.join(WEB_FIXTURES, 'slop'), '--sarif', log]);
  assert.equal(run.status, 2, run.stderr);

  const sarif = JSON.parse(fs.readFileSync(log, 'utf8'));
  const [invocation] = sarif.runs[0].invocations;
  assert.equal(invocation.executionSuccessful, true);
  assert.equal(sarif.runs[0].results.length > 0, true);
  const declared = new Set(sarif.runs[0].tool.driver.rules.map((rule) => rule.id));
  for (const result of sarif.runs[0].results) {
    assert.ok(declared.has(result.ruleId), `result names ${result.ruleId}, which the driver does not declare`);
    assert.equal(typeof result.ruleIndex, 'number');
    assert.ok(result.locations[0].physicalLocation.region.startLine > 0);
  }
  // The ported rules ran too: a web fixture's log names ported ids, and they
  // are declared with a ruleIndex like any other rule.
  const reported = new Set(sarif.runs[0].results.map((result) => result.ruleId));
  assert.ok([...reported].some((id) => PORTED_IDS.includes(id)), 'the log should carry at least one ported rule id');
  assert.equal(JSON.stringify(sarif).includes('partialFingerprints'), false);
});

test('an unscanable target never yields a clean-looking SARIF log', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-sarif-'));

  // A target that exists but holds no supported source: the log is written,
  // and it says the invocation failed.
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-sarif-empty-'));
  fs.writeFileSync(path.join(empty, 'notes.txt'), 'no source here\n');
  const wrote = path.join(dir, 'empty.sarif');
  const emptyRun = runCli(['detect', empty, '--sarif', wrote]);
  assert.equal(emptyRun.status, 1);
  assert.ok(fs.existsSync(wrote), 'the log is still written for a scanned-but-nothing target');
  const emptySarif = JSON.parse(fs.readFileSync(wrote, 'utf8'));
  assert.equal(emptySarif.runs[0].invocations[0].executionSuccessful, false);
  assert.ok(emptySarif.runs[0].invocations[0].toolExecutionNotifications.length > 0);
  assert.equal(emptySarif.runs[0].results.length, 0);
  // An empty results array plus a failed invocation is the one shape a
  // consumer must not read as "clean and successful".
  assert.equal(JSON.stringify(emptySarif).includes('executionSuccessful":true'), false);

  // A target that is not there at all: no log is written, so a stale file
  // from an earlier run can never be mistaken for this scan's result.
  const missing = path.join(dir, 'missing.sarif');
  const missingRun = runCli(['detect', path.join(WEB_FIXTURES, 'no-such-dir'), '--sarif', missing]);
  assert.equal(missingRun.status, 1);
  assert.equal(fs.existsSync(missing), false, 'an unscanable path must leave no log behind');
});

test('--sarif to stdout stays parseable on exit 2', () => {
  const run = runCli(['detect', path.join(WEB_FIXTURES, 'slop'), '--sarif']);
  assert.equal(run.status, 2);
  const sarif = JSON.parse(run.stdout);
  assert.equal(sarif.version, '2.1.0');
  assert.ok(sarif.runs[0].results.length > 0);
});

// A stale waiver exits 2 with zero findings, so the SARIF log's empty results
// array is the only thing a code-scanning consumer would see. It must not
// read as a clean run: executionSuccessful false plus a notification naming
// the stale waivers, exactly like the unscanable-target log below.
test('a stale-waiver SARIF log never reads as clean: failed invocation, empty results, named notification', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-sarif-stale-'));
  let stale = null;
  let refused = null;
  try {
    stale = slopProject('stale-sarif', INLINE_STALE);
    const log = path.join(dir, 'stale.sarif');
    const run = runCli(['detect', stale, '--sarif', log, '--report-unused-ignores']);
    assert.equal(run.status, 2, run.stderr);
    assert.ok(fs.existsSync(log), 'the log is written even when the exit comes from the waiver audit');

    const sarif = JSON.parse(fs.readFileSync(log, 'utf8'));
    assert.equal(sarif.version, '2.1.0');
    assert.equal(sarif.runs[0].results.length, 0, 'the stale waiver is not a code finding: no results');
    const [invocation] = sarif.runs[0].invocations;
    assert.equal(invocation.executionSuccessful, false, 'a run the CLI exits 2 on must not claim a successful invocation');
    assert.ok(Array.isArray(invocation.toolExecutionNotifications) && invocation.toolExecutionNotifications.length > 0,
    'the failed invocation must carry a notification');
    const text = JSON.stringify(invocation.toolExecutionNotifications);
    assert.match(text, /no longer swallow any finding/, 'the notification names the stale-waiver problem');
    assert.equal(JSON.stringify(sarif).includes('executionSuccessful":true'), false);

    // A refused reason-less ignore is bad input (exit 1): its log fails too.
    refused = slopProject('refused-sarif', INLINE_REASONLESS);
    const refusedLog = path.join(dir, 'refused.sarif');
    const refusedRun = runCli(['detect', refused, '--sarif', refusedLog, '--report-unused-ignores']);
    assert.equal(refusedRun.status, 1, refusedRun.stderr);
    const refusedSarif = JSON.parse(fs.readFileSync(refusedLog, 'utf8'));
    assert.equal(refusedSarif.runs[0].invocations[0].executionSuccessful, false);
    assert.match(JSON.stringify(refusedSarif.runs[0].invocations[0].toolExecutionNotifications), /refused \(no reason\)/);
  } finally {
    // Both the log directory and the two throwaway projects are this test's
    // own temp: the fix-wave's temp-leak rule applies to the test it added too.
    fs.rmSync(dir, { recursive: true, force: true });
    if (stale) fs.rmSync(stale, { recursive: true, force: true });
    if (refused) fs.rmSync(refused, { recursive: true, force: true });
  }
});

// ---------- 3. stale waivers ----------

test('a stale inline ignore exits 2 even with zero findings, and a live one exits 0', () => {
  const stale = slopProject('stale-inline', INLINE_STALE);
  const staleRun = runCli(['detect', stale, '--report-unused-ignores', '--json']);
  assert.equal(staleRun.status, 2, staleRun.stderr);
  const staleResult = jsonOf(staleRun);
  assert.equal(staleResult.findings.length, 0, 'the exit must come from the stale waiver, not from a finding');
  assert.equal(staleResult.filesScanned, 1);
  assert.equal(staleResult.unusedIgnores.length, 1);
  assert.equal(staleResult.unusedIgnores[0].kind, 'inline');
  assert.equal(staleResult.unusedIgnores[0].stale, true);
  assert.deepEqual(staleResult.unusedIgnores[0].rules, ['all-caps-body']);
  assert.match(staleRun.stderr, /1 ignore waiver no longer swallows any finding/);
  assert.match(staleRun.stderr, /all-caps-body: marketing caps are the house voice/);

  // The same file with the pattern present: the directive swallowed the
  // finding, so nothing is stale and the run is clean.
  const live = slopProject('live-inline', INLINE_LIVE);
  const liveRun = runCli(['detect', live, '--report-unused-ignores', '--json']);
  assert.equal(liveRun.status, 0, liveRun.stderr);
  const liveResult = jsonOf(liveRun);
  assert.equal(liveResult.findings.length, 0, 'the live directive swallowed the finding');
  assert.deepEqual(liveResult.unusedIgnores, []);
});

test('the whole directory reports every stale waiver at once, once', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-mixed-'));
  write(root, 'src/Stale.tsx', INLINE_STALE);
  write(root, 'src/Live.tsx', INLINE_LIVE);
  write(root, 'src/Plain.tsx', CLEAN_COMPONENT(false));
  const run = runCli(['detect', root, '--report-unused-ignores', '--json']);
  assert.equal(run.status, 2, run.stderr);
  const result = jsonOf(run);
  // Overlapping targets (the directory, then the file inside it) read the same
  // file twice: the stale waiver is reported once, and the live one never.
  const again = runCli(['detect', root, path.join(root, 'src', 'Stale.tsx'), '--report-unused-ignores', '--json']);
  const second = jsonOf(again);
  assert.deepEqual(
    second.unusedIgnores.map((entry) => `${path.basename(entry.file)}:${entry.line}`),
    result.unusedIgnores.map((entry) => `${path.basename(entry.file)}:${entry.line}`),
  );
  assert.equal(result.unusedIgnores.length, 1);
  assert.match(path.basename(result.unusedIgnores[0].file), /Stale\.tsx/);
});

test('a stale config ignoreRules waiver exits 2 with zero findings, a used one exits 0', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-cli-config-'));
  write(root, '.tastecheck/config.json', '{ "ignoreRules": ["overused-font", "default-font"] }\n');
  write(root, 'src/Hero.tsx', CLEAN_COMPONENT(false));
  const staleRun = runCli(['detect', root, '--report-unused-ignores', '--json']);
  assert.equal(staleRun.status, 2, staleRun.stderr);
  const stale = jsonOf(staleRun);
  assert.equal(stale.findings.length, 0);
  assert.equal(stale.unusedIgnores.length, 2);
  for (const entry of stale.unusedIgnores) {
    assert.equal(entry.kind, 'config');
    assert.equal(entry.stale, true);
  }
  assert.deepEqual(stale.unusedIgnores.map((entry) => entry.rules[0]).sort(), ['default-font', 'overused-font']);
  assert.match(staleRun.stderr, /config\s+.*config\.json/);

  // The same project with the pattern the two rules name: both waivers earn
  // their place and the run is clean.
  write(root, 'src/Hero.tsx', `export default function Hero() {
  return (
    <main className="px-6">
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap" rel="stylesheet" />
      <h1 className="text-5xl">Zones</h1>
      <p>One dashboard for every edge location your team owns.</p>
    </main>
  );
}
`);
  const liveRun = runCli(['detect', root, '--report-unused-ignores', '--json']);
  assert.equal(liveRun.status, 0, liveRun.stderr);
  assert.deepEqual(jsonOf(liveRun).unusedIgnores, []);
});

test('a context brand waiver is audited like any other: live passes, stale fails', () => {
  const live = fixtureCopy(CONTEXT_FIXTURE, 'context-live');
  const liveRun = runCli(['detect', live, '--report-unused-ignores', '--json']);
  // The fixture still fires hover-no-focus, so the exit is 2 from that
  // finding; the point is that the clickable-div waiver is not called stale.
  assert.equal(liveRun.status, 2, liveRun.stderr);
  const liveResult = jsonOf(liveRun);
  assert.ok(liveResult.findings.some((finding) => finding.rule === 'hover-no-focus'));
  assert.deepEqual(liveResult.unusedIgnores, [], 'the live waiver must not be reported');

  // The same project with the clickable div made plain: the waiver no longer
  // swallows anything, and the audit names it with its reason and its file.
  const stale = fixtureCopy(CONTEXT_FIXTURE, 'context-stale');
  const appFile = path.join(stale, 'src', 'App.tsx');
  fs.writeFileSync(appFile, fs.readFileSync(appFile, 'utf8').replace('onClick={openDrawer}', ''));
  const staleRun = runCli(['detect', stale, '--report-unused-ignores', '--json']);
  assert.equal(staleRun.status, 2, staleRun.stderr);
  const staleResult = jsonOf(staleRun);
  const entry = staleResult.unusedIgnores.find((candidate) => candidate.kind === 'context');
  assert.ok(entry, 'the context waiver must be reported');
  assert.deepEqual(entry.rules, ['clickable-div']);
  assert.match(entry.reason, /drawer surface is a div by design/);
  assert.match(path.basename(entry.file), /context\.md/);
  assert.match(staleRun.stderr, /the drawer surface is a div by design/);
});

test('a project with no waivers is clean under --report-unused-ignores', () => {
  const root = slopProject('no-waivers', CLEAN_COMPONENT(false));
  const run = runCli(['detect', root, '--report-unused-ignores', '--json']);
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(jsonOf(run).unusedIgnores, []);
});

// ---------- 4. a reason-less inline ignore ----------

test('a reason-less inline ignore is refused, and without the flag it behaves exactly as before', () => {
  const root = slopProject('reasonless', INLINE_REASONLESS);
  const refused = runCli(['detect', root, '--report-unused-ignores']);
  assert.equal(refused.status, 1, refused.stderr);
  assert.match(refused.stderr, /refused \(no reason\)/);
  assert.match(refused.stderr, /tastecheck-ignore all-caps-body has no reason/);

  // Parity: the ordinary scan path is unchanged - the directive still
  // silences the line it always silenced.
  const plain = runCli(['detect', root]);
  assert.equal(plain.status, 0, plain.stderr);
  assert.match(plain.stdout, /found nothing in 1 file/);

  // The same directive with a reason is honoured, not refused.
  const reasoned = slopProject('reasoned', INLINE_LIVE);
  const reasonedRun = runCli(['detect', reasoned, '--report-unused-ignores']);
  assert.equal(reasonedRun.status, 0, reasonedRun.stderr);
});

// ---------- 5. the hook runs through the CLI, ports included ----------

test('the hook reports a ported rule id on a web slop fixture, through the CLI', async () => {
  const { impeccablePorts } = await portsPromise;
  const ported = new Set(PORTED_IDS);
  for (const port of impeccablePorts) {
    if (typeof port.match === 'function') ported.add(port.id);
  }
  const fixture = path.join(WEB_FIXTURES, 'slop', 'all-caps-body-slop.tsx');
  const run = runHook({ tool_input: { file_path: fixture } }, ['--always']);
  assert.equal(run.status, 0, run.stderr);
  const output = JSON.parse(run.stdout);
  const context = output.hookSpecificOutput.additionalContext;
  assert.match(context, /tastecheck checked all-caps-body-slop\.tsx/);
  const reported = [...context.matchAll(/- line \d+, ([\w-]+) \(/g)].map((m) => m[1]);
  assert.ok(reported.length > 0, 'the hook reported no finding at all');
  assert.ok(reported.some((id) => ported.has(id)), `no ported rule id in ${reported.join(', ')}`);
  assert.ok(reported.some((id) => !FORK_RULE_IDS.has(id)), 'a fork-only scan would have reported nothing here');
  // The same scan through the front door's own hook command.
  const viaCli = spawnSync(process.execPath, [CLI, 'hook', '--always'], {
    input: JSON.stringify({ tool_input: { file_path: fixture } }),
    encoding: 'utf8',
  });
  assert.equal(viaCli.status, 0, viaCli.stderr);
  assert.equal(JSON.parse(viaCli.stdout).hookSpecificOutput.additionalContext, context);
});

test('the hook stays quiet on a clean file and on anything that is not source', () => {
  const clean = runHook({ tool_input: { file_path: path.join(WEB_FIXTURES, 'clean', 'all-caps-body-clean.tsx') } }, ['--always']);
  assert.equal(clean.status, 0);
  assert.equal(clean.stdout, '');

  const notSource = runHook({ tool_input: { file_path: path.join(REPO_ROOT, 'package.json') } }, ['--always']);
  assert.equal(notSource.status, 0);
  assert.equal(notSource.stdout, '');
});

// ---------- the dispatch surface ----------

test('record runs through the CLI: snapshot, then --check, then a dropped link fails the check', () => {
  const root = fixtureCopy(PROJECT_FIXTURE, 'record');
  const recorded = runCli(['record'], { cwd: root });
  assert.equal(recorded.status, 0, recorded.stderr);
  assert.match(recorded.stdout, /Wiring recorded/);
  assert.ok(fs.existsSync(path.join(root, '.tastecheck', 'wiring.json')));

  const checked = runCli(['record', '--check'], { cwd: root });
  assert.equal(checked.status, 0, checked.stderr);

  const appFile = path.join(root, 'src', 'App.tsx');
  const dropped = fs.readFileSync(appFile, 'utf8').replace('<a href="/invoices/new">New invoice</a>', '<span>New invoice</span>');
  fs.writeFileSync(appFile, dropped);
  const after = runCli(['record', '--check'], { cwd: root });
  assert.equal(after.status, 2, after.stdout);
  assert.match(after.stdout, /Missing:/);
  assert.match(after.stdout, /link\s+\/invoices\/new/);
});

test('list-rules prints the registry, and --all adds the ports', () => {
  const plain = runCli(['list-rules']);
  assert.equal(plain.status, 0, plain.stderr);
  for (const id of FORK_RULE_IDS) {
    assert.ok(plain.stdout.includes(id), `list-rules is missing ${id}`);
  }
  assert.equal(plain.stdout.includes('overused-font'), false);

  const all = runCli(['list-rules', '--all']);
  assert.equal(all.status, 0, all.stderr);
  assert.match(all.stdout, /overused-font/);
  // 45 forked rules plus the implemented ports plus the authored ones: a batch
  // updates this one number, as it updates the README's count of the same thing.
  assert.match(all.stdout, /109 implemented/);
});

test('the front door names its commands and refuses anything else', () => {
  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage: tastecheck <command>/);
  // The version the front door prints is the package's, and the engine keeps
  // its own copy for a skill folder shipped without this package.json.
  const version = runCli(['--version']);
  assert.equal(version.status, 0);
  assert.equal(version.stdout.trim(), JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8')).version);

  for (const args of [['bogus'], []]) {
    const run = runCli(args);
    assert.equal(run.status, 1, `no command should exit 1: ${args.join(' ')}`);
    assert.match(run.stderr, /Unknown command/);
  }

  const detectHelp = runCli(['detect', '--help']);
  assert.equal(detectHelp.status, 0);
  assert.match(detectHelp.stdout, /--report-unused-ignores/);
});

test('scan() as a module keeps its default result shape: the audit only rides along when asked for', () => {
  const target = path.join(WEB_FIXTURES, 'clean');
  const plain = scan([target], {});
  assert.equal('unusedIgnores' in plain, false);
  const audited = scan([target], { reportUnusedIgnores: true });
  assert.deepEqual(audited.unusedIgnores, []);
  assert.equal(audited.filesScanned, plain.filesScanned);
});

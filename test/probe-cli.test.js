'use strict';

// Task V2-9: the probe's CLI surface, proved end to end through the real CLI.
//
//  1. `tastecheck probe` prints the injectable snippet (the engine's own
//     probe.js, so it cannot drift from what --probe-file validates against)
//     plus the protocol, and exits 0. It scans nothing.
//  2. `tastecheck detect --probe-file <run.json>` folds one captured probe run
//     into the detector's findings as first-class findings: same shape, same
//     emitters, same exit codes, every finding marked browser-sourced and
//     citing the run's viewport. Probe-only findings exit 2, a clean run
//     exits 0, and a file that is not probe output exits 1 naming the file
//     and the problem.
//  3. The mapping from probe keys to probe-sourced ids (documented in
//     reference/rendered.md) is pinned here, and the two rows the captured
//     fixtures do not trip are proved against real probe output from the
//     shim's DOMs, mutated the honest way - the DOM is changed, then really
//     probed, never a hand-typed result.
//
// Node 18, zero dependencies, Windows-safe: subprocesses are node with no
// shell, and the mutated inputs are throwaway copies under the OS temp
// directory, so the committed fixtures are only ever read.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO_ROOT = path.join(__dirname, '..');
const ENGINE_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine');
const CLI = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'cli.js');
const PROBE_FILE = path.join(ENGINE_DIR, 'probe.js');
const SLOP_RUN = path.join(__dirname, 'fixtures', 'probe', 'slop-result.json');
const CLEAN_RUN = path.join(__dirname, 'fixtures', 'probe', 'clean-result.json');
const CODE_SLOP = path.join(REPO_ROOT, 'test', 'fixtures', 'web', 'slop', 'all-caps-body-slop.tsx');

const { rules: forkRules } = require(path.join(ENGINE_DIR, 'detect.js'));
const { readProbeResult, probeFindings, probeRuleRecords, PROBE_RULES } = require(path.join(ENGINE_DIR, 'probe-findings.js'));
const probe = require(path.join(ENGINE_DIR, 'probe.js'));
const { buildSlopDom, el, R, SLOP_OPTIONS } = require('./dom-shim.js');

const runCli = (args, options = {}) =>
  spawnSync(process.execPath, [CLI, ...args], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, ...options });

const jsonOf = (run) => JSON.parse(run.stdout);

// The way the engine displays a probe file: the path as given, separators
// normalized, so a Windows path reads the same in --json and in a SARIF URI.
const asDisplayed = (file) => file.split(path.sep).join('/');

// The mapping table as rendered.md documents it: seventeen probe-sourced ids,
// none of them registry rules.
const MAPPED_IDS = [
  'probe:unnamed-control',
  'probe:small-target',
  'probe:positive-tabindex',
  'probe:image-no-alt',
  'probe:heading-structure',
  'probe:duplicate-name',
  'probe:clickable-non-control',
  'probe:clipped-text',
  'probe:page-overflow',
  'probe:color-only-meaning',
  'probe:tooltip-inside-control',
  'probe:tooltip-off-control',
  'probe:tiny-text',
  'probe:low-contrast',
  'probe:contrast-unchecked',
  'probe:vocab-in-copy',
  'probe:question-in-copy',
];

// The ids the captured slop run trips: every key that carries a tell. The two
// it does not (its h1 count is 1 and its insideControl count is 0) are proved
// against real mutated-DOM captures further down.
const SLOP_FIRED_IDS = MAPPED_IDS.filter((id) => id !== 'probe:heading-structure' && id !== 'probe:tooltip-inside-control');

// ---------- 1. the probe command ----------

test('tastecheck probe prints the injectable snippet and the protocol, and exits 0', () => {
  const run = runCli(['probe']);
  assert.equal(run.status, 0, run.stderr);
  // The snippet is the engine's own probe source, printed verbatim: what a
  // session pastes is what the detector's --probe-file expects.
  assert.ok(run.stdout.includes(fs.readFileSync(PROBE_FILE, 'utf8')), 'probe must print the engine\'s probe.js verbatim');
  assert.match(run.stdout, /window\.tastecheckProbe\(options\)/);
  // The protocol: the four widths, the dark second run, zoom, the options,
  // and the read-only rule.
  for (const phrase of ['375', '768', '1280', '1920', 'dark-mode second run', '200% zoom', 'root', 'vocab', 'minTarget', 'A hit is a lead']) {
    assert.ok(run.stdout.includes(phrase), `probe output should mention ${phrase}`);
  }
  assert.match(run.stdout, /--probe-file/);
  // Nothing was scanned: the command reports no findings and no scan.
  // The protocol mentions "probe findings" as a concept and "(findings -> 2)"
  // as an exit code note, but no actual finding objects or scan results.
  assert.equal(run.stdout.includes('found'), false, 'probe scans nothing, so it reports no "found" scan results');
  assert.equal(run.stdout.includes('files'), false);

  const help = runCli(['--help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /\bprobe\b/, 'the front door must name the probe command');
});

// ---------- 2. probe-only runs through detect ----------

test('a probe-only slop run exits 2 with browser-sourced findings (--json)', () => {
  const run = runCli(['detect', '--probe-file', SLOP_RUN, '--json']);
  assert.equal(run.status, 2, run.stderr);
  const result = jsonOf(run);
  assert.equal(result.probeFile, SLOP_RUN);
  assert.equal(result.filesScanned, 0, 'a probe-only run reads no source');
  assert.equal(result.unreadable.length, 0);
  // One finding per element or record the probe listed: 16 from this run.
  assert.equal(result.findings.length, 16, `expected 16 probe findings, got ${result.findings.length}`);
  for (const finding of result.findings) {
    assert.match(finding.rule, /^probe:/, `a probe finding must carry a probe-sourced id, got ${finding.rule}`);
    assert.equal(finding.source, 'browser', `${finding.rule}: must be marked browser-sourced`);
    assert.deepEqual(finding.viewport, [1280, 800], `${finding.rule}: must cite the run's viewport`);
    assert.equal(finding.file, asDisplayed(SLOP_RUN), `${finding.rule}: must cite the probe file`);
    assert.equal(finding.line, 1);
    assert.ok(finding.message && finding.fix, `${finding.rule}: message and fix are required`);
    assert.ok(['noticeable', 'minor'].includes(finding.severity), `${finding.rule}: severity ${finding.severity} is not one the registry uses`);
  }
  const ids = [...new Set(result.findings.map((finding) => finding.rule))].sort();
  assert.deepEqual(ids, [...SLOP_FIRED_IDS].sort());
  // The two rows this run cannot trip stay silent, and the evidence rides:
  assert.ok(result.findings.some((f) => f.rule === 'probe:page-overflow' && /120px wider than the 1280px viewport/.test(f.message)));
  assert.ok(result.findings.some((f) => f.rule === 'probe:low-contrast' && f.snippet.includes('2.96') === false && /2\.96:1/.test(f.message)));
});

test('a probe-only clean run exits 0 with no findings (--json)', () => {
  const run = runCli(['detect', '--probe-file', CLEAN_RUN, '--json']);
  assert.equal(run.status, 0, run.stderr);
  const result = jsonOf(run);
  assert.equal(result.filesScanned, 0);
  assert.deepEqual(result.findings, [], 'the clean run carries informational keys only, no findings');
  assert.equal(result.probeFile, CLEAN_RUN);
});

// ---------- 3. the SARIF surface ----------

test('SARIF marks probe findings browser-sourced and declares their ids in the driver', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-sarif-'));
  try {
    const log = path.join(dir, 'run.sarif');
    const run = runCli(['detect', '--probe-file', SLOP_RUN, '--sarif', log]);
    assert.equal(run.status, 2, run.stderr);
    const sarif = JSON.parse(fs.readFileSync(log, 'utf8'));
    assert.equal(sarif.version, '2.1.0');
    const [invocation] = sarif.runs[0].invocations;
    assert.equal(invocation.executionSuccessful, true, 'a findings run is a successful invocation, like a code scan with findings');
    assert.equal(sarif.runs[0].results.length, 16);
    for (const result of sarif.runs[0].results) {
      assert.equal(result.properties.source, 'browser', `${result.ruleId}: the log must mark it browser-sourced`);
      assert.deepEqual(result.properties.viewport, [1280, 800]);
      assert.equal(typeof result.ruleIndex, 'number', `${result.ruleId}: must resolve against the declared rules`);
      assert.ok(result.locations[0].physicalLocation.region.startLine > 0);
    }
    const declared = new Set(sarif.runs[0].tool.driver.rules.map((rule) => rule.id));
    for (const id of MAPPED_IDS) {
      assert.ok(declared.has(id), `the driver must declare ${id} for a probe run`);
    }
    // A probe file that is not probe output still fails the run loudly.
    const bad = path.join(dir, 'bad.json');
    fs.writeFileSync(bad, '{"version": 1}\n');
    const refused = runCli(['detect', '--probe-file', bad, '--sarif']);
    assert.equal(refused.status, 1, refused.stderr);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- 4. merged runs ----------

test('a merged run carries code findings and probe findings in one result', () => {
  const run = runCli(['detect', CODE_SLOP, '--probe-file', SLOP_RUN, '--json']);
  assert.equal(run.status, 2, run.stderr);
  const result = jsonOf(run);
  assert.equal(result.filesScanned, 1, 'the source target was scanned alongside the probe file');
  assert.equal(result.probeFile, SLOP_RUN);
  const codeFindings = result.findings.filter((finding) => finding.source === undefined);
  const probeFindings = result.findings.filter((finding) => finding.source === 'browser');
  assert.ok(codeFindings.length > 0, 'the code scan found nothing: the fixture is a slop fixture');
  assert.equal(codeFindings.length, result.findings.length - 16, 'the probe contributed exactly its 16 findings');
  for (const finding of codeFindings) {
    assert.equal(finding.viewport, undefined, 'a code finding cites no viewport');
    assert.doesNotMatch(finding.rule, /^probe:/);
  }
  assert.equal(probeFindings.length, 16);
  // One exit code covers both kinds, through the same severity test.
  assert.ok(result.findings.some((finding) => finding.rule === 'all-caps-body'));
  assert.ok(result.findings.some((finding) => finding.rule === 'probe:unnamed-control'));
});

// ---------- 5. files that are not probe output ----------

test('a probe file that is not probe output exits 1 naming the file and the problem', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-bad-'));
  try {
    // Not JSON at all.
    const notJson = path.join(dir, 'not-json.json');
    fs.writeFileSync(notJson, '{ not json\n');
    const run = runCli(['detect', '--probe-file', notJson]);
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stderr, /not valid JSON/);
    assert.ok(run.stderr.includes(notJson), 'the message names the file');

    // Valid JSON, but the detector's own output shape, not a probe run's.
    const notProbe = path.join(dir, 'not-probe.json');
    fs.writeFileSync(notProbe, '{"version": 1, "filesScanned": 0, "unreadable": [], "skipped": [], "findings": []}\n');
    const wrongShape = runCli(['detect', '--probe-file', notProbe]);
    assert.equal(wrongShape.status, 1, wrongShape.stderr);
    assert.match(wrongShape.stderr, /not probe output/);
    assert.match(wrongShape.stderr, /"viewport" is missing/);
    assert.ok(wrongShape.stderr.split('\n').length > 3, 'every missing key is named');

    // A real run with one key at the wrong type.
    const wrongType = path.join(dir, 'wrong-type.json');
    const slop = JSON.parse(fs.readFileSync(SLOP_RUN, 'utf8'));
    slop.controls = '6';
    fs.writeFileSync(wrongType, JSON.stringify(slop, null, 2));
    const wrongRun = runCli(['detect', '--probe-file', wrongType]);
    assert.equal(wrongRun.status, 1, wrongRun.stderr);
    assert.match(wrongRun.stderr, /"controls" should be a number/);

    // A JSON array, not an object.
    const array = path.join(dir, 'array.json');
    fs.writeFileSync(array, '[1, 2, 3]\n');
    const arrayRun = runCli(['detect', '--probe-file', array]);
    assert.equal(arrayRun.status, 1, arrayRun.stderr);
    assert.match(arrayRun.stderr, /expected one JSON object/);

    // A file that is not there.
    const missingRun = runCli(['detect', '--probe-file', path.join(dir, 'nope.json')]);
    assert.equal(missingRun.status, 1, missingRun.stderr);
    assert.match(missingRun.stderr, /Could not read probe file/);

    // And no value at all.
    const noValue = runCli(['detect', '--probe-file']);
    assert.equal(noValue.status, 1, noValue.stderr);
    assert.match(noValue.stderr, /Missing value for --probe-file/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- 6. the text report ----------

test('the text report speaks the probe run\'s voice, not the static scan\'s', () => {
  const findings = runCli(['detect', '--probe-file', SLOP_RUN]);
  assert.equal(findings.status, 2, findings.stderr);
  assert.match(findings.stdout, /findings from the probe run/);
  assert.ok(findings.stdout.includes(asDisplayed(SLOP_RUN)));
  assert.match(findings.stdout, /probe:unnamed-control/);
  assert.match(findings.stdout, /A hit is a lead/);
  assert.equal(findings.stdout.includes('Static checks only'), false, 'a probe-only run is not a static check, so it cannot claim that footer');

  const clean = runCli(['detect', '--probe-file', CLEAN_RUN]);
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.stdout, /found nothing/);
  assert.match(clean.stdout, /A hit is a lead/);
  assert.equal(clean.stdout.includes('Static checks only'), false);
});

// ---------- 7. the two mapping rows the fixtures do not trip ----------

// The captured fixtures trip fifteen of the seventeen ids; their h1 count is 1
// and their tooltip split has no inside-control tooltip. Rather than hand-type
// results to reach those rows, the DOMs behind the captures are changed and
// really probed - the same shim, the same probe, a different page - so what
// these tests prove is the mapping reading real probe output.
test('the h1 and tooltip-inside rows fire on real probe runs of mutated shim DOMs', () => {
  // No h1 on the page: remove it from the body, then run the real probe.
  const noH1 = buildSlopDom();
  const h1 = noH1.document.querySelector('h1');
  h1.parentElement.childNodes = h1.parentElement.childNodes.filter((child) => child !== h1);
  noH1.install();
  let h1Result;
  try {
    h1Result = probe(SLOP_OPTIONS);
  } finally {
    noH1.uninstall();
  }
  assert.equal(h1Result.h1, 0, 'the mutated DOM still reports an h1');
  const h1Findings = probeFindings(h1Result, 'no-h1.json');
  const h1Finding = h1Findings.find((finding) => finding.rule === 'probe:heading-structure');
  assert.ok(h1Finding, 'h1: 0 must map to probe:heading-structure');
  assert.match(h1Finding.message, /no h1/);
  assert.equal(h1Findings.filter((finding) => finding.rule === 'probe:heading-structure').length, 1);

  // A tooltip wrapped inside a control: the Save button carries a span with
  // data-tooltip, so the split becomes total 3 / onControl 1 / insideControl 1.
  const wrapped = buildSlopDom();
  const save = wrapped.document.querySelectorAll('button').find((button) => button.getAttribute('data-tip') === 'Save');
  save.append(el('span', { attrs: { 'data-tooltip': 'Saves now' }, rect: R(404, 180, 60, 16) }));
  wrapped.install();
  let wrapResult;
  try {
    wrapResult = probe(SLOP_OPTIONS);
  } finally {
    wrapped.uninstall();
  }
  assert.deepEqual(wrapResult.tooltips, { total: 3, onControl: 1, insideControl: 1 });
  const wrapFindings = probeFindings(wrapResult, 'wrapped.json');
  const inside = wrapFindings.find((finding) => finding.rule === 'probe:tooltip-inside-control');
  assert.ok(inside, 'insideControl: 1 must map to probe:tooltip-inside-control');
  assert.match(inside.message, /wrapped twice/);
  const offControl = wrapFindings.find((finding) => finding.rule === 'probe:tooltip-off-control');
  assert.ok(offControl, 'the off-control tooltip still fires alongside it');
});

// ---------- 8. the mapping table itself ----------

test('the mapping table is pinned: seventeen probe-sourced ids, none of them registry rules', () => {
  const records = probeRuleRecords();
  assert.equal(PROBE_RULES.length, MAPPED_IDS.length, 'the mapping table and its pin disagree on the count');
  assert.deepEqual(records.map((record) => record.id).sort(), [...MAPPED_IDS].sort());
  for (const record of records) {
    assert.ok(['noticeable', 'minor'].includes(record.severity), `${record.id}: severity ${record.severity} is not one the registry uses`);
    assert.ok(['a11y', 'native-fit', 'copy'].includes(record.family), `${record.id}: family ${record.family} is not one the registry uses`);
    assert.ok(record.message && record.fix, `${record.id}: message and fix are required`);
  }
  // The ids stay probe-sourced: none exists in the registry, and nothing
  // reaches in and renames a registry rule.
  const registryIds = new Set(forkRules.map((rule) => rule.id));
  for (const id of MAPPED_IDS) {
    assert.equal(registryIds.has(id), false, `${id} must not be a registry rule`);
  }
  // And the reader accepts a real run: the captured fixtures both validate.
  assert.deepEqual(Object.keys(readProbeResult(SLOP_RUN)).sort(), Object.keys(readProbeResult(CLEAN_RUN)).sort());
});

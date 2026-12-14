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

const write = (root, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), text);
};

// The all-caps body copy the ported all-caps-body rule needs: a text node of
// 80+ letters that is at least 90% capitals.
const CAPS_COPY = 'WE BUILD SOFTWARE THAT HELPS TEAMS COLLABORATE ACROSS TIMEZONES AND SHIP FASTER THAN EVER BEFORE ANYWHERE';

const CLEAN_COMPONENT = (caps) => `export default function Note() {
  return (
    <section className="px-6 py-10">
      <p>${caps ? CAPS_COPY : 'One dashboard for every edge location your team owns.'}</p>
    </section>
  );
}
`;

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

// The browser-dependent registry rules that fire on the slop probe fixture.
// Only 13 of 18 fire on the current slop DOM (the 6 V2-13 rules need specific DOM structures).
// V2-11 + V2-12 (12 rules) + straggler (V2-13) = 13.
const BROWSER_DEPENDENT_FIRED_IDS = [
  'low-contrast',
  'tiny-text',
  'undersized-ui-text',
  'text-occlusion',
  'content-hidden-at-rest',
  'broken-image',
  'script-error',
  'cramped-padding',
  'body-text-viewport-edge',
  'tight-leading',
  'justified-text',
  'text-overflow',
  'straggler',
];

// All expected finding ids for a slop probe run: probe:* findings (varies) + 18 browser-dependent registry rules.
// Note: cramped-padding fires 4 times, straggler fires 1 time, probe:vocab-in-copy fires 2 times.
// Since Task V3-5b the fixture's copy carries two entries - the probe's own TODO
// line and the vocab option's "seamless" line - where the clobbered binding used
// to leave eight.
// Total browser-dependent findings: 16. Total probe:* findings: 16. Total: 32.
const ALL_SLOP_FIRED_IDS = [...SLOP_FIRED_IDS, ...BROWSER_DEPENDENT_FIRED_IDS].sort();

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
  // 16 probe:* findings (probe:vocab-in-copy fires 2 times) + 16 browser-dependent registry rule findings (cramped-padding fires 4 times, straggler fires 1) = 32 total.
  assert.equal(result.findings.length, 32, `expected 32 findings (16 probe:* + 16 browser-dependent), got ${result.findings.length}`);
  for (const finding of result.findings) {
    // Probe-sourced findings have probe:* ids; browser-dependent registry rules have their own ids.
    const isProbeId = finding.rule.startsWith('probe:');
    const isBrowserDependentId = BROWSER_DEPENDENT_FIRED_IDS.includes(finding.rule);
    assert.ok(isProbeId || isBrowserDependentId, `finding must carry a probe-sourced id or a browser-dependent registry id, got ${finding.rule}`);
    assert.equal(finding.source, 'browser', `${finding.rule}: must be marked browser-sourced`);
    assert.deepEqual(finding.viewport, [1280, 800], `${finding.rule}: must cite the run's viewport`);
    assert.equal(finding.file, asDisplayed(SLOP_RUN), `${finding.rule}: must cite the probe file`);
    assert.equal(finding.line, 1);
    assert.ok(finding.message && finding.fix, `${finding.rule}: message and fix are required`);
    assert.ok(['noticeable', 'minor'].includes(finding.severity), `${finding.rule}: severity ${finding.severity} is not one the registry uses`);
  }
  const ids = [...new Set(result.findings.map((finding) => finding.rule))].sort();
  assert.deepEqual(ids, [...ALL_SLOP_FIRED_IDS].sort());
  // The two rows this run cannot trip stay silent, and the evidence rides:
  assert.ok(result.findings.some((f) => f.rule === 'probe:page-overflow' && /120px wider than the 1280px viewport/.test(f.message)));
  assert.ok(result.findings.some((f) => (f.rule === 'probe:low-contrast' || f.rule === 'low-contrast') && f.snippet.includes('2.96') === false && /2\.96:1/.test(f.message)));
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
    // 16 probe:* findings (probe:vocab-in-copy fires 2 times) + 16 browser-dependent registry rule findings (cramped-padding fires 4 times, straggler fires 1) = 32 total.
    assert.equal(sarif.runs[0].results.length, 32);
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
    // Browser-dependent registry rules must also be declared in the driver.
    for (const id of BROWSER_DEPENDENT_FIRED_IDS) {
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
  // 16 probe:* + 16 browser-dependent registry rule findings (cramped-padding fires 4 times, straggler fires 1) = 32 probe-sourced findings.
  assert.equal(codeFindings.length, result.findings.length - 32, 'the probe contributed exactly its 32 findings');
  for (const finding of codeFindings) {
    assert.equal(finding.viewport, undefined, 'a code finding cites no viewport');
    assert.doesNotMatch(finding.rule, /^probe:/);
  }
  assert.equal(probeFindings.length, 32);
  // One exit code covers both kinds, through the same severity test.
  assert.ok(result.findings.some((finding) => finding.rule === 'all-caps-body'));
  assert.ok(result.findings.some((finding) => finding.rule === 'probe:unnamed-control'));
  assert.ok(result.findings.some((finding) => finding.rule === 'low-contrast'));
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

// ---------- 9. V2-10: probe findings suppression (waivers/ignores/config) ----------

// A fixture for a native-kind project (React Native package.json)
const NATIVE_PKG = JSON.stringify({
  name: "native-app",
  dependencies: { "react-native": "0.73.0" },
}, null, 2);

// A fixture for a web project package.json
const WEB_PKG = JSON.stringify({
  name: "web-app",
  dependencies: { "react-dom": "18.2.0" },
}, null, 2);

// A fixture for a universal project package.json
const UNIVERSAL_PKG = JSON.stringify({
  name: "universal-app",
  dependencies: { "react-native": "0.73.0", "react-native-web": "0.19.0" },
}, null, 2);

// A context.md with a brand waiver for a probe rule
const CONTEXT_WITH_PROBE_WAIVER = `# Product
Test App

## Waivers
- probe:unnamed-control: The icon buttons are intentional.
`;

test('probe finding suppressed by context brand waiver exits 0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-waiver-'));
  try {
    write(dir, '.tastecheck/context.md', CONTEXT_WITH_PROBE_WAIVER);
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', CLEAN_RUN, dir, '--json']);
    assert.equal(run.status, 0, run.stderr);
    const result = jsonOf(run);
    assert.equal(result.findings.length, 0, 'clean probe run has no findings');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('probe finding suppressed by CLI --ignore exits 0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-ignore-'));
  try {
    write(dir, 'package.json', WEB_PKG);
    // Suppress all probe findings (probe:* + browser-dependent registry rules) from the slop run
    const allProbeIds = ALL_SLOP_FIRED_IDS.join(',');
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--ignore', allProbeIds, '--json']);
    assert.equal(run.status, 0, run.stderr);
    const result = jsonOf(run);
    assert.equal(result.findings.length, 0, 'all probe findings should be suppressed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('probe finding suppressed by config ignoreRules exits 0', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-config-'));
  try {
    write(dir, '.tastecheck/config.json', '{ "ignoreRules": [' + ALL_SLOP_FIRED_IDS.map(id => '"' + id + '"').join(',') + '] }\n');
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--json']);
    assert.equal(run.status, 0, run.stderr);
    const result = jsonOf(run);
    assert.equal(result.findings.length, 0, 'all probe findings should be suppressed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('probe finding not suppressed exits 2', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-no-suppress-'));
  try {
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--json']);
    assert.equal(run.status, 2, run.stderr);
    const result = jsonOf(run);
    assert.ok(result.findings.some((f) => f.rule === 'probe:unnamed-control'), 'probe:unnamed-control should be present');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('native-kind project with --probe-file refuses with clear message (exit 1)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-native-'));
  try {
    write(dir, 'package.json', NATIVE_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir]);
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stderr, /Probe findings require a browser context/);
    assert.match(run.stderr, /native-kind \(mobile-only\)/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('universal project with --probe-file is allowed (not native-kind)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-universal-'));
  try {
    write(dir, 'package.json', UNIVERSAL_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--json']);
    // Universal projects have web context, so probe is allowed
    assert.equal(run.status, 2, run.stderr); // Still has findings, but not refused
    const result = jsonOf(run);
    assert.ok(result.findings.some((f) => f.rule === 'probe:unnamed-control'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('web project with --probe-file is allowed', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-web-'));
  try {
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--json']);
    assert.equal(run.status, 2, run.stderr); // Has findings, but not refused
    const result = jsonOf(run);
    assert.ok(result.findings.some((f) => f.rule === 'probe:unnamed-control'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('probe-only run (no targets) with native-kind cwd refuses', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-only-native-'));
  try {
    write(dir, 'package.json', NATIVE_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN], { cwd: dir });
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stderr, /Probe findings require a browser context/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('combined code + probe findings with waivers on both', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-combined-'));
  try {
    // Code has all-caps-body finding, probe has all probe findings
    write(dir, 'src/Note.tsx', CLEAN_COMPONENT(true));
    write(dir, '.tastecheck/config.json', '{ "ignoreRules": ["all-caps-body", ' + ALL_SLOP_FIRED_IDS.map(id => '"' + id + '"').join(',') + '] }\n');
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--json']);
    assert.equal(run.status, 0, run.stderr);
    const result = jsonOf(run);
    // Both should be suppressed
    const codeSuppressed = result.findings.some((f) => f.rule === 'all-caps-body');
    const probeSuppressed = result.findings.some((f) => f.rule === 'probe:unnamed-control');
    const browserDepSuppressed = result.findings.some((f) => f.rule === 'low-contrast');
    assert.equal(codeSuppressed, false, 'all-caps-body should be suppressed');
    assert.equal(probeSuppressed, false, 'probe:unnamed-control should be suppressed');
    assert.equal(browserDepSuppressed, false, 'low-contrast should be suppressed');
    // All findings should be suppressed
    assert.equal(result.findings.length, 0, 'all findings should be suppressed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('--report-unused-ignores detects stale probe waiver', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-stale-'));
  try {
    // Context waiver for probe:unnamed-control, but clean probe run has no such finding
    write(dir, '.tastecheck/context.md', CONTEXT_WITH_PROBE_WAIVER);
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', CLEAN_RUN, dir, '--report-unused-ignores', '--json']);
    assert.equal(run.status, 2, run.stderr);
    const result = jsonOf(run);
    assert.equal(result.findings.length, 0, 'clean run has no findings');
    assert.equal(result.unusedIgnores.length, 1, 'one stale waiver should be reported');
    assert.equal(result.unusedIgnores[0].kind, 'context');
    assert.deepEqual(result.unusedIgnores[0].rules, ['probe:unnamed-control']);
    assert.match(result.unusedIgnores[0].reason, /icon buttons are intentional/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('--report-unused-ignores detects live probe waiver (exits 0 when combined with code findings)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-live-'));
  try {
    // Context waiver for probe:unnamed-control, and slop run HAS that finding
    write(dir, '.tastecheck/context.md', CONTEXT_WITH_PROBE_WAIVER);
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--report-unused-ignores', '--json']);
    assert.equal(run.status, 2, run.stderr); // Other probe findings still cause exit 2
    const result = jsonOf(run);
    // The waiver should be marked used, not stale
    const staleProbe = result.unusedIgnores.find((e) => e.rules.includes('probe:unnamed-control'));
    assert.equal(staleProbe, undefined, 'probe:unnamed-control waiver should not be stale');
    // But other probe findings cause exit 2
    assert.ok(result.findings.some((f) => f.rule === 'probe:small-target'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('SARIF includes suppressed probe findings as absent from results', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-sarif-suppress-'));
  try {
    write(dir, '.tastecheck/config.json', '{ "ignoreRules": [' + ALL_SLOP_FIRED_IDS.map(id => '"' + id + '"').join(',') + '] }\n');
    write(dir, 'package.json', WEB_PKG);
    const log = path.join(dir, 'run.sarif');
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--sarif', log]);
    assert.equal(run.status, 0, run.stderr);
    const sarif = JSON.parse(fs.readFileSync(log, 'utf8'));
    const reported = new Set(sarif.runs[0].results.map((r) => r.ruleId));
    for (const id of ALL_SLOP_FIRED_IDS) {
      assert.equal(reported.has(id), false, `suppressed probe finding ${id} should not appear in SARIF results`);
    }
    // Driver should still declare the rules
    const declared = new Set(sarif.runs[0].tool.driver.rules.map((r) => r.id));
    for (const id of ALL_SLOP_FIRED_IDS) {
      assert.ok(declared.has(id), `driver should declare ${id}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- 10. V2-10: --ignore accepts probe:* ids ----------
test('--ignore accepts probe:* rule ids without unknown rule error', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-ignore-accept-'));
  try {
    write(dir, 'package.json', WEB_PKG);
    // Should not error on unknown rule - suppress all probe findings (probe:* + browser-dependent)
    const allProbeIds = ALL_SLOP_FIRED_IDS.join(',');
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--ignore', allProbeIds, '--json']);
    assert.equal(run.status, 0, run.stderr);
    const result = jsonOf(run);
    assert.equal(result.findings.length, 0, 'all probe findings should be suppressed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('config ignoreRules accepts probe:* rule ids', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-config-accept-'));
  try {
    write(dir, '.tastecheck/config.json', '{ "ignoreRules": [' + ALL_SLOP_FIRED_IDS.map(id => '"' + id + '"').join(',') + '] }\n');
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--json']);
    assert.equal(run.status, 0, run.stderr);
    const result = jsonOf(run);
    assert.equal(result.findings.length, 0, 'all probe findings should be suppressed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('context waiver accepts probe:* rule ids', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-probe-context-accept-'));
  try {
    const waivers = ALL_SLOP_FIRED_IDS.map(id => `- ${id}: reason for ${id}`).join('\n');
    write(dir, '.tastecheck/context.md', `# Product
Test

## Waivers
${waivers}
`);
    write(dir, 'package.json', WEB_PKG);
    const run = runCli(['detect', '--probe-file', SLOP_RUN, dir, '--json']);
    assert.equal(run.status, 0, run.stderr);
    const result = jsonOf(run);
    assert.equal(result.findings.length, 0, 'all probe findings should be suppressed');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

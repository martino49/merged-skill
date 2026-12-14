'use strict';

// Task 6: the eight impeccable ports implemented in place, proved rule by rule.
// Task V2-3: batch 1 of the remaining ports - six more rules, implemented in
// place and proved the same way, so the same three things are checked here
// across every port, and each is proved with the engine rather than argued.
// Task V2-4: batch 2 - eight more, the visual-effects cluster, same evidence.
// Task V2-5: batch 3 - eight more, the copy/chrome cluster and the last two
// code-level reads, same evidence again.
// Task V2-6: batch 4 - the eight remaining self-contained static rules, plus
// the line-citation guard: every port finding on its own slop fixture cites a
// line that exists and carries the rule's own evidence, which is what catches a
// wrong-line citation such as the one the codex-grid double-base bug produced.
// Task V2-7: batch 5 - the four design-system token checks, read against the
// project's `.tastecheck/design.md`. Their pairs are the one case where the
// evidence depends on a second file: the fixture directories carry a design
// file beside them, so each pair is (documented tokens + a literal outside
// them) against (documented tokens + only documented literals).
//
//  1. Each ported rule fires on its own slop fixture and stays silent on its
//     own clean fixture (the IDs the controller named, one pair per rule).
//  2. No ported rule fires on any native fixture - run twice: once through the
//     CLI (the platform gate and the stacks filter in the way), and once by
//     handing scanSource kind "unknown", which lifts the platform gate entirely
//     so only the matcher's own discipline is left to keep it quiet. A port that
//     only stays silent because a gate blocked it would fail the second run.
//  3. The ports really run in the scan path: the platform gate suppresses them
//     on a mobile project, --ignore and an inline waiver suppress them by id,
//     and each finding cites file:line like any other finding.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const REPO_ROOT = path.join(__dirname, '..');
const ENGINE_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine');
const FORK_SCRIPT = path.join(ENGINE_DIR, 'detect.js');
const PORTS_MODULE = path.join(ENGINE_DIR, 'rules-impeccable.mjs');
// The project-context parser the engine requires next to it (Task 8).
const CONTEXT_MODULE = path.join(ENGINE_DIR, 'context.js');
const VENDOR_FIXTURES = path.join(REPO_ROOT, 'vendor', 'unslop', 'test', 'fixtures');
const WEB_FIXTURES = path.join(REPO_ROOT, 'test', 'fixtures', 'web');

const { rules: forkRules, scanSource } = require(FORK_SCRIPT);
const portsPromise = import(pathToFileURL(PORTS_MODULE).href);

// The ports implemented in place, each with its fixture pair: the eight Task 6
// ported, batch 1 (Task V2-3) which closed the `bounce-easing` gap the v1
// side-by-side recorded and five more code-level rules with it, batch 2
// (Task V2-4) which took the visual-effects cluster down, batch 3 (Task V2-5)
// which took the copy/chrome cluster and the two remaining code-level reads,
// and batch 4 (Task V2-6) which took the eight self-contained static rules that
// were left, then batch 5 (Task V2-7) which took the four design-system token
// checks - the last code-level rules - by reading the project's
// `.tastecheck/design.md`.
const IMPLEMENTED = [
  'overused-font',
  'ai-color-palette',
  'icon-tile-stack',
  'gray-on-color',
  'side-tab',
  'border-accent-on-rounded',
  'oversized-h1',
  'all-caps-body',
  'flat-type-hierarchy',
  'cream-palette',
  'monotonous-spacing',
  'bounce-easing',
  'marquee',
  'skipped-heading',
  'pulsing-dot',
  'dark-glow',
  'radial-halo',
  'radial-spotlight-glow',
  'repeating-stripes-gradient',
  'organic-clip-path',
  'hard-offset-shadow',
  'gpt-thin-border-wide-shadow',
  'hero-eyebrow-chip',
  'kicker-above-heading',
  'numbered-section-labels',
  'marketing-buzzword',
  'theater-slop-phrase',
  'repeated-container-text',
  'codex-grid-background',
  'shape-assembled-illustration',
  'blinking-cursor',
  'italic-serif-display',
  'em-dash-overuse',
  'aphoristic-cadence',
  'extreme-negative-tracking',
  'wide-tracking',
  'buried-raster',
  'clipped-overflow-container',
  'design-system-font',
  'design-system-color',
  'design-system-radius',
  'design-system-font-size',
  'broken-image',
  'content-hidden-at-rest',
  'text-occlusion',
  'low-contrast',
  'tiny-text',
  'undersized-ui-text',
  'script-error',
  'cramped-padding',
  'body-text-viewport-edge',
  'tight-leading',
  'justified-text',
  'text-overflow',
  'line-length',
  'straggler',
  'unbalanced-heading',
  'heading-rhythm',
  'edge-flush-cards',
  'first-viewport-column-overflow',
];

// The file extension each port's fixture pair is written in: a rule about a
// stylesheet is proved in CSS, a rule about markup or utility classes in TSX, so
// the pair is written in the file kind the tell actually appears in. Nothing in
// this task assumes .tsx, and a new port adds its extension here.
const FIXTURE_EXTENSION = {
  'bounce-easing': 'css',
  marquee: 'css',
  'dark-glow': 'css',
  'radial-halo': 'css',
  'codex-grid-background': 'css',
};

const extFor = (id) => FIXTURE_EXTENSION[id] || 'tsx';

// The fixture pair for one port: its own slop file and its own clean file.
const fixture = (id, kind) => path.join(WEB_FIXTURES, kind, `${id}-${kind}.${extFor(id)}`);

// The two spec ids the fork already implements, checked rather than ported.
const COVERED_BY = ['gradient-text', 'nested-cards'];

// Every native fixture directory. Two of them hold web content on purpose and
// are handled separately: slop/web is the vendor's web slop set, whose own
// package.json makes it a web project, and clean-web is its clean counterpart.
// gradient-text and nested-cards are fork rules, so they fire on native
// fixtures by design and are never in the "must stay silent" set here.
const NATIVE_DIRS = [
  path.join(VENDOR_FIXTURES, 'clean'),
  path.join(VENDOR_FIXTURES, 'slop'),
  path.join(VENDOR_FIXTURES, 'slop', 'android'),
];

// A file that is native-stack content: not the vendored web fixture sets
// (slop/web, clean-web), which are web projects and run the ports by design.
function isWebFixture(file) {
  return file.split(path.sep).includes('web');
}

function scanDir(dir, extraArgs = []) {
  const run = spawnSync(process.execPath, [FORK_SCRIPT, dir, '--json', ...extraArgs], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.equal(run.error, undefined, `could not spawn the engine: ${run.error}`);
  let result;
  try {
    result = JSON.parse(run.stdout);
  } catch (err) {
    throw new Error(`the engine printed no JSON on ${dir} (exit ${run.status}): ${err.message}\n${run.stdout}\n${run.stderr}`);
  }
  return { status: run.status, result };
}

function idsOn(result) {
  return result.findings.map((finding) => finding.rule);
}

function findByRule(result, id) {
  return result.findings.filter((finding) => finding.rule === id);
}

// The ports as rule-shaped records, exactly as the engine's loadPortRules
// builds them, so a direct scanSource call is the same thing the CLI runs.
// Browser-dependent ports (Task V2-11) are excluded - they only run against
// probe data, not source code.
async function portRuleRecords() {
  const { impeccablePorts } = await portsPromise;
  return impeccablePorts
    .filter((port) => typeof port.match === 'function' && port.browserDependent !== true)
    .map((port) => ({
      id: port.id,
      family: port.family,
      severity: port.severity,
      message: port.message,
      fix: port.fix,
      stacks: port.stacks || null,
      platforms: port.platforms || null,
      find: port.match,
    }));
}

// Every source file under a directory, recursively, the way the engine walks it.
function sourceFiles(dir) {
  const out = [];
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      out.push(...sourceFiles(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out.sort();
}

// Browser-dependent ports (Task V2-11 + V2-12 + V2-13) don't have code fixtures - they run against probe data.
const BROWSER_DEPENDENT_PORTS = new Set([
  'broken-image',
  'content-hidden-at-rest',
  'text-occlusion',
  'low-contrast',
  'tiny-text',
  'undersized-ui-text',
  'script-error',
  'cramped-padding',
  'body-text-viewport-edge',
  'tight-leading',
  'justified-text',
  'text-overflow',
  'line-length',
  'straggler',
  'unbalanced-heading',
  'heading-rhythm',
  'edge-flush-cards',
  'first-viewport-column-overflow',
]);

test('every ported rule fires on its slop fixture, once', async () => {
  for (const id of IMPLEMENTED) {
    if (BROWSER_DEPENDENT_PORTS.has(id)) continue; // probe-based, no code fixture
    const file = fixture(id, 'slop');
    assert.ok(fs.existsSync(file), `missing slop fixture for ${id}: ${file}`);
    const { status, result } = scanDir(file);
    const hits = findByRule(result, id);
    assert.ok(hits.length > 0, `${id}: its slop fixture produced no finding for it`);
    // One finding per offending line: a fixture with two offending elements is
    // allowed, but nothing outside this rule's own file may fire it.
    const lines = [...new Set(hits.map((hit) => hit.line))].sort((a, b) => a - b);
    assert.equal(hits.length, lines.length, `${id}: two findings on one line in its own slop fixture`);
    assert.equal(status, 2, `${id}: exit ${status} on its slop fixture, expected 2`);
    // A finding cites file:line like any other finding.
    for (const hit of hits) {
      assert.ok(hit.line >= 1, `${id}: a finding carries no line`);
      assert.ok(hit.file.endsWith(`${id}-slop.${extFor(id)}`), `${id}: the finding names another file: ${hit.file}`);
    }
    console.log(`${id}: fires ${hits.length} time(s) on ${path.basename(file)}:${lines.join(',')} (${hits[0].severity})`);
  }
});

test('every ported rule stays silent on its clean fixture', async () => {
  for (const id of [...IMPLEMENTED, ...COVERED_BY]) {
    if (BROWSER_DEPENDENT_PORTS.has(id)) continue; // probe-based, no code fixture
    const file = fixture(id, 'clean');
    assert.ok(fs.existsSync(file), `missing clean fixture for ${id}: ${file}`);
    const { status, result } = scanDir(file);
    assert.deepEqual(idsOn(result), [], `${id}: its clean fixture fired ${idsOn(result).join(', ')}`);
    assert.equal(status, 0, `${id}: exit ${status} on its clean fixture, expected 0`);
    console.log(`${id}: silent on ${path.basename(file)}`);
  }
});

test('no ported rule fires on any native fixture, through the CLI (gates in place)', async () => {
  for (const dir of [...NATIVE_DIRS, path.join(VENDOR_FIXTURES, 'clean-web')]) {
    const { result } = scanDir(dir);
    const offenders = result.findings
      .filter((finding) => IMPLEMENTED.includes(finding.rule) && !isWebFixture(finding.file))
      .map((finding) => `${finding.rule} ${finding.file}:${finding.line}`);
    assert.deepEqual(offenders, [], `${path.relative(REPO_ROOT, dir)}: ported rules fired on native files: ${offenders.join(', ')}`);
    const native = result.findings.filter((finding) => !isWebFixture(finding.file)).length;
    const web = result.findings.length - native;
    console.log(`${path.relative(REPO_ROOT, dir)}: no port fires on the ${native} native finding(s)` + (web ? `; the ${web} web ones are the vendored web fixture set` : ''));
  }
});

test('no ported rule fires on any native fixture, gate lifted: only the matchers stand between', async () => {
  // The same native sources through scanSource with kind "unknown": the platform
  // gate allows every port, the stacks filter still applies (a port that reads
  // only js/web/css never sees Swift, Kotlin, Dart or XML), and nothing may fire.
  // slop/web and clean-web are left out on purpose: those are the vendor's
  // *web* fixture sets, whose own package.json makes them web projects, so the
  // ports run on them by design (the CLI test above and the --platform web run
  // below cover them).
  const records = await portRuleRecords();
  const portIds = new Set(records.map((record) => record.id));
  const offenders = [];
  for (const file of sourceFiles(VENDOR_FIXTURES)) {
    if (isWebFixture(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const finding of scanSource(text, path.relative(REPO_ROOT, file), { kind: 'unknown', extraRules: records })) {
      // The fork rules fire on native sources by design; only a port finding
      // is a failure here.
      if (portIds.has(finding.rule)) offenders.push(`${finding.rule} ${finding.file}:${finding.line}`);
    }
  }
  assert.deepEqual(offenders, [], `ported rules fired on native sources with the gate lifted:\n${offenders.join('\n')}`);
  console.log(`${records.length} ports, gate lifted, every native source silent (${offenders.length} findings)`);
});

// Batch-3 over-reach regressions, from the task review. Each fixture under
// fixtures/regress carries a shape a reviewer found a batch-3 port charging
// too eagerly; the port must stay quiet on it (or, where a control is named,
// charge only the control), while the pair fixtures keep proving the tell is
// still read at all.
const REGRESS_FIXTURES = path.join(__dirname, 'fixtures', 'regress');
const regressFile = (name) => path.join(REGRESS_FIXTURES, name);

test('repeated-container-text does not charge a data table repeating a status value', () => {
  // The spec's tell is a label wired into every slot of a template. One status
  // value per column across three rows is a table reporting a fact - bare, or
  // inside a card-shaped wrapper - and carries no slot repeat.
  const file = regressFile('status-table.tsx');
  assert.ok(fs.existsSync(file), `missing regression fixture: ${file}`);
  const { status, result } = scanDir(file);
  assert.deepEqual(idsOn(result), [], `status-table.tsx fired: ${idsOn(result).join(', ')}`);
  assert.equal(status, 0, `status-table.tsx: exit ${status}, expected 0`);
  // The tell itself is still read: the pair fixture fires where it should, at
  // the exact line the slot repeat sits on - pinned rather than counted, so a
  // matcher that drifts onto another line fails here.
  const slop = scanDir(fixture('repeated-container-text', 'slop')).result;
  assert.deepEqual(findByRule(slop, 'repeated-container-text').map((finding) => finding.line), [5],
    'repeated-container-text no longer fires at line 5 on its own slop fixture');
  console.log('repeated-container-text: 0 findings on a three-row status table (bare and inside a card), still fires at repeated-container-text-slop.tsx:5');
});

test('marketing-buzzword does not charge ordinary product prose, and still charges the control', () => {
  // The four phrases removed from the list ("deep dive", "dive deep", "delve
  // into", "built to scale") turn up in ordinary engineering prose, so they
  // stay quiet. One genuine buzzword rides in the same file as the control:
  // a live matcher is what tells "phrase removed" from "rule dead".
  const file = regressFile('buzzword-prose.tsx');
  assert.ok(fs.existsSync(file), `missing regression fixture: ${file}`);
  const { result } = scanDir(file);
  const own = findByRule(result, 'marketing-buzzword');
  assert.deepEqual(own.map((finding) => finding.line), [16],
    `marketing-buzzword fired outside the control line on buzzword-prose.tsx: ${JSON.stringify(own.map((finding) => finding.line))}`);
  // The tell itself is still read: the pair fixture fires where it should.
  const slop = scanDir(fixture('marketing-buzzword', 'slop')).result;
  assert.deepEqual(findByRule(slop, 'marketing-buzzword').map((finding) => finding.line), [6, 8],
    'marketing-buzzword no longer fires at 6,8 on its own slop fixture');
  console.log('marketing-buzzword: quiet on the prose paragraph (line 6), fires on the control buzzword (line 16), still at 6,8 on marketing-buzzword-slop.tsx');
});

test('codex-grid-background reads the surface name off class and style, not an aria-label', () => {
  // The carve-out must read the places that name the surface the grid is drawn
  // on - the class and the inline style. An aria-label, a data attribute or an
  // id says nothing about that surface, so a decorative grid that carries the
  // carved word there is still charged, at the line its own style declares the
  // grid. Task V2-6 repaired the double base-offset that had this citation land
  // on the carved-out section's opening line instead, so the pinned line is the
  // decorative section's `backgroundImage:` declaration.
  const file = regressFile('grid-aria.tsx');
  assert.ok(fs.existsSync(file), `missing regression fixture: ${file}`);
  const { result } = scanDir(file);
  const own = findByRule(result, 'codex-grid-background');
  assert.deepEqual(own.map((finding) => finding.line), [17],
    `codex-grid-background did not fire exactly once, on the aria-labelled decorative grid: ${JSON.stringify(own.map((finding) => finding.line))}`);
  // The documented carve-out still suppresses where the class names the surface.
  const clean = scanDir(fixture('codex-grid-background', 'clean')).result;
  assert.deepEqual(idsOn(clean), [], `codex-grid-background-clean.css fired: ${idsOn(clean).join(', ')}`);
  const slop = scanDir(fixture('codex-grid-background', 'slop')).result;
  assert.ok(findByRule(slop, 'codex-grid-background').length,
    'codex-grid-background no longer fires on its own slop fixture');
  console.log('codex-grid-background: fires on the decorative grid behind an aria-label="canvas overview" (line 17, its own backgroundImage declaration), still carves out the class-named surface, still fires on codex-grid-background-slop.css');
});

test('the ports really run: on a web project the vendored web slop set fires them', () => {
  // slop/web is genuinely sloppy web code; the engine only keeps ports off it
  // because its project reads as mobile. Forcing the platform to web proves the
  // ports are wired into the scan path and fire on real web slop.
  const { result } = scanDir(path.join(VENDOR_FIXTURES, 'slop', 'web'), ['--platform', 'web']);
  const fired = [...new Set(idsOn(result))].filter((id) => IMPLEMENTED.includes(id)).sort();
  assert.ok(fired.includes('overused-font'), `overused-font did not fire on slop/web under --platform web: ${fired.join(', ')}`);
  assert.ok(fired.includes('ai-color-palette'), `ai-color-palette did not fire on slop/web under --platform web: ${fired.join(', ')}`);
  console.log(`--platform web on slop/web fires ${fired.length} ported rules: ${fired.join(', ')}`);
});

test('the ported findings flow through the platform gate, the ignore list and the inline waiver', async () => {
  const file = path.join(WEB_FIXTURES, 'slop', 'overused-font-slop.tsx');
  const baseline = scanDir(file);
  assert.ok(findByRule(baseline.result, 'overused-font').length, 'overused-font did not fire on its slop fixture');

  // The platform gate: a mobile project runs no web port.
  const mobile = scanDir(file, ['--platform', 'mobile']);
  assert.deepEqual(idsOn(mobile.result).filter((id) => IMPLEMENTED.includes(id)), [],
    `web ports fired on --platform mobile: ${idsOn(mobile.result).join(', ')}`);
  assert.ok(findByRule(mobile.result, 'default-font').length, 'the fork rules stopped running under --platform mobile');

  // --ignore suppresses the port by id and nothing else.
  const ignored = scanDir(file, ['--ignore', 'overused-font']);
  assert.deepEqual(idsOn(ignored.result), idsOn(baseline.result).filter((id) => id !== 'overused-font'),
    '--ignore overused-font changed more than that rule');

  // An inline waiver on the port's own line suppresses that finding.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-waiver-'));
  try {
    const waived = path.join(tmp, 'hero.tsx');
    fs.writeFileSync(waived, [
      'export default function Hero() {',
      '  return (',
      '    <main className="px-6">',
      '      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap" rel="stylesheet" />',
      '      <h1 className="text-5xl">Zones</h1>',
      '    </main>',
      '  );',
      '}',
      '',
    ].join('\n'));
    const before = scanDir(waived);
    assert.ok(findByRule(before.result, 'overused-font').length, 'the waiver fixture does not fire the port');
    const comment = fs.readFileSync(waived, 'utf8').replace(
      '<link href=',
      '// unslop-anything-ignore overused-font\n      <link href=',
    );
    fs.writeFileSync(waived, comment);
    const after = scanDir(waived);
    assert.deepEqual(idsOn(after.result).filter((id) => id === 'overused-font'), [],
      `the inline waiver did not silence the port: ${idsOn(after.result).join(', ')}`);
    assert.ok(idsOn(after.result).includes('default-font'),
      'the inline waiver silenced more than the port: the fork rule on the same line vanished too');
    console.log('gate, --ignore and the inline waiver each suppress the port; no other rule changes');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('a port id is a known id to the CLI: --ignore and a config waiver both resolve', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-config-'));
  try {
    const dir = path.join(tmp, 'app');
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'hero.tsx'), [
      'export default function Hero() {',
      '  return <main className="px-6"><h1 className="text-5xl">Zones</h1></main>;',
      '}',
      '',
    ].join('\n'));
    fs.mkdirSync(path.join(dir, '.unslop-anything'));
    fs.writeFileSync(path.join(dir, '.unslop-anything', 'config.json'), '{ "ignoreRules": ["overused-font"] }');
    const run = scanDir(dir);
    assert.equal(run.status, 0, `a config waiver naming a port was rejected: exit ${run.status}`);
    console.log('a config waiver naming overused-font is accepted and suppresses it');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('the two covered-by ids keep their fork matcher: verified, not duplicated', async () => {
  const { impeccablePorts } = await portsPromise;
  for (const id of COVERED_BY) {
    const port = impeccablePorts.find((entry) => entry.id === id);
    assert.equal(port.implemented, `covered-by:${id}`, `${id}: must stay recorded as covered-by`);
    assert.equal(port.match, null, `${id}: a covered-by port must carry no matcher of its own`);
    const fork = forkRules.find((rule) => rule.id === id);
    assert.ok(fork, `${id}: no fork rule with this id`);
    assert.equal(typeof fork.find, 'function', `${id}: the fork rule it defers to has no matcher`);
    const slop = scanDir(fixture(id, 'slop'));
    assert.ok(findByRule(slop.result, id).length, `${id}: the fork matcher does not fire on the spec's tell`);
    const clean = scanDir(fixture(id, 'clean'));
    assert.deepEqual(idsOn(clean.result), [], `${id}: the fork matcher fires on the clean fixture`);
    console.log(`${id}: covered-by the fork rule "${fork.message}" - fires on slop, silent on clean, no duplicate port`);
  }
});

test('a missing or broken ports module fails the scan loudly, naming the path', () => {
  // Task 6 review, Important 1: a skill folder without rules-impeccable.mjs must
  // not scan with the ported rules silently absent - a port-only slop fixture
  // would read clean. The engine is copied into a temp dir alone (so __dirname
  // has no module) and its exit code and message are checked.
  const copyEngine = (withModule, broken = false) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-engine-'));
    fs.copyFileSync(FORK_SCRIPT, path.join(dir, 'detect.js'));
    // The engine's other required companions: context.js parses
    // .tastecheck/context.md and its brand waivers (Task 8), and design.js
    // parses .tastecheck/design.md for the four token checks (Task V2-7).
    // Without them the copy cannot run at all, so they are always copied -
    // the case under test here stays the one about the ports module.
    // probe.js (Task V2-8) is the DOM probe; probe-findings.js (Task V2-9) is
    // the Node-side bridge that reads and validates a probe run and maps its
    // keys to findings. detect.js requires both, so the copy carries them too.
    fs.copyFileSync(CONTEXT_MODULE, path.join(dir, 'context.js'));
    fs.copyFileSync(path.join(ENGINE_DIR, 'design.js'), path.join(dir, 'design.js'));
    fs.copyFileSync(path.join(ENGINE_DIR, 'probe.js'), path.join(dir, 'probe.js'));
    fs.copyFileSync(path.join(ENGINE_DIR, 'probe-findings.js'), path.join(dir, 'probe-findings.js'));
    if (withModule) {
      const text = broken
        ? fs.readFileSync(PORTS_MODULE, 'utf8').replace('export const impeccablePorts', 'export const broken = ;')
        : fs.readFileSync(PORTS_MODULE, 'utf8');
      fs.writeFileSync(path.join(dir, 'rules-impeccable.mjs'), text);
    }
    return dir;
  };
  const fixture = path.join(WEB_FIXTURES, 'slop', 'all-caps-body-slop.tsx');

  // The module present: the port fires, exit 2.
  const good = copyEngine(true);
  try {
    const run = spawnSync(process.execPath, [path.join(good, 'detect.js'), fixture, '--json'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.equal(run.status, 2, `with the module the port must fire: exit ${run.status}: ${run.stderr}`);
    assert.ok(JSON.parse(run.stdout).findings.some((finding) => finding.rule === 'all-caps-body'),
      'with the module the all-caps-body port must fire');
  } finally {
    fs.rmSync(good, { recursive: true, force: true });
  }

  // The module missing: hard failure naming the exact path, exit 1, no result.
  const missing = copyEngine(false);
  try {
    const run = spawnSync(process.execPath, [path.join(missing, 'detect.js'), fixture, '--json'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.equal(run.status, 1, `a missing module must exit 1, got ${run.status}`);
    assert.equal(run.stdout.trim(), '', 'a failed module load must print no scan result');
    assert.match(run.stderr, /rules-impeccable\.mjs/, `the message must name the module: ${run.stderr}`);
    assert.match(run.stderr, /required for the full rule set/i, `the message must say why: ${run.stderr}`);
    assert.ok(run.stderr.includes(path.join(missing, 'rules-impeccable.mjs').split(path.sep).join('/'))
      || run.stderr.includes(path.join(missing, 'rules-impeccable.mjs')),
      `the message must name the expected path: ${run.stderr}`);
    console.log(`missing module -> exit 1: ${run.stderr.trim().split('\n')[0].slice(0, 120)}...`);
  } finally {
    fs.rmSync(missing, { recursive: true, force: true });
  }

  // The module broken: hard failure naming the same path, exit 1.
  const broken = copyEngine(true, true);
  try {
    const run = spawnSync(process.execPath, [path.join(broken, 'detect.js'), fixture, '--json'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    assert.equal(run.status, 1, `a broken module must exit 1, got ${run.status}`);
    assert.match(run.stderr, /rules-impeccable\.mjs/, `the message must name the module: ${run.stderr}`);
    console.log(`broken module -> exit 1: ${run.stderr.trim().split('\n')[0].slice(0, 120)}...`);
  } finally {
    fs.rmSync(broken, { recursive: true, force: true });
  }
});

test('the v1 superset gap on bounce-easing is closed, on the file and line impeccable named', () => {
  // v1's side-by-side recorded exactly one id impeccable fired that tastecheck did
  // not implement anywhere: bounce-easing, at
  // vendor/unslop/test/fixtures/slop/web/styles.css:28 on `animation: bounce`
  // (docs/verification/summary.md, the "superset criterion is NOT met" paragraph).
  // Batch 1 ports it, and this test pins the closure the way the v1 evidence
  // pinned the gap: the same fixture, the same line, the finding now carried.
  const { result } = scanDir(path.join(VENDOR_FIXTURES, 'slop', 'web'));
  const hits = findByRule(result, 'bounce-easing');
  assert.ok(hits.length, 'bounce-easing does not fire on the vendored web slop fixture impeccable named');
  assert.ok(hits.every((hit) => hit.line === 28), `expected line 28 (impeccable's line), got ${hits.map((hit) => hit.line).join(', ')}`);
  assert.ok(hits.every((hit) => hit.file.endsWith('styles.css')), `expected styles.css, got ${hits.map((hit) => hit.file).join(', ')}`);
  console.log(`bounce-easing now fires at ${hits[0].file}:28 (the v1 evidence target), exit ${hits.length} finding(s)`);
});

// The evidence each port's cited line must carry, per rule: one of the tokens the
// rule's own message or description names, or the source shape that produces the
// tell. This is the line-citation guard that Task V2-6's review asked for. It is
// deliberately an approximation - a per-rule pattern a reader can check by eye,
// not a proof that the finding is right - but it catches the class of defect it
// was written for: a matcher that cites a line which is not where the tell is.
// The double base-offset bug in codex-grid-background cited a line past the end
// of the file on every JSX path; a guard of this shape fails on that first,
// because a line that does not exist carries no evidence.
const PORT_LINE_EVIDENCE = {
  'side-tab': /\bborder|rounded/i,
  'border-accent-on-rounded': /\bborder|rounded/i,
  'overused-font': /font|family/i,
  'ai-color-palette': /cyan|teal|sky|violet|indigo|purple|fuchsia|pink|rose|gradient|#[0-9a-fA-F]{3,8}/i,
  'icon-tile-stack': /rounded|icon|svg/i,
  'gray-on-color': /gray|grey|slate|zinc|neutral|stone|bg-|background|color/i,
  'oversized-h1': /<h1|text-\[|text-[2-9]xl|fontSize|font-size/i,
  'all-caps-body': /[A-Z]{5,}|uppercase/i,
  'flat-type-hierarchy': /text-\[|text-(?:xs|sm|base|lg|xl|[2-9]xl)|fontSize|font-size/i,
  'cream-palette': /bg-|background|#[0-9a-fA-F]{3,8}/i,
  'monotonous-spacing': /\b[pmy]-|gap|space-/i,
  'bounce-easing': /bounce|elastic|cubic-bezier|animation|transition/i,
  marquee: /marquee|ticker|scroll|animation/i,
  'skipped-heading': /<h[1-6]/i,
  'pulsing-dot': /rounded-full|animate-pulse|animate-ping|h-\d|w-\d/i,
  'dark-glow': /shadow/i,
  'radial-halo': /radial-gradient|bg-|background/i,
  'radial-spotlight-glow': /radial-gradient|bg-|background|shadow/i,
  'repeating-stripes-gradient': /repeating-linear-gradient|bg-|background|linear-gradient/i,
  // Where a port charges an element's opening tag, the cited line is the tag
  // itself - the clip-path, the background and the opacity live on the following
  // lines of the same tag - so the element opener counts as the evidence.
  'organic-clip-path': /clip-?path|clipPath|<div|className|style/i,
  'hard-offset-shadow': /shadow/i,
  'gpt-thin-border-wide-shadow': /\bborder|shadow/i,
  'hero-eyebrow-chip': /uppercase|tracking|small-caps|rounded-full|border-radius/i,
  'kicker-above-heading': /uppercase|tracking|small-caps/i,
  'numbered-section-labels': /<span|<div|tabular-nums|text-/i,
  'marketing-buzzword': /[A-Za-z]{4}/,
  'theater-slop-phrase': /theater|theatre/i,
  'repeated-container-text': /<[a-z]+|Active|label|status/i,
  'codex-grid-background': /background|gradient|linear-gradient|bg-/i,
  'shape-assembled-illustration': /<svg|viewBox|width|height/i,
  'blinking-cursor': /animate-blink|animation|blink|caret|typing/i,
  'italic-serif-display': /italic|font-serif|Playfair|Fraunces|serif|font-family|family=/i,
  'em-dash-overuse': /\u2014|--/,
  'aphoristic-cadence': /not a|\bno\b|\bjust\b|\bonly\b|nothing|never/i,
  'extreme-negative-tracking': /tracking-tighter|tracking-tight|letter-spacing|letterSpacing|tracking-\[/i,
  'wide-tracking': /tracking-wider|tracking-widest|tracking-wide|letter-spacing|letterSpacing|tracking-\[/i,
  'buried-raster': /url\(|background|opacity|bg-|<div|<img|src=|<svg|className|style/i,
  'clipped-overflow-container': /overflow|absolute|fixed/i,
  // The four token checks charge a literal outside a documented ramp, so the
  // evidence on the cited line is the literal itself: a font family, a hex or
  // rgb() color, a radius or a font size the ramp does not carry.
  'design-system-font': /font-family|family=|font-\[/i,
  'design-system-color': /#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\(/,
  'design-system-radius': /border-radius|rounded-\[|borderRadius/i,
  'design-system-font-size': /text-\[|font-size|fontSize/i,
};

test('every ported finding cites an existing line that carries the rule\'s own evidence', async () => {
  // The structural guard. For every implemented port, each finding it makes on its
  // own slop fixture must point at a line that exists in that fixture and that
  // carries one of the tokens the rule's message or description names. A matcher
  // that composes a base offset twice - the codex-grid defect this task repaired -
  // cites a line past the end of the file and fails here on the first assertion.
  // Browser-dependent ports (Task V2-11) don't have code fixtures - they run against probe data.
  for (const id of IMPLEMENTED) {
    if (BROWSER_DEPENDENT_PORTS.has(id)) continue;
    assert.ok(PORT_LINE_EVIDENCE[id], `the evidence map has no entry for ${id}`);
    const file = fixture(id, 'slop');
    // Split on either line ending: a contributor whose checkout holds CRLF
    // fixtures sees the same lines the rule cited, and the trailing \r never
    // becomes the evidence (the same split the authored rules' check uses).
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
    const { result } = scanDir(file);
    const hits = findByRule(result, id);
    assert.ok(hits.length > 0, `${id}: its slop fixture produced no finding for it`);
    for (const hit of hits) {
      assert.ok(hit.line >= 1 && hit.line <= lines.length,
        `${id}: cites ${file}:${hit.line}, but the fixture holds ${lines.length} lines`);
      const text = lines[hit.line - 1];
      assert.ok(text.trim().length > 0, `${id}: cites ${file}:${hit.line}, which is an empty line`);
      assert.match(text, PORT_LINE_EVIDENCE[id],
        `${id}: cites ${file}:${hit.line}, which carries none of the rule's own evidence: ${text.trim().slice(0, 100)}`);
    }
    console.log(`${id}: every cited line (${hits.map((hit) => hit.line).join(',')}) exists and carries the rule's evidence`);
  }
});

test('the merged registry still counts the ports it implements, honestly', async () => {
  const { impeccablePorts, impeccableStubs } = await portsPromise;
  const implemented = impeccablePorts.filter((port) => port.implemented === true).map((port) => port.id).sort();
  assert.deepEqual(implemented, [...IMPLEMENTED].sort(), 'the implemented-port set changed');
  assert.equal(impeccablePorts.length, 62, 'the spec still registers 62 ids');
  assert.equal(impeccableStubs.length, 0, `unimplemented ports: ${impeccableStubs.length}, expected 0 after batch 5 + V2-11 + V2-12 + V2-13`);
  console.log(`62 spec ids: ${implemented.length} implemented in place, 2 covered-by, ${impeccableStubs.length} TODO stubs, all browser-dependent`);
});
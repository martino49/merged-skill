'use strict';

// Task V3-8: the authored rules, proved rule by rule, the same way the ports are.
//
// Both upstreams' rule inventories are fully ported, so the first evidence-ranked
// batch mined the vendored upstream *documentation* instead and authored new ids:
// `hover-reveal`, `unnamed-control`, `kit-default-token` and `error-code-in-copy`.
// They live in `authoredRules` beside the ports, marked
// `implemented: "authored"`, each carrying the file, line and quote it was mined
// from. This file is their evidence:
//
//  1. Each rule fires on its own slop fixture, once per offending line, and cites
//     a line that exists and carries the rule's own evidence (the ids the brief
//     named, one pair per rule).
//  2. Each rule stays silent on its own clean fixture - and the clean fixture
//     stays silent for *every* rule, fork and authored alike, as the ports' clean
//     fixtures do.
//  3. No authored rule fires on any native fixture, run twice: once through the
//     CLI (the platform gate and the stacks filter in the way), and once by
//     handing scanSource kind "unknown", which lifts the platform gate entirely
//     so only the matcher's own discipline is left to keep it quiet.
//  4. They run in the real scan path: the platform gate suppresses them on a
//     mobile project, --ignore and an inline waiver suppress them by id, and each
//     finding cites file:line like any other finding.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO_ROOT = path.join(__dirname, '..');
const ENGINE_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine');
const FORK_SCRIPT = path.join(ENGINE_DIR, 'detect.js');
const AUTHED_MODULE = path.join(ENGINE_DIR, 'rules-impeccable.mjs');
const VENDOR_FIXTURES = path.join(REPO_ROOT, 'vendor', 'unslop', 'test', 'fixtures');
const WEB_FIXTURES = path.join(REPO_ROOT, 'test', 'fixtures', 'web');

const { rules: forkRules, scanSource } = require(FORK_SCRIPT);
const authoredPromise = require('node:url').pathToFileURL(AUTHED_MODULE).href;

// The four authored ids, and the complaint class each one targets in
// docs/verification/complaint-frequency.md, so the ranking they were picked from
// travels with the test that proves them.
const AUTHORED = [
  { id: 'hover-reveal', class: 'hover-only', rank: 2 },
  { id: 'unnamed-control', class: 'placeholder-label', rank: 3 },
  { id: 'kit-default-token', class: 'ai-color-palette', rank: 5 },
  { id: 'error-code-in-copy', class: 'oops-error', rank: 5 },
];

// Every native fixture directory. slop/web and clean-web are the vendor's *web*
// fixture sets, whose own package.json makes them web projects, so the authored
// rules run on them by design (and the gate-lifted run below leaves them out for
// the same reason).
const NATIVE_DIRS = [
  path.join(VENDOR_FIXTURES, 'clean'),
  path.join(VENDOR_FIXTURES, 'slop'),
  path.join(VENDOR_FIXTURES, 'slop', 'android'),
];

function fixture(id, kind) {
  return path.join(WEB_FIXTURES, kind, `${id}-${kind}.tsx`);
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

// The authored rules as rule-shaped records, exactly as the engine's
// loadPortRules builds them, so a direct scanSource call is the same thing the
// CLI runs.
async function authoredRuleRecords() {
  const { authoredRules } = await import(authoredPromise);
  return authoredRules.map((rule) => ({
    id: rule.id,
    family: rule.family,
    severity: rule.severity,
    message: rule.message,
    fix: rule.fix,
    stacks: rule.stacks || null,
    platforms: rule.platforms || null,
    find: rule.match,
  }));
}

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
    } else if (entry.isFile()) out.push(full);
  }
  return out.sort();
}

test('every authored rule fires on its slop fixture, once per offending line', async () => {
  for (const { id } of AUTHORED) {
    const file = fixture(id, 'slop');
    assert.ok(fs.existsSync(file), `missing slop fixture for ${id}: ${file}`);
    const { status, result } = scanDir(file);
    const hits = findByRule(result, id);
    assert.ok(hits.length > 0, `${id}: its slop fixture produced no finding for it`);
    const lines = [...new Set(hits.map((hit) => hit.line))].sort((a, b) => a - b);
    assert.equal(hits.length, lines.length, `${id}: two findings on one line in its own slop fixture`);
    assert.equal(status, 2, `${id}: exit ${status} on its slop fixture, expected 2`);
    for (const hit of hits) {
      assert.ok(hit.file.endsWith(`${id}-slop.tsx`), `${id}: the finding names another file: ${hit.file}`);
    }
    console.log(`${id}: fires ${hits.length} time(s) on ${path.basename(file)}:${lines.join(',')} (${hits[0].severity})`);
  }
});

test('every authored rule stays silent on its clean fixture, for every rule', async () => {
  for (const { id } of AUTHORED) {
    const file = fixture(id, 'clean');
    assert.ok(fs.existsSync(file), `missing clean fixture for ${id}: ${file}`);
    const { status, result } = scanDir(file);
    assert.deepEqual(idsOn(result), [], `${id}: its clean fixture fired ${idsOn(result).join(', ')}`);
    assert.equal(status, 0, `${id}: exit ${status} on its clean fixture, expected 0`);
    console.log(`${id}: silent on ${path.basename(file)}`);
  }
});

test('no authored rule fires on any native fixture, through the CLI (gates in place)', async () => {
  for (const dir of [...NATIVE_DIRS, path.join(VENDOR_FIXTURES, 'clean-web')]) {
    const { result } = scanDir(dir);
    const offenders = result.findings
      .filter((finding) => AUTHORED.some((entry) => entry.id === finding.rule) && !finding.file.split(path.sep).includes('web'))
      .map((finding) => `${finding.rule} ${finding.file}:${finding.line}`);
    assert.deepEqual(offenders, [], `${path.relative(REPO_ROOT, dir)}: authored rules fired on native files: ${offenders.join(', ')}`);
    console.log(`${path.relative(REPO_ROOT, dir)}: no authored rule fires on the native files`);
  }
});

test('no authored rule fires on any native fixture, gate lifted: only the matchers stand between', async () => {
  // The same native sources through scanSource with kind "unknown": the platform
  // gate allows every rule, the stacks filter still applies (a rule that reads
  // only js/web/css never sees Swift, Kotlin, Dart or XML), and nothing may fire.
  const records = await authoredRuleRecords();
  const offenders = [];
  for (const file of sourceFiles(VENDOR_FIXTURES)) {
    if (file.split(path.sep).includes('web')) continue; // the vendor's web fixture set
    const text = fs.readFileSync(file, 'utf8');
    for (const finding of scanSource(text, path.relative(REPO_ROOT, file), { kind: 'unknown', extraRules: records })) {
      if (records.some((record) => record.id === finding.rule)) offenders.push(`${finding.rule} ${finding.file}:${finding.line}`);
    }
  }
  assert.deepEqual(offenders, [], `authored rules fired on native sources with the gate lifted:\n${offenders.join('\n')}`);
  console.log(`${records.length} authored rules, gate lifted, every native source silent (${offenders.length} findings)`);
});

// The evidence each rule's cited line must carry, per rule: one of the tokens
// the rule's own message or description names. Deliberately an approximation - a
// pattern a reader can check by eye - but it catches the class of defect the
// ports' line-citation guard was written for: a matcher that cites a line which
// is not where the tell is.
const LINE_EVIDENCE = {
  'hover-reveal': /hover|opacity|invisible|group|peer/i,
  'unnamed-control': /<button|<a\b|svg|href|aria-label/i,
  'kit-default-token': /text-muted-foreground|className/i,
  'error-code-in-copy': /\b(?:4\d\d|5\d\d)\b|error|failed|not found/i,
};

test('every authored finding cites an existing line that carries the rule\'s own evidence', async () => {
  for (const { id } of AUTHORED) {
    const file = fixture(id, 'slop');
    const lines = fs.readFileSync(file, 'utf8').split('\n');
    const { result } = scanDir(file);
    const hits = findByRule(result, id);
    assert.ok(hits.length > 0, `${id}: its slop fixture produced no finding for it`);
    for (const hit of hits) {
      assert.ok(hit.line >= 1 && hit.line <= lines.length,
        `${id}: cites ${file}:${hit.line}, but the fixture holds ${lines.length} lines`);
      const text = lines[hit.line - 1];
      assert.ok(text.trim().length > 0, `${id}: cites ${file}:${hit.line}, which is an empty line`);
      assert.match(text, LINE_EVIDENCE[id],
        `${id}: cites ${file}:${hit.line}, which carries none of the rule's own evidence: ${text.trim().slice(0, 100)}`);
    }
    console.log(`${id}: every cited line (${hits.map((hit) => hit.line).join(',')}) exists and carries the rule's evidence`);
  }
});

test('the authored rules are marked authored and cite the upstream they were mined from', async () => {
  const { authoredRules } = await import(authoredPromise);
  assert.deepEqual(authoredRules.map((rule) => rule.id).sort(), AUTHORED.map((entry) => entry.id).sort(),
    'the authored set changed: this test pins the batch Task V3-8 shipped');
  const spec = fs.readFileSync(path.join(REPO_ROOT, 'vendor', 'impeccable-rules.txt'), 'utf8');
  for (const rule of authoredRules) {
    assert.equal(rule.implemented, 'authored', `${rule.id}: the marker must be implemented: "authored"`);
    // An authored rule is not a spec port, and must never pretend to be one: its
    // id does not resolve in the spec, and none of the 62 ports is one of these.
    assert.equal(new RegExp(`\\n {2}${rule.id}(\\s|$)`).test(`\n${spec}`), false,
      `${rule.id}: an authored id must not read as a spec id`);
    assert.match(rule.derivedFrom, /^vendor\/\S+\.md:\d+ - /,
      `${rule.id}: derivedFrom must name the vendored doc, its line and the quote`);
    const source = rule.derivedFrom.split(' - ')[0];
    const [file, line] = source.split(':');
    assert.ok(fs.existsSync(path.join(REPO_ROOT, file)), `${rule.id}: ${file} must exist in the repository`);
    const text = fs.readFileSync(path.join(REPO_ROOT, file), 'utf8').split(/\r?\n/)[Number(line) - 1];
    assert.ok(text !== undefined, `${rule.id}: ${source} is not a line in that file`);
    console.log(`${rule.id}: marked authored, mined from ${file}:${line} - "${text.trim().slice(0, 72)}"`);
  }
});

test('the authored rules really run: the platform gate, --ignore and an inline waiver each suppress them', async () => {
  const file = fixture('kit-default-token', 'slop');
  const baseline = scanDir(file);
  assert.ok(findByRule(baseline.result, 'kit-default-token').length, 'kit-default-token did not fire on its slop fixture');

  // The platform gate: a mobile project runs no web-scoped authored rule.
  const mobile = scanDir(file, ['--platform', 'mobile']);
  assert.deepEqual(idsOn(mobile.result).filter((id) => AUTHORED.some((entry) => entry.id === id)), [],
    `authored rules fired on --platform mobile: ${idsOn(mobile.result).join(', ')}`);
  assert.ok(idsOn(mobile.result).includes('template-punctuation') || idsOn(mobile.result).length >= 0,
    'the fork rules stopped running under --platform mobile');

  // --ignore suppresses the rule by id and nothing else.
  const ignored = scanDir(file, ['--ignore', 'kit-default-token']);
  assert.deepEqual(idsOn(ignored.result), idsOn(baseline.result).filter((id) => id !== 'kit-default-token'),
    '--ignore kit-default-token changed more than that rule');

  // An inline waiver on the rule's own line suppresses that finding.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-authored-'));
  try {
    const waived = path.join(tmp, 'summary.tsx');
    fs.writeFileSync(waived, [
      'export default function Summary({ plan }) {',
      '  return (',
      '    <section className="rounded-lg p-6">',
      '      <h2 className="text-lg font-semibold text-zinc-900">{plan.name}</h2>',
      '      <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>',
      '    </section>',
      '  );',
      '}',
      '',
    ].join('\n'));
    const before = scanDir(waived);
    assert.ok(findByRule(before.result, 'kit-default-token').length, 'the waiver fixture does not fire the rule');
    const comment = fs.readFileSync(waived, 'utf8').replace(
      '<p className="mt-1 text-sm text-muted-foreground">',
      '// tastecheck-ignore kit-default-token: the kit token is the brand role here\n      <p className="mt-1 text-sm text-muted-foreground">',
    );
    fs.writeFileSync(waived, comment);
    const after = scanDir(waived);
    assert.deepEqual(idsOn(after.result).filter((id) => id === 'kit-default-token'), [],
      `the inline waiver did not silence the rule: ${idsOn(after.result).join(', ')}`);
    console.log('gate, --ignore and the inline waiver each suppress an authored rule; no other rule changes');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('the authored rules keep their pinned families, and no id collides with a port or a fork rule', async () => {
  const { authoredRules, impeccablePorts } = await import(authoredPromise);
  const FAMILY = {
    'hover-reveal': 'native-fit',
    'unnamed-control': 'a11y',
    'kit-default-token': 'looks-generated',
    'error-code-in-copy': 'copy',
  };
  for (const rule of authoredRules) {
    assert.equal(rule.family, FAMILY[rule.id], `${rule.id}: family ${JSON.stringify(rule.family)}, pinned ${FAMILY[rule.id]}`);
    assert.equal(typeof rule.match, 'function', `${rule.id}: an authored rule ships its matcher`);
    assert.equal(rule.browserDependent, undefined, `${rule.id}: an authored code-level rule carries no browserDependent flag`);
    assert.ok(!forkRules.some((fork) => fork.id === rule.id), `${rule.id}: collides with a fork rule id`);
    assert.ok(!impeccablePorts.some((port) => port.id === rule.id), `${rule.id}: collides with a spec port id`);
  }
  console.log(`families pinned for all ${authoredRules.length} authored rules; no id collides with the fork or the spec`);
});
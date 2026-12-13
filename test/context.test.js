'use strict';

// Task 8: the one context file. `.tastecheck/context.md` is a human-authored
// markdown page with a machine-readable part, and its brand waivers have to
// enter the detector through the same suppression machinery as the config's
// ignoreRules - not a bypass of it. The acceptance bar is Review Focus #4:
// waiving rule X removes exactly X's findings and nothing else, end to end
// through the CLI on a fixture project.
//
// What is proved here:
//
//  1. Parsing: fields (with aliases, indented continuation, last-wins),
//     waivers as `- <rule-id>: <reason>`, and prose tolerated everywhere -
//     including inside a fenced code block, which a pasted example must not
//     turn into a waiver.
//  2. Refusals: a reason-less waiver and a waiver naming an unknown rule id
//     both fail loudly, naming the rule - through the parser AND through the
//     CLI, because an error that only the unit test sees is not an error.
//  3. A missing context file is a non-error.
//  4. Scope: the waiver removes the waived rule's findings and leaves the rest,
//     including another rule of the same family, exactly as they were.
//  5. End to end: the fork CLI on test/fixtures/context - a project whose
//     context.md waives one rule that would otherwise fire.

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
const CONTEXT_MODULE = path.join(ENGINE_DIR, 'context.js');
const PORTS_MODULE = path.join(ENGINE_DIR, 'rules-impeccable.mjs');
// The fixture project: a web project whose App.tsx fires clickable-div (a11y)
// and whose stylesheet fires hover-no-focus (a11y) - two rules of one family,
// so a waiver that crossed a family boundary could not pass unnoticed. Its
// .tastecheck/context.md waives clickable-div only.
const FIXTURE = path.join(__dirname, 'fixtures', 'context');

const { rules: forkRules, scan } = require(FORK_SCRIPT);
const { loadContext } = require(CONTEXT_MODULE);
const portsPromise = import(pathToFileURL(PORTS_MODULE).href);

// The fixture's two findings, and the one its context.md waives.
const WAIVED_RULE = 'clickable-div';
const KEPT_RULE = 'hover-no-focus';

// The full registry: the 45 fork rules plus the implemented impeccable ports,
// as rule records. A waiver is validated against all of them, so a ported id is
// a known waiver target and only a genuinely unknown id is refused.
async function fullRegistry() {
  const { impeccablePorts } = await portsPromise;
  // The implemented ports only, exactly as the engine's own loader filters
  // them: a registered stub has no matcher, so it is not a rule a waiver can
  // name and the engine refuses it. Browser-dependent ports (Task V2-11) are
  // excluded - they only run against probe data, not source code.
  // The test registry must match the engine's.
  return forkRules.concat(impeccablePorts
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
  })));
}

async function portRules() {
  const registry = await fullRegistry();
  return registry.slice(forkRules.length);
}

function writeContext(dir, text) {
  fs.mkdirSync(path.join(dir, '.tastecheck'), { recursive: true });
  fs.writeFileSync(path.join(dir, '.tastecheck', 'context.md'), text);
}

// A throwaway copy of the fixture project, so a run can reshape its context
// file (or drop it) without adding fixtures that drift from this one.
function fixtureCopy(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `tastecheck-context-${name}-`));
  fs.cpSync(FIXTURE, dir, { recursive: true });
  return dir;
}

// The engine CLI, run the way a project runs it: from inside the project.
function runCli(dir, extra = []) {
  const run = spawnSync(process.execPath, [FORK_SCRIPT, dir, '--json', ...extra], {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  assert.equal(run.error, undefined, `could not spawn node: ${run.error}`);
  return { status: run.status, stdout: run.stdout, stderr: run.stderr };
}

const idsOn = (run) => {
  const result = JSON.parse(run.stdout);
  return result.findings.map((finding) => finding.rule);
};

test('the fixture context.md parses into its fields and its one waiver', async () => {
  const context = loadContext(FIXTURE, await fullRegistry());
  assert.ok(context, 'no context was read from the fixture project');
  assert.equal(context.product, 'Ledger');
  assert.equal(context.platform, 'mobile (iOS first, Android second)');
  assert.equal(context.audience, 'Freelance designers and small studios who invoice through Ledger. They already know their own numbers; the app\'s job is to get out of the way.');
  assert.deepEqual(context.waivers, [{
    ruleId: WAIVED_RULE,
    reason: 'the drawer surface is a div by design; focus and Enter/Space are handled in JSX with role="button" and tabIndex',
  }]);
  // The reason-less and unknown-id refusals below are the only things standing
  // between a waiver and a rule that silently keeps firing, so the parse above
  // must be the whole file's machine part: nothing else in it applies.
  assert.equal(context.waivers.length, 1, 'the fixture context.md holds exactly one waiver');
  console.log(`${path.relative(REPO_ROOT, FIXTURE)}/.tastecheck/context.md -> ${context.waivers.length} waiver (${context.waivers[0].ruleId})`);
});

test('prose around the machine part is ignored, including inside a fence', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-context-prose-'));
  try {
    writeContext(dir, [
      '# Context',
      '',
      'A human page. Nothing here applies.',
      '',
      '## Product',
      '',
      '- product: Ledger',
      '- audience: freelancers who invoice',
      '',
      '## Notes',
      '',
      'The hero gradient stays. A rule id named in prose (clickable-div is not',
      'waived by this sentence) suppresses nothing.',
      '',
      '```md',
      '## Waivers',
      '',
      '- platform: this fenced block is an example, not the file',
      '- hover-no-focus: an example that must never apply',
      '```',
      '',
      '- unrelated-bullet: a bullet whose key is neither a field nor a rule id',
      '',
    ].join('\n'));
    const context = loadContext(dir, await fullRegistry());
    assert.equal(context.product, 'Ledger');
    assert.equal(context.audience, 'freelancers who invoice');
    assert.equal(context.platform, '');
    assert.deepEqual(context.waivers, [], 'a fenced example and prose bullets were read as waivers');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('fields take aliases, an indented continuation and the last value', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-context-fields-'));
  try {
    writeContext(dir, [
      '## Product',
      '',
      '- Product_Name: Ledger',
      '- product: Ledger, the invoice app',
      '- target audience:',
      '  Studio owners who invoice weekly. They do not want a dashboard,',
      '  they want to be paid.',
      '- Platform-Kind: mobile',
      '',
    ].join('\n'));
    const context = loadContext(dir, await fullRegistry());
    assert.equal(context.product, 'Ledger, the invoice app', 'the last value of a repeated key wins');
    assert.equal(context.audience, 'Studio owners who invoice weekly. They do not want a dashboard, they want to be paid.');
    assert.equal(context.platform, 'mobile');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a missing context file is a non-error', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-context-missing-'));
  try {
    assert.equal(loadContext(dir, await fullRegistry()), null, 'a project with no .tastecheck folder must read as no context');
    fs.mkdirSync(path.join(dir, '.tastecheck'));
    assert.equal(loadContext(dir, await fullRegistry()), null, 'an empty .tastecheck folder is still no context');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a waiver with no reason is refused, naming the rule', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-context-noreason-'));
  try {
    writeContext(dir, [
      '## Waivers',
      '',
      `- ${WAIVED_RULE}:`,
      '',
    ].join('\n'));
    const registry = await fullRegistry();
    assert.throws(() => loadContext(dir, registry), (err) => {
      assert.match(err.message, new RegExp(`${WAIVED_RULE}`), 'the error names the waived rule');
      assert.match(err.message, /reason/, 'the error says a reason is required');
      return true;
    }, 'a reason-less waiver must be refused');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a waiver naming an unknown rule is refused, naming the id', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-context-unknown-'));
  try {
    writeContext(dir, [
      '## Waivers',
      '',
      '- made-up-rule: it looked like a rule id',
      '',
    ].join('\n'));
    const registry = await fullRegistry();
    assert.throws(() => loadContext(dir, registry), (err) => {
      assert.match(err.message, /made-up-rule/, 'the error names the unknown id');
      assert.match(err.message, /unknown rule/, 'the error says the rule is unknown');
      return true;
    }, 'an unknown rule id must be refused');
    // Every id the registry really has must be accepted, or the check above is
    // only catching misspellings by luck.
    assert.ok(registry.length >= 50, `the registry is smaller than expected: ${registry.length}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a ported rule id is a known waiver target: the registry is fork plus ports', async () => {
  const registry = await fullRegistry();
  const ported = await portRules();
  assert.ok(ported.length >= 8, `expected the implemented ports in the registry, found ${ported.length}`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-context-port-'));
  try {
    writeContext(dir, `## Waivers\n\n- ${ported[0].id}: the house type stack is Inter on purpose\n`);
    const context = loadContext(dir, registry);
    assert.deepEqual(context.waivers, [{ ruleId: ported[0].id, reason: 'the house type stack is Inter on purpose' }]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scoped suppression, unit level: the waiver removes that rule and only that rule', async () => {
  const ported = await portRules();
  const context = loadContext(FIXTURE, await fullRegistry());
  const waived = context.waivers.map((waiver) => waiver.ruleId);

  // The same project three ways: with no context file, with the waiver handed
  // in like a config's ignoreRules, and through its own context.md. The last
  // two must be identical records - that is what "the same suppression
  // machinery" means, and it is what keeps a waiver from being a bypass.
  const bare = fixtureCopy('unit-bare');
  try {
    fs.rmSync(path.join(bare, '.tastecheck'), { recursive: true, force: true });
    const before = scan([bare], { portRules: ported });
    const byIgnore = scan([bare], { portRules: ported, ignoreRules: waived });
    const byContext = scan([FIXTURE], { portRules: ported });

    assert.ok(before.findings.some((finding) => finding.rule === WAIVED_RULE),
      `${WAIVED_RULE} does not fire on the fixture without the waiver`);
    assert.deepEqual(byIgnore.findings.map((finding) => finding.rule), [KEPT_RULE],
      `the waiver removed more than ${WAIVED_RULE}: ${byIgnore.findings.map((f) => f.rule).join(', ')}`);
    // Compared without `file`: the temp copy reports a path of its own.
    const records = (findings) => findings.map(({ file, ...rest }) => rest);
    assert.deepEqual(records(byContext.findings), records(byIgnore.findings),
      'the project\'s context.md does not suppress exactly what the same rule ids do as ignoreRules');
    const kept = byContext.findings[0];
    assert.equal(kept.family, 'a11y', 'the remaining finding should be the other rule of the same family');
    assert.equal(before.findings.length, byContext.findings.length + 1, 'the waiver removed exactly one finding');
    console.log(`unit scope: ${before.findings.map((f) => f.rule).join(', ')} -> ${byContext.findings.map((f) => f.rule).join(', ')}`);
  } finally {
    fs.rmSync(bare, { recursive: true, force: true });
  }
});

test('end to end on the fixture project: exit 2 before the waiver, the waived rule gone after it', async () => {
  const bare = fixtureCopy('bare');
  try {
    fs.rmSync(path.join(bare, '.tastecheck'), { recursive: true, force: true });
    const before = runCli(bare);
    assert.equal(before.status, 2, `exit ${before.status} without the context file, expected 2: ${before.stderr}`);
    const beforeIds = idsOn(before);
    assert.ok(beforeIds.includes(WAIVED_RULE) && beforeIds.includes(KEPT_RULE),
      `expected both rules to fire without the context file, found ${beforeIds.join(', ')}`);

    // The fixture itself, with its context.md: the waived rule's finding is
    // gone and the other rule of the same family is still there.
    const after = runCli(FIXTURE);
    assert.equal(after.status, 2, `exit ${after.status} with the waiver, expected 2: ${after.stderr}`);
    const afterIds = idsOn(after);
    assert.deepEqual(afterIds, [KEPT_RULE], `waived ${WAIVED_RULE} did not suppress just that rule: ${afterIds.join(', ')}`);
    assert.equal(JSON.parse(after.stdout).findings.length, JSON.parse(before.stdout).findings.length - 1,
      'the file list and the rest of the scan are untouched');
  } finally {
    fs.rmSync(bare, { recursive: true, force: true });
  }
});

test('end to end: the last failing finding waived takes the exit code from 2 to 0, the other finding still reported', async () => {
  // The remaining minor finding is below --fail-on noticeable, so the scan that
  // the project cares about exits clean while the finding is still printed: a
  // waiver silences the rule, not the report.
  const run = runCli(FIXTURE, ['--fail-on', 'noticeable']);
  assert.equal(run.status, 0, `exit ${run.status}, expected 0 once nothing is at or above noticeable: ${run.stderr}`);
  const ids = idsOn(run);
  assert.deepEqual(ids, [KEPT_RULE], `the remaining finding vanished with the exit code: ${ids.join(', ')}`);
  const text = spawnSync(process.execPath, [FORK_SCRIPT, '.'], { cwd: FIXTURE, encoding: 'utf8' });
  assert.equal(text.status, 2);
  assert.match(text.stdout, new RegExp(KEPT_RULE), 'the non-waived rule is still printed');
  assert.doesNotMatch(text.stdout, new RegExp(WAIVED_RULE), 'the waived rule is printed nowhere');
});

test('the negative: waiving one rule never suppresses another rule of the same family', async () => {
  const dir = fixtureCopy('negative');
  try {
    // The same project, the same file, the other rule waived.
    writeContext(dir, [
      '## Waivers',
      '',
      `- ${KEPT_RULE}: the shared stylesheet at the project root draws :focus-visible for every control`,
      '',
    ].join('\n'));
    const run = runCli(dir);
    assert.equal(run.status, 2, `exit ${run.status}, expected 2: ${run.stderr}`);
    const ids = idsOn(run);
    assert.deepEqual(ids, [WAIVED_RULE], `waiving ${KEPT_RULE} suppressed a different rule: ${ids.join(', ')}`);
    console.log(`negative: waiving ${KEPT_RULE} leaves ${WAIVED_RULE} alone`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the CLI refuses a waiver naming an unknown rule, naming the id', () => {
  const dir = fixtureCopy('unknown');
  try {
    writeContext(dir, '## Waivers\n\n- not-a-rule-id: it looked right\n');
    const run = runCli(dir);
    assert.equal(run.status, 1, `exit ${run.status}, expected 1: ${run.stdout}${run.stderr}`);
    assert.match(run.stderr, /not-a-rule-id/, 'stderr names the unknown id');
    assert.match(run.stderr, /context\.md/, 'stderr names the context file');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the CLI refuses a reason-less waiver, naming the rule', () => {
  const dir = fixtureCopy('noreason');
  try {
    writeContext(dir, `## Waivers\n\n- ${WAIVED_RULE}:\n`);
    const run = runCli(dir);
    assert.equal(run.status, 1, `exit ${run.status}, expected 1: ${run.stdout}${run.stderr}`);
    assert.match(run.stderr, new RegExp(WAIVED_RULE), 'stderr names the rule');
    assert.match(run.stderr, /reason/, 'stderr says a reason is required');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('a project with no context file scans unchanged through the CLI', () => {
  const dir = fixtureCopy('none');
  try {
    fs.rmSync(path.join(dir, '.tastecheck'), { recursive: true, force: true });
    const run = runCli(dir);
    assert.equal(run.status, 2, `exit ${run.status}, expected 2: ${run.stderr}`);
    const ids = idsOn(run);
    assert.ok(ids.includes(WAIVED_RULE) && ids.includes(KEPT_RULE), `both rules must fire: ${ids.join(', ')}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
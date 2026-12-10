'use strict';

// Task 4: rule-schema invariants for the tastecheck registry.
//
// Pins the merged schema every rule must declare, the uniqueness of ids, the
// list-rules surface, and the doc <-> registry consistency check that becomes
// real once reference/ gains content (Task 9). It also re-asserts the Task 3
// baseline fixture counts through the forked CLI, so a metadata edit that
// drifts a matcher fails here even before fork.test.js runs.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO_ROOT = path.join(__dirname, '..');
const SKILL_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck');
const ENGINE_DIR = path.join(SKILL_DIR, 'scripts', 'engine');
const LIST_RULES_SCRIPT = path.join(ENGINE_DIR, 'list-rules.js');
const FORK_SCRIPT = path.join(ENGINE_DIR, 'detect.js');
const FIXTURES_DIR = path.join(REPO_ROOT, 'vendor', 'unslop', 'test', 'fixtures');

const { rules, formatRules } = require(LIST_RULES_SCRIPT);
const { runEngine, relFromRepo } = require('./fork.test.js');

// The merged schema, pinned from the plan (not imported from the implementation,
// so a wrong enum in list-rules.js cannot validate itself).
const FAMILIES = ['looks-generated', 'tasteful-default', 'truthfulness', 'native-fit', 'a11y', 'motion', 'copy'];
const SEVERITIES = ['noticeable', 'minor'];
const PLATFORMS = ['web', 'ios', 'android', 'flutter', 'react-native', 'ionic', 'universal'];

// The 45 rules forked from unslop-anything (Task 3 baseline). Later tasks add
// the impeccable ports; none of these may go missing.
const FORKED_IDS = [
  'slop-gradient', 'gradient-text', 'template-theme', 'default-font', 'glow-shadow',
  'status-dot', 'nested-cards', 'glass-everywhere', 'sparkle-icon', 'default-lucide',
  'emoji-icon', 'unvirtualized-list', 'fixed-text-size', 'back-gesture', 'drawer-nav',
  'breadcrumbs-in-app', 'hover-only', 'keyboard-cover', 'safe-area-off',
  'tracked-caps-label', 'icon-tile', 'decorative-blob', 'transition-all', 'hover-scale',
  'decorative-pulse', 'reduced-motion', 'entrance-everywhere', 'unverified-claim',
  'clickable-div', 'focus-removed', 'img-no-alt', 'placeholder-label', 'zoom-disabled',
  'oops-error', 'buzzword-copy', 'welcome-back', 'vague-button', 'invented-stat',
  'hover-no-focus', 'accent-word', 'template-punctuation', 'placeholder-content',
  'hidden-at-rest', 'animate-layout', 'rtl-physical',
];

// The "critical on sight" flag deliberately carried by the fork's own rules.
const CRITICAL_ON_SIGHT = ['placeholder-label', 'clickable-div', 'focus-removed', 'zoom-disabled'];

// Task 3's baseline, re-asserted through the forked CLI: one row per fixture
// directory with files scanned, findings and exit code.
const BASELINE = [
  { dir: 'vendor/unslop/test/fixtures', files: 29, findings: 113, exit: 2 },
  { dir: 'vendor/unslop/test/fixtures/.unslop-anything', files: 0, findings: 0, exit: 1 },
  { dir: 'vendor/unslop/test/fixtures/clean', files: 5, findings: 0, exit: 0 },
  { dir: 'vendor/unslop/test/fixtures/clean-web', files: 6, findings: 0, exit: 0 },
  { dir: 'vendor/unslop/test/fixtures/slop', files: 18, findings: 113, exit: 2 },
  { dir: 'vendor/unslop/test/fixtures/slop/android', files: 3, findings: 3, exit: 2 },
  { dir: 'vendor/unslop/test/fixtures/slop/web', files: 9, findings: 50, exit: 2 },
];

function markdownFiles(dir) {
  const out = [];
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...markdownFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out.sort();
}

// A backticked token shaped like a rule id: kebab-case with at least two dashes.
// ("--json", ".tastecheck-ignore" and "web-app" are not rule-id shaped.)
const RULE_ID_SHAPE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;

function backtickedTokens(text) {
  return [...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim());
}

function isRuleIdShaped(token) {
  return RULE_ID_SHAPE.test(token) && (token.match(/-/g) || []).length >= 2;
}

test('every rule declares the merged schema fields', () => {
  for (const rule of rules) {
    const where = `rule ${rule.id}`;
    assert.equal(typeof rule.id, 'string', `${where}: id must be a string`);
    assert.ok(rule.id.length > 0, `${where}: id must be non-empty`);
    assert.ok(FAMILIES.includes(rule.family), `${where}: family ${JSON.stringify(rule.family)} is not one of ${FAMILIES.join(' | ')}`);
    assert.ok(SEVERITIES.includes(rule.severity), `${where}: severity ${JSON.stringify(rule.severity)} is not one of ${SEVERITIES.join(' | ')}`);
    assert.ok(Array.isArray(rule.platforms) && rule.platforms.length > 0, `${where}: platforms must be a non-empty array`);
    for (const platform of rule.platforms) {
      assert.ok(PLATFORMS.includes(platform), `${where}: platform ${JSON.stringify(platform)} is not one of ${PLATFORMS.join(' | ')}`);
    }
    assert.equal(typeof rule.fix, 'string', `${where}: fix must be a string`);
    assert.ok(rule.fix.trim().length > 0, `${where}: fix must be a non-empty remediation line`);
    assert.ok(!rule.fix.includes('\n'), `${where}: fix must be one line`);
  }
  console.log(`schema fields ok on all ${rules.length} rules`);
});

test('rule ids are unique and the forked rules are all registered', () => {
  const ids = rules.map((rule) => rule.id);
  const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(duplicates, [], `duplicate rule ids: ${duplicates.join(', ')}`);
  for (const id of FORKED_IDS) {
    assert.ok(ids.includes(id), `the forked rule ${id} is no longer registered`);
  }
  assert.ok(rules.length >= FORKED_IDS.length, `registry shrank: ${rules.length} rules, ${FORKED_IDS.length} forked`);
  console.log(`${rules.length} rules registered, ids unique, all ${FORKED_IDS.length} forked ids present`);
});

test('criticalOnSight flags the fork\'s critical cases and nothing invented', () => {
  const flagged = rules.filter((rule) => rule.criticalOnSight).map((rule) => rule.id);
  assert.deepEqual([...flagged].sort(), [...CRITICAL_ON_SIGHT].sort(), `criticalOnSight rules changed: ${flagged.join(', ')}`);
  for (const rule of rules) {
    if (rule.criticalOnSight !== undefined) {
      assert.equal(rule.criticalOnSight, true, `rule ${rule.id}: criticalOnSight must be true when present`);
    }
  }
  // The third named case (a failed load rendered as an empty list) has no rule
  // in this fork; it is a TODO in list-rules output, not a silent claim.
  console.log(`criticalOnSight: ${flagged.join(', ')}`);
});

test('list-rules prints the full registry, every id included', () => {
  const run = spawnSync(process.execPath, [LIST_RULES_SCRIPT], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(run.status, 0, `list-rules exited ${run.status}: ${run.stderr}`);
  for (const rule of rules) {
    assert.ok(run.stdout.includes(rule.id), `list-rules output is missing the rule id ${rule.id}`);
  }
  // The exported formatter agrees with the CLI output.
  assert.equal(formatRules(rules).split('\n').length, run.stdout.trimEnd().split('\n').length);
  // JSON form for later tasks.
  const json = spawnSync(process.execPath, [LIST_RULES_SCRIPT, '--json'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(json.status, 0, `list-rules --json exited ${json.status}: ${json.stderr}`);
  assert.equal(JSON.parse(json.stdout).length, rules.length);
  console.log(`list-rules prints all ${rules.length} ids; --json agrees`);
});

test('docs under the skill reference no rule id that is not registered', () => {
  const docs = [path.join(SKILL_DIR, 'SKILL.md'), ...markdownFiles(path.join(SKILL_DIR, 'reference'))];
  assert.ok(docs.length > 0, 'expected SKILL.md to exist');
  const ids = new Set(rules.map((rule) => rule.id));
  const unknown = [];
  for (const doc of docs) {
    for (const token of backtickedTokens(fs.readFileSync(doc, 'utf8'))) {
      if (isRuleIdShaped(token) && !ids.has(token)) unknown.push(`${relFromRepo(doc)}: \`${token}\``);
    }
  }
  assert.deepEqual(unknown, [], `backticked rule-id-shaped tokens that are not registered rules:\n${unknown.join('\n')}`);
  console.log(`doc consistency ok across ${docs.length} file(s): ${docs.map((d) => relFromRepo(d)).join(', ')}`);
});

test('the Task 3 baseline fixture counts still hold (no matcher drift)', () => {
  for (const row of BASELINE) {
    const run = runEngine(FORK_SCRIPT, path.join(REPO_ROOT, row.dir));
    assert.equal(run.status, row.exit, `${row.dir}: exit ${run.status}, baseline ${row.exit}`);
    assert.equal(run.result.filesScanned, row.files, `${row.dir}: filesScanned ${run.result.filesScanned}, baseline ${row.files}`);
    assert.equal(run.result.findings.length, row.findings, `${row.dir}: findings ${run.result.findings.length}, baseline ${row.findings}`);
    assert.deepEqual(run.result.unreadable, [], `${row.dir}: unreadable files appeared`);
    assert.deepEqual(run.result.skipped, [], `${row.dir}: skipped files appeared`);
  }
  console.log(`baseline held: ${BASELINE.map((r) => `${r.dir} -> ${r.findings} findings`).join('; ')}`);
});
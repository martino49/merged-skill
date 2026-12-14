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

const { rules, formatRules, loadPorts, loadAuthored, mergedRegistry } = require(LIST_RULES_SCRIPT);
const { runEngine, relFromRepo } = require('./fork.test.js');
// The authored registry (Task V3-8): rules this repository wrote from the
// vendored upstream documentation, marked `implemented: "authored"` in
// rules-impeccable.mjs. They are registry rules, so the schema, family, doc and
// text invariants below cover them exactly as they cover the fork rules and the
// ports.
const authoredPromise = loadAuthored();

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

// The exact family every rule with a matcher must keep, pinned here rather than
// imported: a re-homing of a rule into another family has to break this test,
// not happen silently. Two sets: the 45 forked rules, and the impeccable ports
// implemented in place (Task 6), whose families come from the spec's own
// grouping (a slop tell about a template default is tasteful-default, a rule
// about readability is a11y, and so on).
const FORK_FAMILY = {
  'slop-gradient': 'looks-generated',
  'gradient-text': 'looks-generated',
  'template-theme': 'looks-generated',
  'default-font': 'tasteful-default',
  'glow-shadow': 'looks-generated',
  'status-dot': 'tasteful-default',
  'nested-cards': 'looks-generated',
  'glass-everywhere': 'looks-generated',
  'sparkle-icon': 'looks-generated',
  'default-lucide': 'looks-generated',
  'emoji-icon': 'looks-generated',
  'unvirtualized-list': 'native-fit',
  'fixed-text-size': 'a11y',
  'back-gesture': 'native-fit',
  'drawer-nav': 'native-fit',
  'breadcrumbs-in-app': 'native-fit',
  'hover-only': 'native-fit',
  'keyboard-cover': 'native-fit',
  'safe-area-off': 'native-fit',
  'tracked-caps-label': 'tasteful-default',
  'icon-tile': 'tasteful-default',
  'decorative-blob': 'looks-generated',
  'transition-all': 'motion',
  'hover-scale': 'motion',
  'decorative-pulse': 'motion',
  'reduced-motion': 'motion',
  'entrance-everywhere': 'motion',
  'unverified-claim': 'truthfulness',
  'clickable-div': 'a11y',
  'focus-removed': 'a11y',
  'img-no-alt': 'a11y',
  'placeholder-label': 'a11y',
  'zoom-disabled': 'a11y',
  'oops-error': 'copy',
  'buzzword-copy': 'copy',
  'welcome-back': 'copy',
  'vague-button': 'copy',
  'invented-stat': 'truthfulness',
  'hover-no-focus': 'a11y',
  'accent-word': 'tasteful-default',
  'template-punctuation': 'tasteful-default',
  'placeholder-content': 'truthfulness',
  'hidden-at-rest': 'motion',
  'animate-layout': 'motion',
  'rtl-physical': 'native-fit',
};

// The families the ports implement in place. A port keeps the family its spec
  // id was generated with, so this map is also the spec's own grouping: the Task 6
  // eight, then batch 1 (Task V2-3) which closed `bounce-easing` and five more,
  // then batch 2 (Task V2-4), the visual-effects cluster, then batch 3 (Task
  // V2-5), the copy/chrome cluster and the last two code-level reads, then batch 4
  // (Task V2-6), the self-contained static rules that were left, then batch 5
  // (Task V2-7), the four design-system token checks that read the project's
  // design tokens.
const PORT_FAMILY = {
  'side-tab': 'looks-generated',
  'border-accent-on-rounded': 'looks-generated',
  'overused-font': 'tasteful-default',
  'ai-color-palette': 'looks-generated',
  'icon-tile-stack': 'tasteful-default',
  'gray-on-color': 'a11y',
  'oversized-h1': 'looks-generated',
  'all-caps-body': 'a11y',
  'flat-type-hierarchy': 'looks-generated',
  'cream-palette': 'looks-generated',
  'monotonous-spacing': 'looks-generated',
  'bounce-easing': 'motion',
  marquee: 'motion',
  'skipped-heading': 'a11y',
  'pulsing-dot': 'motion',
  'dark-glow': 'looks-generated',
  'radial-halo': 'looks-generated',
  'radial-spotlight-glow': 'looks-generated',
  'repeating-stripes-gradient': 'looks-generated',
  'organic-clip-path': 'looks-generated',
  'hard-offset-shadow': 'looks-generated',
  'gpt-thin-border-wide-shadow': 'looks-generated',
  'hero-eyebrow-chip': 'tasteful-default',
  'kicker-above-heading': 'tasteful-default',
  'numbered-section-labels': 'tasteful-default',
  'marketing-buzzword': 'copy',
  'theater-slop-phrase': 'copy',
  'repeated-container-text': 'copy',
  'codex-grid-background': 'looks-generated',
  'shape-assembled-illustration': 'looks-generated',
  'blinking-cursor': 'motion',
  'italic-serif-display': 'tasteful-default',
  'em-dash-overuse': 'copy',
  'aphoristic-cadence': 'copy',
  'extreme-negative-tracking': 'a11y',
  'wide-tracking': 'a11y',
  'buried-raster': 'looks-generated',
  'clipped-overflow-container': 'looks-generated',
  'design-system-font': 'native-fit',
  'design-system-color': 'native-fit',
  'design-system-radius': 'native-fit',
  'design-system-font-size': 'native-fit',
  'broken-image': 'truthfulness',
  'content-hidden-at-rest': 'motion',
  'text-occlusion': 'a11y',
  'low-contrast': 'a11y',
  'tiny-text': 'a11y',
  'undersized-ui-text': 'a11y',
  'script-error': 'truthfulness',
  'cramped-padding': 'a11y',
  'body-text-viewport-edge': 'a11y',
  'tight-leading': 'a11y',
  'justified-text': 'a11y',
  'text-overflow': 'a11y',
  'line-length': 'a11y',
  'straggler': 'tasteful-default',
  'unbalanced-heading': 'tasteful-default',
  'heading-rhythm': 'tasteful-default',
  'edge-flush-cards': 'looks-generated',
  'first-viewport-column-overflow': 'looks-generated',
};

// The families the four authored rules (Task V3-8) keep, pinned here rather than
// imported, the same way the fork's and the ports' are. Each one is placed in the
// family of the complaint class it was mined to serve: hover-reveal beside
// hover-only (native-fit), unnamed-control beside placeholder-label (a11y),
// kit-default-token beside ai-color-palette (looks-generated), error-code-in-copy
// beside oops-error (copy).
const AUTHED_FAMILY = {
  'hover-reveal': 'native-fit',
  'unnamed-control': 'a11y',
  'kit-default-token': 'looks-generated',
  'error-code-in-copy': 'copy',
};

// Task 3's baseline, re-asserted through the forked CLI: one row per fixture
// directory with files scanned, exit code, and the findings of the fork's own
// rules. From Task 6 on the fork also emits the ported impeccable rules on web
// projects, so the count is scoped to the 45 fork-original ids: that is what
// must still equal the Task 3 baseline, and the ported findings are additive
// (ports.test.js proves they stay silent on the native fixtures).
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

test('every rule declares the merged schema fields', async () => {
  const authored = await authoredPromise;
  for (const rule of [...rules, ...authored]) {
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
  console.log(`schema fields ok on all ${rules.length + authored.length} rules (${rules.length} fork + ${authored.length} authored)`);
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

test('docs under the skill reference no rule id that is not registered', async () => {
  const docs = [path.join(SKILL_DIR, 'SKILL.md'), ...markdownFiles(path.join(SKILL_DIR, 'reference'))];
  assert.ok(docs.length > 0, 'expected SKILL.md to exist');
  // The registry, not only the fork (Task 9): the docs cite ported impeccable
  // rules as well as the forked ones - the engine ships both - so an id
  // resolves against every registered rule: the 45 fork rules, the 22
  // implemented ports and the 38 registered-TODO stubs, plus the rules authored
  // from the upstream documentation (Task V3-8). An id outside that set
  // fails exactly as before; the universe is wider, never shorter, and the fork
  // side is asserted present below so the check cannot be weakened by dropping
  // ids from it.
  const registered = mergedRegistry(await loadPorts(), await loadAuthored());
  const ids = new Set(registered.map((rule) => rule.id));
  for (const rule of rules) {
    assert.ok(ids.has(rule.id), `the merged registry lost the fork rule ${rule.id}`);
  }
  const unknown = [];
  for (const doc of docs) {
    for (const token of backtickedTokens(fs.readFileSync(doc, 'utf8'))) {
      if (isRuleIdShaped(token) && !ids.has(token)) unknown.push(`${relFromRepo(doc)}: \`${token}\``);
    }
  }
  assert.deepEqual(unknown, [], `backticked rule-id-shaped tokens that are not registered rules:\n${unknown.join('\n')}`);
  console.log(`doc consistency ok across ${docs.length} file(s) against ${ids.size} registered ids: ${docs.map((d) => relFromRepo(d)).join(', ')}`);
});

// Task 9: the ported rules were transcribed from vendor/impeccable-rules.txt,
// whose typographic characters are double-encoded in the spec file itself (an
// em dash reads as the three characters U+0393 U+00C7 U+00F6). The Task 9
// repair rewrote every rule text to the characters the spec means. These are
// the offending sequences, pinned here explicitly so a re-transcription, a
// bad merge or a regenerated stub brings them back as a failing test rather
// than as quiet mojibake in a user-facing rule description.
const MOJIBAKE_SEQUENCES = [
  { text: '\u0393\u00c7\u00f6', name: 'a double-encoded em dash' },
  { text: '\u0393\u00c7\u00f4', name: 'a double-encoded en dash' },
  { text: '\u251c\u00f9', name: 'a double-encoded multiplication sign' },
];

// The class guard (Task 14, carried fix-wave): pinning three sequences only
// catches the mojibake we already know about. The registry's rule text carries
// exactly three non-ASCII characters in total, so the honest check is a class
// check - any non-ASCII code point outside this allowlist fails, by location.
// The allowlist is enumerated from the live registry, not guessed: the
// multiplication sign (1.25×), the en dash and the em dash of the spec's own
// prose, transcribed correctly after the Task 9 repair. No rule text carries
// a curly quote, an accent or a CJK character, and none may start.
const LEGITIMATE_NON_ASCII = ['\u00d7', '\u2013', '\u2014'];

test('no rule text in the registry carries the double-encoded characters, nor any non-ASCII outside the allowlist', async () => {
  const { pathToFileURL } = require('node:url');
  const portsPath = pathToFileURL(path.join(ENGINE_DIR, 'rules-impeccable.mjs')).href;
  const { impeccablePorts } = await import(portsPath);
  // Every field a user can read as rule text, by walking every string field
  // of every record (fork and port alike): label, description, message, fix,
  // and any text field a future rule adds, so the check cannot be dodged by
  // putting mojibake in a field this test used not to name.
  const fields = [];
  const collect = (record, where) => {
    const visit = (value, at) => {
      if (typeof value === 'string') fields.push([`${where} ${at}`, value]);
      else if (Array.isArray(value)) value.forEach((entry, i) => visit(entry, `${at}[${i}]`));
    };
    for (const [key, value] of Object.entries(record)) visit(value, key);
  };
  rules.forEach((rule) => collect(rule, `fork ${rule.id}`));
  impeccablePorts.forEach((port) => collect(port, `port ${port.id}`));
  const { authoredRules } = await import(portsPath);
  authoredRules.forEach((rule) => collect(rule, `authored ${rule.id}`));

  // 1. The class check: any non-ASCII outside the allowlist is either the
  //    mojibake class (its pieces are U+0393, U+00C7, U+00F6, U+251C, U+00F9)
  //    or an uninvited character, and each is named with its location.
  const offenders = [];
  for (const [where, text] of fields) {
    for (const ch of text) {
      if (ch.codePointAt(0) > 127 && !LEGITIMATE_NON_ASCII.includes(ch)) {
        offenders.push(`${where}: U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')} ${JSON.stringify(ch)}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `non-ASCII outside the allowlist in rule text:\n${offenders.join('\n')}`);

  // 2. The three repaired sequences stay pinned by name, exactly as before.
  const mojibake = [];
  for (const [where, text] of fields) {
    for (const sequence of MOJIBAKE_SEQUENCES) {
      if (typeof text === 'string' && text.includes(sequence.text)) {
        mojibake.push(`${where}: ${sequence.name}`);
      }
    }
  }
  assert.deepEqual(mojibake, [], `double-encoded characters in rule text:\n${mojibake.join('\n')}`);

  // The repair itself, pinned on the two rules that carried the non-dash
  // sequences: the real characters now stand where the mojibake was.
  const flat = impeccablePorts.find((port) => port.id === 'flat-type-hierarchy');
  assert.ok(flat.description.includes('\u00d7'), 'flat-type-hierarchy must carry a real multiplication sign');
  const border = impeccablePorts.find((port) => port.id === 'border-accent-on-rounded');
  assert.ok(border.description.includes('\u2014'), 'border-accent-on-rounded must carry a real em dash');
  console.log(`rule text clean: ${fields.length} text fields over ${rules.length} fork rules, ${impeccablePorts.length} ports and ${authoredRules.length} authored rules, ` +
    `no ${MOJIBAKE_SEQUENCES.length} mojibake sequences, and every non-ASCII code point is one of the ${LEGITIMATE_NON_ASCII.length} allowed characters`);
});

test('the Task 3 baseline fixture counts still hold for the fork-original rules (no matcher drift)', () => {
  const forked = new Set(FORKED_IDS);
  let portedTotal = 0;
  for (const row of BASELINE) {
    const run = runEngine(FORK_SCRIPT, path.join(REPO_ROOT, row.dir));
    assert.equal(run.status, row.exit, `${row.dir}: exit ${run.status}, baseline ${row.exit}`);
    assert.equal(run.result.filesScanned, row.files, `${row.dir}: filesScanned ${run.result.filesScanned}, baseline ${row.files}`);
    // Fork-original findings only: the ported impeccable rules are additive on
    // web projects and are counted separately below.
    const original = run.result.findings.filter((finding) => forked.has(finding.rule));
    const ported = run.result.findings.filter((finding) => !forked.has(finding.rule));
    portedTotal += ported.length;
    assert.equal(original.length, row.findings, `${row.dir}: fork-original findings ${original.length}, baseline ${row.findings}`);
    assert.deepEqual(run.result.unreadable, [], `${row.dir}: unreadable files appeared`);
    assert.deepEqual(run.result.skipped, [], `${row.dir}: skipped files appeared`);
    if (ported.length) {
      // A ported finding on a vendored fixture is only legal on a web project:
      // slop/web and clean-web own a package.json, the native dirs do not.
      const webOnly = ported.every((finding) => /(^|[\\/])(slop[\\/]web|clean-web)([\\/]|$)/.test(row.dir + path.sep + finding.file)
        || /web/.test(finding.file));
      assert.ok(webOnly, `${row.dir}: a ported rule fired outside a web fixture: ${JSON.stringify(ported)}`);
    }
  }
  console.log(`baseline held (fork-original): ${BASELINE.map((r) => `${r.dir} -> ${r.findings}`).join('; ')}; ${portedTotal} ported finding(s) on the web fixtures, additive`);
});

test('every rule with a matcher keeps its pinned family, fork rules and Task 6 ports alike', async () => {
  const { pathToFileURL } = require('node:url');
  const portsPath = pathToFileURL(path.join(ENGINE_DIR, 'rules-impeccable.mjs')).href;
  const { impeccablePorts, authoredRules } = await import(portsPath);
  // Fork rules: every one of the 45 ships a find() matcher.
  for (const rule of rules) {
    assert.equal(typeof rule.find, 'function', `rule ${rule.id}: a fork rule must ship its matcher`);
    assert.equal(rule.family, FORK_FAMILY[rule.id], `rule ${rule.id}: family ${JSON.stringify(rule.family)}, pinned ${FORK_FAMILY[rule.id]}`);
  }
  const pinned = { ...FORK_FAMILY, ...PORT_FAMILY, ...AUTHED_FAMILY };
  // Ports: only the ones with a matcher are pinned here. A stub's family is
  // generated data (the generator test protects it); a port with a matcher is
  // hand-maintained code, exactly like a fork rule, and is pinned like one.
  const implementedPorts = impeccablePorts.filter((port) => typeof port.match === 'function');
  for (const port of implementedPorts) {
    assert.equal(port.family, PORT_FAMILY[port.id], `port ${port.id}: family ${JSON.stringify(port.family)}, pinned ${PORT_FAMILY[port.id]}`);
  }
  // The authored rules (Task V3-8) ship their matcher by definition, so every
  // one of them is pinned here like a port implemented in place.
  for (const rule of authoredRules) {
    assert.equal(typeof rule.match, 'function', `authored rule ${rule.id}: it must ship its matcher`);
    assert.equal(rule.family, AUTHED_FAMILY[rule.id], `authored rule ${rule.id}: family ${JSON.stringify(rule.family)}, pinned ${AUTHED_FAMILY[rule.id]}`);
  }
  const withMatcher = [...rules.map((rule) => rule.id), ...implementedPorts.map((port) => port.id), ...authoredRules.map((rule) => rule.id)];
  assert.equal(
    new Set(withMatcher).size,
    withMatcher.length,
    'a rule with a matcher is registered twice',
  );
  // Every id this test pins is a registered id: an entry nobody implements is a
  // stale pin.
  const registered = new Set([...rules.map((rule) => rule.id), ...impeccablePorts.map((port) => port.id), ...authoredRules.map((rule) => rule.id)]);
  for (const id of [...Object.keys(FORK_FAMILY), ...Object.keys(PORT_FAMILY), ...Object.keys(AUTHED_FAMILY)]) {
    assert.ok(registered.has(id), `the pinned family for ${id} names no registered rule`);
  }
  console.log(`families pinned for ${withMatcher.length} rules with a matcher (${rules.length} fork + ${implementedPorts.length} ports + ${authoredRules.length} authored) and all ${impeccablePorts.length} port ids`);
});
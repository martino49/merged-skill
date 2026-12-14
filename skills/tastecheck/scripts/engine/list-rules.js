'use strict';

// tastecheck rule registry: the full list of registered rules with their merged
// schema fields, for humans, later tasks (T5/T6 ports, T11 CLI) and tests.
//
// Two registries live behind this surface:
//   - the 45 rules forked from unslop-anything (detect.js), which ship matchers;
//     `rules` and the default CLI output describe these only, so Task 4's schema
//     invariants stay pinned to rules that actually declare the full schema.
//   - the impeccable ports (rules-impeccable.mjs), registered from
//     vendor/impeccable-rules.txt. Until each gains a matcher (Task 6) they are
//     registered TODO stubs, shown with --all / --include-ports and never mixed
//     into the default list.
//   - the authored rules (rules-impeccable.mjs, Task V3-8), written for this
//     repository from the vendored upstream documentation and marked
//     `implemented: "authored"`. They are not spec ids, so they stay out of
//     `impeccablePorts` (whose id set the coverage test pins) and join the
//     merged registry beside the ports, behind the same --all surface.
//
// Merged schema (Task 4): every rule carries
//   {id, family, severity, platforms, criticalOnSight?, fix, match?}
// - family:     looks-generated | tasteful-default | truthfulness | native-fit | a11y | motion | copy
// - severity:   noticeable | minor  (the detector's two levels; "critical on sight" is a separate flag)
// - platforms:  web | ios | android | flutter | react-native | ionic | universal
// - fix:        a one-line remediation
// - match:      the matcher. Optional only while a rule is a registered TODO (the Task 5 stubs);
//               required from Task 6 on. The 45 rules forked from unslop-anything ship their
//               matcher as find() instead, and count as implemented.
//
// A port stub (Task 5) instead carries
//   {id, label, description, specGroup, family, advisory?, implemented, match}
// where severity / platforms / fix are deliberately absent until it has a
// matcher, implemented is false or "covered-by:<id>" (an id the fork already
// implements), and advisory is the spec's own "(advisory)" tag.
//
// Zero dependencies, plain CommonJS, Node >= 18.

const path = require('path');

const { rules } = require('./detect.js');

const FAMILIES = ['looks-generated', 'tasteful-default', 'truthfulness', 'native-fit', 'a11y', 'motion', 'copy'];
const SEVERITIES = ['noticeable', 'minor'];
const PLATFORMS = ['web', 'ios', 'android', 'flutter', 'react-native', 'ionic', 'universal'];

// A rule is implemented when it has a working matcher: find() for the forked
// rules, match for the ported ones. A Task 5 stub (match: null) is a registered
// TODO, not a silent gap; a port whose id the fork already implements records
// that as "covered-by:<id>" and counts as implemented too.
function isImplemented(rule) {
  if (typeof rule.find === 'function') return true;
  if (rule.match !== undefined && rule.match !== null) return true;
  return typeof rule.implemented === 'string' && rule.implemented.startsWith('covered-by:');
}

function statusOf(rule) {
  return isImplemented(rule) ? 'implemented' : 'TODO (no matcher yet)';
}

// A Task 5 port stub has no severity / platforms / fix yet, so it prints
// "(pending)" rather than a made-up value.
// The id column is wide enough for the longest registered id
// (first-viewport-column-overflow, 30 characters) so an id and its family never
// run together.
const ID_COLUMN = 32;

function formatRules(list) {
  const head = [
    `tastecheck rule registry - ${list.length} rules, ${list.filter(isImplemented).length} implemented, ${list.filter((r) => !isImplemented(r)).length} TODO`,
    `${'id'.padEnd(ID_COLUMN)}family            severity     platforms                                  flags`,
  ];
  const lines = [];
  for (const rule of list) {
    const flags = [
      rule.criticalOnSight ? 'critical on sight' : null,
      rule.advisory ? 'advisory' : null,
      isImplemented(rule) ? null : 'TODO (no matcher yet)',
    ].filter(Boolean).join(', ');
    const severity = rule.severity || '(pending)';
    const platforms = rule.platforms ? rule.platforms.join(', ') : '(pending)';
    lines.push(
      `${rule.id.padEnd(ID_COLUMN)}${rule.family.padEnd(18)}${severity.padEnd(13)}${platforms}${flags ? `  [${flags}]` : ''}`,
    );
    lines.push(
      rule.fix
        ? `    fix: ${rule.fix}`
        : `    label: ${rule.label}  (impeccable port, specGroup ${rule.specGroup}, registered TODO - no matcher yet)`,
    );
  }
  const todos = [];
  // The "critical on sight" list names three cases (design doc, severity model):
  // a control with no accessible name / no focus ring, a failed load rendered as
  // an empty list, and content clipped at 200% zoom. This fork implements the
  // first and third through placeholder-label, clickable-div, focus-removed and
  // zoom-disabled. The second has no rule yet: unslop's tells catalog carries the
  // tell ("failed loads shown as empty states") with no detector rule behind it,
  // so it arrives with the impeccable port at Task 5/6 and is recorded here as a
  // TODO rather than claimed.
  todos.push('critical-on-sight case not yet covered by any rule: a failed load rendered as an empty list (port from impeccable at Task 5/6)');
  for (const rule of list) {
    if (isImplemented(rule)) continue;
    const remedy = rule.fix ? ` (${rule.fix})` : ` (impeccable spec "${rule.specGroup}" group: ${rule.label})`;
    todos.push(`${rule.id}: registered without a matcher${remedy}`);
  }
  return [...head, ...lines, '', 'TODO:', ...todos.map((t) => `  - ${t}`)].join('\n');
}

// The impeccable port registry (ESM; the engine itself stays CommonJS, so it is
// loaded with a dynamic import rather than require).
async function loadPorts() {
  const moduleUrl = require('url').pathToFileURL(path.join(__dirname, 'rules-impeccable.mjs')).href;
  const ports = await import(moduleUrl);
  if (!Array.isArray(ports.impeccablePorts)) throw new Error('rules-impeccable.mjs did not export impeccablePorts');
  return ports.impeccablePorts;
}

// The authored registry (Task V3-8), from the same module: rules this repository
// wrote from the vendored upstream documentation, marked "authored". A skill
// folder from before that batch carries no such export, which is an empty
// registry rather than an error: the ids simply never existed.
async function loadAuthored() {
  const moduleUrl = require('url').pathToFileURL(path.join(__dirname, 'rules-impeccable.mjs')).href;
  const module = await import(moduleUrl);
  return Array.isArray(module.authoredRules) ? module.authoredRules : [];
}

// The merged registry: every fork rule plus every port whose id the fork does
// not already implement, plus the authored rules (whose ids the spec does not
// carry, so none of them can collide with a port). A port that shares an id with
// a fork rule is listed separately by coveredByNote, never registered twice.
function mergedRegistry(ports, authored = []) {
  const forkIds = new Set(rules.map((rule) => rule.id));
  return [
    ...rules,
    ...ports.filter((port) => !forkIds.has(port.id)),
    ...authored.filter((rule) => !forkIds.has(rule.id)),
  ];
}

function coveredByNote(ports) {
  const forkIds = new Set(rules.map((rule) => rule.id));
  const covered = ports.filter((port) => forkIds.has(port.id));
  if (!covered.length) return '';
  return [
    'Impeccable ports the fork already implements (registered once, under the fork id):',
    ...covered.map((port) => `  - ${port.id}: ${port.label}  [implemented: covered-by:${port.id}]`),
  ].join('\n');
}

// The authored rules' note (Task V3-8): which side of the registry they came
// from, so a reader never has to guess whether an id is a spec port.
function authoredNote(authored) {
  if (!authored.length) return '';
  return [
    'Rules authored for this repository (not spec ports):',
    ...authored.map((rule) => `  - ${rule.id}: ${rule.label}  [implemented: authored, from ${rule.specGroup}]`),
  ].join('\n');
}

async function main(argv) {
  const withPorts = argv.includes('--all') || argv.includes('--include-ports');
  let list = rules;
  let note = '';
  if (withPorts) {
    const ports = await loadPorts();
    const authored = await loadAuthored();
    list = mergedRegistry(ports, authored);
    const notes = [coveredByNote(ports), authoredNote(authored)].filter(Boolean);
    note = notes.length ? `\n\n${notes.join('\n\n')}` : '';
  }
  if (argv.includes('--json')) {
    console.log(JSON.stringify(list, null, 2));
    return 0;
  }
  console.log(`${formatRules(list)}${note}`);
  return 0;
}

module.exports = {
  rules, FAMILIES, SEVERITIES, PLATFORMS, isImplemented, statusOf, formatRules, main,
  loadPorts, loadAuthored, mergedRegistry, coveredByNote, authoredNote,
};

if (require.main === module) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
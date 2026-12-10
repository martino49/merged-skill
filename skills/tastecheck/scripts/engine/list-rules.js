'use strict';

// tastecheck rule registry: the full list of registered rules with their merged
// schema fields, for humans, later tasks (T5/T6 ports, T11 CLI) and tests.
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
// Zero dependencies, plain CommonJS, Node >= 18.

const { rules } = require('./detect.js');

const FAMILIES = ['looks-generated', 'tasteful-default', 'truthfulness', 'native-fit', 'a11y', 'motion', 'copy'];
const SEVERITIES = ['noticeable', 'minor'];
const PLATFORMS = ['web', 'ios', 'android', 'flutter', 'react-native', 'ionic', 'universal'];

// A rule is implemented when it has a working matcher: find() for the forked
// rules, match for the ported ones. A Task 5 stub (match: null) is a registered
// TODO, not a silent gap.
function isImplemented(rule) {
  return typeof rule.find === 'function' || (rule.match !== undefined && rule.match !== null);
}

function statusOf(rule) {
  return isImplemented(rule) ? 'implemented' : 'TODO (no matcher yet)';
}

function formatRules(list) {
  const head = [
    `tastecheck rule registry - ${list.length} rules, ${list.filter(isImplemented).length} implemented, ${list.filter((r) => !isImplemented(r)).length} TODO`,
    'id                      family            severity     platforms                                  flags',
  ];
  const lines = [];
  for (const rule of list) {
    const flags = [
      rule.criticalOnSight ? 'critical on sight' : null,
      isImplemented(rule) ? null : 'TODO (match absent)',
    ].filter(Boolean).join(', ');
    lines.push(
      `${rule.id.padEnd(23)}${rule.family.padEnd(18)}${rule.severity.padEnd(13)}${rule.platforms.join(', ')}${flags ? `  [${flags}]` : ''}`,
    );
    lines.push(`    fix: ${rule.fix}`);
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
    if (!isImplemented(rule)) todos.push(`${rule.id}: registered without a matcher (${rule.fix})`);
  }
  return [...head, ...lines, '', 'TODO:', ...todos.map((t) => `  - ${t}`)].join('\n');
}

function main(argv) {
  if (argv.includes('--json')) {
    console.log(JSON.stringify(rules, null, 2));
    return 0;
  }
  console.log(formatRules(rules));
  return 0;
}

module.exports = { rules, FAMILIES, SEVERITIES, PLATFORMS, isImplemented, statusOf, formatRules, main };

if (require.main === module) process.exitCode = main(process.argv.slice(2));
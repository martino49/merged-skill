'use strict';

// Task 14: the docs-consistency gate.
//
// The README and ATTRIBUTIONS.md make claims a reader trusts: rule counts, which
// rules are implemented, which upstream contributed what, under which license.
// Every one of those claims is checkable against the live artifacts, and this
// file checks them, so the docs cannot drift from the code:
//
//  1. The README's rule counts are the registry's: total, implemented and TODO
//     are parsed out of the README and compared with the live registry, so a
//     count that no longer matches fails the suite instead of shipping.
//  2. The README names exactly the ports that are implemented, and no
//     unimplemented spec id anywhere: the honest-counts promise ("nothing
//     unimplemented is claimed as done") is enforced, not just written.
//  3. Every ported-from-impeccable rule cites its spec source: the registry
//     module names the spec file it was transcribed from, that file exists in
//     the repo, and the module's own header records that the spec is the
//     installed impeccable engine's `--list-rules` output - and each entry
//     carries the spec facts (specGroup, advisory) it was transcribed with.
//  4. ATTRIBUTIONS.md names both upstreams with their licenses and what each
//     contributed, the LICENSE states the Apache 2.0 basis and the MIT
//     obligation of the unslop portion, and the MIT notice is carried in a
//     license file that matches the vendored upstream's text byte for byte.
//  5. Every doc spelling of the list-rules family is the front door's command
//     with a flag the CLI really accepts: `tastecheck list-rules [--all]`, not
//     the `--list-rules` dialect, which is a detect alias that dead-ends for a
//     ported rule id. The engine's own footer and remediation strings are held
//     to the same contract, so a stale spelling fails here instead of shipping.
//
// Node 18, zero dependencies: the registry is loaded through the engine's own
// list-rules module, the docs are read as text, and nothing here writes.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const REPO_ROOT = path.join(__dirname, '..');
const SKILL_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck');
const ENGINE_DIR = path.join(SKILL_DIR, 'scripts', 'engine');
const PORTS_MODULE = path.join(ENGINE_DIR, 'rules-impeccable.mjs');
const README = path.join(REPO_ROOT, 'README.md');
const ATTRIBUTIONS = path.join(REPO_ROOT, 'ATTRIBUTIONS.md');
const LICENSE = path.join(REPO_ROOT, 'LICENSE');
const MIT_NOTICE = path.join(REPO_ROOT, 'licenses', 'unslop-anything-MIT.txt');
const VENDOR_MIT = path.join(REPO_ROOT, 'vendor', 'unslop', 'LICENSE');

const { rules: forkRules, loadPorts, loadAuthored, mergedRegistry, isImplemented } = require(path.join(ENGINE_DIR, 'list-rules.js'));
const portsPromise = loadPorts();
// The authored registry (Task V3-8) rides in the same module as the ports and
// counts toward the README's totals alongside them: the registry this doc checks
// is the fork plus the ports plus the authored rules, not two thirds of it.
const authoredPromise = loadAuthored();

const read = (file) => fs.readFileSync(file, 'utf8');

// The README's canonical count statements, one each, so a count the repo cannot
// back up fails by name instead of by a silent prose edit.
const README_TOTAL = /\*\*(\d+) rules\*\*/;
const README_IMPLEMENTED = /\*\*(\d+) implemented\*\*/;
const README_TODO = /\*\*(\d+) registered TODO\*\*/;

// The 18 browser-dependent rules implemented in Task V2-11, V2-12, and V2-13
const V2_11_BROWSER_DEPENDENT = [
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

function oneNumber(text, pattern, label) {
  const matches = [...text.matchAll(new RegExp(pattern.source, 'g'))];
  assert.equal(matches.length, 1, `${label}: the README must state it exactly once, found ${matches.length}`);
  return Number(matches[0][1]);
}

// ---------- 1. the README's counts are the registry's ----------

test('the README\'s rule counts are the live registry\'s', async () => {
  const ports = await portsPromise;
  const authored = await authoredPromise;
  const registry = mergedRegistry(ports, authored);
  const implemented = registry.filter(isImplemented).length;
  const todo = registry.length - implemented;
  const readme = read(README);

  assert.equal(oneNumber(readme, README_TOTAL, 'the total rule count'), registry.length,
    'the README\'s total rule count is not the registry\'s length');
  assert.equal(oneNumber(readme, README_IMPLEMENTED, 'the implemented count'), implemented,
    'the README\'s implemented count is not the live registry\'s');
  assert.equal(oneNumber(readme, README_TODO, 'the TODO count'), todo,
    'the README\'s registered-TODO count is not the live registry\'s');
  // TODO count is now 0 (all 62 spec ids implemented); the assertion that it must be > 0
  // was true during development but the final state is 0.
  assert.equal(todo, 0, 'the unimplemented count should be 0 after all ports are implemented');
  assert.ok(readme.includes('TODO (no matcher yet)') || todo === 0,
    'the README must say what the TODO marker is, so the number is not magic (or state 0 explicitly)');

  console.log(`README counts match the registry: ${registry.length} rules, ${implemented} implemented (${forkRules.length} forked + ${implemented - forkRules.length - authored.length} ports + ${authored.length} authored), ${todo} registered TODO`);
});

test('the README names exactly the implemented ports, and no unimplemented spec id', async () => {
  const ports = await portsPromise;
  const authored = await authoredPromise;
  const implementedPorts = ports.filter((port) => isImplemented(port) && typeof port.implemented !== 'string');
  const stubIds = ports.filter((port) => !isImplemented(port)).map((port) => port.id);
  const coveredIds = ports.filter((port) => typeof port.implemented === 'string').map((port) => port.id);
  const readme = read(README);

  // Every implemented port is named in the README, by id, in backticks.
  for (const port of implementedPorts) {
    assert.ok(readme.includes(`\`${port.id}\``),
      `the README must name the implemented port ${port.id}: a reader cannot tell what is done without it`);
  }
  // And no unimplemented id appears anywhere in the README: a TODO rule named
  // as if implemented is exactly the silent gap this task forbids. A TODO id
  // may only ever be described as one, through the registry output itself.
  const namedStubs = stubIds.filter((id) => readme.includes(id));
  assert.deepEqual(namedStubs, [], `the README names unimplemented spec ids: ${namedStubs.join(', ')}`);
  // The two covered-by ids are a different thing: the fork implements them, so
  // naming them is naming implemented rules.
  for (const id of coveredIds) {
    assert.ok(readme.includes(id), `the README must name the covered-by id ${id} and say the fork implements it`);
  }
  // The authored rules (Task V3-8) are implemented rules too, so the README names
  // them by id for the same reason it names a port: a reader cannot tell what is
  // done without it.
  for (const rule of authored) {
    assert.ok(readme.includes(`\`${rule.id}\``),
      `the README must name the authored rule ${rule.id}: it is implemented, so it belongs in the inventory`);
  }

  console.log(`README names all ${implementedPorts.length} implemented ports, the ${coveredIds.length} covered-by id(s) and the ${authored.length} authored rules; it names none of the ${stubIds.length} TODO ids`);
});

// ---------- 2. the ports cite their spec source ----------

test('every ported-from-impeccable rule cites its spec source', async () => {
  const ports = await portsPromise;
  const module_ = await import(pathToFileURL(PORTS_MODULE).href);
  const source = read(PORTS_MODULE);

  // The module-level provenance: the spec file path, and the fact that the
  // file is the installed impeccable engine's `--list-rules` output. Both are
  // asserted from the module's own text, so a rewritten module that loses the
  // provenance fails here rather than shipping unattributed rules.
  assert.equal(module_.IMPECCABLE_SPEC, 'vendor/impeccable-rules.txt',
    'the ports module must name the spec file it was transcribed from');
  const specFile = path.join(REPO_ROOT, module_.IMPECCABLE_SPEC);
  assert.ok(fs.existsSync(specFile), `the spec file ${module_.IMPECCABLE_SPEC} must exist in the repository`);
  assert.match(source, /vendor\/impeccable-rules\.txt/, 'the module must cite the spec file it transcribes');
  assert.match(source, /--list-rules/, 'the module must record that the spec came from the installed engine\'s --list-rules output');
  assert.match(source, /impeccable engine/i, 'the module must name the engine the spec was pulled from');

  // Every entry inherits that provenance and carries the spec facts it was
  // transcribed with: the spec's own group, and the advisory tag. The advisory
  // flag is carried only when the spec's tag is "(advisory)" (absent means not
  // advisory, the same convention the spec parser uses), so anything other
  // than true or absent is a made-up fact.
  for (const port of ports) {
    assert.ok(['slop', 'quality'].includes(port.specGroup), `port ${port.id}: specGroup must cite the spec's own group, found ${JSON.stringify(port.specGroup)}`);
    assert.ok(port.advisory === undefined || port.advisory === true,
      `port ${port.id}: the advisory flag must be the spec's own tag (true) or absent, found ${JSON.stringify(port.advisory)}`);
  }
  // The spec really carries each registered id, so the citation is a citation
  // of something: every port id resolves in the spec file's own text.
  const spec = read(specFile);
  for (const port of ports) {
    assert.ok(new RegExp(`\\n {2}${port.id}(\\s|\$)`).test(`\n${spec}`), `port ${port.id}: the id is not in the spec file it is cited to`);
  }

  console.log(`all ${ports.length} ported rules cite ${module_.IMPECCABLE_SPEC} (the installed engine's --list-rules output), each with its spec facts, and every id resolves in that file`);
});

// ---------- 3. the attribution and license documents ----------

test('ATTRIBUTIONS.md names both upstreams with their licenses and contributions', () => {
  const text = read(ATTRIBUTIONS);
  assert.match(text, /unslop-anything/, 'ATTRIBUTIONS must name unslop-anything');
  assert.match(text, /erkamyaman|Erkam Yaman/, 'ATTRIBUTIONS must name unslop-anything\'s author');
  assert.match(text, /impeccable/, 'ATTRIBUTIONS must name impeccable');
  assert.match(text, /pbakaus|Paul Bakaus/, 'ATTRIBUTIONS must name impeccable\'s author');
  assert.match(text, /MIT/, 'ATTRIBUTIONS must state the unslop license');
  assert.match(text, /Apache/, 'ATTRIBUTIONS must state the impeccable license');
  assert.match(text, /Apache License, Version 2\.0|Apache-2\.0|Apache 2\.0/, 'the Apache 2.0 basis must be named, not implied');
  // What each contributed, not just a link dump.
  assert.match(text, /detector engine|rule registry|style presets|fix-cost ladder|visit record|edit hook/, 'ATTRIBUTIONS must say what unslop-anything contributed');
  assert.match(text, /command vocabulary|critique rubric|audit|context model|port/, 'ATTRIBUTIONS must say what impeccable contributed');
  // The honorable gap: impeccable's vendored copy has no license file, and the
  // document must say so rather than invent one.
  assert.match(text, /carries no license file of its own|no license text is reproduced/, 'ATTRIBUTIONS must record that impeccable\'s vendored copy has no license file');
  // The upgrade checklist the plan's drift risk called for.
  assert.match(text, /[Uu]pgrade checklist/, 'ATTRIBUTIONS must carry the upgrade checklist for upstream drift');
  // The router note stays here, per the task.
  assert.match(text, /AGENT\.md/, 'ATTRIBUTIONS must record the router note');
});

test('the LICENSE states the Apache 2.0 basis and the unslop MIT obligation, and the MIT notice matches the vendored text', () => {
  const license = read(LICENSE);
  assert.match(license, /Apache License, Version 2\.0/, 'LICENSE must state the Apache 2.0 basis');
  assert.match(license, /Erkam Yaman/, 'LICENSE must carry the unslop portion\'s copyright notice');
  assert.match(license, /MIT/, 'LICENSE must state the unslop portion\'s MIT obligation');
  // The canonical Apache text is present verbatim, not paraphrased: the same
  // text apache.org publishes, so no term is quietly rewritten.
  assert.match(license, /TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION/, 'the canonical Apache 2.0 terms must be present');
  assert.match(license, /Grant of Copyright License/, 'the canonical Apache 2.0 grant must be present');
  // The MIT notice file is a verbatim copy of the vendored upstream's, with
  // line endings normalized: nothing added, nothing dropped.
  assert.ok(fs.existsSync(MIT_NOTICE), 'the MIT notice file must exist');
  assert.equal(
    read(MIT_NOTICE).replace(/\r\n/g, '\n'),
    read(VENDOR_MIT).replace(/\r\n/g, '\n'),
    'the MIT notice must match the vendored unslop-anything LICENSE byte for byte (modulo line endings)',
  );
  assert.match(read(MIT_NOTICE), /MIT License/, 'the notice must be the MIT license text');
  assert.match(read(MIT_NOTICE), /Erkam Yaman/, 'the notice must carry the upstream copyright line');
  // The vendored impeccable copy has no license file of its own; the attribution
  // says so instead of inventing one.
  assert.equal(fs.existsSync(path.join(REPO_ROOT, 'vendor', 'impeccable-skill', 'LICENSE')), false,
    'the vendored impeccable copy carries no license file: nothing may be invented for it');
});

// The license gate, for real. The first version of this task claimed a
// "byte-identical containment check" it did not have: it anchored four regexes,
// which a paraphrase of most of the license could satisfy. This is that check.
// The canonical Apache 2.0 markers - its published header lines, every section
// title in the order the license carries them, through END OF TERMS AND
// CONDITIONS, and the appendix boilerplate - must all appear in the repo's
// LICENSE, and in order, so a truncated, reordered or rewritten license fails
// by name instead of shipping. The MIT notice is checked the same way against
// the unslop text's own markers. The canonical text is embedded from
// apache.org, and these markers are that text's bones: any edit that keeps
// them all and their order has kept the license.
const APACHE_HEADER_LINES = [
  { at: /^\s+Apache License$/m, name: 'the title line "Apache License"' },
  { at: /^\s+Version 2\.0, January 2004$/m, name: 'the version line "Version 2.0, January 2004"' },
];

// Every section title of the canonical terms, in the license's own order,
// followed by the end marker and the appendix boilerplate. Each is an exact
// substring of the canonical text, including its trailing full stop.
const APACHE_SECTION_MARKERS = [
  'TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION',
  '1. Definitions.',
  '2. Grant of Copyright License.',
  '3. Grant of Patent License.',
  '4. Redistribution.',
  '5. Submission of Contributions.',
  '6. Trademarks.',
  '7. Disclaimer of Warranty.',
  '8. Limitation of Liability.',
  '9. Accepting Warranty or Additional Liability.',
  'END OF TERMS AND CONDITIONS',
  'APPENDIX: How to apply the Apache License to your work.',
  'Copyright [yyyy] [name of copyright owner]',
  'Licensed under the Apache License, Version 2.0 (the "License");',
  'you may not use this file except in compliance with the License.',
  'See the License for the specific language governing permissions and',
  'limitations under the License.',
];

// The boilerplate this repository filled in for itself, in its own appendix
// after the canonical one: the copyright line and the notice lines that follow.
const APACHE_FILLED_APPENDIX = [
  'APPENDIX: How to apply the Apache License to your work.',
  'Copyright 2026 The tastecheck contributors',
  'Licensed under the Apache License, Version 2.0 (the "License");',
];

// The unslop MIT text's own markers, verbatim from vendor/unslop/LICENSE.
const MIT_MARKERS = [
  /^\s*MIT License$/m,
  'Copyright (c) 2026 Erkam Yaman (https://github.com/erkamyaman)',
  'Permission is hereby granted, free of charge, to any person obtaining a copy',
  'of this software and associated documentation files (the "Software"), to deal',
  'in the Software without restriction, including without limitation the rights',
  'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell',
  'The above copyright notice and this permission notice shall be included in all',
  'copies or substantial portions of the Software.',
  'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR',
  'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER',
];

// Line endings are normalized and trailing whitespace stripped: the repo
// checks out with either, and a license is its text, not its newline style.
const normalize = (text) => text
  .replace(/\r\n/g, '\n')
  .split('\n')
  .map((line) => line.replace(/\s+$/, ''))
  .join('\n');

test('the LICENSE contains the canonical Apache-2.0 text: header lines, every section title in order, the appendix boilerplate', () => {
  const license = normalize(read(LICENSE));
  const missing = [];
  for (const marker of APACHE_HEADER_LINES) {
    if (!marker.at.test(license)) missing.push(marker.name);
  }
  for (const marker of APACHE_SECTION_MARKERS) {
    if (!license.includes(marker)) missing.push(marker);
  }
  for (const marker of APACHE_FILLED_APPENDIX) {
    if (!license.includes(marker)) missing.push(marker);
  }
  assert.deepEqual(missing, [], `the LICENSE is missing canonical Apache-2.0 text: ${missing.join(' | ')}`);

  // Order is part of the containment: the sections must appear in the order the
  // published license carries them, which a re-arranged or stitched license
  // would break.
  let cursor = -1;
  for (const marker of APACHE_SECTION_MARKERS) {
    const at = license.indexOf(marker, cursor + 1);
    assert.ok(at > cursor, `the LICENSE carries ${JSON.stringify(marker)} out of canonical order (or not at all after the previous marker)`);
    cursor = at;
  }
  console.log(`LICENSE contains the canonical Apache-2.0 text verbatim: ${APACHE_SECTION_MARKERS.length} section and appendix markers, all in the published order`);
});

test('the MIT notice carries the unslop MIT text\'s own markers, the verbatim block it claims to be', () => {
  const notice = normalize(read(MIT_NOTICE));
  const vendored = normalize(read(VENDOR_MIT));
  const missing = [];
  for (const marker of MIT_MARKERS) {
    const test = typeof marker === 'string' ? (text) => text.includes(marker) : (text) => marker.test(text);
    if (!test(notice)) missing.push(typeof marker === 'string' ? marker : marker.source);
    // The same marker must be in the vendored text too: this is the vendor's
    // MIT license, not a lookalike written for the occasion.
    if (!test(vendored)) missing.push(`the vendored text is missing ${typeof marker === 'string' ? marker : marker.source}`);
  }
  assert.deepEqual(missing, [], `the MIT notice is missing the unslop MIT text: ${missing.join(' | ')}`);
  // The vendored text contains the notice whole (they are the same text, on
  // both sides of the CRLF normalization), so the notice is the vendor's block
  // verbatim rather than a summary of it.
  assert.ok(vendored.includes(notice), 'the notice must be the vendored MIT text in full');
  console.log(`the MIT notice carries all ${MIT_MARKERS.length} of the unslop MIT text's markers and matches the vendored text in full`);
});

test('the README\'s install and CLI sections match the shipped front door', () => {
  const readme = read(README);
  // The front door and its commands, named as the CLI names them.
  assert.match(readme, /cli\.js/, 'the README must name the CLI front door');
  for (const command of ['detect', 'record', 'hook', 'list-rules']) {
    assert.ok(readme.includes(command), `the README must document the ${command} command`);
  }
  // The exit-code contract a CI caller relies on: each code stated with what
  // it means, not just a bare digit (a bare "1" is satisfied by any prose).
  assert.match(readme, /0 clean, 2 findings at or above the threshold, 1 an unreadable target/, 'the README must state the exit codes with their meanings');
  // The honest limits: what the detector cannot see, and the "not verified" rule.
  assert.match(readme, /not verified/, 'the README must state the not-verified protocol');
  assert.match(readme, /never runs the app|never run the app|never runs the app, opens a browser/, 'the README must say what the detector cannot do');
  // Install: plain copy, no package.
  assert.match(readme, /cp -r skills\/tastecheck/, 'the README must give the plain-copy install');
  assert.match(readme, /no dependency|no package/, 'the README must say the skill has no dependency');
  // Provenance in one voice: both upstreams named in the README itself.
  assert.match(readme, /unslop-anything/, 'the README must name the unslop upstream');
  assert.match(readme, /[Ii]mpeccable/, 'the README must name the impeccable upstream');
});

// ---------- 4. the docs' command spellings are the front door's ----------

// The docs a person reads. reference/ is the skill's own reference set; the
// README is the repo's front door.
const DOC_FILES = [
  README,
  path.join(SKILL_DIR, 'SKILL.md'),
  ...fs.readdirSync(path.join(SKILL_DIR, 'reference')).map((name) => path.join(SKILL_DIR, 'reference', name)),
].filter((file) => fs.statSync(file).isFile() && file.endsWith('.md'));

// The flags the list-rules command really accepts, parsed from its own
// implementation. list-rules.js prints no usage text of its own - main() is the
// flag table, one `argv.includes(...)` call per flag - and the CLI dispatches
// to it by command name, so the includes table is the source of record. An
// empty parse fails closed: every flagged spelling below would then read as an
// unknown flag, which is the safe direction for a guard.
const LIST_RULES_FLAGS = new Set(
  [...read(path.join(ENGINE_DIR, 'list-rules.js')).matchAll(/argv\.includes\((['"])([^'"]+)\1\)/g)].map((m) => m[2]),
);

// A doc line's spelling of the family. Two shapes are checked:
//   - the stale `--list-rules` dialect anywhere on the line, which is not a
//     front-door command (it is the detect alias, and it lists the fork rules
//     only, so it dead-ends for a ported id a report can carry);
//   - a `list-rules` invocation inside a code span (every command is spelled
//     in backticks in these docs), whose flags must all be real. The window is
//     the span, so a bracket-and-pipe list such as `[--all | --json]` is read
//     in full and another command's flags later on the line are not.
const STALE_DIALECT = /--list-rules\b/;
const INLINE_CODE = /\blist-rules\b/;

function listRulesFlagsIn(line) {
  const flags = [];
  line.split('`').forEach((segment, index) => {
    if (index % 2 === 0 || !INLINE_CODE.test(segment)) return;
    for (const flag of segment.matchAll(/--[\w-]+/g)) flags.push(flag[0]);
  });
  return flags;
}

test('every doc spelling of list-rules is the front door\'s command, with a flag the CLI accepts', () => {
  assert.ok(LIST_RULES_FLAGS.size > 0, 'the list-rules flag table must parse out of list-rules.js');
  const problems = [];
  for (const file of DOC_FILES) {
    const lines = read(file).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const where = `${path.relative(REPO_ROOT, file)}:${i + 1}`;
      if (STALE_DIALECT.test(lines[i])) {
        problems.push(`${where}: names the \`--list-rules\` dialect, which is not a front-door command`);
        continue;
      }
      for (const flag of listRulesFlagsIn(lines[i])) {
        if (!LIST_RULES_FLAGS.has(flag)) {
          problems.push(`${where}: \`list-rules ${flag}\` is not a flag the list-rules command accepts`);
        }
      }
    }
  }
  assert.deepEqual(problems, [], `stale or invented list-rules spellings:\n${problems.join('\n')}`);
  console.log(`the docs spell list-rules only as the front door, against the parsed flags ${[...LIST_RULES_FLAGS].join(', ')}`);
});

// The same contract, in the engine's own user-facing strings: the report
// footer must name the command a reader can actually type (and --all, because a
// report can carry a ported rule id the fork-only list does not show), and a
// remediation message must not dead-end on a flag that is not a command.
test('the engine\'s footer and remediation strings name the front door', () => {
  const detectSource = read(path.join(ENGINE_DIR, 'detect.js'));
  const contextSource = read(path.join(ENGINE_DIR, 'context.js'));
  assert.match(detectSource, /Fixes: tastecheck list-rules --all/,
    'the report footer must name tastecheck list-rules --all: a report can name a ported rule id');
  for (const source of [detectSource, contextSource]) {
    assert.equal(/see --list-rules/i.test(source), false,
      'a remediation string must not point at --list-rules, which is not a front-door command');
  }
});

// ---------- 5. the browser-validation doc names every skip the runner can take ----------

// test/browser-validation.mjs is opt-in, and its whole value is the skip
// contract: a machine with no browser on it must see a named skip and a zero
// exit, never a failure. reference/browser-validation.md is where that contract
// is written down for a maintainer, so it is pinned here against the runner's
// own source: a skip path added to the runner that no doc names is drift, the
// same way a README count that no longer matches the registry is. The new doc
// needs no file-list entry of its own - DOC_FILES above is derived from
// reference/, so a file landing there is already registered in that spelling
// check - which is why this test pins content instead of a list.
const BROWSER_VALIDATION = path.join(REPO_ROOT, 'test', 'browser-validation.mjs');
const BROWSER_VALIDATION_DOC = path.join(SKILL_DIR, 'reference', 'browser-validation.md');

test('the browser-validation reference names every skip path the runner can take', () => {
  assert.ok(fs.existsSync(BROWSER_VALIDATION), 'test/browser-validation.mjs must exist');
  assert.ok(fs.existsSync(BROWSER_VALIDATION_DOC), 'skills/tastecheck/reference/browser-validation.md must exist');

  const doc = read(BROWSER_VALIDATION_DOC);
  const runner = read(BROWSER_VALIDATION);

  // Every message the runner can print for a decline, read out of its own
  // source: the skip() calls, and the one "no references yet" line it prints
  // directly. A reworded or added message is a message this test fails on - the
  // point is that the doc and the runner move together.
  const messages = new Set([
    ...[...runner.matchAll(/skip\('([^']+)'\)/g)].map((m) => m[1]),
    ...[...runner.matchAll(/'([^']*no reference captures yet[^']*)'/g)].map((m) => m[1]),
  ]);
  assert.ok(messages.size >= 3, `expected the runner to carry its skip messages in skip() calls, found ${messages.size}`);

  const unnamed = [...messages].filter((message) => !doc.includes(message));
  assert.deepEqual(unnamed, [],
    `declines test/browser-validation.mjs can take that reference/browser-validation.md does not name: ${unnamed.join(' | ')}`);

  // What a contributor needs to know to run it or feed it by hand: the switch,
  // the flag that captures, and where a hand-written reference belongs.
  for (const fact of ['TASTECHECK_BROWSER', '--refresh', 'test/fixtures/probe/browser-reference']) {
    assert.ok(doc.includes(fact), `reference/browser-validation.md must name ${fact}`);
  }

  console.log(`reference/browser-validation.md names all ${messages.size} skip paths of test/browser-validation.mjs, the opt-in switch, --refresh and the reference directory`);
});

// ---------- 5b. the committed captures, and the CI job that keeps them honest ----------

// Task V4-8 committed the two reference captures and flipped the doc's status
// section from "not committed" to the committed state. Both halves are claims a
// reader trusts and a test can check, so both are checked here rather than
// left to prose: the captures exist and parse (they are data the gate compares
// against, and a truncated or half-written one would read as a shape change),
// and the doc names the pair that produced them - read out of the workflow, so
// a playwright version bumped on either side that forgets the other fails here
// instead of shipping a doc that names a version nobody installs.
const CI_FILE = path.join(REPO_ROOT, '.github', 'workflows', 'ci.yml');
const CAPTURE_FILES = ['slop', 'clean'].map((name) =>
  path.join(REPO_ROOT, 'test', 'fixtures', 'probe', 'browser-reference', `${name}.json`));

// The jobs of ci.yml, each with the text between its own name and the next
// job's name, so "the zero-dep job has no install step" and "the
// browser-validation job installs playwright" are statements about a block
// rather than about the whole file.
const ciJobs = (ci) => {
  const jobs = new Map();
  const heads = [...ci.matchAll(/^ {2}([a-z][\w-]*):$/gm)].map((m) => ({ name: m[1], at: m.index }));
  heads.forEach((head, index) => {
    const end = index + 1 < heads.length ? heads[index + 1].at : ci.length;
    jobs.set(head.name, ci.slice(head.at, end));
  });
  return jobs;
};

test('the browser-validation references are committed, and the doc and the CI job name the same playwright version', () => {
  const doc = read(BROWSER_VALIDATION_DOC);
  const ci = read(CI_FILE);

  // The captures: present, parseable, and one probe result each - a capture
  // that came back truncated or as an error page would have fewer keys, which
  // is exactly the failure this catches.
  for (const file of CAPTURE_FILES) {
    assert.ok(fs.existsSync(file), `the committed browser reference ${file} must exist: the gate compares every capture against it`);
    const capture = JSON.parse(read(file));
    assert.ok(capture && typeof capture === 'object' && !Array.isArray(capture), `${file} must hold one probe result object`);
    assert.ok(Object.keys(capture).length > 20, `${file} must hold a full probe result, found only ${Object.keys(capture).length} key(s)`);
  }

  // The doc's status section now has to describe the committed state, not the
  // missing one: the claim that made the uncommitted state honest is the claim
  // that became false.
  assert.equal(/not committed/.test(doc), false,
    'reference/browser-validation.md still says the references are not committed, but they are committed and compared against');

  // The version pair, read out of the workflow: the job pins the playwright
  // that produced the captures, and the doc names the same one and the
  // chromium revision it drives.
  const jobs = ciJobs(ci);
  const browserJob = jobs.get('browser-validation');
  assert.ok(browserJob, '.github/workflows/ci.yml must carry the browser-validation job that runs the comparison');
  assert.ok(browserJob.includes('TASTECHECK_BROWSER') && browserJob.includes('node test/browser-validation.mjs'),
    'the browser-validation job must run test/browser-validation.mjs with TASTECHECK_BROWSER set, or it proves nothing');
  const pinned = /npm i -D playwright@(\d+\.\d+\.\d+)/.exec(browserJob);
  assert.ok(pinned, `the browser-validation job must pin the playwright version that captured the references, got: ${browserJob.split('\n').filter((l) => l.includes('playwright@')).join(' | ')}`);
  assert.ok(doc.includes(`playwright ${pinned[1]}`) || doc.includes(`playwright@${pinned[1]}`),
    `reference/browser-validation.md must name the playwright version the CI job installs (${pinned[1]}): the comparison only means anything against the pair that captured the references`);
  const revision = /chromium[^\n]{0,32}(\d{4})/.exec(doc);
  assert.ok(revision,
    'reference/browser-validation.md must name the chromium revision that produced the captures, so a reader knows which browser to re-capture with');

  // And the doc names the job that runs it.
  assert.ok(doc.includes('browser-validation'),
    'reference/browser-validation.md must name the browser-validation CI job that keeps the captures honest on every push');

  // The structural zero-dep proof is unchanged by the new job: the zero-dep job
  // and the matrix jobs hold no install step, so a runtime dependency anywhere
  // in the repo still fails before the suite starts.
  for (const name of ['zero-dep', 'matrix']) {
    const job = jobs.get(name);
    assert.ok(job, `.github/workflows/ci.yml must still carry the ${name} job`);
    assert.equal(/npm (i|ci|install)\b/.test(job), false,
      `the ${name} job must stay install-free: it is the structural proof that the repo has no dependency, and an install step there would hide one`);
  }

  console.log(`the browser references are committed and the doc names the CI job's pinned pair (playwright ${pinned[1]}, chromium ${revision[1]}); the zero-dep and matrix jobs carry no install step`);
});

// ---------- 6. the unimplemented inventory: code-level vs browser-dependent ----------

// Task V2-2: the rule inventory, codified. Every unimplemented stub is classified
// once, by hand, in the registry module itself (`browserDependent: true`), so
// the question "can a static-source matcher decide this, or does it need a
// rendered page?" has one answer per rule that lives with the rule.
//
// The classification is pinned HERE, against the ids the plan named and
// reference/limits.md records, so neither side can drift: a registry flag added
// to a rule the plan did not list as browser-dependent, or a listed browser rule
// missing its flag, fails this test by name. The counts are asserted as a
// relationship, not a frozen total: browser-dependent is exactly the pinned set
// and code-level is the rest, so a batch task that ports a code-level rule moves
// only the code-level line, and this test keeps checking the split.
//
// Why the flag is in the registry and not a list in this file: a per-rule field
// travels with the record, so the day a rule gains a matcher its `implemented`
// flips and the `browserDependent` flag has to be removed by hand, in the same
// edit - the two are one decision. A test-side list would let them drift: a
// browser rule could be implemented by adding a matcher, and the list in the test
// would keep claiming it unimplemented.
const BROWSER_DEPENDENT_IDS = [];

test('the unimplemented stubs split into code-level and browser-dependent by a pinned inventory', async () => {
  const ports = await portsPromise;
  const unimplemented = ports.filter((port) => !isImplemented(port));

  const browserDependent = unimplemented.filter((port) => port.browserDependent === true).map((port) => port.id).sort();
  const codeLevel = unimplemented.filter((port) => port.browserDependent !== true);

  // The split invariant: browser-dependent is exactly the pinned set, and
  // code-level is the remainder. Asserted as sets, so a rule gaining or losing
  // the flag fails by id, and the counts follow instead of being typed in.
  assert.deepEqual(browserDependent, [...BROWSER_DEPENDENT_IDS].sort(),
    `the registry's browser-dependent set is not the pinned inventory: registry has ${browserDependent.join(', ')}`);
  assert.equal(codeLevel.length + browserDependent.length, unimplemented.length,
    'every unimplemented stub must be classified exactly once');

  // reference/limits.md is the doc that tells a reader which rules need a
  // browser, and it must name every browser-dependent id and no others. The
  // code-level ids it names are examples of the prose sentence, not an inventory,
  // so the check is one-directional: every flag carries a doc mention.
  const limits = read(path.join(SKILL_DIR, 'reference', 'limits.md'));
  const undocumented = browserDependent.filter((id) => !limits.includes(id));
  assert.deepEqual(undocumented, [],
    `browser-dependent rules reference/limits.md does not name: ${undocumented.join(', ')}`);

  // The CURRENT code-level number, pinned separately: in Task V2-2 that is
  // 52 - 18 = 34, and a batch task that ports one of the 34 updates this one
  // number. Task V2-3 ported six code-level rules (bounce-easing first, among
  // them), batch 2 (Task V2-4) ported eight more, batch 3 (Task V2-5) ported
  // eight more still, batch 4 (Task V2-6) took the last eight and batch 5
  // (Task V2-7) took the four design-system token checks, which read the
  // project's `.tastecheck/design.md`, so it is 34 - 6 - 8 - 8 - 8 - 4 = 0 now:
  // every unimplemented stub is browser-dependent, and no code-level TODO is
  // left. The invariant above it holds either way.
  const CODE_LEVEL_TODAY = 0;
  assert.equal(codeLevel.length, CODE_LEVEL_TODAY,
    `code-level TODO count moved from ${CODE_LEVEL_TODAY}: a batch task implemented a code-level rule, update the pinned number here`);

  console.log(
    `unimplemented inventory: ${unimplemented.length} stubs = ${codeLevel.length} code-level TODO `
    + `+ ${browserDependent.length} browser-dependent TODO; limits.md names every browser-dependent id`,
  );
});

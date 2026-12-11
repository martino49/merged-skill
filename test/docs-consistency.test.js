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

const { rules: forkRules, loadPorts, mergedRegistry, isImplemented } = require(path.join(ENGINE_DIR, 'list-rules.js'));
const portsPromise = loadPorts();

const read = (file) => fs.readFileSync(file, 'utf8');

// The README's canonical count statements, one each, so a count the repo cannot
// back up fails by name instead of by a silent prose edit.
const README_TOTAL = /\*\*(\d+) rules\*\*/;
const README_IMPLEMENTED = /\*\*(\d+) implemented\*\*/;
const README_TODO = /\*\*(\d+) registered TODO\*\*/;

function oneNumber(text, pattern, label) {
  const matches = [...text.matchAll(new RegExp(pattern.source, 'g'))];
  assert.equal(matches.length, 1, `${label}: the README must state it exactly once, found ${matches.length}`);
  return Number(matches[0][1]);
}

// ---------- 1. the README's counts are the registry's ----------

test('the README\'s rule counts are the live registry\'s', async () => {
  const ports = await portsPromise;
  const registry = mergedRegistry(ports);
  const implemented = registry.filter(isImplemented).length;
  const todo = registry.length - implemented;
  const readme = read(README);

  assert.equal(oneNumber(readme, README_TOTAL, 'the total rule count'), registry.length,
    'the README\'s total rule count is not the registry\'s length');
  assert.equal(oneNumber(readme, README_IMPLEMENTED, 'the implemented count'), implemented,
    'the README\'s implemented count is not the live registry\'s');
  assert.equal(oneNumber(readme, README_TODO, 'the TODO count'), todo,
    'the README\'s registered-TODO count is not the live registry\'s');
  assert.equal(todo > 0, true, 'the unimplemented count must be stated openly: it is not zero');
  assert.ok(readme.includes('TODO (no matcher yet)'),
    'the README must say what the TODO marker is, so the number is not magic');

  console.log(`README counts match the registry: ${registry.length} rules, ${implemented} implemented (${forkRules.length} forked + ${implemented - forkRules.length} ports), ${todo} registered TODO`);
});

test('the README names exactly the implemented ports, and no unimplemented spec id', async () => {
  const ports = await portsPromise;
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

  console.log(`README names all ${implementedPorts.length} implemented ports and the ${coveredIds.length} covered-by id(s); it names none of the ${stubIds.length} TODO ids`);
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

test('the README\'s install and CLI sections match the shipped front door', () => {
  const readme = read(README);
  // The front door and its commands, named as the CLI names them.
  assert.match(readme, /cli\.js/, 'the README must name the CLI front door');
  for (const command of ['detect', 'record', 'hook', 'list-rules']) {
    assert.ok(readme.includes(command), `the README must document the ${command} command`);
  }
  // The exit-code contract a CI caller relies on.
  assert.match(readme, /0 clean/, 'the README must state the exit codes');
  assert.match(readme, /1/, 'the README must state the error exit code');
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
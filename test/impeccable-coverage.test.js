'use strict';

// Task 5: impeccable's rules, registered as ports.
//
// The question this file answers is not "how many rules are there" but "is the
// registry a faithful copy of the spec": every id in vendor/impeccable-rules.txt
// registered exactly once, with the spec's own label and description byte for
// byte, and visible in `list-rules --all` as a registered TODO until the rule
// gains a matcher (Task 6). No count is hardcoded anywhere: the spec states its
// own rule count, and it is parsed here a second time - independently of the
// generator's parser - so a bug in one parse shows up as a disagreement instead
// of both sides agreeing on a mistake.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');

const REPO_ROOT = path.join(__dirname, '..');
const SKILL_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck');
const ENGINE_DIR = path.join(SKILL_DIR, 'scripts', 'engine');
const LIST_RULES_SCRIPT = path.join(ENGINE_DIR, 'list-rules.js');
const PORTS_MODULE = path.join(ENGINE_DIR, 'rules-impeccable.mjs');
const GENERATOR = path.join(ENGINE_DIR, 'gen-impeccable-stubs.mjs');
const SPEC_FILE = path.join(REPO_ROOT, 'vendor', 'impeccable-rules.txt');

const { rules: forkRules, isImplemented } = require(LIST_RULES_SCRIPT);
const portsPromise = import(pathToFileURL(PORTS_MODULE).href);

// Pinned from the plan, not imported from the implementation: a wrong enum in
// the generator must not be able to validate itself.
const FAMILIES = ['looks-generated', 'tasteful-default', 'truthfulness', 'native-fit', 'a11y', 'motion', 'copy'];
const SEVERITIES = ['noticeable', 'minor'];
const PLATFORMS = ['web', 'ios', 'android', 'flutter', 'react-native', 'ionic', 'universal'];
const GROUPS = ['slop', 'quality'];

// git on Windows checks out with CRLF; compare content, not line endings.
function normalize(text) {
  return text.replace(/\r\n/g, '\n');
}

// Task 9: the spec file double-encodes three typographic characters - an em
// dash reads as the three characters U+0393 U+00C7 U+00F6, an en dash as
// U+0393 U+00C7 U+00F4, and a multiplication sign as U+251C U+00F9. The
// module's rule text was repaired to the real characters the spec means, and
// vendor/ (so the spec and the generator) stays untouched, so the two tests
// below compare the spec side after this exact repair. The repair is the only
// tolerated difference: any other character of drift fails the same as before.
const MOJIBAKE_PAIRS = [
  ['\u0393\u00c7\u00f6', '\u2014'], // a double-encoded em dash
  ['\u0393\u00c7\u00f4', '\u2013'], // a double-encoded en dash
  ['\u251c\u00f9', '\u00d7'], // a double-encoded multiplication sign
];

function specText(text) {
  let out = text;
  for (const [encoded, real] of MOJIBAKE_PAIRS) out = out.split(encoded).join(real);
  return normalize(out);
}

// An independent parse of the spec file, written from the file's shape rather
// than shared with the generator:
//
//   slop                       <- top-level group, no indent
//     some-rule  (advisory)    <- id, 2-space indent, optional "(advisory)" tag
//       Rule title             <- label, 4-space indent
//       Rule description.      <- description, 4-space indent, may span lines
//   62 rules.                  <- the spec's own footer, cross-checked below
function parseSpec(text) {
  const records = [];
  let group = null;
  let current = null;
  let footer = null;
  const lines = normalize(text).split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const where = `spec line ${index + 1}`;
    if (line.trim() === '') {
      current = null;
      continue;
    }
    // The group line is derived from the pinned GROUPS above, not typed a
    // second time, and an unknown group line fails below rather than silently
    // disappearing: the spec must carry every group GROUPS names.
    const groupMatch = new RegExp(`^(${GROUPS.join('|')})$`).exec(line);
    if (groupMatch) {
      group = groupMatch[1];
      current = null;
      continue;
    }
    const idMatch = /^ {2}([a-z0-9][a-z0-9-]*)(\s+\(advisory\))?$/.exec(line);
    if (idMatch) {
      if (!group) assert.fail(`${where}: rule "${idMatch[1]}" appears before any group header`);
      current = { id: idMatch[1], advisory: Boolean(idMatch[2]), specGroup: group, detail: [] };
      records.push(current);
      continue;
    }
    const detailMatch = /^ {4}(\S.*)$/.exec(line);
    if (detailMatch && current) {
      current.detail.push(detailMatch[1]);
      continue;
    }
    const footerMatch = /^(\d+) rules\.$/.exec(line);
    if (footerMatch) {
      footer = Number(footerMatch[1]);
      continue;
    }
    assert.fail(`${where}: unrecognized ${JSON.stringify(line)}`);
  }
  const ids = records.map((record) => record.id);
  const duplicates = ids.filter((id, at) => ids.indexOf(id) !== at);
  assert.deepEqual(duplicates, [], `the spec lists a rule twice: ${duplicates.join(', ')}`);
  if (footer !== null) {
    assert.equal(records.length, footer, `the spec's own footer says ${footer} rules, this parse found ${records.length}`);
  }
  return records.map((record) => ({
    id: record.id,
    label: record.detail[0],
    description: record.detail.slice(1).join('\n'),
    specGroup: record.specGroup,
    advisory: record.advisory,
  }));
}

function specRecords() {
  return parseSpec(fs.readFileSync(SPEC_FILE, 'utf8'));
}

// The registry row for one id: the line whose first token is the id. (Indented
// fix/TODO lines never start with the id, so the match is unique.)
function registryRow(stdout, id) {
  const rows = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line === id || line.startsWith(`${id} `));
  assert.equal(rows.length, 1, `expected exactly one registry row for ${id}, found ${rows.length}`);
  return rows[0];
}

function registryCounts(stdout) {
  const header = stdout.split(/\r?\n/)[0];
  const match = /- (\d+) rules, (\d+) implemented, (\d+) TODO/.exec(header);
  assert.ok(match, `unexpected list-rules header: ${JSON.stringify(header)}`);
  return { total: Number(match[1]), implemented: Number(match[2]), todo: Number(match[3]) };
}

test('the spec is parsed and counted here, never trusted', () => {
  const spec = specRecords();
  const advisory = spec.filter((record) => record.advisory).length;
  const byGroup = {};
  for (const record of spec) byGroup[record.specGroup] = (byGroup[record.specGroup] || 0) + 1;
  console.log(
    `spec: ${spec.length} rules (${GROUPS.map((group) => `${group} ${byGroup[group] || 0}`).join(', ')}; `
    + `${advisory} advisory), footer agrees`,
  );
  assert.ok(spec.length > 0, 'the spec parsed to no rules: the format changed');
  for (const record of spec) {
    assert.ok(record.label, `${record.id}: no label line`);
    assert.ok(record.description, `${record.id}: no description line`);
  }
});

test('every spec id is registered exactly once, label and description verbatim', async () => {
  const { impeccablePorts } = await portsPromise;
  const spec = specRecords();
  assert.equal(
    impeccablePorts.length,
    spec.length,
    `the port registry holds ${impeccablePorts.length} entries, the spec carries ${spec.length} rules`,
  );
  const byId = new Map();
  for (const port of impeccablePorts) {
    assert.ok(!byId.has(port.id), `duplicate port id ${port.id}`);
    byId.set(port.id, port);
  }
  for (const expected of spec) {
    const port = byId.get(expected.id);
    assert.ok(port, `spec id ${expected.id} is not registered`);
    assert.equal(port.id, expected.id, `${expected.id}: id is not the spec id`);
    assert.equal(port.label, expected.label, `${expected.id}: label is not the spec's title`);
    // specText, not the raw spec text: Task 9 repaired the double-encoded
    // characters in the module's rule text and left the spec file alone.
    assert.equal(port.description, specText(expected.description), `${expected.id}: description is not the spec's text`);
    assert.equal(port.specGroup, expected.specGroup, `${expected.id}: specGroup must be ${expected.specGroup}`);
    assert.equal(port.advisory === true, expected.advisory, `${expected.id}: the advisory tag must match the spec`);
  }
  const stubs = impeccablePorts.filter((port) => port.implemented === false);
  console.log(
    `${spec.length} spec ids registered once each, label/description/specGroup verbatim (description modulo the Task 9 mojibake repair); `
    + `${stubs.length} registered-TODO stubs, ${impeccablePorts.length - stubs.length} already implemented by the fork`,
  );
});

test('port ids do not collide with the fork registry: a shared id is recorded as covered-by', async () => {
  const { impeccablePorts, impeccableStubs } = await portsPromise;
  const spec = specRecords();
  const forkIds = new Set(forkRules.map((rule) => rule.id));
  const shared = spec.map((record) => record.id).filter((id) => forkIds.has(id));
  // A shared spec id is already registered by the fork: the port records that
  // instead of adding a second rule with the same id. From Task 6 on a port may
  // also be implemented in place (implemented: true plus a matcher), which is
  // neither a duplicate id nor fork-covered, so match on the string.
  const covered = impeccablePorts.filter((port) => typeof port.implemented === 'string');
  assert.deepEqual(
    covered.map((port) => port.id).sort(),
    [...shared].sort(),
    `the ports marked covered-by are ${covered.map((port) => port.id).join(', ')}, the ids the fork already registers are ${shared.join(', ')}`,
  );
  for (const port of covered) {
    assert.equal(port.implemented, `covered-by:${port.id}`, `${port.id}: covered-by must name the fork's own rule id`);
    assert.ok(isImplemented(port), `${port.id}: a covered-by port counts as implemented`);
  }
  for (const stub of impeccableStubs) {
    assert.ok(!forkIds.has(stub.id), `stub ${stub.id} duplicates a forked rule id`);
  }
  const merged = [...forkRules, ...impeccableStubs];
  const mergedIds = merged.map((rule) => rule.id);
  assert.equal(new Set(mergedIds).size, mergedIds.length, 'the merged registry holds the same id twice');
  console.log(
    `no id collision: ${shared.length} spec id(s) shared with the fork (${shared.join(', ') || 'none'}) `
    + `recorded as covered-by; ${merged.length} rules registered in total, ids unique`,
  );
});

test('total registered = the fork plus every port id the fork does not already implement', async () => {
  const { impeccablePorts, impeccableStubs } = await portsPromise;
  // The merged registry is the fork plus the ports it lacks an id for, which is
  // every stub today and stays correct as Task 6 implements ports in place.
  const forkIds = new Set(forkRules.map((rule) => rule.id));
  const ports = impeccablePorts.filter((port) => !forkIds.has(port.id));
  const merged = [...forkRules, ...ports];
  assert.equal(merged.length, forkRules.length + ports.length, 'the merged registry must be the fork plus the port ids it lacks');
  for (const rule of forkRules) assert.ok(merged.includes(rule), `${rule.id} dropped out of the merged registry`);
  for (const port of ports) assert.ok(merged.includes(port), `${port.id} dropped out of the merged registry`);
  for (const stub of impeccableStubs) assert.ok(ports.includes(stub), `${stub.id} dropped out of the merged registry`);
  console.log(
    `total registered: ${merged.length} = ${forkRules.length} forked rules + ${ports.length} port ids `
    + `(${impeccablePorts.length} spec ids in all)`,
  );
});

test('list-rules --all shows every unimplemented stub with a TODO marker; the default surface is unchanged', async () => {
  const { impeccablePorts, impeccableStubs, authoredRules } = await portsPromise;
  const stubs = impeccableStubs;
  const withPorts = spawnSync(process.execPath, [LIST_RULES_SCRIPT, '--all'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(withPorts.status, 0, `list-rules --all exited ${withPorts.status}: ${withPorts.stderr}`);
  const counts = registryCounts(withPorts.stdout);
  // Ports Task 6 implements in place count as implemented rather than TODO, so
  // both numbers are derived from the registry instead of assumed. The authored
  // rules (Task V3-8) ride behind the same --all surface, implemented by
  // definition, so they add to both totals.
  const forkIds = new Set(forkRules.map((rule) => rule.id));
  const ports = impeccablePorts.filter((port) => !forkIds.has(port.id));
  const livePorts = ports.filter((port) => isImplemented(port));
  const merged = [...forkRules, ...ports, ...authoredRules];
  assert.equal(counts.total, merged.length, `list-rules --all printed ${counts.total} rules, the merged registry holds ${merged.length}`);
  assert.equal(counts.implemented, forkRules.length + livePorts.length + authoredRules.length,
    `list-rules --all printed ${counts.implemented} implemented rules, expected ${forkRules.length + livePorts.length + authoredRules.length}`);
  assert.equal(counts.todo, stubs.length, `list-rules --all printed ${counts.todo} TODO rules`);
  for (const stub of stubs) {
    const row = registryRow(withPorts.stdout, stub.id);
    assert.match(row, /TODO \(no matcher yet\)/, `${stub.id}: list-rules --all must flag it as a TODO`);
    assert.match(row, new RegExp(`^${stub.id} +${stub.family}`), `${stub.id}: row does not start with id + family`);
  }
  // The default surface is still Task 4's: the forked rules and nothing else.
  const plain = spawnSync(process.execPath, [LIST_RULES_SCRIPT], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(plain.status, 0, `list-rules exited ${plain.status}: ${plain.stderr}`);
  const plainCounts = registryCounts(plain.stdout);
  assert.equal(plainCounts.total, forkRules.length, 'the default list-rules surface must not grow');
  assert.equal(plainCounts.implemented, forkRules.length, 'the default surface lists only implemented rules');
  assert.equal(plainCounts.todo, 0, 'the default surface has no TODO rows: ports live behind --all');
  console.log(`list-rules --all: ${counts.total} rules, ${counts.todo} TODO stubs, each flagged; default surface unchanged (${plainCounts.total} rules)`);
});

test('the unimplemented count is the stub count, and it only drops from here', async () => {
  const { impeccablePorts, impeccableStubs } = await portsPromise;
  const unimplemented = impeccablePorts.filter((port) => !isImplemented(port));
  assert.equal(unimplemented.length, impeccableStubs.length, 'the unimplemented ports must be exactly the stubs');
  assert.equal(impeccableStubs.length + impeccablePorts.filter((port) => isImplemented(port)).length, impeccablePorts.length);
  // Nothing claims a matcher it does not have.
  for (const port of impeccablePorts) {
    if (port.implemented === false) {
      assert.equal(port.match, null, `${port.id}: a stub must carry match: null`);
      assert.equal(typeof port.find, 'undefined', `${port.id}: a stub must not ship a find() matcher`);
    } else if (typeof port.implemented === 'string') {
      assert.match(port.implemented, /^covered-by:[a-z0-9-]+$/, `${port.id}: a string implemented must be covered-by:<id>`);
    } else {
      // Implemented in place (Task 6): a rule that claims implementation owes
      // the matcher it claims.
      assert.notEqual(port.match, null, `${port.id}: implemented must be false, covered-by:<id> or backed by a matcher`);
      assert.ok(isImplemented(port), `${port.id}: a rule with implemented: ${JSON.stringify(port.implemented)} must count as implemented`);
    }
  }
  const advisory = impeccableStubs.filter((stub) => stub.advisory).length;
  console.log(
    `unimplemented impeccable ports: ${unimplemented.length} of ${impeccablePorts.length} spec ids `
    + `(${unimplemented.length - advisory} enforceable + ${advisory} advisory); Task 6 ports them one by one, so this number must only drop`,
  );
});

test('every stub declares the schema it can declare, and the full schema the moment it gains a matcher', async () => {
  const { impeccablePorts } = await portsPromise;
  const byFamily = {};
  for (const port of impeccablePorts) {
    const where = `port ${port.id}`;
    assert.match(port.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${where}: id must be a slug (the spec has one one-word id, marquee)`);
    assert.ok(FAMILIES.includes(port.family), `${where}: family ${JSON.stringify(port.family)} is not one of ${FAMILIES.join(' | ')}`);
    assert.ok(GROUPS.includes(port.specGroup), `${where}: specGroup must be slop or quality`);
    assert.equal(typeof port.label, 'string', `${where}: label must be the spec's title`);
    assert.ok(port.label.length > 0 && !port.label.includes('\n'), `${where}: label must be one non-empty line`);
    assert.equal(typeof port.description, 'string', `${where}: description must be the spec's text`);
    assert.ok(port.description.length > 0, `${where}: description must be non-empty`);
    if (port.implemented === false) {
      // A registered-TODO stub: no matcher, and none of the fields it cannot
      // justify yet.
      assert.equal(port.match, null, `${where}: a stub must carry match: null`);
      for (const field of ['severity', 'platforms', 'fix']) {
        assert.equal(port[field], undefined, `${where}: no ${field} until the rule has a matcher (Task 6)`);
      }
    } else if (typeof port.implemented === 'string' && port.implemented.startsWith('covered-by:')) {
      // The fork's own rule declares the schema for this id.
      assert.equal(port.implemented, `covered-by:${port.id}`, `${where}: covered-by must name the fork's own rule id`);
    } else {
      // A matcher: Task 4's full merged schema applies from that moment on.
      assert.ok(SEVERITIES.includes(port.severity), `${where}: severity must be one of ${SEVERITIES.join(' | ')}`);
      assert.ok(Array.isArray(port.platforms) && port.platforms.length > 0, `${where}: platforms must be a non-empty array`);
      for (const platform of port.platforms) {
        assert.ok(PLATFORMS.includes(platform), `${where}: platform ${JSON.stringify(platform)} is not in the vocabulary`);
      }
      assert.equal(typeof port.fix, 'string', `${where}: fix must be a one-line remediation`);
      assert.ok(port.fix.trim().length > 0 && !port.fix.includes('\n'), `${where}: fix must be one non-empty line`);
      assert.notEqual(port.match, null, `${where}: a rule with severity/platforms/fix must ship its matcher`);
    }
    byFamily[port.family] = (byFamily[port.family] || 0) + 1;
  }
  console.log(`stub schema ok; families: ${FAMILIES.map((family) => `${family} ${byFamily[family] || 0}`).join(', ')}`);
});

test('the module carries the spec\'s stub facts (id, label, description, specGroup, advisory), CRLF-normalized, order-insensitive', async () => {
  const { impeccablePorts } = await portsPromise;
  const spec = specRecords();
  // Sets, not positions: the module is hand-maintained from Task 6 on, so the
  // order of its records may legitimately change; the facts may not. Both sides
  // are CRLF-normalized before comparing (git checks this repo out with CRLF on
  // Windows, and the spec is read as bytes), and the comparison is per string,
  // not per file: this test protects the port facts, not byte identity with any
  // generator.
  const byId = new Map(spec.map((record) => [record.id, record]));
  assert.deepEqual(
    impeccablePorts.map((port) => port.id).sort(),
    [...byId.keys()].sort(),
    'the module does not hold exactly the spec\'s ids',
  );
  for (const port of impeccablePorts) {
    const expected = byId.get(port.id);
    for (const field of ['label', 'description', 'specGroup']) {
      // specText, not normalize: Task 9 repaired the double-encoded characters
      // in the module's rule text and left the spec file alone.
      assert.equal(normalize(port[field]), specText(expected[field]), `${port.id}: ${field} is not the spec's own text`);
    }
    assert.equal(port.advisory === true, expected.advisory, `${port.id}: the advisory tag must match the spec`);
  }
  console.log(`stub facts match the spec for all ${spec.length} ids (id/label/description/specGroup/advisory), CRLF-normalized, order-insensitive`);
});

test('regenerating the stub facts cannot clobber the hand-maintained module: same facts, module untouched', async () => {
  const { impeccablePorts } = await portsPromise;
  assert.ok(fs.existsSync(GENERATOR), 'gen-impeccable-stubs.mjs must exist next to the module it writes');
  const before = normalize(fs.readFileSync(PORTS_MODULE, 'utf8'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-stubs-'));
  try {
    const out = path.join(tmp, 'stub-facts.mjs');
    const run = spawnSync(process.execPath, [GENERATOR, SPEC_FILE, out], { cwd: REPO_ROOT, encoding: 'utf8' });
    assert.equal(run.status, 0, `the generator exited ${run.status}: ${run.stderr}`);
    // The generator renders the stub facts only. It owns none of the fields Task
    // 6 hand-writes into the module, so a regeneration can neither add nor
    // erase them - which is why the module is no longer required to be
    // byte-identical to this script's output.
    const { stubFacts } = await import(pathToFileURL(out).href);
    const byId = new Map(impeccablePorts.map((port) => [port.id, port]));
    assert.deepEqual(
      stubFacts.map((fact) => fact.id).sort(),
      [...byId.keys()].sort(),
      'the generated facts do not cover the module\'s ids',
    );
    for (const fact of stubFacts) {
      const port = byId.get(fact.id);
      for (const field of ['label', 'description', 'specGroup', 'family']) {
        // The generator renders the spec's text, mojibake included (Task 9
        // repaired only the module's rule text), so the generated side goes
        // through the same documented repair before the comparison.
        assert.deepEqual(specText(fact[field]), normalize(port[field]), `${fact.id}: the generated ${field} differs from the module's`);
      }
      assert.equal(fact.advisory === true, port.advisory === true, `${fact.id}: the generated advisory flag differs from the module's`);
      if (typeof port.implemented === 'string') {
        // Fork-covered: the generator renders the same covered-by marker.
        assert.equal(fact.implemented, port.implemented, `${fact.id}: the generated covered-by marker differs from the module's`);
        assert.equal(port.match, null, `${fact.id}: a covered-by port must carry match: null`);
      } else if (port.implemented === false) {
        // Still a registered-TODO stub: the generator's stub rendering applies.
        assert.equal(fact.implemented, false, `${fact.id}: the generated implemented must be false for a TODO stub`);
        assert.equal(fact.match, null, `${fact.id}: a stub must carry match: null`);
      }
      // Implemented in place by hand (Task 6): implemented and match are the two
      // fields a hand edit claims, and the generator renders them as the stub
      // facts they replace, so this is the one pair the module may differ on.
      // Everything else above stays a fact, and a regeneration never touches the
      // hand-written fields below.
      for (const field of ['severity', 'platforms', 'fix', 'find']) {
        assert.equal(fact[field], undefined, `${fact.id}: the generator must not render the hand-maintained ${field}`);
      }
    }
    assert.equal(
      normalize(fs.readFileSync(PORTS_MODULE, 'utf8')),
      before,
      'running the generator must leave the committed module untouched, so Task 6 hand edits survive it',
    );
    console.log(`generator renders the module's ${stubFacts.length} stub facts and never rewrites the module`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
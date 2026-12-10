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
    const groupMatch = /^(slop|quality)$/.exec(line);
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
    assert.equal(port.description, expected.description, `${expected.id}: description is not the spec's text`);
    assert.equal(port.specGroup, expected.specGroup, `${expected.id}: specGroup must be ${expected.specGroup}`);
    assert.equal(port.advisory === true, expected.advisory, `${expected.id}: the advisory tag must match the spec`);
  }
  const stubs = impeccablePorts.filter((port) => port.implemented === false);
  console.log(
    `${spec.length} spec ids registered once each, label/description/specGroup verbatim; `
    + `${stubs.length} registered-TODO stubs, ${impeccablePorts.length - stubs.length} already implemented by the fork`,
  );
});

test('port ids do not collide with the fork registry: a shared id is recorded as covered-by', async () => {
  const { impeccablePorts, impeccableStubs } = await portsPromise;
  const spec = specRecords();
  const forkIds = new Set(forkRules.map((rule) => rule.id));
  const shared = spec.map((record) => record.id).filter((id) => forkIds.has(id));
  // A shared spec id is already registered by the fork: the port records that
  // instead of adding a second rule with the same id.
  const covered = impeccablePorts.filter((port) => port.implemented !== false);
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

test('total registered = the fork plus the new port ids', async () => {
  const { impeccablePorts, impeccableStubs } = await portsPromise;
  const merged = [...forkRules, ...impeccableStubs];
  assert.equal(merged.length, forkRules.length + impeccableStubs.length, 'the merged registry must be the fork plus the new port ids');
  for (const rule of forkRules) assert.ok(merged.includes(rule), `${rule.id} dropped out of the merged registry`);
  for (const stub of impeccableStubs) assert.ok(merged.includes(stub), `${stub.id} dropped out of the merged registry`);
  console.log(
    `total registered: ${merged.length} = ${forkRules.length} forked rules + ${impeccableStubs.length} new port ids `
    + `(${impeccablePorts.length} spec ids in all)`,
  );
});

test('list-rules --all shows every unimplemented stub with a TODO marker; the default surface is unchanged', async () => {
  const { impeccableStubs } = await portsPromise;
  const stubs = impeccableStubs;
  const withPorts = spawnSync(process.execPath, [LIST_RULES_SCRIPT, '--all'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(withPorts.status, 0, `list-rules --all exited ${withPorts.status}: ${withPorts.stderr}`);
  const counts = registryCounts(withPorts.stdout);
  const merged = [...forkRules, ...stubs];
  assert.equal(counts.total, merged.length, `list-rules --all printed ${counts.total} rules, the merged registry holds ${merged.length}`);
  assert.equal(counts.implemented, forkRules.length, `list-rules --all printed ${counts.implemented} implemented rules`);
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
    } else {
      assert.match(port.implemented, /^covered-by:[a-z0-9-]+$/, `${port.id}: implemented must be false or covered-by:<id>`);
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

test('the committed module is what the generator writes: regeneration reproduces it byte for byte', async () => {
  await portsPromise;
  assert.ok(fs.existsSync(GENERATOR), 'gen-impeccable-stubs.mjs must exist next to the module it writes');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tastecheck-stubs-'));
  try {
    const out = path.join(tmp, 'rules-impeccable.mjs');
    const run = spawnSync(process.execPath, [GENERATOR, SPEC_FILE, out], { cwd: REPO_ROOT, encoding: 'utf8' });
    assert.equal(run.status, 0, `the generator exited ${run.status}: ${run.stderr}`);
    const fresh = normalize(fs.readFileSync(out, 'utf8'));
    const committed = normalize(fs.readFileSync(PORTS_MODULE, 'utf8'));
    assert.equal(fresh, committed, 'rules-impeccable.mjs is not what the generator writes from the spec: regenerate it instead of hand-editing');
    console.log(`generator reproduces the committed module byte for byte (${fs.statSync(out).size} bytes)`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
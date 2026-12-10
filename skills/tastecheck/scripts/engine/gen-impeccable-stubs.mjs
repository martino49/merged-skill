#!/usr/bin/env node
// Generator for the stub facts in
// skills/tastecheck/scripts/engine/rules-impeccable.mjs (Task 5).
//
// What it owns, and what it deliberately does not: the module's stub facts - one
// record per spec id carrying id, label, description, specGroup, family,
// advisory?, implemented and match - are data transcribed from the spec, and
// this script writes exactly those fields and nothing else. The module's header,
// its counts, its impeccableStubs filter, and from Task 6 on every matcher,
// severity, platforms and fix are hand-maintained in the module. So the output
// is a fragment, never the module: regeneration writes the facts to stdout (or
// to a named file) and cannot clobber a hand edit, and nothing depends on the
// module being byte-identical to this script's output. Diff the fresh facts
// against the module and merge by hand when the spec changes.
//
// Why a committed generator and not a hand-typed table: the port spec is a
// machine-readable list, and the whole value of these stubs is that their
// labels and descriptions are identical to it. Transcribing 62 records by
// hand would drift the first time the spec is refreshed, and nothing in the
// repo would notice. This script is ~120 lines against 62 records of data, it
// fails loudly on any line it does not recognize, and re-running it is the
// audit. The parse is deliberately literal:
//
//   slop                       <- top-level group, no indent
//     some-rule  (advisory)    <- id, 2-space indent, optional "(advisory)" tag
//       Rule title             <- label, 4-space indent
//       Rule description.      <- description, 4-space indent, may span lines
//                               <- a blank line closes the record
//   62 rules.                  <- the spec's own footer, cross-checked below
//
// Usage (from the repo root, any cwd works):
//   node skills/tastecheck/scripts/engine/gen-impeccable-stubs.mjs [specPath] [outPath]
// Both arguments are optional. With no outPath the facts go to stdout, so the
// committed module (hand-maintained from Task 6 on) can never be overwritten by
// accident; with one they are written to that file. Output is stable: the same
// spec always writes the same bytes, so a diff is always reviewable. The summary
// line goes to stderr, so stdout stays a clean fragment.
// Zero dependencies, Node >= 18.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..', '..');
const SPEC_PATH = path.join(REPO_ROOT, 'vendor', 'impeccable-rules.txt');
const DETECT_PATH = path.join(HERE, 'detect.js');

const SPEC_LABEL = 'vendor/impeccable-rules.txt';

const FAMILIES = [
  'looks-generated', 'tasteful-default', 'truthfulness', 'native-fit', 'a11y', 'motion', 'copy',
];
const GROUPS = new Set(['slop', 'quality']);

// The group header line, derived from GROUPS rather than typed a second time:
// one place decides which groups a spec must have.
const GROUP_LINE = new RegExp(`^(${[...GROUPS].join('|')})$`);

// One entry per spec id: the merged family each port belongs to (Task 4's
// vocabulary). Judgment calls follow the fork's own assignments where the two
// engines describe the same tell (nested-cards, gradient-text, hidden-at-rest,
// tracked-caps-label, icon-tile, buzzword-copy, placeholder-content) and put
// contrast / size / legibility rules in a11y. No default: an unassigned id
// stops the generator instead of growing a silent family.
const FAMILY_BY_ID = {
  // slop group
  'side-tab': 'looks-generated',
  'border-accent-on-rounded': 'looks-generated',
  'overused-font': 'tasteful-default',
  'flat-type-hierarchy': 'looks-generated',
  'gradient-text': 'looks-generated',
  'ai-color-palette': 'looks-generated',
  'cream-palette': 'looks-generated',
  'nested-cards': 'looks-generated',
  'monotonous-spacing': 'looks-generated',
  'bounce-easing': 'motion',
  'pulsing-dot': 'motion',
  'blinking-cursor': 'motion',
  'shape-assembled-illustration': 'looks-generated',
  'dark-glow': 'looks-generated',
  'radial-halo': 'looks-generated',
  'radial-spotlight-glow': 'looks-generated',
  marquee: 'motion',
  'icon-tile-stack': 'tasteful-default',
  'italic-serif-display': 'tasteful-default',
  'hero-eyebrow-chip': 'tasteful-default',
  'kicker-above-heading': 'tasteful-default',
  'numbered-section-labels': 'tasteful-default',
  'em-dash-overuse': 'copy',
  'marketing-buzzword': 'copy',
  'aphoristic-cadence': 'copy',
  'oversized-h1': 'looks-generated',
  'extreme-negative-tracking': 'a11y',
  'gpt-thin-border-wide-shadow': 'looks-generated',
  'repeating-stripes-gradient': 'looks-generated',
  'codex-grid-background': 'looks-generated',
  'theater-slop-phrase': 'copy',
  // quality group
  'organic-clip-path': 'looks-generated',
  'buried-raster': 'looks-generated',
  'hard-offset-shadow': 'looks-generated',
  'broken-image': 'truthfulness',
  'script-error': 'truthfulness',
  'content-hidden-at-rest': 'motion',
  'edge-flush-cards': 'looks-generated',
  'text-occlusion': 'a11y',
  'first-viewport-column-overflow': 'looks-generated',
  'gray-on-color': 'a11y',
  'low-contrast': 'a11y',
  'line-length': 'a11y',
  'cramped-padding': 'a11y',
  'body-text-viewport-edge': 'a11y',
  'tight-leading': 'a11y',
  'skipped-heading': 'a11y',
  'heading-rhythm': 'tasteful-default',
  'justified-text': 'a11y',
  straggler: 'tasteful-default',
  'unbalanced-heading': 'tasteful-default',
  'tiny-text': 'a11y',
  'undersized-ui-text': 'a11y',
  'all-caps-body': 'a11y',
  'wide-tracking': 'a11y',
  'text-overflow': 'a11y',
  'repeated-container-text': 'copy',
  'clipped-overflow-container': 'looks-generated',
  'design-system-font': 'native-fit',
  'design-system-color': 'native-fit',
  'design-system-radius': 'native-fit',
  'design-system-font-size': 'native-fit',
};

// Parse the spec into [{id, label, description, specGroup, advisory, line}].
// Throws on anything unrecognized: a spec we cannot read must not produce a
// registry we half-trust.
function parseSpec(text, label) {
  const lines = text.split(/\r?\n/);
  const records = [];
  let group = null;
  let current = null;
  let claimed = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const where = `${label}:${index + 1}`;
    if (line.trim() === '') {
      current = null;
      continue;
    }
    const groupMatch = GROUP_LINE.exec(line);
    if (groupMatch) {
      group = groupMatch[1];
      current = null;
      continue;
    }
    const idMatch = /^ {2}([a-z0-9][a-z0-9-]*)(?: +\((advisory)\))?$/.exec(line);
    if (idMatch) {
      if (!group) throw new Error(`${where}: rule "${idMatch[1]}" appears before any group header`);
      current = {
        id: idMatch[1],
        advisory: Boolean(idMatch[2]),
        specGroup: group,
        label: null,
        detailLines: [],
        line: index + 1,
      };
      records.push(current);
      continue;
    }
    const detailMatch = /^ {4}(\S.*)$/.exec(line);
    if (detailMatch && current) {
      if (current.label === null) current.label = detailMatch[1];
      else current.detailLines.push(detailMatch[1]);
      continue;
    }
    const footerMatch = /^(\d+) rules\.$/.exec(line);
    if (footerMatch) {
      claimed = Number(footerMatch[1]);
      current = null;
      continue;
    }
    throw new Error(`${where}: unrecognized spec line ${JSON.stringify(line)}`);
  }
  for (const record of records) {
    if (record.label === null) throw new Error(`${label}:${record.line}: rule "${record.id}" has no title line`);
    if (record.detailLines.length === 0) {
      throw new Error(`${label}:${record.line}: rule "${record.id}" has no description line`);
    }
  }
  // The spec footer is a second opinion on the count; a disagreement means the
  // parse above missed or invented a record.
  if (claimed !== null && claimed !== records.length) {
    throw new Error(`${label} footer says ${claimed} rules, the parse found ${records.length}`);
  }
  const ids = records.map((record) => record.id);
  const duplicates = ids.filter((id, at) => ids.indexOf(id) !== at);
  if (duplicates.length) throw new Error(`${label}: duplicate spec ids: ${[...new Set(duplicates)].join(', ')}`);
  return records;
}

// The ids the unslop fork already registers. A spec id that the fork implements
// is recorded as covered-by it, so the merged registry keeps one rule per id.
async function forkRuleIds() {
  const detect = await import(pathToFileURL(DETECT_PATH).href);
  const rules = detect.default.rules;
  if (!Array.isArray(rules) || rules.length === 0) throw new Error(`${DETECT_PATH}: no rules exported`);
  return new Set(rules.map((rule) => rule.id));
}

function renderPort(record, forkIds) {
  const family = FAMILY_BY_ID[record.id];
  if (!family) {
    throw new Error(`${record.id}: no family assigned in FAMILY_BY_ID (choose one of ${FAMILIES.join(' | ')})`);
  }
  const coveredBy = forkIds.has(record.id);
  const fields = [
    `    id: ${JSON.stringify(record.id)},`,
    `    label: ${JSON.stringify(record.label)},`,
    `    description: ${JSON.stringify(record.detailLines.join('\n'))},`,
    `    specGroup: ${JSON.stringify(record.specGroup)},`,
    `    family: ${JSON.stringify(family)},`,
  ];
  if (record.advisory) fields.push('    advisory: true,');
  fields.push(
    coveredBy
      ? `    implemented: ${JSON.stringify(`covered-by:${record.id}`)}, // the fork already implements this id`
      : '    implemented: false, // registered TODO: no matcher yet (Task 6)',
  );
  fields.push('    match: null,');
  return `  {\n${fields.join('\n')}\n  },`;
}

// Group totals derived from GROUPS, never from a hardcoded "slop"/"quality"
// pair: a spec that drops a group must fail here, naming the group, instead of
// quietly printing a zero.
function groupCounts(records) {
  const counts = new Map();
  for (const record of records) {
    counts.set(record.specGroup, (counts.get(record.specGroup) || 0) + 1);
  }
  for (const group of GROUPS) {
    if (!counts.has(group)) {
      throw new Error(`${SPEC_LABEL}: the spec has no "${group}" group; it must carry every one of ${[...GROUPS].join(', ')}`);
    }
  }
  return counts;
}

// The stub facts, one record per spec id: exactly the fields Task 5 generated
// (the spec's own id, label, description and group, the advisory flag, the
// fork-coverage flag, and Task 4's family assignment). Everything the module
// holds beyond these - its header, its counts, its filters, and from Task 6 on
// severity, platforms, fix and the matcher itself - is hand-maintained there,
// so this renderer must not pretend to write the whole module.
function renderStubFacts(records, forkIds) {
  return records.map((record) => renderPort(record, forkIds)).join('\n');
}

function render(records, forkIds, specLabel) {
  return [
    `// Stub facts from ${specLabel}, rendered by gen-impeccable-stubs.mjs.`,
    '// A fragment, not the module: the committed rules-impeccable.mjs is hand-maintained',
    '// from Task 6 on (matchers, severity, platforms, fix are code, not data),',
    '// so diff these facts against it and merge by hand.',
    'export const stubFacts = [',
    renderStubFacts(records, forkIds),
    '];',
    '',
  ].join('\n');
}

async function main() {
  const specPath = process.argv[2] ? path.resolve(process.argv[2]) : SPEC_PATH;
  const outPath = process.argv[3] ? path.resolve(process.argv[3]) : null;
  const specLabel = path.relative(REPO_ROOT, specPath).replace(/\\/g, '/') || SPEC_LABEL;
  const records = parseSpec(fs.readFileSync(specPath, 'utf8'), specLabel);
  const forkIds = await forkRuleIds();
  const source = render(records, forkIds, specLabel);
  if (outPath) fs.writeFileSync(outPath, source, 'utf8');
  else process.stdout.write(source);
  const counts = groupCounts(records);
  const stubs = records.filter((record) => !forkIds.has(record.id)).length;
  const advisory = records.filter((record) => record.advisory).length;
  process.stderr.write(
    `stub facts for ${specLabel}: `
    + `${records.length} rules (${[...GROUPS].map((group) => `${group} ${counts.get(group)}`).join(', ')}; `
    + `${advisory} advisory), ${stubs} registered-TODO stubs, ${records.length - stubs} covered by the fork`
    + `${outPath ? ` -> ${path.relative(REPO_ROOT, outPath).replace(/\\/g, '/')}` : ' (stdout)'}\n`,
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}

export { parseSpec, FAMILIES, GROUPS, FAMILY_BY_ID, SPEC_PATH };
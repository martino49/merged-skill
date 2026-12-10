#!/usr/bin/env node
// Generator for skills/tastecheck/scripts/engine/rules-impeccable.mjs (Task 5).
//
// Why a committed generator and not a hand-typed table: the port spec is a
// machine-readable list, and the whole value of these stubs is that their
// labels and descriptions are byte-identical to it. Transcribing 62 records by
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
// Both arguments are optional and exist so a test can regenerate to a temp file
// and compare it with the committed module byte for byte. Output is stable: the
// same spec always writes the same bytes, so the diff is always reviewable.
// Zero dependencies, Node >= 18.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..', '..');
const SPEC_PATH = path.join(REPO_ROOT, 'vendor', 'impeccable-rules.txt');
const OUT_PATH = path.join(HERE, 'rules-impeccable.mjs');
const DETECT_PATH = path.join(HERE, 'detect.js');

const SPEC_LABEL = 'vendor/impeccable-rules.txt';

const FAMILIES = [
  'looks-generated', 'tasteful-default', 'truthfulness', 'native-fit', 'a11y', 'motion', 'copy',
];
const GROUPS = new Set(['slop', 'quality']);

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
    const groupMatch = /^(slop|quality)$/.exec(line);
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

function render(records, forkIds) {
  const stubs = records.filter((record) => !forkIds.has(record.id));
  const covered = records.filter((record) => forkIds.has(record.id));
  const advisory = records.filter((record) => record.advisory);
  const byGroup = {};
  for (const record of records) {
    byGroup[record.specGroup] = byGroup[record.specGroup] || { total: 0, advisory: 0 };
    byGroup[record.specGroup].total += 1;
    if (record.advisory) byGroup[record.specGroup].advisory += 1;
  }
  const coveredList = covered.map((record) => record.id).join(', ');
  const advisoryList = advisory.map((record) => record.id).join(', ');
  const header = `/**
 * tastecheck: impeccable's rule set, registered as ports (Task 5).
 *
 * GENERATED FILE - do not hand-edit. Regenerate with
 *   node skills/tastecheck/scripts/engine/gen-impeccable-stubs.mjs
 *
 * Provenance: ${SPEC_LABEL}, the installed impeccable engine's \`--list-rules\`
 * output (engine 0.1.27, 251 lines). The spec carries ${records.length} rules -
 * ${byGroup.slop.total} in the "slop" group and ${byGroup.quality.total} in "quality" - and this module registers exactly
 * those ${records.length} ids, none added, none dropped, none renamed, with every label and
 * description parsed from the spec byte for byte. ${stubs.length} of them are registered-TODO
 * stubs with no matcher yet; ${covered.length} (${coveredList}) are ids the unslop fork
 * already implements, recorded here as \`implemented: "covered-by:<id>"\` so the
 * merged registry keeps one rule per id.
 *
 * Counting note, kept loud on purpose: the implementation plan recorded 46
 * rules, which is the spec's non-advisory subset (${records.length} - ${advisory.length} advisory). The spec
 * file and the running engine both say ${records.length}, and the spec is the authority
 * here, so all ${records.length} are registered and the ${advisory.length} advisory ones carry
 * \`advisory: true\`. The advisory ids: ${advisoryList}.
 *
 * Carried, not repaired (the spec is the authority and vendor/ is read-only):
 *  - its typographic dashes are double-encoded (an em dash reads as
 *    "\u0393\u00c7\u00f6"), so the descriptions below match the file byte for
 *    byte, mojibake included - fix the characters when the docs are written,
 *    not in this data;
 *  - the "(advisory)" tag after a spec id becomes the \`advisory\` flag and never
 *    enters the id itself.
 *
 * Stub schema (Task 4's merged schema, relaxed while a rule has no matcher):
 *   {id, label, description, specGroup, family, advisory?, implemented, match}
 * - implemented: false + match: null means "registered TODO"; a rule gains
 *   severity, platforms, fix and a real matcher in Task 6.
 * - implemented: "covered-by:<id>" means the fork already implements that id.
 *
 * Zero dependencies, plain ESM (the .mjs extension is required by the plan; the
 * CommonJS engine scripts reach it through a dynamic import).
 */

// Where the data came from, for anyone auditing this file.
export const IMPECCABLE_SPEC = ${JSON.stringify(SPEC_LABEL)};

// Counts, so a reader does not have to count 62 records by hand.
export const IMPECCABLE_RULE_COUNT = ${records.length};
export const IMPECCABLE_STUB_COUNT = ${stubs.length};
export const IMPECCABLE_COVERED_BY_FORK = ${JSON.stringify(covered.map((record) => record.id), null, 0)
  .replace(/, /g, ', ')};

// Every spec id, in spec order. \`impeccableStubs\` is the subset that is still a
// registered TODO (no matcher yet); it shrinks rule by rule in Task 6.
export const impeccablePorts = [
${records.map((record) => renderPort(record, forkIds)).join('\n')}
];

export const impeccableStubs = impeccablePorts.filter((port) => port.implemented === false);
`;
  return header;
}

async function main() {
  const specPath = process.argv[2] ? path.resolve(process.argv[2]) : SPEC_PATH;
  const outPath = process.argv[3] ? path.resolve(process.argv[3]) : OUT_PATH;
  const specLabel = path.relative(REPO_ROOT, specPath).replace(/\\/g, '/') || SPEC_LABEL;
  const records = parseSpec(fs.readFileSync(specPath, 'utf8'), specLabel);
  const forkIds = await forkRuleIds();
  const source = render(records, forkIds);
  fs.writeFileSync(outPath, source, 'utf8');
  const stubs = records.filter((record) => !forkIds.has(record.id)).length;
  const advisory = records.filter((record) => record.advisory).length;
  process.stdout.write(
    `wrote ${path.relative(REPO_ROOT, outPath).replace(/\\/g, '/')}: `
    + `${records.length} spec rules (${records.filter((record) => record.specGroup === 'slop').length} slop, `
    + `${records.filter((record) => record.specGroup === 'quality').length} quality; ${advisory} advisory), `
    + `${stubs} registered-TODO stubs, ${records.length - stubs} covered by the fork\n`,
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}

export { parseSpec, FAMILIES, GROUPS, FAMILY_BY_ID, SPEC_PATH, OUT_PATH };
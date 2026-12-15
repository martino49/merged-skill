// Complaint-frequency measurement.
//
// The growth queue (V3-8 and after) should pick the next rules from evidence,
// not from feel: this script answers "which rules actually fire, and how
// often", over whatever corpus it is pointed at.
//
//   node scripts/corpus.mjs                       # the repo's web fixtures
//   node scripts/corpus.mjs test/fixtures/web vendor/unslop/skills/unslop-anything
//   node scripts/corpus.mjs C:\path\to\a\project --probe test/fixtures/probe/slop-result.json
//   node scripts/corpus.mjs <paths...> --out      # table to stdout AND the doc
//   node scripts/corpus.mjs <paths...> --out docs/verification/complaint-frequency.md
//   node scripts/corpus.mjs test/fixtures/web --note "test/fixtures/web = the repo's own web fixtures"
//   node scripts/corpus.mjs --help
//
// Each argv path is one `tastecheck detect --json` run (a file or a directory,
// exactly as the detector takes them). Each `--probe <capture.json>` is one
// probe-only run: the detector validates a captured DOM-probe run and folds its
// findings in first-class, so browser-sourced complaints count next to code
// ones. No browser is launched here - a capture is a file you already have.
//
// Exit codes of the detector are not this script's exit codes:
//   0 - clean (or findings below --fail-on): the JSON was printed, keep going
//   2 - FINDINGS. That is the data this script exists to count, so it is a
//       success here, never a failure.
//   1 - a real error: unscanable target, bad probe file, unreadable files.
//       The run is named and this script exits 1, because a corpus entry that
//       silently half-scanned would make the ranking a lie.
// With no paths and no --probe, the corpus is `test/fixtures/web`.
//
// A corpus is only worth what its naming is worth: `--note "<path> = what it
// is>"` (repeatable) writes a "what it is" column into the doc's corpus table,
// so a regeneration never loses the statement of what was measured. A path
// with no note keeps an empty cell rather than a guess.
//
// The ranked table (rule id, finding count, severity) is always printed. The
// markdown doc is only written behind `--out`; a bare `--out` writes the
// default path, `--out <path>` writes that one. Nothing else is ever written.
//
// Zero dependencies, Node >= 18. Windows-first: the detector is spawned with an
// argv array (spawnSync), never a shell string, so nothing here needs POSIX
// tooling, and paths keep whatever slashes they were given with.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const CLI = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'cli.js');
const DEFAULT_TARGET = 'test/fixtures/web';
const DEFAULT_OUT = 'docs/verification/complaint-frequency.md';
const SEVERITY_RANK = { critical: 0, noticeable: 1, minor: 2 };

// The doc's honest limits, written once here so every regeneration carries
// them. They are about what a corpus is, not about one run of it.
const LIMITS = [
  '**A zero means "did not fire here", never "not a real complaint".** Every zero in the ranking is a statement about this corpus and the rules in this build - a rule that does not exist yet, or a complaint no current rule can see, reads exactly like a clean one.',
  'This is a frequency count of what the **current** detector reports, not of what is wrong with the code. A rule that does not exist yet cannot fire: a silent gap reads as a zero.',
  'Counts are findings (occurrences), not files. One rule firing 40 times in one file counts 40; the per-input table is where a single-file pile-up becomes visible.',
  'The corpus is not a sample of the web. It is one repo\'s fixtures, one vendored skill, and a few of one machine\'s own projects - so it measures those directories, and says nothing about anyone else\'s code.',
  'Probe captures are single rendered runs (a width, a theme, a zoom). A complaint that only shows at another viewport is still a zero here.',
  'A high count is a claim about the corpus, not a claim that the rule is worth writing next. Rarity in the corpus is not proof the complaint is rare in the world.',
].map((line) => `- ${line}`).join('\n');

const USAGE = [
  'usage: node scripts/corpus.mjs [paths...] [--probe <capture.json>]... [--out [path]]',
  '',
  '  paths...                files or directories, exactly as `tastecheck detect` takes them',
  '                          (default: test/fixtures/web, when nothing else is given)',
  '  --probe <capture.json>  a captured DOM-probe run; fold its findings in too (repeatable)',
  '  --note "<path> = text"   what one corpus input is, written into the doc (repeatable)',
  '  --out [path]            also write the markdown doc; a bare --out writes',
  `                          ${DEFAULT_OUT}`,
  '  --help                  this text, exit 0',
  '',
  'The detector exits 2 when it finds something: that is the data here, so it counts as',
  'success. Exit 1 (unscanable target, bad probe file, unreadable files) fails this run.',
].join('\n');

function fail(line) {
  console.error(`corpus: ${line}`);
  process.exit(1);
}

// --- arguments -----------------------------------------------------------

const argv = process.argv.slice(2);
const paths = [];
const probes = [];
const notes = new Map();
let outPath = null;

for (let i = 0; i < argv.length; i++) {
  const arg = argv[i];
  if (arg === '--help' || arg === '-h') {
    console.log(USAGE);
    process.exit(0);
  } else if (arg === '--probe' || arg.startsWith('--probe=')) {
    const value = arg === '--probe' ? argv[++i] : arg.slice('--probe='.length);
    if (!value) fail('--probe needs the path to a captured probe run, e.g. --probe test/fixtures/probe/slop-result.json');
    probes.push(value);
  } else if (arg === '--out' || arg.startsWith('--out=')) {
    // A bare --out takes the committed doc's path; --out <path> takes that one.
    // The next token is a path only when it is not another flag.
    const next = argv[i + 1];
    const value = arg === '--out'
      ? (next && !next.startsWith('--') ? next : DEFAULT_OUT)
      : arg.slice('--out='.length);
    if (value === undefined || value === '') fail('--out needs a path, or none for the default');
    if (arg === '--out' && next && !next.startsWith('--')) i++;
    outPath = value;
  } else if (arg === '--note' || arg.startsWith('--note=')) {
    const value = arg === '--note' ? argv[++i] : arg.slice('--note='.length);
    if (!value) fail('--note needs "<path> = what it is", e.g. --note "test/fixtures/web = the repo\'s own web fixtures"');
    const split = value.indexOf('=');
    if (split === -1) fail(`--note needs "<path> = text" with an "=" in it, got: ${value}`);
    const key = value.slice(0, split).trim();
    if (!key) fail(`--note needs a path before the "=", got: ${value}`);
    notes.set(key, value.slice(split + 1).trim());
  } else if (arg.startsWith('-')) {
    fail(`unknown argument ${arg}\n${USAGE}`);
  } else {
    paths.push(arg);
  }
}

if (!paths.length && !probes.length) paths.push(DEFAULT_TARGET);

// --- one detector run ----------------------------------------------------

// The detector's own argv, plus --json: the JSON result is the only surface
// this script reads, and both exit-0 (clean) and exit-2 (findings) print it.
function detectJson(args) {
  return spawnSync(process.execPath, [CLI, 'detect', ...args, '--json'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

function runOne(label, args) {
  const run = detectJson(args);
  if (run.error) fail(`could not run the detector on ${label} (${run.error.message})`);

  let result = null;
  try {
    result = JSON.parse(run.stdout || '');
  } catch {
    result = null;
  }

  // Exit 2 is findings - the data. Everything else that is not 0 is a real
  // failure of the run itself, and a corpus entry that did not scan must not
  // quietly become a low count.
  if (run.status !== 0 && run.status !== 2) {
    const why = (run.stderr || run.stdout || '').trim().split(/\r?\n/)[0];
    fail(`the detector failed on ${label} (exit ${run.status})${why ? `: ${why}` : ''}`);
  }
  if (!result || !Array.isArray(result.findings)) {
    fail(`the detector printed no JSON result for ${label} (exit ${run.status})`);
  }
  if (Array.isArray(result.unreadable) && result.unreadable.length) {
    // An incomplete scan is named, not absorbed: the count would be short.
    fail(`the detector could not read ${result.unreadable.length} file(s) under ${label} - the count for it would be short`);
  }

  return result;
}

// --- tally ---------------------------------------------------------------

const inputs = [];
const byRule = new Map();

function record(label, finding) {
  const rule = String(finding.rule);
  const severity = String(finding.severity);
  let entry = byRule.get(rule);
  if (!entry) {
    entry = { rule, count: 0, severities: new Set(), inputs: new Set() };
    byRule.set(rule, entry);
  }
  entry.count++;
  entry.severities.add(severity);
  entry.inputs.add(label);
}

for (const target of paths) {
  const input = { label: target, kind: 'path', filesScanned: 0, findings: 0, note: notes.get(target) || '' };
  const result = runOne(target, [target]);
  input.filesScanned = result.filesScanned;
  for (const finding of result.findings) {
    input.findings++;
    record(input.label, finding);
  }
  inputs.push(input);
}

for (const capture of probes) {
  const input = { label: capture, kind: 'probe', filesScanned: 0, findings: 0, note: notes.get(capture) || '' };
  const result = runOne(capture, ['--probe-file', capture]);
  input.filesScanned = result.filesScanned;
  for (const finding of result.findings) {
    input.findings++;
    record(input.label, finding);
  }
  inputs.push(input);
}

// Ranked by count, then by the most severe severity band, then by id: the
// order is total, so a rerun of the same corpus prints the same table.
const ranked = [...byRule.values()].sort((a, b) =>
  b.count - a.count
  || Math.min(...[...a.severities].map((s) => SEVERITY_RANK[s] ?? 9))
   - Math.min(...[...b.severities].map((s) => SEVERITY_RANK[s] ?? 9))
  || a.rule.localeCompare(b.rule));

const totalFindings = ranked.reduce((sum, entry) => sum + entry.count, 0);
const totalFiles = inputs.reduce((sum, input) => sum + input.filesScanned, 0);

// --- stdout --------------------------------------------------------------

const WIDTH = Math.max(4, ...ranked.map((entry) => entry.rule.length));
const line = (text) => console.log(text);

line('complaint frequency');
line(`  corpus: ${inputs.length} input(s), ${totalFiles} file(s) scanned, ${totalFindings} finding(s)`);
for (const input of inputs) {
  line(`    ${input.kind === 'probe' ? 'probe' : 'path'}  ${input.label} - ${input.findings} finding(s) in ${input.filesScanned} file(s)`);
}
line('');
line(`  ${'rule'.padEnd(WIDTH)}  findings  severity`);
line(`  ${'-'.repeat(WIDTH)}  --------  --------`);
for (const entry of ranked) {
  line(`  ${entry.rule.padEnd(WIDTH)}  ${String(entry.count).padStart(8)}  ${[...entry.severities].join('/')}`);
}
if (!ranked.length) line('  (no findings: every input was clean)');
line('');

// --- the doc -------------------------------------------------------------

// The emitted command is read by a human who pastes it back into a shell,
// so every argument carrying a space is double-quoted. An unquoted
// `--note path = some text` arrives at the shell split across its spaces and
// the script refuses it (exit 1: `--note needs "<path> = text" with an "=" in
// it`), which made the doc's own regeneration command unrunnable as printed.
// Double quotes are the one form both pwsh and bash agree on, and a path with
// no space stays bare so the line stays readable.
function quoteArg(arg) {
  return arg.includes(' ') ? `"${arg}"` : arg;
}

function markdownTable(rows) {
  const head = rows[0];
  const widths = head.map((_, col) => Math.max(...rows.map((row) => String(row[col]).length)));
  const rule = widths.map((w) => '-'.repeat(w)).join(' | ');
  return [
    `| ${head.join(' | ')} |`,
    `| ${rule} |`,
    ...rows.slice(1).map((row) => `| ${row.map((cell, col) => String(cell).padEnd(widths[col])).join(' | ')} |`),
  ].join('\n');
}

if (outPath) {
  const date = new Date().toISOString().slice(0, 10);
  const corpusRows = [
    ['input', 'kind', 'files scanned', 'findings', 'what it is'],
    ...inputs.map((input) => [input.label, input.kind, input.filesScanned, input.findings, input.note]),
  ];
  const rankedRows = [
    ['#', 'rule', 'findings', 'severity', 'inputs'],
    ...ranked.map((entry, index) => [index + 1, entry.rule, entry.count, [...entry.severities].join('/'), entry.inputs.size]),
  ];

  const doc = [
    '# Complaint frequency',
    '',
    `What the detector currently complains about, and how often, measured over ${inputs.length} input(s) on ${date}.`,
    'This is the ranking V3-8 and the rest of the growth queue are picked from: a rule that fires',
    'here has a number, and a rule that never fires has a zero.',
    '**A zero below means "did not fire here" - it is never a claim that the complaint is not real.**',
    '',
    '## How this was produced',
    '',
    '```',
    `node scripts/corpus.mjs ${[
      ...paths,
      ...probes.flatMap((p) => ['--probe', p]),
      ...[...notes].flatMap(([key, text]) => ['--note', `${key} = ${text}`]),
      '--out', outPath,
    ].map(quoteArg).join(' ')}`,
    '```',
    '',
    '`scripts/corpus.mjs` runs `tastecheck detect --json` over each path and folds each',
    '`--probe` capture in through the detector\'s own `--probe-file`. The detector exits 2 when it',
    'finds something; that is the data, so the script counts it as success and only fails on a real',
    'error (exit 1: unscanable target, bad probe file, unreadable files). Rerun the command above',
    'to regenerate this page.',
    '',
    '## The corpus',
    '',
    'Exactly what was measured. Each input\'s "what it is" comes from the `--note` it was given,',
    'because a path naming a directory one machine happens to hold says nothing about the web:',
    '',
    markdownTable(corpusRows),
    '',
    '## Ranked rules',
    '',
    markdownTable(rankedRows),
    '',
    `Totals: ${ranked.length} distinct rule(s), ${totalFindings} finding(s), ${totalFiles} file(s) scanned.`,
    '',
    '## What this does not measure',
    '',
    LIMITS,
    '',
  ].join('\n');

  fs.mkdirSync(path.dirname(path.resolve(REPO_ROOT, outPath)), { recursive: true });
  fs.writeFileSync(path.resolve(REPO_ROOT, outPath), doc);
  line(`written: ${outPath}`);
}
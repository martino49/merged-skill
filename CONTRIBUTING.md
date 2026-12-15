# Contributing

How to run, validate, measure and release this repository. Every command below was run on Windows (PowerShell 7, Node v26.13.1) before it was written down, and its output is recorded in the task report under `.superpowers/sdd/2026-12-14-v4-maintainer/`. Where a shell matters, both spellings are given.

## Setup

Node 18 or newer, and nothing else. The repository has zero dependencies: no `node_modules`, no install step, no build. That floor is not a green light on its own, though: `npm test` runs `node --test test/`, and Node 22.23.5 and Node 24 die on it (`Cannot find module` - they resolve the directory as an entry point). That is why the zero-dep CI job pins Node 20 (`.github/workflows/ci.yml`), and why on those two versions you run `npm run test:baseline` below instead: it names every test file, so it is version-proof. Verified on 18.20.8 / 20.20.2 / 22.24.0 / 24.24.0 / 26.13.1 - the directory form fails on 22 and 24 only.

```
node --version
npm test
```

`npm test` runs `node --test test/` with no install. It covers the fork parity against `vendor/` (read-only: the tests only ever read it), the ported and authored rules, the registry invariants, the record and the hook, the CLI contract, the installed copy's parity with `skills/tastecheck/`, and the consistency of README.md and ATTRIBUTIONS.md against the live registry. A green run ends `ℹ tests 167 / ℹ pass 167 / ℹ fail 0` — the spec reporter, Node's default (167 tests on Node 26 at the time of writing). The TAP form `# pass N / # fail 0` is not this gate's tail: it belongs to `npm run test:baseline` below, which forces `--test-reporter=tap`.

## The gates

```
npm test
npm run test:baseline
```

`npm run test:baseline` runs `node scripts/check-baseline.mjs`, which re-runs the suite through the same runner but names every test file explicitly instead of handing it a directory — the same detail that makes this gate version-proof where `npm test` is not (see Setup) — and then compares the failure set **by name** against `test/known-failures.txt`. A green run ends `1..169 / # pass 169 / # fail 0` then `baseline: 0 known failure(s), 0 new` (169 tests, since it also counts the two helper modules the directory run does not). What it proves: a new failure can never hide behind an old one (two failures pass only when they are the same two names), a pinned failure that now passes is reported as stale, and a run cut short is refused rather than read as a green prefix. Green both lines before you push.

## Browser validation

Opt-in, and never part of `npm test`. Without the environment variable the runner prints `browser validation skipped (TASTECHECK_BROWSER not set)` and exits 0:

```
node test/browser-validation.mjs
```

With the variable set it needs Playwright and a chromium who will launch; on this machine it printed `browser validation skipped (playwright not installed)`. The PowerShell spelling is `$env:TASTECHECK_BROWSER='1'; node test/browser-validation.mjs`; add `--refresh` to write the reference captures instead of comparing them.

What's measured, the four skip paths and their outputs, what a pass means (key-level agreement, never byte-identity), and the manual route for a contributor with no Playwright are written down in [skills/tastecheck/reference/browser-validation.md](skills/tastecheck/reference/browser-validation.md) - the doc that owns that contract, not repeated here.

## Measuring

The complaint-frequency corpus ranks what the detector actually fires on, over the repo's web fixtures, the vendored unslop skill source, three local projects and a captured DOM-probe run. Its own "How this was produced" block carries this command — there with its `--note` values unquoted — and the command is carried down here with every `--note` quoted, because a paste of the unquoted block splits a note on whitespace and the script exits 1 (`--note needs "<path> = text" with an "=" in it, got: test/fixtures/web`). The quoted spelling below is the one that survives a paste; rerun it to regenerate the page:

```
node scripts/corpus.mjs test/fixtures/web vendor/unslop/skills/unslop-anything C:\Users\ADMIN\Documents\campus-website C:\Users\ADMIN\Documents\POS-System C:\Users\ADMIN\Documents\blogsmith --probe test/fixtures/probe/slop-result.json --note "test/fixtures/web = the repo's own web fixtures (slop, clean, universal)" --note "vendor/unslop/skills/unslop-anything = upstream unslop's own skill source: its detector script" --note "C:\Users\ADMIN\Documents\campus-website = a real local project: a small static school site (9 source files)" --note "C:\Users\ADMIN\Documents\POS-System = a real local project: a point-of-sale app (60 source files)" --note "C:\Users\ADMIN\Documents\blogsmith = a real local project: a blog publishing pipeline (16 source files)" --note "test/fixtures/probe/slop-result.json = a committed DOM-probe capture of the slop fixture page (browser-sourced, no code scanned)" --out docs/verification/complaint-frequency.md
```

The detector's exit 2 (findings) is the data here, so the script counts it as success; only a real error (exit 1) fails the run. Swap the three local-paths for your own if you measure elsewhere.

What the zeroes mean: the page says it in its own limits - a rule that never fires in the corpus has a zero, and a rule that does not exist yet cannot fire, so a silent gap reads as a zero. Counts are findings, not files, and the corpus is those directories, not a sample of the web.

## Releasing

Dry-run first, always. The plan prints every file it would touch and writes nothing:

```
node scripts/release.mjs --help
node scripts/release.mjs --dry-run --to 3.6.0
```

Dropping `--dry-run` performs the plan: the version is rewritten in all three places the skill ships it (package.json, SKILL.md's frontmatter, the engine's PACKAGE_VERSION), the `## [Unreleased]` bullets fold into the new CHANGELOG section, and it commits and writes the annotated tag itself. Push the commit and that tag to origin afterwards. The tag is the durable copy of the fact, so a version that already resolves as a tag refuses - never reuse a released number.

## The LF guarantee

`.gitattributes` pins `* text=auto eol=lf` for every text file. A CRLF checkout is wrong here, not harmless: the fixtures are text the tests parse (the ports evidence test compares a fixture line against an expected LF line), and a Windows checkout of them once failed three CI jobs. The attribute wins whatever a machine's `core.autocrlf` says, so leave that config alone - do not "fix" a checkout into CRLF.

## Windows-first

Everything runs on Windows without POSIX tooling: git is spawned through argv arrays (`spawnSync`), never a shell string, and paths keep whatever slashes they were given with. Run the commands above from the repository root.

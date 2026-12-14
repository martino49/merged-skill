# Side-by-side: tastecheck vs the impeccable engine

Both detectors were run on identical targets on 2026-12-11, from their **installed**
locations, and every JSON below is raw, unedited command output:

- tastecheck: `node C:\Users\ADMIN\.config\opencode\skills\tastecheck\scripts\cli.js detect --json <targets>` (the installed copy)
- impeccable: `& C:\Users\ADMIN\.config\opencode\skills\impeccable\scripts\impeccable.cmd detect --json <targets>` (the local engine launcher, run through pwsh's call operator)

| File | Command | Exit | What it holds |
|---|---|---|---|
| `repo-source.tastecheck.json` | `cli.js detect skills test --json` | 2 | tastecheck on the repo's own source, default file selection |
| `repo-source.tastecheck-include-tests.json` | `cli.js detect skills test --include-tests --json` | 2 | same target, test/story files included |
| `repo-source.impeccable.json` | `impeccable.cmd detect --json skills test` | 2 | impeccable on the repo's own source |
| `slop.tastecheck.json` | `cli.js detect vendor/unslop/test/fixtures/slop --json` | 2 | tastecheck on the findings-rich fixture |
| `slop.impeccable.json` | `impeccable.cmd detect --json vendor/unslop/test/fixtures/slop` | 2 | impeccable on the same fixture |
| `clean.tastecheck.json` | `cli.js detect vendor/unslop/test/fixtures/clean --json` | 0 | tastecheck on the clean fixture |
| `clean.impeccable.json` | `impeccable.cmd detect --json vendor/unslop/test/fixtures/clean` | 0 | impeccable on the clean fixture |
| `port-fixtures.tastecheck.json` | `cli.js detect test/fixtures/web --include-tests --json` | 2 | tastecheck on the repo's own port fixtures (one slop/clean pair per ported id) |
| `port-fixtures.impeccable.json` | `impeccable.cmd detect --json test/fixtures/web` | 2 | impeccable on the same fixtures |
| `tastecheck-registry.json` | `cli.js list-rules --all --json` | 0 | the installed registry: 105 rules (45 fork + 62 ports, 2 shared ids registered once) |
| `impeccable-rule-catalog.json` | `impeccable.cmd detect --list-rules --json` | 0 | the impeccable engine's 62-rule catalog |

Everything is kept in full; the largest file is `slop.tastecheck.json` at 59,751
bytes (116 findings). Nothing was trimmed or capped.

## Target choice

The repo has no top-level `scripts/` directory: the skill's code lives under
`skills/tastecheck/scripts/`. So "the repo's own JS source" was run as one
detector invocation per tool over two path arguments, `skills` and `test`
(identical arguments for both detectors), rather than three separate runs.

## Results

Exit codes match each tool's contract (tastecheck: 0 clean / 2 findings;
impeccable: 0 no primary findings / 2 primary findings): 2, 2, 2 everywhere
except the clean fixture, where both exit 0.

**Exit codes re-probed 2026-12-14:** the impeccable launcher was run again on
all five targets in the table above, twice each. Every exit code reproduced
this record: 2 on all four findings runs, 0 on the clean fixture and 0 on the
catalog listing, with byte-identical output across the two runs — so this
record's Exit column is confirmed, not corrected. Finding counts moved on the
two repo-file targets (impeccable now reports 15 findings on the repo source
and 9 on the port fixtures, against the 7 and 5 above) because the repo's own
files have grown since 2026-12-11; the slop fixture's 5 findings, the clean
fixture's `[]` and the 62-rule catalog came back byte-identical to the JSONs
saved beside this file.

| Target | tastecheck | impeccable |
|---|---|---|
| repo source, default selection | 8 files scanned, 24 findings, 13 ids | 7 findings, 4 ids |
| repo source, `--include-tests` | 41 files, 54 findings, 29 ids | 7 findings, 4 ids |
| slop fixtures | 18 files, 116 findings, 47 ids | 5 findings, 4 ids |
| port fixtures (`test/fixtures/web`) | 21 files, 19 findings, 16 ids | 5 findings, 4 ids |
| clean fixtures | 5 files, 0 findings | 0 findings, `[]` |

### What each detector read

Tastecheck's detector skips test and story files by design, so on the repo target
it read only the 8 source files under `skills/tastecheck/scripts/` and skipped
everything under `test/`; impeccable's engine read the test files too
(`cli-contract.test.js`, `ports.test.js`, `test/fixtures/web/**`). The default-run
difference is therefore a **file-selection** difference, not a rule difference:
with `--include-tests` tastecheck reads 41 files and fires every id impeccable
fired on the same paths, at equal or higher counts. A per-file probe of the slop
fixture (impeccable run once per file, not saved) shows impeccable reads every
extension there (`tsx`, `css`, `swift`, `kt`, `dart`, `html`, `xml`, `svelte`,
`astro`, `vue`) without error; its 5 slop-fixture findings come from
`web/Landing.tsx` (2) and `web/styles.css` (3).

## Per-rule comparison on the ported ids

Counts are tastecheck / impeccable on the same target, read from the saved JSONs:

| Ported id | port fixtures | slop fixtures | repo source (`--include-tests`) |
|---|---|---|---|
| `overused-font` | 1 / 1 | 1 / 1 | 3 / 3 |
| `gradient-text` (fork-covered) | 1 / 1 | 7 / 2 | 2 / 1 |
| `ai-color-palette` | 3 / 2 | 2 / 1 | 3 / 2 |
| `side-tab` | 1 / 1 | 0 / 0 | 1 / 1 |
| `icon-tile-stack` | 1 / 0 | 0 / 0 | 1 / 0 |
| `oversized-h1` | 1 / 0 | 0 / 0 | 1 / 0 |
| `gray-on-color` | 1 / 0 | 0 / 0 | 1 / 0 |
| `all-caps-body` | 1 / 0 | 0 / 0 | 1 / 0 |
| `border-accent-on-rounded` | 1 / 0 | 0 / 0 | 1 / 0 |
| `nested-cards` (fork-covered) | 2 / 0 | 4 / 0 | 2 / 0 |

Reading of the table:

- On the repo's port fixtures — the directory purpose-built with one slop/clean
  pair per ported id — tastecheck fires **all ten** ids (the 8 implemented ports
  plus the 2 fork-covered ones), while impeccable's engine fires only 4
  (`ai-color-palette`, `gradient-text`, `overused-font`, `side-tab`). The clean
  halves of each pair produce nothing in either detector.
- On the unslop slop fixtures, both fire `overused-font`, `gradient-text` and
  `ai-color-palette` (tastecheck's `gradient-text` count is higher because the
  fork's matcher also fires on the Swift/Kotlin/Dart/Ionic files); tastecheck
  alone fires `nested-cards` there.
- Impeccable fires one id tastecheck does not implement anywhere: `bounce-easing`
  (`slop.impeccable.json`, `web/styles.css:28`, `animation: bounce`). It is one
  of the 52 ids tastecheck registers as `TODO (no matcher yet)` — see
  `tastecheck-registry.json`. This is the one breach of the superset criterion
  (see the paragraph below).
- On the repo's own source, tastecheck's 24 default-run findings land in
  `skills/tastecheck/scripts/engine/detect.js` and `rules-impeccable.mjs`: the
  detector's own rule examples trip its own matchers. That is a self-scan
  artifact, not a claim about the repo.

Superset check, per the acceptance criterion: **the superset criterion is NOT
met on the slop fixtures.** `bounce-easing` is the single counterexample:
impeccable fires it once (`slop.impeccable.json`,
`vendor/unslop/test/fixtures/slop/web/styles.css:28`, snippet `animation: bounce`,
an advisory finding in impeccable's engine), and tastecheck registers
`bounce-easing` as one of the 52 ids with no matcher (`tastecheck-registry.json`),
so it does not fire. It is an unimplemented spec rule the fork lacks;
implementing it is a later port, not a regression, and that port — not this
comparison — is the path to closing the gap on this target. The criterion does
hold on the port fixtures, on the repo source with `--include-tests`, and on the
clean fixtures (both silent there).

## What each detector sees that the other cannot

**Only tastecheck (unslop's native fork rules).** 43 of the 45 fork rules have
no rule of that id in impeccable's 62-rule catalog at all — the two the catalog
also carries are `gradient-text` and `nested-cards`, the fork-covered port ids.
The catalog-absent rules are the mobile and source-level tells: `back-gesture`,
`drawer-nav`, `safe-area-off`, `keyboard-cover`, `unvirtualized-list`,
`rtl-physical`, `icon-tile` (impeccable's nearest idea is `icon-tile-stack`, the
ported id, under a different name), `sparkle-icon`, `emoji-icon`,
`default-lucide`, `breadcrumbs-in-app`, `oops-error`, `zoom-disabled`,
`clickable-div`, `focus-removed`, `img-no-alt`, `placeholder-label`,
`vague-button`, `invented-stat`, `unverified-claim`, `welcome-back`,
`buzzword-copy`, `template-punctuation`, `accent-word` and the rest. On the slop
fixtures they account for 43 of tastecheck's 47 distinct ids: the four ids there
that impeccable's catalog also carries are `gradient-text`, `nested-cards`,
`ai-color-palette` and `overused-font` (the last two are ported ids with their
own matchers, so they have genuine counterparts; the first, third and fourth
fired in both detectors on that target and `nested-cards` fired only in
tastecheck).

**Only impeccable.** 52 of its 62 ids are rules tastecheck registers without a
matcher (browser-dependent ones such as `bounce-easing`,
`blinking-cursor`, `marquee`, `radial-halo`, `codex-grid-background`,
`organic-clip-path`, `repeating-stripes-gradient`, `radial-spotlight-glow`,
`dark-glow`, `cream-palette`, plus rendered-layout checks like `text-occlusion`,
`first-viewport-column-overflow`, `line-length`, `cramped-padding`, and copy
checks such as `em-dash-overuse`, `marketing-buzzword`, `aphoristic-cadence`,
`theater-slop-phrase`). For the ten ids tastecheck does implement, its counts
were equal to or higher than impeccable's on every target where both detectors
read the same files. Its URL and `--cdp` modes render a real page; tastecheck has
no browser mode.

## Limits of this comparison

- Both detectors read code. Neither renders a page, so nothing here says
  anything about layout, contrast as computed, occlusion, animation or
  interaction at a real viewport.
- The two tools select different files by default (tastecheck skips test/story
  files; impeccable does not), so a naive count comparison on one directory
  compares different file sets. The `--include-tests` run and the
  `test/fixtures/web` run fix that.
- The matchers are independent implementations of overlapping ideas. A pair of
  counts (for example `gradient-text` 7 vs 2) shows matcher breadth on these
  fixtures, not rule severity or accuracy; every hit in both outputs is evidence
  to verify in context, not a finding.
- The impeccable engine's rule catalog was pulled with `--list-rules --json`
  (`impeccable-rule-catalog.json`, 62 rules); tastecheck's registry with
  `list-rules --all --json` (`tastecheck-registry.json`, 105 entries). Both are
  saved here so the per-id claims above can be re-checked without re-running
  anything.
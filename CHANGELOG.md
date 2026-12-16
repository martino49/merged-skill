# Changelog

All notable changes to tastecheck are recorded here, newest first, following
Keep a Changelog and semantic versioning. Release entries are written by
`node scripts/release.mjs`, which prepends a `## [<version>] - <date>` section
directly above the heading below.

## [4.0.0] - 2026-12-16

- the rendered page is a first-class input, with a release path, CI, and 109 evidence-ranked rules
- Ports complete - the v2 port batches (v2-3 through v2-13) implemented every scheduled rule: the live registry reads 109 implemented, 109 documented, 0 TODO stubs left (the v2-13 plan text's premature 63 corrected to the real counts in v2-14-fix), and the four rules this repository authored from the vendored upstream documentation - `hover-reveal`, `unnamed-control`, `kit-default-token` and `error-code-in-copy` - registered alongside them.
- Probe pipeline - the DOM probe ported into the engine byte-for-byte (v2-8), with a zero-dep test shim and captured fixtures so rendered-rule findings replay without a browser, a CLI surface and protocol for probe findings (v2-9), suppression and native-kind refusal (v2-10), and the browser-dependent rules driven by probe data in three batches of six (v2-11 to v2-13).
- Superset evidence closed - the side-by-side re-run of both detectors over the same targets shows tastecheck a superset of the impeccable engine on every shared file set (v2-14), the v1 `bounce-easing` breach closed, and the skill install kept in parity (v2-15).
- Baseline gate - the known test failures are pinned by name in `test/known-failures.txt` and `scripts/check-baseline.mjs` compares the suite's failures against that set by name, so a new failure can never hide behind an old one (v3-1); CI runs the suite with no install, pins the gate and smokes SARIF (v3-2).
- Browser-validation harness - an opt-in shim-vs-browser validator that skips cleanly when no browser binary is installed (v3-4), with the contract written down in `reference/browser-validation.md` and every skip path the runner can take named there (v3-5).
- Release script - `scripts/release.mjs` is dry-run first, refuses to double-tag, refuses two version sources in any order and writes the changelog section (v3-6, v3-6b).
- Complaint-frequency corpus - the detector's findings measured across the repo's port fixtures, the vendored unslop skill source, three local projects and a captured DOM-probe run, and written down, so the next rules are picked by evidence rather than by taste (`docs/verification/complaint-frequency.md`, v3-7).
- Four authored rules - `hover-reveal`, `unnamed-control`, `kit-default-token` and `error-code-in-copy`, mined from the upstream documentation's own tells and each fired on a fixture pair; the registry now reads 109 rules, 109 implemented, 0 TODO stubs (v3-8).
- Browser-validation captures - the two reference captures a real chromium produces at 1280x800, taken once with playwright 1.65.1 / chromium-1255 and committed, so the opt-in validator compares every run against them instead of skipping for want of a reference; the CI workflow's browser-validation job installs that same pair and keeps them honest on every push (v4-8).
- The ranking's missing input - TaskFlow-OS (600 source files, web Vite/React + Capacitor Android, carrying its own tastecheck context waiving icon-tile, glow-shadow and slop-gradient) joined the complaint-frequency corpus it had been measured without, that corpus's regeneration command is now emitted with every space-carrying argument double-quoted so the doc's own block survives a paste in either shell, and its zeroes still mean "did not fire here" rather than "not a real complaint" (v4-9, v4-9b).
- Two tolerated false-positive directions carved out - `unnamed-control` stays quiet on a control whose children are all component references (its label rides in a component subtree this file never shows), and `error-code-in-copy` on a code-shaped run whose nearest text ancestor is a `pre` or `code` block; each carve-out ships a fixture pair whose slop half is still charged, and `reference/limits.md` names the shape each one reads (v4-10).
- Doc and message polish, no behavior change - the `cramped-padding` message names the overflow case beside the crowded one, `reference/limits.md` records that `body-text-viewport-edge` charges any overflow offender reaching the viewport edge once per page and that `text-overflow` reports `clipped` first, the template-tag list gains `{% ... %}`, the three install-parity claims are softened to what the guard actually checks (text once line endings are normalized), CONTRIBUTING stops duplicating the corpus command, the changelog folds the v4-9 and v4-10 notes in, and the authored rules' evidence ranks are read from the committed ranking instead of pinned (v4-11).

## [Unreleased]


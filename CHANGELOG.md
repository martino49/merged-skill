# Changelog

All notable changes to tastecheck are recorded here, newest first, following
Keep a Changelog and semantic versioning. Release entries are written by
`node scripts/release.mjs`, which prepends a `## [<version>] - <date>` section
directly above the heading below.

## [Unreleased]

- Ports complete - the v2 port batches (v2-3 through v2-13) implemented every scheduled rule: the live registry reads 109 implemented, 109 documented, 0 TODO stubs left (the v2-13 plan text's premature 63 corrected to the real counts in v2-14-fix), and the four rules this repository authored from the vendored upstream documentation - `hover-reveal`, `unnamed-control`, `kit-default-token` and `error-code-in-copy` - registered alongside them.
- Probe pipeline - the DOM probe ported into the engine byte-for-byte (v2-8), with a zero-dep test shim and captured fixtures so rendered-rule findings replay without a browser, a CLI surface and protocol for probe findings (v2-9), suppression and native-kind refusal (v2-10), and the browser-dependent rules driven by probe data in three batches of six (v2-11 to v2-13).
- Superset evidence closed - the side-by-side re-run of both detectors over the same targets shows tastecheck a superset of the impeccable engine on every shared file set (v2-14), the v1 `bounce-easing` breach closed, and the skill install kept in parity (v2-15).
- Baseline gate - the known test failures are pinned by name in `test/known-failures.txt` and `scripts/check-baseline.mjs` compares the suite's failures against that set by name, so a new failure can never hide behind an old one (v3-1); CI runs the suite with no install, pins the gate and smokes SARIF (v3-2).
- Browser-validation harness - an opt-in shim-vs-browser validator that skips cleanly when no browser binary is installed (v3-4), with the contract written down in `reference/browser-validation.md` and every skip path the runner can take named there (v3-5).
- Release script - `scripts/release.mjs` is dry-run first, refuses to double-tag, refuses two version sources in any order and writes the changelog section (v3-6, v3-6b).
- Complaint-frequency corpus - the detector's findings measured across the repo's port fixtures, the vendored unslop skill source, three local projects and a captured DOM-probe run, and written down, so the next rules are picked by evidence rather than by taste (`docs/verification/complaint-frequency.md`, v3-7).
- Four authored rules - `hover-reveal`, `unnamed-control`, `kit-default-token` and `error-code-in-copy`, mined from the upstream documentation's own tells and each fired on a fixture pair; the registry now reads 109 rules, 109 implemented, 0 TODO stubs (v3-8).
- Browser-validation captures - the two reference captures a real chromium produces at 1280x800, taken once with playwright 1.65.1 / chromium-1255 and committed, so the opt-in validator compares every run against them instead of skipping for want of a reference; the CI workflow's browser-validation job installs that same pair and keeps them honest on every push (v4-8).
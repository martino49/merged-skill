# Changelog

All notable changes to tastecheck are recorded here, newest first, following
Keep a Changelog and semantic versioning. Release entries are written by
`node scripts/release.mjs`, which prepends a `## [<version>] - <date>` section
directly above the heading below.

## [Unreleased]

- Ports complete - the v2 port batches (v2-3 through v2-13) implemented every scheduled rule: the live registry reads 105 implemented, 105 documented, 0 TODO stubs left (the v2-13 plan text's premature 63 corrected to the real counts in v2-14-fix).
- Probe pipeline - the DOM probe ported into the engine byte-for-byte (v2-8), with a zero-dep test shim and captured fixtures so rendered-rule findings replay without a browser, a CLI surface and protocol for probe findings (v2-9), suppression and native-kind refusal (v2-10), and the browser-dependent rules driven by probe data in three batches of six (v2-11 to v2-13).
- Superset evidence closed - the side-by-side re-run of both detectors over the same targets shows tastecheck a superset of the impeccable engine on every shared file set (v2-14), the v1 `bounce-easing` breach closed, and the skill install kept in parity (v2-15).
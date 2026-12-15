# Attributions

tastecheck merges two upstream skills into one voice. This file names both, records what each contributed, carries the notice obligations their licenses place on this repository, and keeps the checklist for the day one of them drifts.

This file also ships inside the skill folder as `skills/tastecheck/ATTRIBUTIONS.md`, with `LICENSE` beside it, so a copy taken with the skill carries the attribution the licenses require; that copy is a byte-for-byte copy of this one. The `vendor/`, `licenses/`, `test/` and `docs/` paths named below are paths in the tastecheck repository, not in an installed copy, which carries `LICENSE` and this file: the unslop-anything MIT notice travels in `LICENSE`.

## unslop-anything (MIT)

- Upstream: <https://github.com/erkamyaman/unslop-anything>, by Erkam Yaman.
- License: MIT. The full license text, copied verbatim from the vendored upstream, is in [licenses/unslop-anything-MIT.txt](licenses/unslop-anything-MIT.txt); the vendored original is `vendor/unslop/LICENSE`.
- Copyright notice carried forward: Copyright (c) 2026 Erkam Yaman (https://github.com/erkamyaman).
- What it contributed:
  - The detector engine this skill forks: the scanner, the rule registry's 45 forked rules and their matchers, the project-kind inference and platform gate, the ignore-directive machinery, and the exit-code contract.
  - The reference documentation mined for two of the four rules this repository authored in Task V3-8: `vendor/unslop/skills/unslop-anything/reference/web.md` (the kit's default `text-muted-foreground` role) and `tells.md` (the hover-dependent control, whose only id is platform-gated to native). These are authored rules, not forks of unslop's detector, and each carries the file, line and quote it was mined from.
  - The treatment ordering and the fix-cost ladder (delete, platform element, existing token, corrected value, new token last).
  - The four style presets: `material-you`, `ios-native`, `monochrome`, `editorial`.
  - The visit record (`.tastecheck/wiring.json`, written by the `record` command) and the edit hook.
  - The scored report's /24 axis, the workflow's twelve steps and the `treat`/`critique` verb split the merged skill kept.
- Where it lives in this repository: `vendor/unslop/` (a pinned read-only copy), forked into `skills/tastecheck/scripts/engine/` with rename-only changes (the state directory `.tastecheck/` stands where upstream's `.unslop-anything/` did).

## impeccable (Apache 2.0)

- Upstream: <https://github.com/pbakaus/impeccable>, by Paul Bakaus.
- License: Apache License 2.0 (<https://www.apache.org/licenses/LICENSE-2.0>). The vendored copy under `vendor/impeccable-skill/` carries no license file of its own, so no license text is reproduced here for it: the Apache 2.0 terms apply to the impeccable portion, and the canonical text is at the link above. Nothing has been invented in its place.
- What it contributed:
  - The command vocabulary and the command structure the merged skill's `SKILL.md` keeps (critique, audit, treat, style, chart; follow-up comes from upstream's own verb list).
  - The critique rubric and the P0-P3 priority ordering.
  - The audit's technical dimensions (accessibility, native fit, performance leads, truthfulness, implementation integrity).
  - The context model: the standing project context file with its brand waivers (`.tastecheck/context.md`, ported from impeccable's `init` context).
  - Its 62-rule spec, saved as `vendor/impeccable-rules.txt` from the installed engine's `--list-rules` output: all 60 spec ids the fork does not already implement are implemented in place in the merged registry, the 2 ids the fork already implements (`gradient-text`, `nested-cards`) are recorded as covered by the fork, and no spec id is left as a registered TODO stub. The last code-level rules (the four `design-system-*` token checks, which read a project's `.tastecheck/design.md`) were ported in Task V2-7, and eighteen browser-dependent rules gained matchers across Tasks V2-11, V2-12 and V2-13 (`broken-image`, `content-hidden-at-rest`, `text-occlusion`, `low-contrast`, `tiny-text`, `undersized-ui-text`, `script-error`, `cramped-padding`, `body-text-viewport-edge`, `tight-leading`, `justified-text`, `text-overflow`, `line-length`, `straggler`, `unbalanced-heading`, `heading-rhythm`, `edge-flush-cards`, `first-viewport-column-overflow`), all reading probe data from `--probe-file`.
  - Its reference documentation, mined for the four rules this repository authored in Task V3-8: `vendor/impeccable-skill/reference/adapt.md` (hover-dependent functionality) and `critique-rubric.md` (an unnamed control, an error code in user-facing copy). These are authored rules, not ports: they are not in the 62-rule spec, and each carries the file, line and quote it was mined from.
- Where it lives in this repository: `vendor/impeccable-skill/` and `vendor/impeccable-rules.txt` (pinned read-only copies), ported into `skills/tastecheck/scripts/engine/rules-impeccable.mjs`.
- The merged registry in total: 109 rules - 45 forked from unslop-anything, 60 ports of impeccable's spec ids and 4 authored from the upstream documentation. Every one of them is implemented; there are no registered TODO stubs.

## The router note

The opencode router (`AGENT.md`) used to route UI-slop work to `impeccable`. It now routes that row to `tastecheck`, and its catalog keeps `impeccable` installed but unrouted:

> `impeccable` remains installed for reference but is no longer the routed skill - the UI-slop row points at `tastecheck` instead.

Full removal of the installed `impeccable` folder is the user's call; nothing in this repository depends on it either way (the vendored copy under `vendor/` is the reference this skill was built against).

## License of this merged skill

This repository is licensed under the Apache License 2.0 - see [LICENSE](LICENSE). The merged skill is a derivative of both upstreams, so two obligations travel with it: the Apache 2.0 basis stated in `LICENSE`, and the MIT notice of the unslop-anything portion, reproduced in [licenses/unslop-anything-MIT.txt](licenses/unslop-anything-MIT.txt) and named in the sections above. Anyone redistributing a copy keeps `LICENSE`, this file and the license file together.

## Upgrade checklist (when an upstream drifts)

1. Refresh the pinned copy: replace `vendor/unslop/` (or `vendor/impeccable-skill/` and `vendor/impeccable-rules.txt`) with the new upstream version, and record the version in this file.
2. Re-run the fork parity suite: `node --test test/`. `test/fork.test.js` compares the forked engine with the vendored one on the fixtures; a drift shows up there, not in a review.
3. Re-check the port counts against the spec: `test/impeccable-coverage.test.js` parses `vendor/impeccable-rules.txt` independently, so a changed spec fails there by name. Update the README's counts only after the registry itself changed - `test/docs-consistency.test.js` fails if they diverge.
4. Re-verify against the installed skill copy after any change under `skills/tastecheck/`: the installed copy at `~/.config/opencode/skills/tastecheck/` is what an agent actually runs, and `test/install-parity.test.js` fails when the installed tree and the repository tree differ in one file name, or in text once line endings are normalized - a file whose bytes differ while both sides carry the same endings fails there, and one that differs only in CRLF against LF passes, because a document is its text and not its newline style (it skips only on a machine where the skill is not installed).
5. Re-save the side-by-side evidence in `docs/verification/` when the rule set changes materially, so the comparison stays re-checkable without re-running anything.
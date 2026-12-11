# tastecheck v2 Implementation Plan: full port + rendered-page detection

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

I'm using the writing-plans skill to create this implementation plan.

**Goal:** v2 makes tastecheck complete: all 34 remaining code-level spec rules ported (52 TODO → 0 code-level), closing the superset gap vs impeccable, plus a portable rendered-page capability — the vendored DOM probe turned into a tastecheck command and the 18 browser-dependent spec rules implemented against it.

**Architecture:**
- Porting continues the v1 pattern: hand-maintained matchers in `scripts/engine/rules-impeccable.mjs`, value-ranked batches, one fixture pair per rule, native-silence proven. The registry stays the single source of truth; unimplemented stubs stay registered and honest.
- Rendered-page detection follows unslop's `vendor/unslop/skills/unslop-anything/scripts/dom-probe.js`: a self-contained function that runs INSIDE a page (`window.unslopProbe(options)`, or `module.exports` with a DOM global), reads the page, changes nothing, and returns one JSON result. v2 ports it, adds a CLI surface (`tastecheck probe` prints the injectable snippet; `detect --probe-file result.json` folds probe results into the normal finding/waiver/exit/SARIF machinery), and implements the 18 browser rules against probe data. No Chrome driving, no network, zero deps: the probe runs wherever the agent already has a browser (agent browser tools, DevTools console, or a manual paste), and tests use a hand-written zero-dep DOM shim.

**Tech Stack:** Node >= 18, `node:test`, zero runtime dependencies (DOM shim lives in `test/` only).

**Spec:** `C:\Users\ADMIN\merged-skill\docs\superpowers\plans\2026-12-10-one-skill.md` (v1 plan — its Global Constraints, Review Focus, and port conventions carry over verbatim).

## Global Constraints (inherited from v1, all still binding)

- Node >= 18; **zero runtime dependencies**.
- Exit codes: `0` clean, `1` unscanable/bad input (including refused waivers), `2` findings (incl. stale waivers under `--report-unused-ignores`).
- Every finding cites `file:line`; probe-sourced findings cite the probe root/viewport and are marked browser-sourced; anything unverifiable is reported as *not verified*, never as a defect.
- Apache-2.0 base + MIT contributions preserved; ATTRIBUTIONS.md names both upstreams.
- Install target: `~/.config/opencode/skills/tastecheck/` — repo and install stay byte-identical at the end of every phase that touches `skills/`.
- The detector/code-scanner makes no network or subprocess calls. The probe makes none either (it runs in the user's page).
- Engine matchers frozen unless a task explicitly ports a rule; parity (vendored vs fork on the 45 fork-original ids) stays green all the way through.

## Review Focus

1. **A ported rule that never fires or always fires** — each port has one slop fixture (fires) + one clean fixture (silent) + silence on all native fixtures.
2. **Probe findings bypassing the normal machinery** — probe results must pass the same waiver/ignore/exit/SARIF gates as code findings (no second suppression path).
3. **Probe data hallucinated in tests** — probe fixtures must be real probe output (from the shim or a captured run), never hand-typed to satisfy a matcher.
4. **Counts/doc drift** — README/limits claim "52 TODO" while the registry moves; the docs-consistency test pins counts live and must be extended to pin the code-level/browser split.
5. **Browser rules applied to native apps** — the probe is web-only by construction; the CLI must refuse to apply probe findings to a native-kind project with a clear error (or ignore them by kind).

## Task List

### Phase 0: Setup

### Task V2-1: Attribution in the installed copy. Copy `LICENSE` and `ATTRIBUTIONS.md` into `skills/tastecheck/` in-repo (repo stays the source of truth), sync the install, and add the install-parity check (repo `skills/tastecheck/` vs `~/.config/opencode/skills/tastecheck/`, hash-compare) as a repo test so a stale install can never ship silently again. AC: hashes identical; the test fails when a file is added to one side only... hmm — parity test needs a stable file list: assert the installed set equals the repo set exactly (add/remove on either side fails).
### Task V2-2: Codify the rule inventory. Add to test/docs-consistency.test.js (or a new test/inventory.test.js) a pinned classification of every unimplemented stub: code-level (34) vs browser-dependent (18, ids listed). AC: registry unimplemented == 52 == 34+18; the browser id list is exactly the 18 named ids; the test prints the split.

**Checkpoint: Setup** — inventory pinned, install parity guarded.

### Phase 1: Port the 34 code-level rules

Value-ranked order: first pass takes the rules the v1 evidence proves we lack (impeccable fires them, we don't — `bounce-easing` is the known one and closes the superset gap), then the rest by complaint-frequency from the upstream study; the final ranking is decided at batch-start from live evidence and documented in the task report.

### Task V2-3: Porting batch 1 (6 rules, incl. `bounce-easing`). Files: matchers in `rules-impeccable.mjs`, fixture pairs in `test/fixtures/web/slop|clean/`, coverage expectations. AC: unimplemented 52 -> 46; every batch rule has slop-fires/clean-silent/native-silent evidence; superset gap on the slop fixtures for `bounce-easing` now CLOSED (re-run the evidence targets and record it).
### Task V2-4: Porting batch 2 (8 rules). AC: unimplemented 46 -> 38; same per-rule evidence.
### Task V2-5: Porting batch 3 (8 rules). AC: unimplemented 38 -> 30.
### Task V2-6: Porting batch 4 (8 rules). AC: unimplemented 30 -> 22.
### Task V2-7: Porting batch 5 (4 rules) + code-level complete. AC: unimplemented 22 -> 18, and all 18 remaining are exactly the browser-dependent set (the inventory test proves it); README/docs counts updated (105 rules, 57 implemented, 18 TODO).

**Checkpoint: Ports** — 0 code-level TODO; evidence summary re-run shows the superset holding on every target where both detectors read the same files.

### Phase 2: The rendered-page probe

### Task V2-8: Port the probe. Port `vendor/unslop/skills/unslop-anything/scripts/dom-probe.js` to `skills/tastecheck/scripts/engine/probe.js` (the same two-mode shape: browser-injected `window.tastecheckProbe(options)` + `module.exports` for a DOM global), plus a **throwaway zero-dep DOM shim in `test/`** implementing only what the probe uses (getComputedStyle/getBoundingClientRect/querySelectorAll/textContent/attributes). AC: the shim runs the probe on a fixture DOM (a small HTML-ish structure built in JS, no jsdom); test fixtures are real probe output captured through the shim; the probe provably changes nothing (a second run returns identical JSON; document the read-only property).
### Task V2-9: CLI surface + protocol. `tastecheck probe` prints the injectable snippet + usage (which viewport, which root, dark-mode second run, vocab option); `tastecheck detect --probe-file <result.json>` merges probe findings; `skills/tastecheck/reference/rendered.md` documents the protocol (4 widths + dark + 200% zoom, one JSON per run, "a hit is a lead — confirm on screen"). AC: exit codes follow the same contract (probe-only findings -> 2); a probe file that isn't probe output -> exit 1 naming the problem; probe findings are marked browser-sourced in --json and SARIF.
### Task V2-10: Probe findings through the normal machinery. Waivers/ignores/config/exit/SARIF apply to probe findings exactly as to code findings (no bypass); a native-kind project using `--probe-file` gets a clear refusal (Review Focus #5). AC: the same suppression test pattern as T8 of v1, but with a probe finding; end-to-end CLI tests for exit 0/2 with a probe file + a waiver.

**Checkpoint: Probe** — the rendered page is now a first-class input with the same guarantees as code.

### Phase 3: The 18 browser-dependent rules

### Task V2-11: Browser rules batch A (6). Implement matchers over probe data for the first 6 of the 18 (value-ranked from the v1 evidence: start with the a11y-critical ones — low-contrast, tiny-text, undersized-ui-text, text-occlusion, content-hidden-at-rest, broken-image). AC: each fires on a probe fixture and stays silent on the clean probe fixture; browser-sourced marking; unimplemented 18 -> 12.
### Task V2-12: Browser rules batch B (6). AC: unimplemented 12 -> 6.
### Task V2-13: Browser rules batch C (6) + zero TODO. AC: unimplemented 6 -> 0; the registry now has 0 TODO; README/limits updated (105 rules, 63 implemented, 0 TODO) and limits.md's "gap" section becomes the protocol section.

**Checkpoint: Rendered rules** — 0 TODO overall; the probe + 18 rules are the rendered-page answer.

### Phase 4: Evidence, docs, sync

### Task V2-14: Evidence v2. Re-run both detectors on the same targets as v1; write `docs/verification/v2-summary.md` stating the superset outcome honestly per target (expect: holds everywhere now, including `bounce-easing`; if any id still differs, name it — do not soften). AC: the summary's numbers recomputed from the saved JSONs by the test or by the report's own recompute step.
### Task V2-15: Install sync + final gate. Full re-sync of the installed copy, hash-parity test green, `npm test` green, and the final message's numbers (105/63/0, test count) match live output.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Probe fidelity (one root, one viewport per run) | Medium | Protocol is explicit: one JSON per (width, dark, zoom) run; "a hit is a lead — confirm on screen"; unattended sweep documented |
| DOM shim drifts from real browsers | Medium | Shim is test-only and minimal; any shim/browser divergence surfaces as a fixture mismatch, not a false rule |
| Port fidelity again (descriptions, not matchers) | Medium | Same discipline as v1: value-ranked, per-rule evidence, no claiming unimplemented as done |
| No browser available in a session | Low | The code path (103 rules) works browserless; probe is opt-in and says so |
| Batch porting weakens per-rule evidence | High | Each batch task's AC demands per-rule slop/clean/native evidence; the existing per-rule fixture pattern is the template |

## Open Questions

- **Do you want the browser batch (Phase 2-3) at all in v2, or should v2 stop at the 34 code-level ports and full parity?** Both are planned; Phases are independently shippable (a checkpoint exists after Phase 1).
- **Value-ranking of the 34:** proposed order starts with the evidence gaps (`bounce-easing`) then complaint-frequency, then the rest. Alternative: alphabetical/spec order (worse: no evidence-first priority). Confirm the default.
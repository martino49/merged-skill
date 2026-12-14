# V4: Maintainer Surface Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Repo convention: one brief + report per task under `.superpowers/sdd/2026-12-14-v4-maintainer/`, one commit per task, a task-scoped review.

**Goal:** A new maintainer can run, validate, measure, and release this repo entirely from its own docs — and the CI carries no deprecation warnings and no false claims.

**Architecture:** One CONTRIBUTING/README maintainer section naming every gate and script with its exact command (no prose that can drift — commands are copy-pasteable); CI hygiene (quoted `on:`, action versions off the deprecated Node 20 runtime); and the install-parity test made CRLF-tolerant so its header's claim is true rather than aspirational.

**Tech Stack:** Node >= 18, GitHub Actions, `node --test`. Zero runtime dependencies.

**Spec:** Follows the gap audit of 2026-12-14 (items 12, 13, 14).

## Global Constraints

- Zero runtime dependencies; the zero-dep property (`npm test` with no node_modules) must survive every change here.
- No vendor/ changes. Doc commands must be verified by running them before they are written down.
- CI changes are validated by a pushed run, not by reading.

## Review Focus

1. A documented command that doesn't work (typo, wrong flag, wrong cwd) — every line of the maintainer doc is run before commit and its output recorded.
2. The action-version upgrade changes job behavior (new default shells, node resolution) — the pushed run must stay 8/8 green, not just parse.
3. The install-parity CRLF tolerance must not weaken the guarantee it exists to prove: repo-vs-installed equality of normalized text, with raw-byte equality still asserted when both sides agree on line endings.
4. `on:` quoting must not break trigger matching (a push after merge proves it).

---

### Task V4-5: The maintainer surface is written down

**Files:**
- Create: `CONTRIBUTING.md`
- Modify: `README.md` (a short "Maintaining" section pointing at it)

- [ ] **Step 1: Enumerate every gate by running it**

Run and record the exact command + expected output of: `npm test`; `node scripts/check-baseline.mjs`; `node test/browser-validation.mjs` (skip contract); `TASTECHECK_BROWSER=1 node test/browser-validation.mjs --refresh` (what it needs); the corpus regeneration command from `docs/verification/complaint-frequency.md`'s own "How this was produced" block; `node scripts/release.mjs --dry-run --to <next>`.

- [ ] **Step 2: Write CONTRIBUTING.md**

Sections: setup (Node >= 18, zero deps, `npm test` runs with no install); the gates (what each proves); browser validation (opt-in, skip contract, manual route — one paragraph pointing at `reference/browser-validation.md` rather than duplicating it); measuring (corpus command, what its zeroes mean); releasing (dry-run first, tag + push); the LF guarantee (`.gitattributes`, why CRLF checkouts are wrong); Windows-first note. Keep it under ~120 lines; every command copy-pasteable.

- [ ] **Step 3: README pointer + verify docs consistency**

Add a "Maintaining" section to README.md linking CONTRIBUTING.md. Run `npm test` (docs-consistency covers README references).

- [ ] **Step 4: Commit** `v4-5: every gate and maintainer command written down, each run before it was named`.

---

### Task V4-6: CI hygiene — quoted `on:`, actions off the deprecated runtime

**Files:**
- Modify: `.github/workflows/ci.yml`

- [ ] **Step 1: Quote the trigger + upgrade actions**

`on:` → `"on":` (YAML 1.1 tools parse the bare key as boolean). `actions/checkout@v4` → `@v5`, `actions/setup-node@v4` → `@v5` (both currently forced onto a deprecated Node 20 runtime — the green run's annotations say so).

- [ ] **Step 2: Verify locally**

Re-read the workflow for the structural zero-dep property (no install/cache), the node-version: 20 pin in zero-dep, and the matrix [18, 20, 22]. `npm test` unchanged locally.

- [ ] **Step 3: Push and confirm the run**

Push; `gh run list` until the run finishes. Expected: 8/8 green AND the Node-20 deprecation annotations gone. A red job or a surviving annotation means iterate.

- [ ] **Step 4: Commit** `v4-6: the workflow's trigger quoted, and its actions off the deprecated node runtime`.

---

### Task V4-7: The parity claim is true on a CRLF checkout

**Files:**
- Modify: `test/install-parity.test.js`

- [ ] **Step 1: Red the claim**

In a CRLF clone (local clone + `core.autocrlf true` + `reset --hard`), the parity test fails against the LF installed copy — the exact failure the V3-9 diagnosis saw. Record it. (On CI it skips, which is why this survived.)

- [ ] **Step 2: Make the comparison line-ending-tolerant**

Compare normalized text (CRLF/CR → LF) for the equality claim, and keep a strict byte-equality assertion for the case where both sides already agree on endings (so a genuine content drift still fails loudly on bytes). Keep the skip-when-no-installed-copy behavior unchanged.

- [ ] **Step 3: Verify three ways**

LF tree: green, unchanged. CRLF clone: green. CRLF clone with a deliberately corrupted installed-copy file (byte-level, not just line endings): fails naming the file. Restore.

- [ ] **Step 4: Commit** `v4-7: install parity compares normalized text, so its no-line-ending claim is true, and a real byte drift still fails`.

**Acceptance criteria:** a fresh clone's docs name every gate by a run command; CI green with zero deprecation annotations; parity tolerant of endings and strict on content.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Action v5 changes job semantics (shell defaults, node setup) | Medium | The pushed run is the acceptance — 8/8 green, no surviving annotations |
| Normalized comparison hides a real drift | Medium | A corrupted-copy negative proof is a required step; byte equality still asserted when endings agree |
| Maintainer doc drifts from the scripts next month | Low | Commands were run before being written; the doc points at source-owned docs (browser-validation.md) instead of duplicating |

## Open Questions

- None for this plan; the npm-publish question belongs to the v4-ship plan's open questions.
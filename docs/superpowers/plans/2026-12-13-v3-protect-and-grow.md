# V3: Protect and Grow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Repo convention (from V2): one brief + one report per task under `.superpowers/sdd/2026-12-13-v3-protect-and-grow/`, one commit per task, a task-scoped review before the next task starts.

**Goal:** Put CI, an opt-in browser-validation harness, and a release path around the finished v2 skill, pay off the two known-failing tests, then grow the rule set from measured evidence.

**Architecture:** Three independent safety nets around the zero-dep CLI: (1) a baseline script that pins known test failures by name so new failures can never slip in; (2) a GitHub Actions matrix that runs the suite with **no `npm install`**, proving the zero-dependency claim on every push; (3) a Playwright-based shim-vs-real-browser validator that skips cleanly when Playwright is absent and compares *key-level agreement* against committed reference captures. Release is one idempotent script. Growth is gated on a measured complaint-frequency corpus, keeping V2's per-rule evidence discipline.

**Tech Stack:** Node >= 18, `node --test` (existing), GitHub Actions, Playwright (dev-only, opt-in, never a test-suite dependency). Zero runtime dependencies — unchanged.

**Spec:** No separate spec; this plan closes out the risks and open questions of `docs/superpowers/plans/2026-12-10-v2-complete-the-skill.md` ("Probe fidelity", "DOM shim drifts", "No browser available in a session").

## Global Constraints

- Zero runtime dependencies: `package.json` stays dependency-free and `npm test` must pass with **no `node_modules` present**.
- Node >= 18, Windows-first; CI matrix covers ubuntu + windows.
- Browser validation is opt-in: missing Playwright (or unset env) prints a skip message and exits **0** — never a failure. Same silence discipline as the probe's missing-`design.md` path.
- No changes to `vendor/`; any registry-count change must keep `docs-consistency.test.js` green.
- V2's per-rule evidence discipline carries forward: a new rule ships with slop-fires / clean-silent evidence.

## Review Focus

1. `npm test` with no `npm install` at all (zero-dep regression) — pinned by V3-2 Step 2: a CI job that checks out and immediately runs the suite, with no install step anywhere in the workflow.
2. Playwright missing in a contributor's environment — pinned by V3-4 Step 4: running with Playwright absent and env unset exits 0 with a named skip message.
3. New test failures slipping in under the baseline — pinned by V3-1 Step 5: the baseline script fails on *both* directions (new failure, and a known failure silently gone-fixed), not just new ones.
4. Windows path handling in scripts and workflow — pinned by V3-2 Step 3: `windows-latest` runs the same gates as ubuntu.
5. Release script run twice / tag already exists — pinned by V3-6 Step 5: second run refuses, naming the existing tag, changing nothing.

---

### Phase 1: Protect

### Task V3-1: Pin the test baseline by name

**Files:**
- Create: `test/known-failures.txt`
- Create: `scripts/check-baseline.mjs`
- Modify: `package.json` (add `"test:baseline": "node scripts/check-baseline.mjs"` — no dependencies)

**Interfaces:**
- Produces: `scripts/check-baseline.mjs` exits 0 iff the set of failing test names equals `test/known-failures.txt` exactly; exits 1 with a named diff otherwise. Later tasks and CI consume this as the test gate.

- [ ] **Step 1: Capture the current failures**

Run: `npm test 2>&1 | Select-String "not ok|✖"` (or `node --test --test-reporter=tap test/` and parse `not ok` lines)
Expected: exactly the two pre-existing `context.test.js` failures named (waiver-reason cases around line 364).

- [ ] **Step 2: Write `test/known-failures.txt`**

One full failing test name per line, under a comment header explaining why it is pinned and that the file must be emptied when they are fixed. Do not pin by count — pin by name.

- [ ] **Step 3: Write `scripts/check-baseline.mjs`**

Spawns `node --test --test-reporter=tap test/`, parses failing test names from `not ok` lines, and compares the sets:
- equal → print `baseline: N known failure(s), 0 new` and exit 0
- a known failure now passes → print `known failure fixed — remove <name> from known-failures.txt` and exit 1
- an unknown failure appears → print each new name and exit 1

- [ ] **Step 4: Verify happy path**

Run: `node scripts/check-baseline.mjs`
Expected: exit 0, `baseline: 2 known failure(s), 0 new`

- [ ] **Step 5: Verify the false-green case is caught**

Temporarily append any bogus line to `test/known-failures.txt`, run `node scripts/check-baseline.mjs`, expect exit 1 naming the mismatch; then revert the file and re-run to confirm exit 0. (Proves both comparison directions.)

- [ ] **Step 6: Commit**

```
git add test/known-failures.txt scripts/check-baseline.mjs package.json
git commit -m "v3-1: the known test failures pinned by name, and a baseline gate that fails on anything new"
```

**Checkpoint: Protect-baseline** — `node scripts/check-baseline.mjs` exits 0; `npm test` count unchanged (143 pass / 2 fail).

---

### Task V3-2: CI workflow (test + baseline + SARIF smoke)

**Files:**
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Consumes: `scripts/check-baseline.mjs` gate from V3-1; `skills/tastecheck/scripts/cli.js detect --sarif` (existing).

- [ ] **Step 1: Write the workflow**

Trigger: `push` + `pull_request`. Jobs:
1. `zero-dep` — checkout, then **immediately** `npm test` and `node scripts/check-baseline.mjs`. No install step exists anywhere in this job; its existence proves the zero-dep claim.
2. `matrix` — `node-version: [18, 20, 22]` × `os: [ubuntu-latest, windows-latest]`, runs `node scripts/check-baseline.mjs` as the gate (this is the only test gate until V3-3 empties the baseline; a comment in the workflow says so and says it flips to `npm test` then).
3. `sarif-smoke` — `node skills/tastecheck/scripts/cli.js detect test/fixtures/web/slop --sarif` piped into a `node -e` assertion that the output parses as JSON and has a non-empty `runs[0].results` array.

- [ ] **Step 2: Zero-dep assertion is structural**

Confirm the workflow file contains no `npm install` / `npm ci` / `actions/setup-node` with `cache: npm` (setup-node without cache is fine for the matrix). Read it back and check.

- [ ] **Step 3: Windows parity**

The matrix job's steps are identical on both OSes — no shell-specific syntax in the run lines (use `node ...` commands only, which are cross-platform).

- [ ] **Step 4: Validate YAML**

Run: `npx --yes js-yaml .github/workflows/ci.yml` (dev-time check only; not part of CI)
Expected: parses without error. (Live validation happens on the first push after this plan merges.)

- [ ] **Step 5: Commit**

```
git add .github/workflows/ci.yml
git commit -m "v3-2: CI runs the suite with no install, pins the baseline gate, and smokes SARIF"
```

**Checkpoint: Protect** — pushed code gets: zero-dep proof, OS/Node matrix, baseline gate. Known failures can no longer hide new ones.

---

### Phase 2: De-risk

### Task V3-3: Pay off the two known failures

**Files:**
- Modify: `skills/tastecheck/scripts/engine/context.js` (waiver-reason split)
- Modify: `test/known-failures.txt` (emptied)
- Test: `test/context.test.js` — unchanged; it defines the expected behavior

**Interfaces:**
- Consumes: V3-1 baseline file. Produces: a fully green suite, so later tasks and CI can switch the gate to plain `npm test`.

- [ ] **Step 1: Reproduce and read**

Run: `node --test test/context.test.js`
Expected: the two known failures; read the assertion around `test/context.test.js:364` and the waiver-parsing code it exercises.

- [ ] **Step 2: Fix the split logic in `context.js`**

Root cause per V2-10 review: waivers split on the *last* `": "`, so a reason containing `": "` mis-parses the rule id. Rule ids may contain `:` but never `": "`, so splitting on the **first** `": "` is correct. Change the split and keep the field-splitting (context fields) at the first colon.

- [ ] **Step 3: Verify the file passes**

Run: `node --test test/context.test.js`
Expected: all pass.

- [ ] **Step 4: Empty the baseline**

Delete both lines from `test/known-failures.txt` (keep the explanatory header comment).

- [ ] **Step 5: Full gate is now plain**

Run: `npm test` and `node scripts/check-baseline.mjs`
Expected: `145 pass / 0 fail`; baseline prints `0 known failure(s), 0 new`.

- [ ] **Step 6: Commit**

```
git add skills/tastecheck/scripts/engine/context.js test/known-failures.txt
git commit -m "v3-3: waiver reasons with a colon-split no longer eat the rule id; the baseline file is empty"
```

**Checkpoint: De-risk-baseline** — suite fully green; the CI gate comment's "flip to `npm test`" condition is met (update the comment in the same commit if the workflow is touched — otherwise the comment stays true-by-date and is flipped at release).

---

### Task V3-4: Opt-in browser-validation harness

**Files:**
- Create: `test/browser/slop.html`, `test/browser/clean.html`
- Create: `test/browser-validation.mjs`
- Create (conditional): `test/fixtures/probe/browser-reference/slop.json`, `test/fixtures/probe/browser-reference/clean.json`
- Modify: `package.json` (add `"test:browser": "node test/browser-validation.mjs"`)

**Interfaces:**
- Consumes: `skills/tastecheck/scripts/engine/probe.js` (injected into the page), the DOM intent of `test/fixtures/probe/{slop,clean}-result.json`.
- Produces: `test/browser-validation.mjs` with `--refresh`; `TASTECHECK_BROWSER=1` required to run; absent Playwright ⇒ named skip message, exit 0.

- [ ] **Step 1: Build the two HTML pages**

`test/browser/slop.html` and `test/browser/clean.html`: real static HTML mirroring the shim fixtures' DOM intent (unnamed button, small target, low-contrast paragraph, ellipsis-clipped text, aria-hidden color strip, no-alt image, vocab copy / clean equivalents). One screen each, inline CSS, no external assets. These are test-only assets.

- [ ] **Step 2: Write the runner `test/browser-validation.mjs`**

Logic: require `TASTECHECK_BROWSER=1` (else: print `browser validation skipped (TASTECHECK_BROWSER not set)`, exit 0); resolve `playwright` (else: print `browser validation skipped (playwright not installed)`, exit 0); launch headless chromium; for each page, `goto` the `file://` URL, inject `probe.js` source, call `window.tastecheckProbe({root:'body'})`, capture the JSON. With `--refresh`, write the reference JSONs. Without it, load references: if absent, print `no reference captures yet — run --refresh with a browser`, exit 0; else compare **key-level agreement** — the same keys carry entries in one capture and are empty in the other. Numeric values are reported as info only: the shim has no layout engine, so byte-identical numbers are impossible and are not claimed.

- [ ] **Step 3: Wire the npm script**

Add `"test:browser": "node test/browser-validation.mjs"` to `package.json` scripts.

- [ ] **Step 4: Verify the skip contract**

Run: `node test/browser-validation.mjs` (no env, and if Playwright happens to be installed, also with `TASTECHECK_BROWSER=1 node scripts/../test/browser-validation.mjs` after unsetting the env)
Expected: exit 0 with the named skip message; nothing written.

- [ ] **Step 5: Capture references if possible**

If Playwright is available: `TASTECHECK_BROWSER=1 node test/browser-validation.mjs --refresh`, inspect the two JSONs for sanity (slop fires the same keys as the shim slop fixture; clean fires none), then commit them. If Playwright is unavailable: commit the harness + pages without references and record in the report that the first Playwright-equipped run produces them. Either way the suite must not depend on them.

- [ ] **Step 6: Commit**

```
git add test/browser test/browser-validation.mjs test/fixtures/probe/browser-reference package.json
git commit -m "v3-4: an opt-in shim-vs-browser validator that skips cleanly without playwright"
```

**Checkpoint: Probe fidelity** — shim drift is now detectable whenever a browser (or Playwright) is available, and undetectable-but-honest when it is not.

---

### Task V3-5: Document the browser validation path

**Files:**
- Create: `skills/tastecheck/reference/browser-validation.md`
- Modify: `test/docs-consistency.test.js` (register the new reference file in the doc-consistency list) — keep it green
- Modify: `skills/tastecheck/SKILL.md` (one line pointing at the new reference, if the SKILL lists references)

**Interfaces:**
- Consumes: V3-4 harness. Produces: the documented contract future maintainers follow.

- [ ] **Step 1: Write the reference doc**

Cover: the skip contract (exit 0, named message, never a failure); `--refresh`; the key-level-agreement meaning of "pass" and why byte-identity is not claimed; the **manual route for Playwright-less contributors**: open the page in any browser, run `tastecheck probe` output, save the JSON into `browser-reference/`; the CI browser job's role (installs Playwright, refreshes or compares).

- [ ] **Step 2: Register and verify docs consistency**

Update `test/docs-consistency.test.js`'s file list to include the new doc; run `npm test`.
Expected: green (docs-consistency among the passing).

- [ ] **Step 3: Commit**

```
git add skills/tastecheck/reference/browser-validation.md test/docs-consistency.test.js skills/tastecheck/SKILL.md
git commit -m "v3-5: the browser-validation contract written down, including the no-playwright manual route"
```

**Checkpoint: Rendered rules fidelity** — probe validation is documented, reproducible by hand, and optional everywhere.

---

### Phase 3: Ship it

### Task V3-6: Release path

**Files:**
- Create: `scripts/release.mjs`
- Create: `CHANGELOG.md`

**Interfaces:**
- Consumes: `package.json` version. Produces: `--dry-run` (default) prints the plan and changes nothing; `--to <semver>` bumps, commits, and tags `v<semver>`.

- [ ] **Step 1: Write `scripts/release.mjs`**

Flags: `--to <version>` (or `--patch|--minor|--major` from current), default `--dry-run`. Behavior: refuse if the target version equals current; refuse with the tag named if `git rev-parse v<version>` resolves; on a real run: edit `package.json` version, prepend a `CHANGELOG.md` entry (date + version + one-line summary), commit, create annotated tag. Dry-run prints every planned action and touches nothing.

- [ ] **Step 2: Seed `CHANGELOG.md`**

A `## [Unreleased]` heading plus the V2 features summarized in three lines (ports complete, probe pipeline, superset evidence closed), matching the V2-plan commit subjects.

- [ ] **Step 3: Verify dry-run changes nothing**

Run: `node scripts/release.mjs --to 4.0.0`
Expected: plan printed; `git status` clean; `package.json` version unchanged.

- [ ] **Step 4: Verify refusals**

Run: `node scripts/release.mjs --to` the current version, then `--to` a version whose tag you create temporarily (`git tag v9.9.9 && node scripts/release.mjs --to 9.9.9`; delete the tag after).
Expected: both refuse, each naming the reason; nothing changed.

- [ ] **Step 5: Verify a real run (then reset)**

Run: `node scripts/release.mjs --to 4.0.0`; check `package.json`, `CHANGELOG.md`, the commit, and `git tag -l`. Then reset the repo to before it (`git reset --soft HEAD~1`, untag) **only if** the review decides 4.0.0 is the release version; otherwise leave the release commit for the actual release.
Expected: a clean single release commit + tag; re-running the script refuses naming tag `v4.0.0`.

- [ ] **Step 6: Commit**

```
git add scripts/release.mjs CHANGELOG.md
git commit -m "v3-6: a dry-run-first release script that refuses to double-tag, and a seeded changelog"
```

**Checkpoint: Shippable** — any future session can cut a versioned release with one command and no live decisions.

---

### Phase 4: Grow

### Task V3-7: Complaint-frequency measurement

**Files:**
- Create: `scripts/corpus.mjs`
- Create: `docs/verification/complaint-frequency.md`

**Interfaces:**
- Consumes: `cli.js detect --json` (existing). Produces: `scripts/corpus.mjs` taking paths and/or a file of probe captures, emitting a ranked rule-frequency table; the doc holds the first ranking.

- [ ] **Step 1: Write `scripts/corpus.mjs`**

Runs `detect --json` over each argv path (defaulting to `test/fixtures/web`), tallies findings by rule id, prints a ranked table (id, count, severity) and writes it to `docs/verification/complaint-frequency.md` behind `--out`. No browser required; probe captures are optional inputs.

- [ ] **Step 2: Produce the first ranking**

Run the script over the repo fixtures plus two or three real local sample directories (report what they were).
Expected: a committed `complaint-frequency.md` with a ranked table and the corpus named.

- [ ] **Step 3: Commit**

```
git add scripts/corpus.mjs docs/verification/complaint-frequency.md
git commit -m "v3-7: complaint frequency measured and written down, so the next rules are picked by evidence"
```

**Checkpoint: Evidence** — the growth queue has a number.

---

### Task V3-8: First evidence-ranked rule batch

**Note:** this task's brief is written after V3-7 lands; its inputs are that ranking.

**Files:** (decided at brief time — expect matchers in `rules-impeccable.mjs`, fixture pairs under `test/fixtures/`, registry-count updates)

- [ ] **Step 1: Brief from the ranking**

Pick the top rules the ranking names that are not yet implemented; write the task brief into `.superpowers/sdd/2026-12-13-v3-protect-and-grow/task-V3-8-brief.md` before implementing (values, per-rule evidence, count updates).

- [ ] **Step 2: Implement with V2's discipline**

Each rule: slop-fires / clean-silent / native-silent evidence, registry counts updated across README/limits/ATTRIBUTIONS, docs-consistency green.

- [ ] **Step 3: Gate and commit per repo convention** — `npm test` green, one commit, `v3-8: <summary>`.

**Checkpoint: Growth** — the first batch chosen by measurement, not by feel.

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Baseline pins failures forever (debt becomes invisible) | Medium | V3-3 empties it immediately; the file's header demands removal on fix; release script's changelog step surfaces it |
| Playwright version drift in CI produces false divergences | Medium | CI job refreshes/compares in the same run; comparison is key-level not byte-level; version pinned in the job |
| Shim harms: "pass" means less than it looks like | Medium | V3-5 writes down exactly what agreement means; no byte-identity claim anywhere |
| Release script misuse (wrong version, double tag) | Low | Dry-run default; refuses existing tags and no-op versions; Step 4 proves both refusals |
| Growth without evidence (V2's "port fidelity" risk returns) | High | V3-7 gates V3-8; per-rule evidence discipline is a global constraint |
| CI never actually runs (broken YAML on first push) | Low | V3-2 Step 4 YAML parse; first post-merge push is the smoke test and is on the do-list |

## Open Questions

- **Release version:** 4.0.0 assumed (V3 is a new phase, not a patch) — confirm at release time.
- **Corpus for V3-7:** fixtures + local samples is the default; a committed public corpus (URLs → captured probe JSONs) is the ideal but needs the user's go-ahead.
- **Publish channel:** skill installs from GitHub today; do we also tag for an opencode skill registry or npm?
- **Should the two known failures have been fixed inside V2?** They were pre-existing; the plan pays them off in V3-3 rather than silently expanding V2 tasks.
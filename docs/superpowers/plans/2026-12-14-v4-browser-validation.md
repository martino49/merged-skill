# V4: Browser Validation Completion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Repo convention: one brief + report per task under `.superpowers/sdd/2026-12-14-v4-browser-validation/`, one commit per task, a task-scoped review.

**Goal:** The shim-vs-browser validator finally has real reference captures committed, so probe drift becomes detectable — the one V3 deliverable that shipped without its payload.

**Architecture:** One operator-assisted run on a Playwright-equipped machine: `--refresh` writes `test/fixtures/probe/browser-reference/{slop,clean}.json`, the compare mode then proves key-level agreement (or names the divergences), and the doc's status section flips from "references not yet committed" to the committed state with the measured divergences recorded. Everything around it (skip contract, comparison logic, pages) already exists and is reviewed; this plan adds only the captures, the doc truth, and a CI job that keeps them honest on every push.

**Tech Stack:** The existing `test/browser-validation.mjs`, Playwright (dev-only, opt-in behind `TASTECHECK_BROWSER=1`), GitHub Actions.

**Spec:** Follows the gap audit of 2026-12-14 (item 4) and the V3-4/V3-5 deferral in `reference/browser-validation.md` ("until the first...").

## Global Constraints

- Zero runtime dependencies: Playwright stays a dev-time-only dynamic import behind the env flag; `npm test` and the zero-dep CI job never touch it.
- The captures are data, reviewed like fixtures: sanity-checked against the shim fixture's key set before committing.
- Skip contract unchanged (absent Playwright ⇒ named skip, exit 0).

## Review Focus

1. A capture committed without inspection (a browser run that failed halfway and wrote a truncated JSON) — the sanity gate (slop fires the same keys the shim fixture fires; clean fires none) is mandatory before the commit.
2. The compare mode going green on a capture set that isn't the pages' (stale references from an older page revision) — the doc must record the divergence list that was measured, not a promise.
3. The new CI browser job must remain skip-green when Playwright can't install (offline/ethically-restricted runners) — no new red class.
4. A refresh that silently changes the pages while the references stay (or vice versa) — the pages and the captures commit together or the task fails.

---

### Task V4-8: Capture the references, prove agreement, document it

**Files:**
- Create: `test/fixtures/probe/browser-reference/slop.json`, `test/fixtures/probe/browser-reference/clean.json`
- Modify: `.github/workflows/ci.yml` (a `browser-validation` job: ubuntu, `npm i -D playwright && npx playwright install --with-deps chromium` or `playwright install chromium`, then `TASTECHECK_BROWSER=1 node test/browser-validation.mjs`; `continue-on-error` NOT set — but the script's own skip contract handles an install-less environment, so the job stays green either way)
- Modify: `skills/tastecheck/reference/browser-validation.md` (status section: references committed; the measured divergence list; the CI job named)
- Test: `test/docs-consistency.test.js` if the doc's new claims need registering

- [ ] **Step 1: The operator run (Playwright-equipped machine)**

`npm i -D playwright` (temporary, then removed before commit — package.json must end dependency-free), `npx playwright install chromium`, `TASTECHECK_BROWSER=1 node test/browser-validation.mjs --refresh`. Record the console output. **If no Playwright-equipped machine is available: STOP and report blocked** — do not hand-write captures, do not commit the CI job alone; the task is either done with real captures or not done.

- [ ] **Step 2: Sanity gate before committing**

Compare the two captures against the shim fixture's key set: slop must fire the same interesting keys the shim slop fixture fires (noName, small, contrastFails, copy...); clean must fire none. Numeric divergence (box sizes, `pageOverflow`) is expected and fine at this step. Record the per-key comparison in the report.

- [ ] **Step 3: Compare mode**

`TASTECHECK_BROWSER=1 node test/browser-validation.mjs` (no `--refresh`): expected exit 0, or exit 1 naming the diverging keys. If a key diverges for a REAL reason (e.g. `pageOverflow` — the shim has no layout engine), record it in the doc's divergence list and make sure the comparison's classification handles it as documented (info, not failure) — if the runner treats it as a failure, that's a runner bug to fix in this task.

- [ ] **Step 4: The CI job**

Add the browser-validation job (installs Playwright in THAT job only; the zero-dep and matrix jobs remain install-free). Push, confirm: the new job green, all 8 existing jobs green, and the deprecation annotations from V4-6 still absent.

- [ ] **Step 5: Doc truth** — `reference/browser-validation.md`'s status section: references now committed (with their capture date and the browser/chromium version), the measured divergences named, the CI job named. Then `npm test` + baseline gate green.

- [ ] **Step 6: Commit**

```
git add test/fixtures/probe/browser-reference skills/tastecheck/reference/browser-validation.md .github/workflows/ci.yml test/docs-consistency.test.js
git commit -m "v4-8: real browser captures committed, the validator compares against them, and CI keeps them honest"
```

**Acceptance criteria:** two committed captures that passed the sanity gate; compare mode exits 0 (or its divergences are documented and classified); the CI's browser job green without weakening the zero-dep jobs; package.json dependency-free after the temporary install.

## Risks and Mitigations

| Risk | Impact | Medium→Low | Mitigation |
|------|--------|-----------|------------|
| No Playwright-equipped machine exists in any session | Medium | The protocol documents it; task stops rather than fabricating; re-open when a machine exists |
| Browser version drift makes captures stale next quarter | Medium | The CI job runs the compare on every push, so drift surfaces as a red job with the key named; the doc's refresh route (`--refresh` + commit) is the repair |
| The temporary `npm i -D playwright` leaks into package.json | Low | Step 6's acceptance re-checks `dependencies` absent; `git status` reviewed before commit |
| Playwright download fails in CI (network/limits) | Low | The runner's own skip contract exits 0 — the job stays green, and the job's failure mode would be a broken install surfacing as the named skip |

## Open Questions

- Chromium vs the full browser set: chromium-only is the plan's default; if the maintainer wants firefox/webkit captures too, that's a follow-up batch, not this task.
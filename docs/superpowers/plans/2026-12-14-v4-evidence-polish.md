# V4: Evidence Refresh + Rule Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Repo convention: one brief + report per task under `.superpowers/sdd/2026-12-14-v4-evidence-polish/`, one commit per task, a task-scoped review.

**Goal:** The complaint-frequency ranking gets its big missing input, and the three tolerated false-positive directions from the V3-8 review are closed or documented — with V2's evidence discipline on every rule change.

**Architecture:** A corpus re-run that finally includes TaskFlow-OS (measured and excluded on runtime grounds in V3-7) and names the corpus exactly; then a small batch of matcher carve-outs, each with a fixture pair proving slop-fires / clean-silent / native-silent and a matching limits.md line; then a message-and-doc polish batch that changes no behavior.

**Tech Stack:** Node >= 18, `scripts/corpus.mjs` (existing), `rules-impeccable.mjs`, `test/fixtures/web`. Zero runtime dependencies.

**Spec:** Follows the gap audit of 2026-12-14 (items 5, 6, 15, 16, 17, 18, 19, 20).

## Global Constraints

- V2/V3's per-rule evidence discipline: any matcher change ships with slop-fires / clean-silent / native-silent evidence and a limits.md line describing the carve-out or the under-read.
- No vendor/ changes. Registry counts unchanged by this plan (no new ids; carve-outs only make rules quieter).
- Zero runtime dependencies; suite green after every task.

## Review Focus

1. A carve-out that silences the rule on its slop fixture (over-fitting the fixture to go green) — each carve-out's slop fixture must still fire, and the negative proof (temporarily removing the carve-out turns the new clean fixture red) is mandatory.
2. A corpus re-run whose numbers silently exclude an input (the exact failure V3-7's script refuses) — the refusal path and the doc's inputs table must both name every path, with TaskFlow-OS included this time.
3. limits.md drifting from the matcher (a carve-out documented but not implemented, or vice versa) — the doc edit and the matcher edit land in the same commit, and each carve-out's text names the exact shape the code reads.
4. The message-polish batch changing behavior by accident — diffs must be strings and comments only, no logic lines.

---

### Task V4-9: The ranking gets its missing input

**Files:**
- Modify: `docs/verification/complaint-frequency.md` (regenerated)
- No code changes (corpus.mjs already refuses short runs)

- [ ] **Step 1: Re-run with TaskFlow-OS included**

Use the doc's own regeneration command plus the TaskFlow-OS path (600 files; expect ~2 minutes). Record duration. Expected: exit 0; the inputs table gains TaskFlow-OS with its note; totals move (186 → larger).

- [ ] **Step 2: Verify the doc is derived, not hand-typed**

Confirm the regenerated table's top rows are consistent with the new input (spot-check two rows against a manual `detect --json` count on one path). Confirm the "a zero means did not fire here" sentence survived regeneration (V3-7's Minor).

- [ ] **Step 3: Commit** `v4-9: the ranking includes the large project it was measured without, and its zeroes still say what they mean`.

---

### Task V4-10: Close the two tolerated false-positive directions

**Files:**
- Modify: `skills/tastecheck/scripts/engine/rules-impeccable.mjs`
- Modify: `test/fixtures/web/slop/`, `test/fixtures/web/clean/` (pairs for the two carve-outs)
- Modify: `skills/tastecheck/reference/limits.md` (both carve-outs named)

- [ ] **Step 1: Red the carve-outs**

Add to the clean fixtures: (a) an `<button><TrashIcon /></button>`-shaped control whose label lives only in a component subtree outside the file (unnamed-control must stay silent); (b) an error-code-shaped text run inside `<pre><code>` (error-code-in-copy must stay silent). Run the authored tests: expect red — the two new clean cases fire today.

- [ ] **Step 2: Implement the two carve-outs**

(a) unnamed-control: a control whose children are ALL component references (PascalCase tags) or a single `<pre><code>`-like non-text subtree carries no readable name in-file — stay quiet (consistent with the limits.md:64 under-read philosophy: charging a named control is worse than missing an unnamed one; verify the existing slop fixture still fires). (b) error-code-in-copy: skip runs whose nearest text ancestor is a code block (`pre`, `code` contexts). Keep each carve-out minimal and commented.

- [ ] **Step 3: Prove the slop fixtures still fire and the carve-outs are load-bearing**

Full suite green; then the negative proof: temporarily delete each carve-out, expect the new clean fixtures to go red, restore, expect green. Record both runs.

- [ ] **Step 4: limits.md truth** — name both carve-outs with the exact shapes the code reads, in the same commit as the code.

- [ ] **Step 5: Commit** `v4-10: the two tolerated false-positive directions carved out, with fixture pairs and limits.md naming their shapes`.

---

### Task V4-11: Message and doc polish (no behavior change)

**Files:**
- Modify: `skills/tastecheck/scripts/engine/rules-impeccable.mjs` (strings only)
- Modify: `skills/tastecheck/reference/limits.md` (the `{% ... %}` mismatch + textOverflow priority)
- Test: existing tests re-run (no new tests needed if no behavior changes — if any test pins the changed strings, update them in the same commit)

- [ ] **Step 1: cramped-padding message** — a negative gap means overflow, not closeness: make the message name the overflow case instead of "less than 8px from a visible boundary". String-only diff.

- [ ] **Step 2: body-text-viewport-edge priority + textOverflowMatch order** — document in limits.md (and a code comment) that: body-text-viewport-edge charges any overflow offender reaching the viewport edge (a page-level finding, not per-body-text), and textOverflowMatch reports `clipped` before `overflowOffenders` when both exist. Doc-only; no logic change. (Narrowing the matcher to text-like elements was considered and rejected for V4 — record why: it would require rendered-shape knowledge the source read doesn't have, and the page-level framing is honest.)

- [ ] **Step 3: The `{% ... %}` text mismatch** — `rules-impeccable.mjs:3545` mentions `{% ... %}` (Jinja/Django) while limits.md:64 lists only `<%= ... %>` and `{{ ... }}`: add `{% ... %}` to the limits list so the doc matches the code.

- [ ] **Step 4: Verify + commit** — full suite green; diff scanned for logic lines (should be none); commit `v4-11: cramped-padding names the overflow case, and the two priority claims and the template-tag list match the code`.

**Acceptance criteria:** the ranking names every input including the large one; both FP directions carved out with red-first fixture pairs and negative proofs; limits.md matches the code line-for-line on every touched claim; no behavior change beyond the two carve-outs.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| TaskFlow-OS run takes far longer than V3-7's 103s (CI/dev machines vary) | Low | One-off measurement task; duration recorded; no CI dependency |
| A carve-out silences a real complaint (the opposite FP) | Medium | Negative proofs mandatory; slop fixture must still fire; the carve-outs mirror the already-documented under-read philosophy, documented in limits.md |
| Polish batch drifts into behavior | Low | Diff scanned for logic lines; suite green; no new fixtures needed signals no behavior change |

## Open Questions

- **Publish to npm** — still open from the V3 plan; not decided here.
- **Should `body-text-viewport-edge` ever get narrowed?** — rejected for V4 with reasons recorded; revisit only if the ranking (V4-9's refresh) shows it charging non-body elements frequently.
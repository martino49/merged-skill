# Task V3-2 report: CI workflow (test + baseline + SARIF smoke)

## What / Why

Pushed code needs three safety nets around the zero-dep CLI, and this task
adds them in one file: (1) proof on every push that the suite runs with **no
install step anywhere in the workflow** — the zero-dependency claim stops being
a README sentence and becomes something CI enforces; (2) an OS × Node matrix
that runs the baseline gate on ubuntu and windows alike, so Windows parity is
checked, not assumed; (3) a SARIF smoke test that keeps `detect --sarif` a
machine-readable contract (parses as JSON, `runs[0].results` non-empty).

Plus the carried completeness-guard fix from the V3-1 review, which is not
cosmetic: without it the gate had a truncated-run fail-open window (details
below).

## Step 0: the completeness guard (folded into the task commit)

**Fold decision:** Step 0's work is **folded into the single task commit**
`5adbdf5` rather than committed separately. Two reasons: the brief's Step 5
`git add` lists both files together (`.github/workflows/ci.yml` and
`scripts/check-baseline.mjs`), and splitting the guard out would have produced
a commit where the workflow and one of its two safety nets disagreed in age.
If a reviewer wants it as its own commit, the change is one hunk
(`scripts/check-baseline.mjs`, +57/-8) and can be cherry-picked.

### What was added to `scripts/check-baseline.mjs`

1. `hasClosingBlock(text)` — detects Node's TAP reporter's closing signal: a
   root-level plan line (`1..N`) **or** a `# tests N` summary line. Both are
   anchored to line start (indent 0), so subtest plans/summaries (indented)
   can't satisfy them.
2. `parseTAP` now returns `complete` alongside `failures`/`bail`.
3. A guard next to the existing `TAP version` check: when `complete` is false
   the gate prints
   `baseline: incomplete run - the TAP stream has no closing 1..N plan or "# tests N" summary, so the suite was cut short; not reading a partial run`
   and exits 1 — it never judges the surviving prefix.
4. A dev-time verification seam, `--from-tap <file>`: replays a saved TAP
   stream instead of spawning the suite. This is the only honest way to prove
   the guard **on the committed script** (a temporary patch-and-revert would
   prove it on a script that differs from the committed one). CI never uses
   it — CI always spawns the real suite. Bad usage exits 1 with a named
   message (`--from-tap` with no path; unreadable file).

### Proof of truncation detection

Suite state first: `node scripts/check-baseline.mjs` →
`baseline: 2 known failure(s), 0 new`, **exit 0** (both pins still the only
failures; 145 tests / 143 pass / 2 fail unchanged).

A full clean stream was saved (1211 lines; closing block `1..145` +
`# tests 145` at lines 1203–1204; the two pinned failures at lines 150/207),
then replayed through the gate:

| replay | stream state | result |
| --- | --- | --- |
| full stream (`--from-tap tap-full.txt`) | complete closing block | exit **0**, `baseline: 2 known failure(s), 0 new` |
| cut at line 400 (mid-suite) | both pinned failures present, closing block gone | exit **1**, the incomplete-run line |
| cut at line 1202 (one line before `1..145` — "killed at the wire") | both pins present, closing block gone | exit **1**, the incomplete-run line |

**The fail-open window, closed by proof:** on the identical cut streams the
**pre-fix** gate (HEAD's script, spawn line patched to read the file, run from
`scripts/` with the repo's baseline) printed `baseline: 2 known failure(s),
0 new` — green — on both cuts. That is exactly the V3-1 review's scenario: a
truncation with no `Bail out!`, where the surviving prefix carries both pins
and the old guard (spawn error / `TAP version` header / bail only) had no
signal to reject it. The new gate exits 1 on the same input.

## Step 1: the workflow (`.github/workflows/ci.yml`, new)

Triggers `push` + `pull_request`. Three jobs:

- **`zero-dep`** (ubuntu) — `actions/checkout@v4` then **immediately** `npm
  test` and `node scripts/check-baseline.mjs`. No `setup-node`, no install,
  nothing between checkout and the run: a new runtime dependency fails here
  before the suite even starts. Verified locally: `npm test` reaches 143
  pass / 2 fail with no `node_modules` present.
- **`matrix`** — `node-version: [18, 20, 22]` × `os: [ubuntu-latest,
  windows-latest]`, `fail-fast: false`, runs `node scripts/check-baseline.mjs`
  as the gate. The workflow comment states this is the **only** test gate
  until V3-3 empties `test/known-failures.txt` (plain `npm test` exits 1 on
  the two pins), and that it flips to `npm test` once the baseline is empty.
- **`sarif-smoke`** (ubuntu) —
  `node skills/tastecheck/scripts/cli.js detect test/fixtures/web/slop --sarif | node -e "…"`
  The `node -e` assertion accumulates stdin, `JSON.parse`s it, and requires
  `runs[0].results` to be a non-empty array, else exits 1. Ran locally
  verbatim: `sarif-smoke: ok (81 results in runs[0].results)`, exit **0**.

## Step 2: the zero-dep assertion is structural

`grep` over `.github/workflows/ci.yml` for `npm install`, `npm ci`, `cache:`,
`yarn`, `pnpm`: **no matches**. `actions/setup-node@v4` appears exactly once
(matrix job), with `node-version` only — no `cache:` key. One wrinkle worth
noting: my first draft explained the absence of install steps *by naming them*
inside a comment, and that text matched the grep — I reworded the comment to
describe the absence without the tokens, so a future structural check (or a
CI job like this one) can't trip on prose.

## Step 3: Windows parity

The matrix job's steps are `actions/checkout@v4`, `actions/setup-node@v4`,
and one `- run: node scripts/check-baseline.mjs` — identical on both OSes, no
`shell:` key, no shell-specific syntax anywhere in the job (the pipe syntax is
confined to `sarif-smoke`, a single-OS ubuntu job).

## Step 4: YAML validation

`npx --yes js-yaml .github/workflows/ci.yml` → **exit 0**, no error output;
the parsed document shows all three jobs, the 3 × 2 matrix, and the full
sarif pipeline line intact (dev-time check only, not part of CI). js-yaml is
not an Actions-schema linter — see concerns.

## Checkpoint: Protect

Pushed code now gets: zero-dep proof, OS/Node matrix, baseline gate, and the
baseline gate can no longer read a truncated run as green. The V3-1 gate's
behavior is otherwise byte-for-byte preserved (same full run: exit 0,
`baseline: 2 known failure(s), 0 new`).

## Files changed

- `.github/workflows/ci.yml` (new, 56 lines) — the workflow.
- `scripts/check-baseline.mjs` (+57/-8) — `hasClosingBlock`, `complete` in
  `parseTAP`, the incomplete-run guard, the `--from-tap` replay seam, header
  comments.

No test, engine, `vendor/`, or `package.json` change — the suite count
(145/143/2) is the regression signal and it is unchanged.

## Commit hash

`5adbdf5` — `v3-2: CI runs the suite with no install, pins the baseline gate, and smokes SARIF`

Contains exactly the two files the brief's Step 5 lists. This report follows
in its own report-only commit (the V2/V3-1 convention — a file cannot contain
the hash of the commit it is part of).

## Concerns and nits for the reviewer

- **First-push validation is deferred, and this is the biggest one.** Nothing
  has *executed* this workflow. The YAML parse is local; js-yaml is not an
  Actions-schema validator (it happily reports `on:` as the boolean `true`,
  the classic YAML 1.1 trap GitHub tolerates). An action-name typo, a runner
  quirk, or a runtime difference in GitHub's shell semantics will only surface
  on the first push after this plan merges — which the plan's risk table
  already calls the smoke test and puts on the do-list. Please treat the first
  push as part of this task's verification, not as the start of V3-3.
- **The `zero-dep` job is red until V3-3 lands.** It runs plain `npm test`,
  which exits 1 on the two pinned failures (brief-literal: the job's proof is
  that the suite *runs* — module-not-found would crash before the 143/2
  verdict appears). The job comment says so. If a red badge for one task turn
  is unacceptable, the alternatives are `continue-on-error` on that step
  (weakens the proof) or running the baseline gate first and `npm test` after
  it — I kept the brief's design and flagged it instead of deciding alone.
- **The sarif pipe leans on GitHub's default shell.** The detector exits 2
  when it finds slop, so the pipeline's status is the assertion's. That holds
  under the default `bash -e` (pipefail off). If anyone later writes
  `shell: bash` on that job, GitHub enables pipefail and the detector's exit
  2 will fail the step; the fix would be ordering the assertion to consume
  the file or tolerating the exit code. Watched, not touched.
- **Truncation was proved by replay, not by a real kill.** A genuine OOM kill
  of `node --test` wasn't reproducible here, so the proof replays saved,
  hand-cut streams (mid-suite and at-the-wire). The committed guard was
  exercised on both — but a differently-shaped truncation (e.g. a cut that
  lands *inside* the summary block, keeping `1..145` but not `# tests 145`)
  still passes, per the brief's "plan line **or** summary" requirement. The
  `1..145`-present/partial-summary window is deliberately accepted.
- **`--from-tap` is new surface on the gate.** It exists because the proof
  demanded it, is documented as dev-time-only, and fails closed (usage errors
  exit 1). A reviewer who wants it gone can delete it after V3-3 empties the
  baseline; the guard itself is independent of it.
- **Node 18 in the matrix is EOL** (since April 2025). The repo's floor is
  `node >= 18`, so the matrix mirrors it; if a later task raises the floor,
  the matrix list is the one-line follow-up.
- **The gate echoes the whole TAP stream in the CI logs** — good for a
  failing-run diagnosis, noisy for a green one. Same V3-1 nit, now amplified
  by six matrix runs per push.
- Deliberately **not** done: no action pinning to SHAs, no `permissions:
  contents: read`, no concurrency group, no schedule. All are reasonable
  hardening for a repo this active; none is in the brief.
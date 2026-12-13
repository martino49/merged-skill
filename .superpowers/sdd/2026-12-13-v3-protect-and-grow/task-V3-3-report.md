# Task V3-3 report: Pay off the two known failures

## What / Why

Two waiver-parsing failures in `test/context.test.js` had been pinned in
`test/known-failures.txt` since V3-1, and they are the last thing keeping the
gate from being a plain `npm test`: the `zero-dep` CI job runs `npm test` first
and its second step (the baseline gate) could not run while `npm test` exited 1.
This task fixes the parser so both tests pass, empties the baseline, and syncs
the installed skill copy so install parity holds again.

The fix is entirely inside the waiver split in
`skills/tastecheck/scripts/engine/context.js`. No test file was touched:
`test/context.test.js` defines the expected behaviour and its two assertions
were the spec I implemented against. `package.json` gained no dependencies
(there were none to gain), and no file under `vendor/` was modified.

## The root cause, as found in the code

`parseContext` splits each bullet twice, because it does not yet know whether
the bullet is a field or a waiver:

- `splitFieldKeyValue` splits on the **first** colon (`/^([^:]+?)\s*:\s*(.*)$/`),
  which is correct for the three field keys and their aliases.
- `splitWaiverKeyValue` split on the **last** `": "` (colon + space), because
  the V2-10 change wanted `probe:unnamed-control: reason` to keep the id whole.

Two consequences, and the failing tests hit **one of them each**:

1. **A reason-less waiver (`- clickable-div:`) never became a waiver at all.**
   It carries a colon but no `": "`, so `lastIndexOf(": ")` returned `-1`, the
   split returned `null`, and the line fell through to "any other bullet is
   prose: tolerated, never applied". The parser that exists to refuse a
   reason-less waiver - "a waiver nobody can explain is a rule nobody should
   keep" - was silent on it. That is exactly the state
   `test/context.test.js:199` (unit) and `test/context.test.js:359` (CLI,
   asserting at line 364) require it to refuse: `loadContext` did not throw and
   the CLI scanned the project and exited 2 with two findings instead of
   exiting 1 naming the rule.
2. **A reason containing `": "` ate the rule id.** `- hover-no-focus: the
   stylesheet at :focus-visible, every control` split at the *last* `": "`, so
   the id came back as `hover-no-focus: the stylesheet at` and the waiver named
   an unknown rule. No test covers this one (the suite has no fixture with a
   colon-space in a reason), so it was latent, not pinned - the V2-10 review
   named it and V3-1's header recorded it accurately.

Both have one cause: the split chose a colon by *position from the right*
instead of by *shape*. The shape rule is stated in the file itself and in
`reference/context.md`: a rule id may hold colons (`probe:unnamed-control`) but
never `": "`, and a reason is free text that may hold anything. So the `": "`
is the first one after the id, and the only other legal separator position is
the colon that **ends** the line with nothing after it.

## The exact split change

`skills/tastecheck/scripts/engine/context.js`, `splitWaiverKeyValue` (the only
code change in the task):

```js
// Split a waiver bullet into its rule id and its reason. A rule id may hold
// colons (the probe:* ids) but never ": ", so the FIRST ": " separates the two:
// the reason is free text that may itself contain ": ", and splitting on the
// last one let a reason eat the rule id.
//
// A reason-less waiver ("- <rule-id>:") carries a colon but no ": ", so it
// splits at that trailing colon and arrives with an empty reason - which the
// caller refuses by name, instead of the line quietly reading as prose.
function splitWaiverKeyValue(body) {
  const sep = body.indexOf(": ");
  if (sep !== -1) return [body.slice(0, sep).trim(), body.slice(sep + 2).trim()];
  if (/:$/.test(body.trim())) {
    const at = body.lastIndexOf(":");
    return [body.slice(0, at).trim(), ""];
  }
  return null;
}
```

`indexOf` replaces `lastIndexOf` (last `": "` becomes first `": "`), and the
second branch is new: a trimmed body ending in a colon splits there with an
empty value, so the existing caller path (`!value` → the `waiver "…" has no
reason` problem) fires and names the rule. The guard is deliberately
`:$`-anchored on the trimmed body, so a reason that happens to *end* with a
colon is not misread as reason-less (that case needs the `": "` branch to have
matched first anyway).

Nothing else in the file changed:

- `splitFieldKeyValue` stays on the first colon, as the brief requires, and the
  field path is untouched - `- audience:` with indented continuation lines still
  parses as a field, and `- product: Ledger, the invoice app` is unaffected.
- `splitKeyValue` (line 50) is pre-existing **dead code** - it is defined, never
  called, and `lastIndexOf`: the dead copy is left exactly as it was (a report,
  not a deletion, per the surgical-scope rule).
- `PROBE_RULE_IDS`, the browser-dependent id set, the fence and pending-field
  machinery and every refusal message are untouched.

## Step-by-step verification (all commands run from the repo root)

### Step 1 - reproduce (before the change)

`node --test test/context.test.js` → 14 tests, **12 pass / 2 fail**, exit 1:

- `a waiver with no reason is refused, naming the rule` - "Missing expected
  exception" at `test/context.test.js:209`.
- `the CLI refuses a reason-less waiver, naming the rule` - "exit 2, expected 1"
  at `test/context.test.js:364`, the CLI's `--json` body printing both
  `clickable-div` and `hover-no-focus` findings.

That second output is the root cause in one line: the waiver was dropped as
prose, so the scan ran and found the very rules the waiver was meant to remove.

### Step 2 - the change above

### Step 3 - the file passes

`node --test test/context.test.js` → **14 tests / 14 pass / 0 fail**, exit 0.
Both previously-failing tests pass, including the CLI half.

### Step 4 - baseline emptied

`test/known-failures.txt`: both pinned names deleted; the explanatory header
kept and reworded to describe the file's standing purpose (pin the next failure
by name, delete its line when fixed) rather than narrating two failures that no
longer exist. The file ends in a newline, as V3-1's report warned.

### Step 5 - the gate is plain

| command | result |
| --- | --- |
| `node --test test/context.test.js` | 14/14 pass, exit 0 |
| `npm test` | **tests 145 / suites 0 / pass 145 / fail 0**, exit 0 (~59 s) |
| `node scripts/check-baseline.mjs` | `baseline: 0 known failure(s), 0 new`, exit 0 |

`node test/context.test.js 2>&1` also carried the install-parity guard, so the
green suite is green with the installed copy in parity (see below). Zero
dependency still real: `Test-Path node_modules` → **False** both before and
after the commit.

### The zero-dep job's second step

Previously inert because step 1 (`npm test`) exited 1. Reproduced locally with
the same two commands the workflow runs, in order, with no `node_modules`:

```
step1 (npm test) exit=0   step2 (check-baseline) exit=0
baseline: 0 known failure(s), 0 new
```

Both steps now execute, in order, and both exit 0. The workflow file itself was
**not** modified: its comment said the matrix flips to plain `npm test` once the
baseline is empty, which is now true, and the plan says the comment stays
true-by-date and is flipped at release rather than mid-plan.

### Install-copy sync (the brief's context note)

The install-parity test reads `~/.config/opencode/skills/tastecheck/`, and after
the `context.js` change it reported exactly one drifted file:

```
not ok 73 - the installed skill copy is byte-identical to the repository copy
  files whose installed copy is not the repository's, SHA-256 differs:
  scripts/engine/context.js
```

I synced that one file (repo → installed copy, the same one-way sync V2-15 did),
verified both SHA-256 digests are now equal
(`072AB5716B2546C09CF186721AA70E7979D30B5EBEA565F1BCB2A8DF8CCA7D25`), and re-ran
the suite: the parity test passes and the whole suite is 145/145. This is
reported here as the brief requires. The installed copy is outside the
repository, so the commit contains only the two repo files; the sync itself is
a filesystem operation on `~/.config/opencode/skills/tastecheck/scripts/engine/context.js`.

## Files changed

Repo (both in the commit, both and only the brief's step 6 paths):

- `skills/tastecheck/scripts/engine/context.js` - the waiver split fix (+14/-4).
- `test/known-failures.txt` - both pinned names removed, header reworded.

Outside the repo:

- `~/.config/opencode/skills/tastecheck/scripts/engine/context.js` - synced to
  the repository copy (install parity).

Not changed, deliberately: `test/context.test.js`, `package.json`, `.github/workflows/ci.yml`,
`scripts/check-baseline.mjs`, `vendor/`.

## Commit hash

`19a2387` - `v3-3: waiver reasons with a colon-split no longer eat the rule id; the baseline file is empty`

This report is filed in its own commit after the code commit, exactly as the
V2 and V3-1 reports were (a file cannot contain the hash of the commit it is
part of).

## Honest concerns and nits

- **The latent bug (a reason containing `": "`) has no test.** The pinned
  failures were only the reason-less half. The first-`": "` half of the fix is
  right and I proved it by hand (see below), but nothing in the suite pins it,
  so it could regress silently. I did **not** add a test, because the task's
  hard constraint leaves `test/context.test.js` untouched; a follow-up should
  add a fixture with a colon-space in the reason.
- **Waiver-format edge cases the new split still mis-handles.** I ran each of
  these directly against `loadContext`:

  | line | result | verdict |
  | --- | --- | --- |
  | `- clickable-div:: reason` (double colon) | `unknown rule "clickable-div:"` | refused, but the message names a mangled id (`clickable-div:`); the real problem is the stray colon |
  | `- clickable-div : reason` (space before the colon) | parses, id `clickable-div` | tolerated - arguably it should be refused as not the documented shape |
  | `- clickable-div:` (reason-less) | `waiver "clickable-div" has no reason …` | correct, the fixed case |
  | `- clickable-div: ` (trailing space) | same refusal | correct |
  | `- probe:image-no-alt:` (reason-less probe id) | `waiver "probe:image-no-alt" has no reason …` | correct |
  | `- probe:image-no-alt: the icon has no alt: see issue 12` | id `probe:image-no-alt`, reason kept whole | correct - the latent bug, fixed |
  | `- clickable-div: a: b: c` | id `clickable-div`, reason `a: b: c` | correct |
  | `- clickable-div: ratio 16:9 letterbox is the brand` | reason kept whole | correct - a bare colon in the reason never confused it |
  | `- just prose about divs` (no colon) | ignored as prose | unchanged behaviour |

  The two imperfect rows are the double-colon id spelling and the space-before-
  colon spelling. Neither is covered by a test and neither was better before
  this change (the double-colon case was already refused, the space-before-colon
  case already parsed), so I left them: tightening the shape check would change
  refusals for files that exist today. Worth a line in the docs at some point.
- **`: $`-anchored trailing-colon branch is shape-checked, not content-checked.**
  A trimmed body ending in `:` that is *not* a rule id (e.g. `- some note:`) now
  reaches the waiver path with an empty value and is refused as "not a rule id"
  instead of being ignored as prose, because the waivers-section branch is
  entered first. That is arguably the right failure to make (it is loud and
  names the line, matching "a waiver that parses wrong must not silently
  ignore"), but it is a behaviour change for prose-looking bullets that end in
  a colon inside a `## Waivers` section. No test exercises that input, and the
  documented rule is that a waiver naming an unknown id must be an error.
- **`splitKeyValue` is dead code** (line 50, defined, never called, still splits
  on the last `": "`). Left exactly as found per the surgical-scope rule;
  a reviewer may want it deleted in a later cleanup.
- **`npm test` duration grew** from ~40 s of V3-1's measurement to ~59 s here
  (one run each, same machine, no `node_modules`): the two CLI tests now do a
  full scan before exiting 1, which the reason-less path skipped. Expected, not
  a regression in kind.
- **CI is the first real observer of the workflow change.** I reproduced the two
  `zero-dep` steps locally with no `node_modules` and both exited 0, but no
  GitHub Actions run exists for this commit here - the first push remains the
  workflow's own smoke test, as V3-2's report already stated.
- **Line-ending nit.** Git warns that `test/known-failures.txt` will be checked
  out with CRLF on this machine (`autocrlf`). The baseline parser trims every
  line, so the empty file is unaffected; a future pinned name would be trimmed
  the same way. Noted in V3-1's report and unchanged.
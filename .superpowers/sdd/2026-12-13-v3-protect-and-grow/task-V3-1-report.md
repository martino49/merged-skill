# Task V3-1 report: Pin the test baseline by name

## What / Why

The suite carries two known failures (the pre-existing waiver-reason cases in
`test/context.test.js`) and the plan needs a gate that (a) still runs the suite,
(b) fails on any *new* failure, and (c) fails when a pinned failure silently
starts passing. A count ("2 failures allowed") cannot do (b) or (c): swapping
one failure for another keeps the count identical. So the baseline is pinned
**by name** and compared as a set, and the check lives in a dependency-free
script that later tasks and CI use as the test gate.

Files:

- `test/known-failures.txt` — the pinned names, under a header that explains why
  they are pinned and demands removal when they are fixed.
- `scripts/check-baseline.mjs` — the gate. Spawns
  `node --test --test-reporter=tap test/`, parses failing test names out of the
  TAP, compares the set against the file, prints a verdict, exits 0/1.
- `package.json` — adds `"test:baseline": "node scripts/check-baseline.mjs"`.
  No `dependencies`, no `devDependencies`, no `node_modules` anywhere; the
  existing `test` script is untouched.

## Step 1: the failures captured

`node --test --test-reporter=tap test/` → **143 `ok` / 2 `not ok`**. The two
failing names, with the `location:` TAP block naming the file and line:

| failing test name | location |
| --- | --- |
| `a waiver with no reason is refused, naming the rule` | `test/context.test.js:199:1` |
| `the CLI refuses a reason-less waiver, naming the rule` | `test/context.test.js:359:1` |

Both are the waiver-reason pair the V2-10 review traced: the parser splits a
`- <rule-id>: <reason>` line on the **last** `": "`, so a reason that itself
contains `": "` eats the rule id (assertion at `test/context.test.js:364`, the
CLI half). They are the only failures in the suite, so the pinned set is exactly
these two names.

Both names are unique across the suite (145 result names in the TAP stream, zero
duplicates), and TAP gives them no file prefix, so a bare name is an unambiguous
key — no path and no line number is pinned (line numbers move; the names are the
contract). The header comment records the file and line for the reader.

## Step 3: how the script parses TAP

`parseTAP(text)` walks the TAP line by line and keeps a stack of
`# Subtest: <name>` markers with their indentation:

- a marker at indent *I* pops the stack down to entries indented shallower than
  *I*, marks its parent as having children, and pushes itself;
- a `not ok` result line at indent *I* pops shallower-than entries; if the stack
  top sits exactly at *I* it is that result's own marker, so the full name is the
  stack path joined with `' > '` (nothing but the name itself, at top level);
- a `not ok` line that is a *parent* (`subtestsFailed`) is dropped, because its
  failing children have already been named — one failure is reported once, at its
  leaf;
- `# SKIP` and `# TODO` results are directives, not failures, and are skipped;
- `Bail out!` is recorded separately and always forces exit 1 (a crashed runner
  must not read as green);
- names are de-duplicated, so a failure listed at two levels is one name.

Guard rails around the parse: a spawn error, and output with no `TAP version`
header, each print a named message and exit 1 rather than letting a broken run
pass as green. The child's exit code is *not* the authority — the parsed set is,
which is what makes the file/name comparison the contract.

Comparison, then, is a plain set diff in both directions:

- equal → `baseline: N known failure(s), 0 new`, exit 0;
- pinned but not failing → `known failure fixed — remove <name> from known-failures.txt`, exit 1;
- failing but not pinned → `new failure: <name>` per line, exit 1.

Both directions can fire in one run and both are printed. Paths are resolved
from the script's own URL, so the gate works from any cwd on Windows.

## Step 4: happy path

```
> node scripts/check-baseline.mjs
baseline: 2 known failure(s), 0 new
exit code: 0        (the suite's own TAP output is echoed above that line)
```

Same through the npm script (`npm run test:baseline` → exit 0, same line).
One gate run takes ~40s on this machine.

Checkpoint re-check: `npm test` = **tests 145 / pass 143 / fail 2**, exit 1
exactly as before (the two pinned failures), with no `node_modules` present.

## Step 5: the false-green case is caught

Both comparison directions were proved, in three runs of the final script:

1. **Bogus line appended** (3 pinned lines, 2 of them real):
   `known failure fixed — remove bogus - this test does not exist from known-failures.txt`
   + `baseline: 3 known failure(s), 0 new` → **exit 1**.
2. **File reverted**: `baseline: 2 known failure(s), 0 new` → **exit 0**.
3. **One real pin line removed** (new-failure direction, without touching any
   test file): `new failure: the CLI refuses a reason-less waiver, naming the rule`
   + `baseline: 1 known failure(s), 1 new` → **exit 1**.

A count-based gate would have been green on a case it must fail. In an
intermediate run I mangled the file: I appended the bogus line with PowerShell's
`Add-Content`, which merged it onto the file's last line because the file had no
trailing newline. That left **two pinned lines against two real failures** — the
counts match, so a count gate prints "2 of 2, green" — while one pinned name no
longer corresponded to a failing test and one real failure was unpinned. The
script caught it: it reported `known failure fixed — remove the CLI refuses a
reason-less waiver, naming the rulebogus - this test does not exist from
known-failures.txt` and `new failure: the CLI refuses a reason-less waiver,
naming the rule`, exit 1. That is the whole argument for pinning by name, proved
by accident.

The file was rewritten to end with a newline and every step above was re-run on
the final file, so none of that accident survives into the commit. It leaves two
traps worth writing down for whoever edits this file (V3-3 will):

- a line that is not exactly a failing test name fires the "fixed" direction —
  appended lines, typos, a trailing `\r` or a merged second name all land there;
- a missing trailing newline silently merges an appended line, which lands there
  too. Keep the file ending in a newline.

## Files changed

- `test/known-failures.txt` (new) — header + two pinned names.
- `scripts/check-baseline.mjs` (new) — the baseline gate.
- `package.json` — `test:baseline` script added, nothing else touched.

No test, engine, or `vendor/` file was modified; `npm test`'s count is
unchanged, which is the only regression signal this task had to preserve.

## Commit hash

`9fc9056` — `v3-1: the known test failures pinned by name, and a baseline gate that fails on anything new`

This report itself is filed in a following, report-only commit (exactly like the
V2 reports, which are committed as their own commit) — a file cannot contain the
hash of the commit it is part of. The code commit above contains exactly the
three files the brief's step 6 names and nothing else; no history was rewritten
after these commits were created.

## Concerns and nits for the reviewer

- **The `new failure: ` prefix is my wording.** The brief specifies the exact
  text for the other two messages (`baseline: …`, `known failure fixed — remove …`);
  for new failures it only says "print each new name". If a later task's CI greps
  for a specific prefix, this is the line to settle now.
- **Names without a file path.** TAP's `not ok` lines carry no file prefix, so a
  test name is the key. Today both pinned names are unique in the suite, but a
  future collision across files would need `a/b > name` style paths (the parser
  already builds them for subtests). An alternative would have been pinning
  `file:name` derived from the TAP `location:` block — I did not, because line
  numbers move and would turn the file into churn.
- **Bail handling is speculative.** No test in this suite bails; the `Bail out!`
  path is untested on the real suite (it was reviewed by reading, not run).
- **The gate echoes the whole TAP stream.** Good for a CI log, noisy locally; no
  `--quiet` flag is provided (out of the brief's scope).
- **Parent/child collisions.** The leaf-only rule means a test that fails only
  because its subtests failed is never itself pinned. If someone writes a test
  that fails both ways, only the leaf is expected in `known-failures.txt`. This
  is the behaviour I want, but it is a decision worth a reviewer's nod.
- **`known-failures.txt` needs a trailing newline.** The parser tolerates the
  missing one, but a line-based file that does not end in a newline merges with
  whatever is appended next (see the nit in step 5). Worth a mention in V3-3,
  which will be deleting lines from this file.
- **CRLF on checkout.** Git here is `autocrlf`, so these files are stored with LF
  and may be checked out with CRLF. The parser splits on `/\r?\n/` and trims
  every line, and `test/known-failures.txt` is read the same way, so the gate
  survives both — but the names in the file must not carry a stray `\r`.
- **The report is a separate commit**, so a reviewer looking for one commit sees
  two: the three-file code commit the brief's step 6 lists (the one whose hash is
  named above), and the commit that added this report file.
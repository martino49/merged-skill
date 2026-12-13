# Task V3-4 report: Opt-in browser-validation harness

## What / Why

`test/dom-shim.js` hands the probe whatever rects and computed styles its
fixtures declare. That is the whole point of a zero-dependency suite, but it
means a probe change that only shows up in a real browser - CSS parsing,
layout, inherited computed values - passes all 145 tests and never shows. The
V2 plan's "DOM shim drifts" risk and the V3 plan's "Probe fidelity" checkpoint
both name this hole; V3-4 closes it **whenever a browser is available** and
stays silent, green, and write-free when it is not.

Three artifacts:

- `test/browser/slop.html`, `test/browser/clean.html` - two real static pages
  mirroring the DOM intent of the shim fixtures, so a browser capture and a
  shim capture measure the *same designed page*.
- `test/browser-validation.mjs` - the runner. Opt-in (`TASTECHECK_BROWSER=1`),
  Playwright resolved dynamically only behind that flag, `--refresh` to
  re-capture references.
- `"test:browser"` in `package.json`.

Nothing in the suite depends on any of it: `npm test` runs `node --test test/`
and never touches `test/browser/` (`.html` is not a test file) or the root
`browser-validation.mjs`. Playwright appears in **no** manifest - verified
after the change: `dependencies {}` and `devDependencies {}`.

## The skip contract, exactly

| condition | stdout (first line) | exit |
| --- | --- | --- |
| `TASTECHECK_BROWSER` unset | `browser validation skipped (TASTECHECK_BROWSER not set)` | 0 |
| env set, `playwright` not resolvable | `browser validation skipped (playwright not installed)` | 0 |
| env set, playwright present, no references, no `--refresh` | `no reference captures yet — run --refresh with a browser` | 0 |

The three messages are the contract, not decoration: a contributor with no
browser gets the same green as one with it, and nothing on either skip path
writes to disk (both returns happen before any `fs.writeFileSync`, and the
reference directory is only created inside the `--refresh` branch).

### Both proofs on this machine (no browser, no node_modules)

```
$ node test/browser-validation.mjs
browser validation skipped (TASTECHECK_BROWSER not set)
exit=0
refs dir exists: False

$ $env:TASTECHECK_BROWSER='1'; node test/browser-validation.mjs
browser validation skipped (playwright not installed)
exit=0
refs dir exists: False

$ npm run test:browser --silent
browser validation skipped (TASTECHECK_BROWSER not set)
exit=0
```

`Test-Path node_modules` was **False** for every command above, and again
before and after the commit. The third row proves the npm script wires the
runner, not a copy of the message.

### The third path and the plumbing, proved with a throwaway stub

Playwright is not installed here, so a real capture is impossible. To prove
the remaining skip path and the runner's own plumbing (rather than assert
them), I dropped a **temporary** `node_modules/playwright` stub whose
`page.evaluate` installs the real shim DOM for the page under test, runs the
real `probe.js` source in a browser-shaped context (no `module`, so the probe
takes its `window.tastecheckProbe` branch) and returns a genuine browser-mode
capture. Both `node_modules/` and the captured references were deleted
immediately afterwards; `git status` carries neither.

```
=== A: no references, no --refresh (the third skip path) ===
no reference captures yet — run --refresh with a browser
  missing: test/fixtures/probe/browser-reference/slop.json
  missing: test/fixtures/probe/browser-reference/clean.json
exit=0
refs dir exists: False

=== B: --refresh ===
slop: wrote test/fixtures/probe/browser-reference/slop.json
slop: browser vs shim fixture (test/fixtures/probe/slop-result.json) - informational: 31 key(s) agree, 0 diverge
clean: wrote test/fixtures/probe/browser-reference/clean.json
clean: browser vs shim fixture (test/fixtures/probe/clean-result.json) - informational: 31 key(s) agree, 0 diverge
browser validation: references refreshed (compare on the next run without --refresh)
exit=0

=== C: compare mode, untouched references ===
slop: browser vs reference (.../slop.json): 31 key(s) agree, 0 diverge
clean: browser vs reference (.../clean.json): 31 key(s) agree, 0 diverge
browser validation: every capture agrees with its reference
exit=0

=== D: a doctored reference (clipped emptied, meaningAlone removed) ===
slop: browser vs reference (.../slop.json): 29 key(s) agree, 2 diverge
  clipped: capture carries entries (1 entry), the other is empty
  meaningAlone: only in the capture (1 entry)
browser validation: 1 page(s) diverge from their reference (slop) - ...
exit=1

=== E: restored ===
... every capture agrees with its reference
exit=0
```

What that proves, and what it does not:

- **Proved:** the third skip path exits 0 and writes nothing; `--refresh`
  creates the directory and writes both files; `goto` → inject → evaluate
  passes the *right options* to the *right page* (the stub's capture is
  byte-identical to the shim fixture, which is only possible if both the page
  and the options arrived intact); the comparison reports agreement and exits
  0; a doctored reference is caught **in both directions** (a key emptied, a
  key removed) and exits 1.
- **Not proved:** anything about layout. The stub is the shim, so run B/C/D/E
  exercise my plumbing, not a browser. That gap is exactly what the first
  Playwright-equipped run closes.

Run D also caught a real bug in my first draft: `const captures` was declared
inside the `try` block, so the comparison loop hit
`browser validation failed (captures is not defined)` on every compare run.
Fixed by hoisting it above the `try` (test/browser-validation.mjs:196).

## The two pages' DOM intent

Both pages mirror `test/dom-shim.js`'s two fixture DOMs element for element,
one screen each, inline CSS, no external assets (the only image is a 42-byte
inline GIF data URI). Both are test-only assets; the odd styling choices are
load-bearing for the probe and are commented in the files.

`slop.html` trips the same keys `slop-result.json` does:

| key | HTML |
| --- | --- |
| `noName` | `<button class="icon">` - no text, no aria-label, no title, no label |
| `small` | `.go` - 20x20 against the 24px minimum |
| `positiveTabindex` | `div[tabindex="2"][aria-label]`, 48x48 |
| `imgNoAlt` | `<img>` with **no** `alt` attribute |
| `dupNames` | two "Learn more" buttons |
| `clickableNonControls` | `div.card` with `cursor: pointer`, no role |
| `clipped` | `.truncate` - ellipsis, no `title`, `white-space: nowrap` |
| `pageOverflow`, `overflowOffenders` | `.wide` (margin-left 1200, width 200) and `p.body-text` (width 1400), plus `<html style="overflow-x: hidden">` for the shim's `[style*='overflow']` read |
| `meaningAlone` | `div.legend-strip[aria-hidden="true"]` with three empty, equal spans on three different fills |
| `tooltips` | `data-tip` on the Save button (correct use) + `data-tooltip` on a bare div (misuse) |
| `contrastFails` | `#969696` on white, ~2.96:1 |
| `contrastUnchecked` | text over a `linear-gradient` background - a browser always serialises `color` as `rgb()`, so an unreadable *colour* cannot produce an unchecked entry in a real browser; an unknown *background* is the only way to reach that key, and it reaches it for the same reason the shim's `color: teal` did |
| `smallText`, `sizes` | `.fine` at 10px, `h1` at 32px, body 16px |
| `copy` | `TODO:` (probe's own vocabulary) + "effortless and seamless" (the `vocab` option) |
| `questionsInCopy` | "Not sure what to do next?" in body copy |
| `justifiedText`, `tightLeading`, `stragglers` | `p.justified`, `p.tight` (400px wide, `line-height: 18px`) |
| `crampedPadding` | `.cramped` - bordered, backgrounded, text flush to the page edge |
| `scriptErrors` | injected through the probe's own `options.scriptErrors` seam |
| `controls: 6` | the six controls above, no links or inputs |

`clean.html` holds every near-miss and none of the tells, with three
deliberate choices that a real browser forces: **body has padding** (the
cramped-padding tell compares a text box with its *parent's* border box, so
nothing on the clean page may sit within 8px of one), **no numeric
`line-height` anywhere** (the tight-leading, straggler, line-length and
unbalanced-heading keys all need one, and the clean fixture trips none), and
**every control is at least 24px in both directions, links included** (a
browser's default inline link is a line box, not a 24px target - it would fire
`small`). Named controls cover all four name sources: text, `aria-label`,
`aria-labelledby` → `getElementById`, and `input.labels`. `tabindex="0"`, a
titled span, a tooltip on a control, an aria-hidden leaf, an `alt`-bearing
image and a question inside a link are the near-misses. `controls: 9`, same as
the fixture.

## The key-level-agreement logic

`isEmptyValue` (test/browser-validation.mjs:96) classifies a key as *carries
entries* or *is empty*: a non-empty array, a non-zero number, a non-empty
string, a non-empty object. So `viewport: [1280, 800]` carries entries while
`clipped: []`, `imgNoAlt: 0` and `tooltips: {total: 0, ...}`-style empties do
not. `compareKeys` (line 116) walks the union of both key sets and reports:

- **agree** - both sides agree the key carries entries, or both agree it is
  empty;
- **divergence** - one side carries entries and the other is empty (named with
  both sizes), or a key exists on one side only (a shape change).

There are two comparisons, deliberately, and they carry different weight:

1. **capture vs committed reference** - the gate. Exit 1 if any page diverges,
   naming each key. This is what catches a browser/Playwright change (the
   plan's "Playwright version drift produces false divergences" risk) and a
   probe change that a browser sees but the shim does not.
2. **capture vs shim fixture** - printed as `- informational`, never the exit
   code. The shim has no layout engine, so a key firing on one side only is a
   drift lead for a person to read, not something a CI gate can honestly
   enforce. This is the shim-vs-browser half of the task's name, and on a real
   run it is the output a maintainer reads first.

Numbers are never compared. `viewport`, `controls`, `sizes`, ratios, `gap=`,
`chars=`, every entry's text - reported as information only, because
byte-identical numbers between a layout engine and a fixture-declared rect are
impossible and are not claimed anywhere in the output.

## Reference captures: not committed, and why

Playwright is not installed on this machine (`require.resolve('playwright')`
fails, `node_modules` does not exist), and the repo's zero-dependency
constraint forbids installing it to make a commit. So
`test/fixtures/probe/browser-reference/` does **not** exist in the commit, and
the live behaviour on this machine is the honest third skip path:

```
$ TASTECHECK_BROWSER=1 node test/browser-validation.mjs
browser validation skipped (playwright not installed)
```

**What the first Playwright-equipped run must do, in order:**

1. `npm i -D playwright` locally (never in the repo: `git status` must stay
   clean of the dependency, and `package.json` must keep `dependencies {}`).
2. `TASTECHECK_BROWSER=1 node test/browser-validation.mjs --refresh` and read
   the two `browser vs shim fixture - informational` blocks. They are the
   point of the harness: every key named there is a browser/shim difference a
   person has to judge. My predictions, to check against:
   - `scriptErrors` should agree (the seam is passed in the options);
   - `contrastUnchecked` should agree (1 entry, via the gradient);
   - `clipped`, `meaningAlone`, `crampedPadding`, `justifiedText`,
     `tightLeading`, `stragglers`, `lineLengths` should agree, but
     `stragglers` and `lineLengths` are the two I could not verify without a
     layout engine - a straggler needs the tight paragraph to wrap to at least
     two lines, which depends on the font's real advance width;
   - `pageOverflow` is the one I would expect to diverge: it is the only key
     that depends on `documentElement.scrollWidth` while `<html>` carries
     `overflow-x: hidden`, and a browser may report the clipped viewport
     width instead of the 1400px content width. If it reads 0 while
     `overflowOffenders` still names `.wide` and `p.body-text`, that is the
     cause, and the honest fix is to drop the `overflow-x: hidden` from
     `<html>` (it exists only for the shim's `in-scroller?` label suffix) -
     - after which `pageOverflow` should read 120 as the shim fixture does.
   - `copy` will agree but look different: see the finding below.
3. Inspect both JSONs for sanity - slop must fire the keys the shim slop
   fixture fires, clean must fire none - then commit
   `test/fixtures/probe/browser-reference/{slop,clean}.json`.
4. Re-run without `--refresh`: it must print
   `browser validation: every capture agrees with its reference` and exit 0.
   A divergence there means the pages, the browser or the probe changed since
   the capture; re-read the named keys before refreshing, because a refresh
   makes any divergence disappear by fiat.

Either way the suite does not depend on the references: without them the
runner prints the named skip message and exits 0, and `npm test` never invokes
it.

## Step 0: the two carried comment fixes (comment-only)

`skills/tastecheck/scripts/engine/context.js` - both hunks are comments, no
logic change; the diff is `+10/-4` across two hunks:

- `:181` - `// For fields, split on first ": "; for waivers, split on last ": ".`
  → the split is the **first** `": "` on both sides (V3-3 changed the waiver
  half); the new comment says so and says why (a rule id may hold colons, a
  reason is free text that may hold `": "`).
- `:196` - `// Not a known field: try waiver split (last ": ")` → `(first ": ")`.

`.github/workflows/ci.yml` - both hunks are comments, no `run:` line touched:

- `:17-21` - "Plain `npm test` exits 1 today: the two failures pinned in
  `test/known-failures.txt`" → exits 0 today, V3-3 fixed them and emptied the
  file; the step still proves the suite *runs* with no `node_modules`, and now
  the second step below it runs too.
- `:25-29` - the matrix's "until v3-3 empties the baseline, the baseline gate
  is the ONLY gate; once empty this job flips to plain `npm test`" → the flip
  has happened: the baseline is empty, so `check-baseline.mjs` spawns the
  suite itself and any failure is a new one. The step is left as it is rather
  than edited mid-plan, and the comment says the release task flips it to a
  plain `npm test` outright.

Left alone deliberately: `context.js:49-54`'s `splitKeyValue` still splits on
the last `": "` - it is dead code (defined, never called) and its comment is
accurate about itself, so it is not one of the stale comments the brief named.
Reported again here per the surgical-scope rule, still not deleted.

## Files changed

Repo, all in the commit (the brief's step 6 paths, minus the reference
directory, which does not exist - see above; `git add` on a missing pathspec
aborts, so the eight existing paths were added and the directory is left for
the first Playwright run):

- `test/browser/slop.html` (new), `test/browser/clean.html` (new)
- `test/browser-validation.mjs` (new)
- `package.json` - one line: `"test:browser": "node test/browser-validation.mjs"`
- `skills/tastecheck/scripts/engine/context.js` - Step 0, comment-only
- `.github/workflows/ci.yml` - Step 0, comment-only

Outside the repo:

- `~/.config/opencode/skills/tastecheck/scripts/engine/context.js` - re-synced
  to the repository copy after the Step 0 comment edit (install parity; SHA-256
  `5EE1FCF46DE1CD13BADBE036E796A0E57BEC132433A2F2B9BAA4B2D5FF5C165B` on both).
  The parity test failed first, exactly as V3-3's report describes for a
  comment-only edit to that file, and passes after the sync.

Not changed: `vendor/`, `test/anything`, `test/known-failures.txt`,
`scripts/check-baseline.mjs`, `skills/tastecheck/scripts/engine/probe.js`.

## Verification

| command | result |
| --- | --- |
| `node test/browser-validation.mjs` (env unset) | named skip, exit 0, nothing written |
| `TASTECHECK_BROWSER=1 node test/browser-validation.mjs` | named skip (no playwright), exit 0, nothing written |
| `npm run test:browser --silent` | same skip, exit 0 |
| stub runs A-E (above) | third skip path, `--refresh`, compare, divergence → exit 1 |
| `npm test` (no `node_modules`) | **tests 145 / pass 145 / fail 0**, exit 0 (~72 s) |
| `node scripts/check-baseline.mjs` | `baseline: 0 known failure(s), 0 new`, exit 0 |

`npm test` is green with no `node_modules` and no install step anywhere in the
repo; `test:browser` is not part of it and never will be.

## Honest concerns and nits

- **No browser ran here, so the two pages' browser behaviour is a prediction,
  not a measurement.** Everything above about `clipped`, `crampedPadding`,
  `stragglers`, `pageOverflow`, the 24px targets and the aria-hidden strip is
  reasoned from the probe's code and from Chrome's UA defaults. The first
  Playwright run is the measurement, and the list of keys to check is above.
  This is the single biggest caveat in the task.
- **A bug in the probe, found while verifying this task, not fixed here.**
  `skills/tastecheck/scripts/engine/probe.js:166` does
  `var words = t3.split(/\s+/).filter(Boolean)` inside the straggler walker.
  `var` is function-scoped to `probe()`, so that assignment **clobbers the
  `vocab` option array** built at line 33 - after the walker ends, `words`
  holds the words of the last line-height-bearing text node. The evidence is
  in the committed fixtures: `slop-result.json`'s `copy` holds eight entries,
  but only one of them (`TODO: ...`) matches the probe's own `VOCAB` regex,
  and `SLOP_OPTIONS.vocab` is `["seamless"]` - the other seven match only
  because they share a word with the tight-leading paragraph. So the `vocab`
  option silently stops working the moment any element on the page carries a
  numeric `line-height`. It is why `clean-result.json`'s `copy` is empty (no
  element in the clean shim DOM has one, so `words` survives) and why
  `clean.html` is built with no numeric `line-height` at all. Fixing it is a
  one-word change (`const`), but it changes the pinned `slop` fixture and is
  outside V3-4's file list; it should be its own task with the fixture
  re-captured.
- **`scriptErrors` rides the probe's test seam into the browser.** The runner
  passes `SLOP_OPTIONS.scriptErrors` so the key stays comparable between the
  shim and the browser, because the probe is injected *after* `goto` and a
  load-time error is therefore unobservable on the page. The cost: a browser
  capture never reports the page's *real* errors. The seam is the probe's own
  test hook, not new behaviour, and if a later version injects before
  navigation the seam can be dropped - noted in the runner's comment.
- **The two comparisons carry different weight on purpose.** The reference
  comparison gates (exit 1); the shim-fixture comparison is informational.
  A shim drift therefore shows up as named lines a person must read, not as a
  red CI job. That is a deliberate reading of "key-level agreement ... the
  same keys carry entries in one capture and are empty in the other" - the
  brief's sentence, read against a shim with no layout engine - but it is a
  reading, and a reviewer who wants the shim comparison to gate too should say
  so: it is a two-line change in `main()`.
- **`pageOverflow` may disagree on the first real run** for the reason spelled
  out above (`overflow-x: hidden` on `<html>`). I kept the style attribute
  because the shim fixture has it and the brief says mirror the DOM intent;
  the fix, if needed, is to drop it.
- **Run D also found my own scope bug** (`captures` declared inside the `try`),
  fixed before the commit. Worth stating plainly: the first compare run of my
  first draft failed on every path, and it was only the stub run that showed
  it.
- **Install parity moved outside the repo again.** The comment-only Step 0
  edit to `context.js` made the installed copy drift and the suite fail; the
  one-way sync fixed it. A comment edit to a file that install-parity tracks
  costs a suite run.
- **The report is filed in its own commit** (`v3-4: task report`), exactly as
  V3-1/V3-2/V3-3 did: a file cannot contain the hash of the commit it is part
  of. The code commit is the one with the brief's subject.

## Commit hashes

`a9648d4` - `v3-4: an opt-in shim-vs-browser validator that skips cleanly without
playwright, and the stale comments from v3-3 retired`

Six files, +445/-15: the two pages (215 lines), the runner (212), one line in
`package.json`, and the two comment-only Step 0 hunks.
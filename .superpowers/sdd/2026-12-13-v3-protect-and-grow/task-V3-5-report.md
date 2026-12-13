# Task V3-5 report: Document the browser validation path

## What / Why

V3-4 built the browser-validation harness and left its contract in a code
comment. This task writes that contract down where a maintainer will actually
find it (`skills/tastecheck/reference/browser-validation.md`), makes the
contract itself drift-checkable in the docs-consistency gate, and closes the
skip gap the V3-4 review carried forward: a machine with playwright installed
but no browser binary used to fail the run instead of skipping it.

Four files, one commit:

- `test/browser-validation.mjs` - Step 0, a real behavior fix (below).
- `skills/tastecheck/reference/browser-validation.md` - new, the documented
  contract.
- `test/docs-consistency.test.js` - Step 2, registers the new doc by pinning it
  against the runner's own source.
- `skills/tastecheck/SKILL.md` - one line pointing at the new reference, at the
  end of the Workflow section, worded for whoever maintains the skill rather
  than whoever uses it.

Style: the doc follows `reference/rendered.md` and `reference/context.md` -
sentence-case `##` headings, prose paragraphs, tables for the contract and the
two comparisons, backticks for commands, keys and messages, ` - ` as the dash
in prose, relative links (`[rendered.md](rendered.md)`,
`[limits.md](limits.md)`). The only non-ASCII code point in the file is the em
dash inside the verbatim `no reference captures yet — run --refresh with a
browser` message, which is the runner's own string. It was checked against the
same shape guards the suite applies to the other reference docs: no
rule-id-shaped backticked token, no `--list-rules` dialect anywhere.

## Step 0: which route, and why

**Route taken: behavior.** The comment was the truth-teller for the wrong half
of the population - "Not installed, or installed without a browser: the same
clean skip" was true about `import('playwright')` and false about everything
after it. Narrowing the comment would have made the file honest and left
`npm i -D playwright` (a completely ordinary contributor state, and one the
doc's own first-Playwright-run procedure recommends) failing the run with exit 1
and a message that names neither the cause nor the fix. The contract the runner
states in its header is "a contributor with no browser on the machine gets the
same green as one with it", and a machine whose playwright cannot launch a
browser is that contributor. So the launch now joins the skip family, and the
header comment lists four skip paths instead of three.

The change, in `test/browser-validation.mjs`:

- `chromium.launch()` is wrapped. A refusal prints `browser validation skipped
  (playwright browser not available)` with the reason's first line under it
  (Playwright's reason is a multi-line banner whose useful sentence is line
  one), sets exit 0 and returns. No message matching is needed for this half:
  `chromium.launch()` is called with no options, so nothing in this file can
  cause it to fail, and every refusal is the machine's answer rather than the
  harness's.
- Page work is guarded too, and there the guard is deliberately narrow:
  `BROWSER_WENT_AWAY` matches Playwright's own phrasing for a browser that died
  (`has been closed`, `Target closed`, `Browser closed`, `browser process`,
  `Disconnected`, `crash`). A probe error or a missing page file does not match
  and rethrows, so `main().catch` still exits 1 with
  `browser validation failed (...)` - the guard cannot turn a bug in the pages
  or the probe into a green suite.
- `finally { await browser.close() }` became `browser.close().catch(() => {})`:
  a browser that already dies closes with a refusal of its own, and an unhandled
  rejection there would have turned the clean skip back into an exit 1.

### The stub proof (throwaway, deleted)

A stub playwright was dropped at `node_modules/playwright` (a package with
`type: module` exporting `chromium`, so the runner's dynamic `import` gets a
named export), with three switchable modes; a throwaway `stub-proof.mjs` flipped
the mode, ran the real runner, and compared the reference files' SHA-256 before
and after each run. The references check the runner performs before launching
means a launch failure is only reachable with references on disk, so the proof
created two `{}` references, ran, and deleted the directory afterwards.
`node_modules/` and `stub-proof.mjs` were both deleted afterwards -
`git status` after the cleanup showed only the runner's modification, and a
final `fs.existsSync` check confirmed `node_modules: false`,
`stub-proof.mjs: false`, refs dir `false`.

```
=== stub mode A: chromium.launch() rejects (Executable doesn't exist ...) ===
browser validation skipped (playwright browser not available)
  chromium.launch() failed: browserType.launch: Executable doesn't exist at C:\ms-playwright\chromium-1181\chrome-win\chrome.exe
exit=0 wanted-exit=0 references unchanged: true (still: clean.json:ca3d163b...,slop.json:ca3d163b...)
named skip expected: browser validation skipped (playwright browser not available) -> true

=== stub mode B: launch resolves, then the browser dies mid-run ===
browser validation skipped (playwright browser not available)
  the browser went away mid-run: Target page, context or browser has been closed
exit=0 wanted-exit=0 references unchanged: true (still: clean.json:ca3d163b...,slop.json:ca3d163b...)
named skip expected: browser validation skipped (playwright browser not available) -> true

=== stub mode C: launch resolves, then a real (non-browser) failure ===
browser validation failed (window.tastecheckProbe is not a function)
exit=1 wanted-exit=1 references unchanged: true (still: clean.json:ca3d163b...,slop.json:ca3d163b...)
named skip expected: browser validation failed -> true

refs dir deleted, exists: false
```

With no stub present, the two pre-existing paths were re-proved after the edit:

```
$ node test/browser-validation.mjs
browser validation skipped (TASTECHECK_BROWSER not set)
exit=0   refs dir exists: False

$ $env:TASTECHECK_BROWSER='1'; node test/browser-validation.mjs
browser validation skipped (playwright not installed)
exit=0   refs dir exists: False
```

## The doc's outline

1. **The browser validation: the probe against a real browser** - what the
   runner is, why it exists (the shim has no layout engine), and that the
   protocol a *user* of the probe follows is `rendered.md` while this doc is
   for whoever maintains the skill.
2. **How it is run** - the three commands (`TASTECHECK_BROWSER=1 node ...`,
   `npm run test:browser`, `--refresh`), why the variable is the switch, and
   the zero-dependency argument: a dynamic import behind the flag, no manifest
   entry, `npm test` never touches `test/browser/`.
3. **The skip contract** - the four-row table (condition, stdout line, exit,
   writes), the `npm i -D playwright`-without-browsers population named as the
   third row, the mid-run variant, and the negative case that must stay a
   failure (`browser validation failed (...)`).
4. **What a run does** - 1280x800, the probe injected per page, the exact
   options per page, compare against reference and shim fixture, and `--refresh`
   as the only path that writes anything.
5. **What "pass" means: key-level agreement, never byte-identity** - the
   carries-entries / is-empty rule, one-sided keys as shape change, numbers as
   information only, and a table of the two comparisons' different weight
   (reference = the gate, shim = `- informational`).
6. **The manual route for a contributor with no Playwright** - the four numbered
   steps (open `test/browser/slop.html`, print the snippet with
   `node skills/tastecheck/scripts/cli.js probe`, call it with the runner's own
   options and `copy(...)` the JSON, save it into
   `test/fixtures/probe/browser-reference/slop.json`), plus two honesty notes:
   the options matter (the `scriptErrors` seam is what keeps that key
   comparable) and a hand capture cannot force 1280x800, so a person re-reads the
   informational block and judges the layout keys.
7. **Where the references stand** - not committed, because no Playwright here
   and the zero-dependency rule forbids installing one; the first
   Playwright-equipped run's four-step procedure; and that no CI job runs this
   today, with what one would have to look like if it is ever added.

`pageOverflow` is documented as the predicted divergence, with the reason
(`overflow-x: hidden` on `slop.html`'s `<html>`) and the honest fix (drop the
attribute, after which the key reads 120 as the shim fixture does), alongside
`stragglers` and `lineLengths` as the other candidates.

## Docs-consistency registration

`DOC_FILES` in `test/docs-consistency.test.js` is derived - it globs
`skills/tastecheck/reference/` - so the new doc was already inside the
`list-rules` spelling check the moment it landed. That is stated in a comment
rather than being faked with a list entry, and the registration that was added
is a real check instead: a new section 5 test that reads
`test/browser-validation.mjs`'s own source, collects every message it can print
for a decline (the `skip('...')` calls plus the `no reference captures yet`
literal) and asserts each one is named in the doc, then asserts the doc names
`TASTECHECK_BROWSER`, `--refresh` and
`test/fixtures/probe/browser-reference`. A reworded or added skip message now
fails the suite by name, which is the same way a README count cannot drift from
the registry.

Membership was proved by falsification, not by inspection: a temporary line
carrying the stale `--list-rules` dialect was appended to the new doc, the list
-check failed naming `browser-validation.md:187`, the line was removed and the
test green again (`tests 12 / pass 12 / fail 0` for that file).

The suite also confirms membership twice over on its own: the rules-schema doc
check prints `doc consistency ok across 13 file(s)` and now lists
`skills/tastecheck/reference/browser-validation.md`, and the install-parity
check reports `the installed copy ... is byte-identical ... 26 files, SHA-256
equal on each` after the new doc and the SKILL.md line were copied to
`~/.config/opencode/skills/tastecheck/`.

## Files changed

Repo, all in the commit `a05550d` (4 files, +279/-8):

- `test/browser-validation.mjs` (+54/-8) - Step 0, the behavior fix, plus the
  header contract comment updated from three skip paths to four.
- `skills/tastecheck/reference/browser-validation.md` (new, 187 lines).
- `test/docs-consistency.test.js` (+44) - the new section 5 test and its
  comment.
- `skills/tastecheck/SKILL.md` (+1 line).

Outside the repo, as V3-4 did:

- `~/.config/opencode/skills/tastecheck/reference/browser-validation.md` and
  `~/.config/opencode/skills/tastecheck/SKILL.md` - copied from the repository
  (SHA-256 equal on both), because the install-parity test tracks the whole
  skill folder.

Not changed: `vendor/`, `package.json` (`dependencies {}`, `devDependencies {}`
- re-verified after the change), `test/` anything else, `scripts/`,
`.github/workflows/ci.yml`, `skills/tastecheck/scripts/`, and no reference
captures were written (the directory does not exist and no stub wrote one).

## Verification

| command | result |
| --- | --- |
| `node test/browser-validation.mjs` (env unset) | named skip, exit 0, nothing written |
| `TASTECHECK_BROWSER=1 node test/browser-validation.mjs` (no playwright) | named skip, exit 0, nothing written |
| stub mode A (launch rejects) | `browser validation skipped (playwright browser not available)`, exit 0, references byte-identical before and after |
| stub mode B (browser dies mid-run) | same skip, exit 0, references unchanged |
| stub mode C (probe failure) | `browser validation failed (...)`, exit 1 - the guard does not swallow real failures |
| stub + `stub-proof.mjs` deleted | `node_modules: false`, `stub-proof.mjs: false`, refs dir `false`, `git status` carries neither |
| `node --test test/docs-consistency.test.js` | 12 tests, 12 pass, 0 fail |
| `npm test` (no `node_modules`) | **tests 146 / pass 146 / fail 0**, exit 0 (~72 s) |
| `node scripts/check-baseline.mjs` | `baseline: 0 known failure(s), 0 new`, exit 0 |

145 to 146 is exactly the one new docs-consistency test; nothing else moved.

## Honest concerns and nits

- **No browser ran here, so the doc's browser claims are reasoned, not
  measured.** Everything about what a real chromium will do to `slop.html` -
  including the `pageOverflow` prediction and the fix for it - came from the
  probe's code and the shim fixture. The doc states those as predictions and
  names the first Playwright run as the measurement, which is the honest
  framing, but it is still a prediction.
- **`firstLine` and `BROWSER_WENT_AWAY` are the two fragile bits.** The first
  depends on Playwright putting the useful sentence on line one (it does, in the
  banner); the second depends on Playwright's phrasing for a dead browser, and a
  future version could reword it. The failure mode is contained: an unrecognized
  reworded death exits 1 with the reason, which is louder than a silent skip but
  the opposite of what the contract wants, and worth revisiting the first time
  someone sees a browser that "is not available" reported as a failure.
- **The mid-run skip can leave a partial `--refresh` behind.** If the browser
  dies after the slop page is written, the skip is a pass but
  `browser-reference/slop.json` was already written. The "writes nothing" row of
  the contract table is stated for the four decline paths that happen before any
  write, and the doc's ordering (read the informational block, judge the keys,
  commit both files) is what covers the partial case in practice - but the table
  does not claim the mid-run path writes nothing, and someone could read it that
  way.
- **The guard's asymmetry is deliberate and worth a second opinion.** The launch
  treats *every* refusal as environmental; the page work treats only a matched
  death as environmental. If a reviewer wants the page half as broad (or as
  narrow) as the launch half, it is a one-line change in the `catch`.
- **The registration comment says the file list is derived, so the brief's
  "update the file list" step turned into a content pin instead.** That reads as
  a deviation on paper; the alternative was adding a duplicate list entry for a
  list that is generated from the directory, which would have been a lie about
  how `DOC_FILES` works. The new test does the job the brief wanted (the doc is
  registered, and it stays registered in a way that fails when it drifts), and
  the membership falsification above is the evidence for it.
- **The SKILL.md line goes where no verb owns it.** The doc is a maintainer's
  contract, not a verb's reference, so it is a paragraph at the end of the
  Workflow section rather than a row in the Commands table. A reviewer who
  wants every reference reachable from a verb row should say so.
- **The report is filed in its own commit** (`v3-5: task report`), exactly as
  V3-1 through V3-4 did: a file cannot contain the hash of the commit it is part
  of.

## Commit hashes

`a05550d` - `v3-5: the browser-validation contract written down, and a missing
browser binary skips like a missing install`

Four files, +279/-8: the new doc (187 lines), the runner's Step 0 fix (+54/-8),
the docs-consistency registration (+44), one line in `SKILL.md`.
# The rendered-page probe: the page as a first-class input

`detect` reads source files and never opens a browser. The probe is the other
half: a self-contained function that runs inside the rendered page, reads it
once, changes nothing, and returns one JSON result. `tastecheck detect
--probe-file result.json` folds that result into the detector's findings, so
the rendered page becomes an input with the same guarantees as code: the same
finding shape, the same `--json` and SARIF emitters, the same exit codes.

Provenance: the probe is unslop-anything's DOM probe, forked rename-only to
`scripts/engine/probe.js`; `tastecheck probe` prints it with this protocol. It
reads the page and changes nothing. **A hit is a lead - confirm it on the
screen.**

## When to run it

Whenever a browser can look: the agent's browser tools, the DevTools console on
a locally served build, or a manual paste into a page you have open. No browser
is launched by the skill and nothing is scanned by `tastecheck probe` itself -
the command only prints the snippet and the protocol, so a session without a
browser loses nothing that the code path promised. When no browser is
available, say so under Not checked and mark the computed-style reads
estimated, the way [limits.md](limits.md) prescribes; the probe is opt-in and
its absence is never a failure of the scan.

## The protocol

1. **One run, one JSON.** The probe reads one root at one viewport in one
   appearance, and returns one object. Every run gets its own file, named for
   what it was: `home-375-light.json`, `home-375-dark.json`,
   `home-1280-zoom.json`.
2. **Four widths, light first:** 375, 768, 1280 and 1920 px wide - the same
   four the rendered pass in [limits.md](limits.md) captures - so the phone
   fold, the tablet reflow, the desktop read and the wide screen are each
   measured, not guessed.
3. **Dark-mode second run:** every width again in dark mode. Dark themes fail
   differently (hard-coded light text, missed tokens), and a light-only pass
   says nothing about them.
4. **200% zoom** on the screen that holds the main action: the check for text
   that does not scale, layout that clips, and controls that overlap when the
   user's text is large.
5. **Confirm on screen.** The probe reads; it does not judge. A hit is a lead
   - look at the element on the screen, in context, before it becomes a
   finding in a report.

## Capturing a run

`tastecheck probe` prints the snippet and the protocol, and exits 0; it scans
nothing. Then:

1. Open the page at the width and appearance the run is for.
2. Paste the snippet into the console. It defines
   `window.tastecheckProbe(options)` and touches nothing else.
3. Call it and copy the JSON:

   `copy(window.tastecheckProbe({ vocab: ["your-project-words"] }))`

   - `root` - a CSS selector to measure instead of the whole page. Default:
     the open dialog, else the body. Point it at one screen when the page is a
     long one; the finding's viewport citation tells you which run a hit came
     from.
   - `vocab` - project words that must not appear in the shipped copy
     (strings). The probe's own vocabulary (TODO, TBD, lorem ipsum, mock-up,
     assumption) is always watched.
   - `minTarget` - the smallest pointer target in px the run charges under
     (default 24).
4. Save the JSON to the run's file. In the DevTools console, `copy(...)` puts
   the last expression's JSON on the clipboard; otherwise assign it to a
   variable and copy it out by hand. One JSON per file, exactly as returned -
   `--probe-file` refuses anything that is not one run's output, naming the
   file and the problem.

## Feeding it back

`tastecheck detect --probe-file home-375-light.json` folds the run in:

- **Exit codes are the same contract.** Findings (probe-sourced or code) at or
  above `--fail-on` exit 2; a clean run exits 0; a file that is not probe
  output exits 1 naming the file and what is wrong with it.
- **`--json` marks the source.** Every probe finding carries
  `"source": "browser"` and the run's `"viewport"`, cites the probe file it
  came from (line 1 - the whole file is the one record), and carries the same
  rule, family, severity, message and fix fields a code finding carries.
- **SARIF marks it too.** Probe results carry `properties.source: "browser"`
  with the viewport, and the log's driver declares the probe ids, so every
  result resolves the way a code result does.
- **Merge with a source scan** by passing paths alongside the flag:
  `tastecheck detect src/ --probe-file home-375-light.json`. Code findings and
  probe findings land in one result, and one exit code covers both.

A probe id is not a registry rule: `list-rules` does not print one, and a probe
finding cannot be waived or ignored yet - a false lead is dismissed on the
screen, not silenced in config.

## What a run's keys become

The probe returns informational counts (`viewport`, `controls`, `sizes`, and a
tooltip split that is all correct use) that carry no finding: a healthy page
still reports them. The rest map to findings under these probe-sourced ids:

| Probe key | Finding id | Family | Severity | One finding per |
|---|---|---|---|---|
| `noName` | `probe:unnamed-control` | a11y | noticeable | unnamed control |
| `small` | `probe:small-target` | a11y | noticeable | undersized control |
| `positiveTabindex` | `probe:positive-tabindex` | a11y | minor | run (the count) |
| `imgNoAlt` | `probe:image-no-alt` | a11y | noticeable | run (the count) |
| `h1` | `probe:heading-structure` | a11y | minor | run, when the count is not 1 |
| `dupNames` | `probe:duplicate-name` | a11y | minor | duplicated name |
| `clickableNonControls` | `probe:clickable-non-control` | a11y | noticeable | clickable non-control |
| `clipped` | `probe:clipped-text` | a11y | noticeable | clipped text |
| `pageOverflow` with `overflowOffenders` | `probe:page-overflow` | native-fit | noticeable | run (offenders ride as the evidence) |
| `meaningAlone` | `probe:color-only-meaning` | a11y | noticeable | color-only group |
| `tooltips.insideControl` | `probe:tooltip-inside-control` | a11y | minor | run (the count) |
| `tooltips.total - onControl - insideControl` | `probe:tooltip-off-control` | a11y | minor | run (the count) |
| `smallText` | `probe:tiny-text` | a11y | noticeable | run (the count) |
| `contrastFails` | `probe:low-contrast` | a11y | noticeable | contrast record |
| `contrastUnchecked` | `probe:contrast-unchecked` | a11y | minor | run (the count) |
| `copy` | `probe:vocab-in-copy` | copy | noticeable | phrase |
| `questionsInCopy` | `probe:question-in-copy` | copy | minor | question |

The ids are provisional by design: the registry's own browser-dependent rules
- the eighteen [limits.md](limits.md) records - keep their registry names
for the matchers that already read this same probe data, and these `probe:`
ids stay probe-sourced until then. The registry's counts are untouched by
any of this: those eighteen are implemented, and since Task V2-13 the
registry carries no TODO stub at all.

## What the probe cannot see

- One state per run. Hover, focus, error, loading and keyboard-open states
  each need their own run; a single pass says nothing about them.
- What the probe cannot read behind text. A gradient or image behind text
  makes the contrast read unchecked, not failed - the count says so honestly,
  and the screen settles it.
- The network and the console. A broken image that still renders, a script
  error that emptied a list: the probe sees the result, not the cause.
- Anything it did not run against. A clean run on one width in one appearance
  is one clean run, not a clean page. That is what the other runs in the
  protocol are for.

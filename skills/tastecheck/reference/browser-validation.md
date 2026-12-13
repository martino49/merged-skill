# The browser validation: the probe against a real browser

`test/browser-validation.mjs` is the one place the repo measures the probe
somewhere other than the DOM shim. It opens the two test pages in a real
chromium, runs the same probe against them, and compares the capture with a
committed reference. It is opt-in: without a browser on the machine it prints a
named skip and exits 0, and `npm test` never invokes it.

Why it exists at all: the shim (`test/dom-shim.js`) has no layout engine. It
hands the probe whatever rects and computed styles its fixtures declare, so a
probe change that only shows up in a real browser - CSS parsing, layout,
inherited computed values - passes the whole suite and never shows. This
harness is how that hole gets closed, and this doc is the contract it keeps.
It is written for whoever maintains the skill, not for whoever uses it: the
protocol a *user* of the probe follows is
[rendered.md](rendered.md), and what the detector cannot see at all is
[limits.md](limits.md).

## How it is run

| command | what happens |
| --- | --- |
| `TASTECHECK_BROWSER=1 node test/browser-validation.mjs` | the run: launch, capture, compare |
| `npm run test:browser` | the same command through package.json |
| `node test/browser-validation.mjs --refresh` | re-capture the references instead of comparing |

The environment variable is the switch. Unset means the runner does not even
try to resolve playwright, which is why every path below it stays a pass.

Playwright is resolved with a dynamic `import` behind that flag and appears in
no manifest. That is the whole of the zero-dependency argument: a contributor
who never sets the variable never loads the module, a contributor who does set
it and has no playwright gets the named skip, and `package.json` keeps an empty
`dependencies` and `devDependencies` because the browser path is not a
dependency of the test suite. `npm test` runs `node --test test/`, which never
touches `test/browser/` or this runner.

## The skip contract

Every way this run can decline is a pass: exit 0, a message that names the
reason, and nothing written to disk.

| condition | stdout (first line) | exit | writes |
| --- | --- | --- | --- |
| `TASTECHECK_BROWSER` unset | `browser validation skipped (TASTECHECK_BROWSER not set)` | 0 | nothing |
| env set, playwright unresolvable | `browser validation skipped (playwright not installed)` | 0 | nothing |
| env set, no browser who will launch | `browser validation skipped (playwright browser not available)` | 0 | nothing |
| env set, references missing, no `--refresh` | `no reference captures yet — run --refresh with a browser` | 0 | nothing |

The third row is the state a `npm i -D playwright` without the browser download
leaves behind: the package resolves, the machine has no chromium. It gets the
same clean skip as no browser at all, because it is the same population - a
contributor with no browser on the machine gets the same green as one with it.
The reason Playwright gave is printed on its own line under the skip, so a
maintainer is never left guessing which of "not installed" and "installed but
unlaunchable" they are looking at.

A browser that starts and then dies mid-run is the fourth reading of the same
fact, and lands on the same message. What does *not* land there is a real
failure: a probe error or a missing page file exits 1 with
`browser validation failed (...)` naming it, because the guard must not turn a
bug in the pages or the probe into a green suite.

## What a run does

1. Launch chromium and open one page at a time, at 1280x800 - the viewport the
   shim fixtures were built at, so any other size compares two different pages.
2. Inject `skills/tastecheck/scripts/engine/probe.js` and call
   `window.tastecheckProbe(options)` with the options the matching shim fixture
   was built with, so the two captures differ by environment alone. The slop
   page carries `root: body`, `minTarget: 24`, `vocab: ["seamless"]` and the
   probe's own `scriptErrors` test seam; the clean page carries `root: body` and
   `minTarget: 24`.
3. Compare the capture with the committed reference in
   `test/fixtures/probe/browser-reference/{slop,clean}.json`, and with the shim
   fixture it mirrors.
4. Print agreement per page and exit 0, or name every diverging key and exit 1.

With `--refresh` the captures are written to the reference directory instead of
compared against it, the directory is created if it needs to be, and the run
prints what it wrote. That is the only path that writes anything.

## What "pass" means: key-level agreement, never byte-identity

A probe result is a bag of keys: arrays, counts, objects. A key *carries
entries* when it holds something a reader would act on - a non-empty array, a
non-zero count, a non-empty string, a non-empty object. `viewport: [1280, 800]`
carries entries; `clipped: []` and `imgNoAlt: 0` do not.

Two captures **agree** on a key when both agree it carries entries, or both
agree it is empty. A key that exists on one side only is a shape change and is
always a divergence. Numbers are never compared: they are printed as
information, because byte-identical numbers between a layout engine and a
fixture-declared rect are impossible, and this harness does not claim them.

That reading is forced by the shim, not chosen for convenience: the shim has no
layout engine, so a browser capture can never be byte-identical to a shim
fixture. A pass therefore says "the same keys are peopled on both sides", which
is a real check - a probe that stops firing on something, or starts firing on
something new, shows as a divergence.

Two comparisons run, deliberately, and carry different weight:

| comparison | weight | why |
| --- | --- | --- |
| capture vs committed reference | the gate: a divergence exits 1 | catches a browser or playwright change, and a probe change only a browser sees |
| capture vs shim fixture | printed as `- informational`, never the exit code | a shim drift is a lead for a person to read, not something a CI gate can honestly enforce while the shim has no layout engine |

The key most likely to disagree on a first real run is `pageOverflow`, for a
reason worth knowing before it surprises anyone: `slop.html` carries
`overflow-x: hidden` on `<html>` (the shim fixture has it, for the `in-scroller?`
label suffix), and a browser may report the clipped viewport width instead of
the 1400px content width - so `pageOverflow` can read 0 while
`overflowOffenders` still names `.wide` and `p.body-text`. That is the browser
being right and the page being unhelpful; the honest fix is to drop the style
attribute from the page, after which the key reads 120 as the shim fixture does.
Keys that depend on real advance widths (`stragglers`, `lineLengths`) are the
other candidates, and a divergence there is a person's judgement, not a
regression.

## The manual route for a contributor with no Playwright

No one needs Playwright to produce a reference. The pages are static files and
the probe is a paste-in snippet, so any browser does it:

1. Open `test/browser/slop.html` (or `test/browser/clean.html`) in any browser.
   Both are test-only assets, one screen each, inline CSS, no external assets.
2. Get the probe: `node skills/tastecheck/scripts/cli.js probe` prints the
   snippet and its protocol. Paste the snippet into the console. It defines
   `window.tastecheckProbe(options)` and touches nothing else.
3. Call it with the same options the runner uses for that page and copy the
   JSON, one run per file:

   ```js
   copy(window.tastecheckProbe({ root: 'body', minTarget: 24, vocab: ['seamless'], scriptErrors: ["Uncaught TypeError: Cannot read property 'foo' of undefined at app.js:42"] }))
   ```

   The clean page takes `{ root: 'body', minTarget: 24 }` and nothing else.
4. Save it as the reference for that page:
   `test/fixtures/probe/browser-reference/slop.json` or `clean.json`, exactly
   as returned - one run's output per file, the same rule `--probe-file`
   enforces for a captured run.

Two honesty notes on the hand route. The options matter: `scriptErrors` rides
the probe's own test seam and is what keeps that key comparable between the
shim and a browser, because the probe is injected after navigation and a
load-time error is unobservable on the page either way. And a browser window is
not 1280x800 on demand: a hand capture at any viewport still *agrees* on
`viewport` (it carries entries on both sides) but can differ on the keys that
depend on layout, so whoever captures a reference by hand re-reads the
`browser vs shim fixture - informational` block and judges the keys it names.
A hand capture is a reference for a machine with no Playwright, not a shortcut
past that judgement.

## Where the references stand

`test/fixtures/probe/browser-reference/` is **not committed**: no Playwright is
installed on the machine this was written on, and the repo's zero-dependency
rule forbids installing one to make a commit. Until the first
Playwright-equipped run, the honest live behaviour is the third skip path above.

The first run with Playwright writes them, in this order:

1. `npm i -D playwright` locally - never in the repo. `git status` must stay
   clean of the dependency and `package.json` must keep its empty
   dependencies.
2. `TASTECHECK_BROWSER=1 node test/browser-validation.mjs --refresh`, then read
   the two `browser vs shim fixture - informational` blocks. They are the point
   of the harness: every key named there is a browser/shim difference a person
   has to judge, against the predictions the V3-4 task report lists.
3. Inspect both JSONs - the slop page must fire the keys the shim slop fixture
   fires, the clean page none - then commit the two files.
4. Re-run without `--refresh`: it must print
   `browser validation: every capture agrees with its reference` and exit 0. A
   divergence means the pages, the browser or the probe changed since the
   capture, and re-reading the named keys comes before refreshing, because a
   refresh makes any divergence disappear by fiat.

No CI job runs this today, and none should until it is wanted: the zero-dep job
in `.github/workflows/ci.yml` proves the suite runs with no `node_modules`
present, which is exactly what a browser-installing job would break. The day
one is added, it installs Playwright in that job only and runs the same
command - never a manifest, never an install step in front of `npm test`.

Until then, and after it, the suite does not depend on any of this: without
references the runner prints the named skip and exits 0, and `npm test` never
invokes it.
# The limits: what the detector cannot see

`detect` reads source files. It never runs the app, opens a browser, or looks at a screen. This doc says where that stops being enough, and what to do instead.

Provenance: the fork's engine reads source files, while impeccable's spec carries browser-executed rules among its 62. This doc records the gap between the two so a review never claims a check it did not run.

## What the detector cannot see

It reads code, not screens. Every question that needs a rendered page is outside it:

- Contrast as computed. The ratio between rendered text and what is actually behind it depends on what draws beneath: an image, a translucent layer, a gradient. `gray-on-color` reads two colors out of the source and approximates; the computed read, `low-contrast`, is a registered TODO with no matcher.
- Computed font size: what the user's text-size setting and browser zoom turn a declared size into. `fixed-text-size` reads the declaration only, and `tiny-text` and `undersized-ui-text` are registered TODOs.
- Occlusion: one element covering another, text under a sticky bar or the keyboard, a toast over a focused input. `text-occlusion` is a registered TODO.
- Layout at a real viewport: reflow at 375 and at 1920, clipping at 200% zoom, a line that runs long, padding that is too tight, justified text, a heading crowded against the block above it, cards flush against the scroller edge, a column that stretches the first viewport. `line-length`, `text-overflow`, `cramped-padding`, `body-text-viewport-edge`, `tight-leading`, `justified-text`, `straggler`, `unbalanced-heading`, `heading-rhythm`, `edge-flush-cards` and `first-viewport-column-overflow` are registered TODOs.
- Whatever only exists at runtime: a broken image (`broken-image`), an uncaught script error (`script-error`), content left invisible until a script reveals it (`content-hidden-at-rest`), a failed load drawn as an empty list. The last one is critical on sight and has no rule at all; the registry lists it as a TODO rather than scanning for it.

A registered TODO is a gap with a name, not a finding. It never fires, so a clean run carries no evidence about it either way. A rule id named in a report resolves in the registry, or it is not a rule.

## Where the registry stands

`node <skill-dir>/scripts/cli.js list-rules --all` prints the whole registry, one row per rule: the 45 rules forked from unslop-anything and the 38 impeccable ports implemented in place, each with its family, severity, platforms and fix, then the 22 impeccable ids still registered without a matcher, flagged `TODO (no matcher yet)`. `--json` gives the same in machine-readable form.

The impeccable engine this port came from carried 62 rules, including ones that need a browser to execute. Ours runs the code-level subset. Every one of those 62 ids is registered so a report can name one honestly, and each stays visibly marked. Among the unimplemented ones, the browser-dependent rules are the rendered-page rules listed above; the code-level ones that simply have no matcher yet are the four `design-system-*` token checks, which need a DESIGN.md palette, radius scale, type ramp and face list the engine does not read. `node <skill-dir>/scripts/cli.js list-rules --all` is the live list of which are still TODO. A port that does fire is an approximation: it matches the source shapes that produce the tell (a hex pair that will render low-contrast, a fixed pixel size, a tracked uppercase label a reader would call an eyebrow, a printed em-dash density), and the rendered page stays the authority.

The copy and chrome ports (batch 3) read further from the source than the visual ones do, so their limits are worth stating plainly. `kicker-above-heading` and `hero-eyebrow-chip` charge an element whose own class list or inline style states tiny, tracked and uppercase, directly above a heading; a label that takes its shape from a stylesheet class the element only names goes unreported. `numbered-section-labels` needs the file to carry the pattern - one numbered label beside a heading is not the tell the spec describes. `marketing-buzzword` reads two-word-and-longer cliches and leaves the bare generic verbs ("unlock", "seamless") to a reviewer, because they turn up in ordinary product copy - "deep dive", "dive deep", "delve into" and "built to scale" ride with the reviewer for the same reason, since ordinary engineering documentation uses them. `theater-slop-phrase` fires only where the word is doing dismissive work, never on a literal theater. `repeated-container-text` counts literal text nodes inside one container, so a string wired through a prop or a slot never repeats in source and is not counted, and table structure never feeds the count at all: a column of the same status value across three rows is a data table reporting a fact, not a label wired into every slot of a template. `codex-grid-background` reads the codex recipe itself - two hairline gradient layers tiled by a fixed pixel cell - with its carve-out read off the class and the inline style, never an aria-label, a data attribute or an id - and `shape-assembled-illustration` reads an inline SVG that is both hero-sized and built from eight or more primitives, with icons and charts carved out by name.

Batch 4 (the eight remaining self-contained static rules) states its own limits the same way:

- `em-dash-overuse` counts em-dashes over the file's text nodes and fires only at the spec's own saturation - eight or more, near one per 500 characters of body text - so a long article that uses a few is not charged. It is one finding per file, on the densest run, because the tell is the density and not the dash. Comments, scripts, styles and code samples are carved out, so a `--flag` in a code block is not a dash an author typed.
- `aphoristic-cadence` counts the spec's two shapes - a short rebuttal sentence after another sentence in the same run, and a "Not a X. A Y." contrast pair - and fires only once the file carries three or more. A bare noun phrase led by a rebuttal word is required; "No bugs remain in the parser." is a full sentence wearing the same first word and is not the tell.
- `italic-serif-display` reads an italic register and a serif display face on the primary hero headline: an h1 or h2, a display-size line, or a hero-named element. A stylesheet that only names the class the hero carries goes unreported, the same documented under-read the chrome ports make, and the spec's editorial carve-out is left to the reviewer.
- `blinking-cursor` needs the caret shape and the blink on the same element, inside a hero or landing section. A caret in a real field, an editable region, or a code sample is carved out; those draw their own caret.
- `extreme-negative-tracking` fires at or past -0.05em on body copy and `wide-tracking` past 0.05em on body copy, both scoped to body elements or body-named classes and selectors. Headings and display lines are out of scope, which is what keeps tight display type and short uppercase labels from being charged - the spec's own carve-out for wide tracking is read as the batch-3 label read, so a label the author typed in capitals is exempt too.
- `buried-raster` reads the two shapes in one chunk: a raster under a gradient wash at or above 0.9 alpha, or a raster the same element or rule draws at near-zero opacity (above zero and at most 0.15). An exact zero is a reveal's starting point and is left to the reviewer; a tint below the 0.9 line and a blend mode stay quiet.
- `clipped-overflow-container` pairs a clipping element with a positioned descendant whose placement escapes its box - `top-full` and its siblings, a negative inset, or an absolute position at 100%. An image or a slide track placed `absolute inset-0` inside a cropper or a carousel is the normal pattern and is not charged. The rule is advisory, because which layer needed to escape is a judgement a source read cannot make.

The detector skips build output, dependency folders, test and story files, and files over 1,000,000 characters, so a clean run is not a clean repo.

## What the agent does instead: the rendered pass

Computed-style questions are answered by looking at the running product. When the run can reach a browser or a device, capture the screenshots, then check them by eye and with the values the browser itself reports:

1. **Capture.** Web: light and dark at 375, 768, 1280 and 1920 px wide, plus 200% browser zoom on the screen that holds the main action; check 320 px for clipping, which is critical on sight. Mobile: simulator, emulator or device, light and dark, at the largest text size.
2. **Measure.** Contrast at 4.5:1 for body text and 3:1 for large text and meaningful icons, in light and dark; the text size the user actually gets; touch targets at 44pt on iOS, 48dp on Android, and 24 by 24 CSS pixels on the web (44 for primary targets); nothing clipped at the largest size or 200% zoom; nothing occluded under a bar, a keyboard, or the notch. The browser's own computed values, the devtools contrast readout or `getComputedStyle` for the rendered size, beat an estimate.
3. **Report.** A rendered check you ran is a finding with its screenshot as evidence. A rendered check you could not run goes under Not checked, worded "not verified", never as a pass: the detector's silence is not evidence either way. When no browser or device is available, say so once where the report states how it was reviewed, and mark the computed-style dimensions estimated: Native fit, States and input and Access carry a `~` on a code-only review, as [critique.md](critique.md) describes.

After a treatment this pass is the verification: re-render every changed screen at every size, appearance and text size the product supports, and tap or tab through every changed control before calling it done.

## What the detector will never do

- Profile. Lag, scroll smoothness, re-render churn, battery: nothing in code proves any of them. Score performance from what was measured; a static read says "Not profiled."
- Run the app. No build, no server, no browser. It reads the files it is given.
- Judge taste. Whether the result is beautiful, or right for this product, is the agent's call and the user's. The registry names tells; it has no opinion.

The rest of the rules are the ones that do not bend, in [../SKILL.md](../SKILL.md).

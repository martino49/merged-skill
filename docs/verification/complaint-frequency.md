# Complaint frequency

What the detector currently complains about, and how often, measured over 6 input(s) on 2026-12-14.
This is the ranking V3-8 and the rest of the growth queue are picked from: a rule that fires
here has a number, and a rule that never fires has a zero.

## How this was produced

```
node scripts/corpus.mjs test/fixtures/web vendor/unslop/skills/unslop-anything C:\Users\ADMIN\Documents\campus-website C:\Users\ADMIN\Documents\POS-System C:\Users\ADMIN\Documents\blogsmith --probe test/fixtures/probe/slop-result.json --note test/fixtures/web = the repo's own web fixtures (slop, clean, universal) --note vendor/unslop/skills/unslop-anything = upstream unslop's own skill source: its detector script --note C:\Users\ADMIN\Documents\campus-website = a real local project: a small static school site (9 source files) --note C:\Users\ADMIN\Documents\POS-System = a real local project: a point-of-sale app (60 source files) --note C:\Users\ADMIN\Documents\blogsmith = a real local project: a blog publishing pipeline (16 source files) --note test/fixtures/probe/slop-result.json = a committed DOM-probe capture of the slop fixture page (browser-sourced, no code scanned) --out docs/verification/complaint-frequency.md
```

`scripts/corpus.mjs` runs `tastecheck detect --json` over each path and folds each
`--probe` capture in through the detector's own `--probe-file`. The detector exits 2 when it
finds something; that is the data, so the script counts it as success and only fails on a real
error (exit 1: unscanable target, bad probe file, unreadable files). Rerun the command above
to regenerate this page.

## The corpus

Exactly what was measured. Each input's "what it is" comes from the `--note` it was given,
because a path naming a directory one machine happens to hold says nothing about the web:

| input | kind | files scanned | findings | what it is |
| --------------------------------------- | ----- | ------------- | -------- | ----------------------------------------------------------------------------------------- |
| test/fixtures/web                       | path  | 89            | 81       | the repo's own web fixtures (slop, clean, universal)                                      |
| vendor/unslop/skills/unslop-anything    | path  | 4             | 24       | upstream unslop's own skill source: its detector script                                   |
| C:\Users\ADMIN\Documents\campus-website | path  | 9             | 19       | a real local project: a small static school site (9 source files)                         |
| C:\Users\ADMIN\Documents\POS-System     | path  | 60            | 24       | a real local project: a point-of-sale app (60 source files)                               |
| C:\Users\ADMIN\Documents\blogsmith      | path  | 16            | 5        | a real local project: a blog publishing pipeline (16 source files)                        |
| test/fixtures/probe/slop-result.json    | probe | 0             | 32       | a committed DOM-probe capture of the slop fixture page (browser-sourced, no code scanned) |

## Ranked rules

| # | rule | findings | severity | inputs |
| -- | ---------------------------- | -------- | ---------- | ------ |
| 1  | template-punctuation         | 10       | minor      | 2      |
| 2  | hover-only                   | 9        | minor      | 3      |
| 3  | placeholder-label            | 6        | noticeable | 1      |
| 4  | sparkle-icon                 | 6        | minor      | 1      |
| 5  | ai-color-palette             | 5        | noticeable | 1      |
| 6  | oops-error                   | 5        | noticeable | 2      |
| 7  | buzzword-copy                | 5        | minor      | 2      |
| 8  | cramped-padding              | 4        | noticeable | 1      |
| 9  | aphoristic-cadence           | 4        | minor      | 1      |
| 10 | placeholder-content          | 3        | noticeable | 1      |
| 11 | side-tab                     | 3        | noticeable | 2      |
| 12 | skipped-heading              | 3        | noticeable | 2      |
| 13 | slop-gradient                | 3        | noticeable | 2      |
| 14 | wide-tracking                | 3        | noticeable | 1      |
| 15 | bounce-easing                | 3        | minor      | 2      |
| 16 | dark-glow                    | 3        | minor      | 2      |
| 17 | default-font                 | 3        | minor      | 2      |
| 18 | em-dash-overuse              | 3        | minor      | 2      |
| 19 | numbered-section-labels      | 3        | minor      | 1      |
| 20 | overused-font                | 3        | minor      | 2      |
| 21 | reduced-motion               | 3        | minor      | 1      |
| 22 | repeated-container-text      | 3        | minor      | 3      |
| 23 | status-dot                   | 3        | minor      | 2      |
| 24 | tracked-caps-label           | 3        | minor      | 1      |
| 25 | transition-all               | 3        | minor      | 2      |
| 26 | buried-raster                | 2        | noticeable | 1      |
| 27 | extreme-negative-tracking    | 2        | noticeable | 1      |
| 28 | focus-removed                | 2        | noticeable | 1      |
| 29 | gradient-text                | 2        | noticeable | 2      |
| 30 | gray-on-color                | 2        | noticeable | 1      |
| 31 | nested-cards                 | 2        | noticeable | 1      |
| 32 | probe:vocab-in-copy          | 2        | noticeable | 1      |
| 33 | decorative-pulse             | 2        | minor      | 1      |
| 34 | glow-shadow                  | 2        | minor      | 1      |
| 35 | gpt-thin-border-wide-shadow  | 2        | minor      | 1      |
| 36 | kicker-above-heading         | 2        | minor      | 1      |
| 37 | marketing-buzzword           | 2        | minor      | 1      |
| 38 | shape-assembled-illustration | 2        | minor      | 2      |
| 39 | theater-slop-phrase          | 2        | minor      | 1      |
| 40 | all-caps-body                | 1        | noticeable | 1      |
| 41 | body-text-viewport-edge      | 1        | noticeable | 1      |
| 42 | border-accent-on-rounded     | 1        | noticeable | 1      |
| 43 | broken-image                 | 1        | noticeable | 1      |
| 44 | clickable-div                | 1        | noticeable | 1      |
| 45 | content-hidden-at-rest       | 1        | noticeable | 1      |
| 46 | drawer-nav                   | 1        | noticeable | 1      |
| 47 | flat-type-hierarchy          | 1        | noticeable | 1      |
| 48 | img-no-alt                   | 1        | noticeable | 1      |
| 49 | justified-text               | 1        | noticeable | 1      |
| 50 | low-contrast                 | 1        | noticeable | 1      |
| 51 | marquee                      | 1        | noticeable | 1      |
| 52 | monotonous-spacing           | 1        | noticeable | 1      |
| 53 | oversized-h1                 | 1        | noticeable | 1      |
| 54 | probe:clickable-non-control  | 1        | noticeable | 1      |
| 55 | probe:clipped-text           | 1        | noticeable | 1      |
| 56 | probe:color-only-meaning     | 1        | noticeable | 1      |
| 57 | probe:image-no-alt           | 1        | noticeable | 1      |
| 58 | probe:low-contrast           | 1        | noticeable | 1      |
| 59 | probe:page-overflow          | 1        | noticeable | 1      |
| 60 | probe:small-target           | 1        | noticeable | 1      |
| 61 | probe:tiny-text              | 1        | noticeable | 1      |
| 62 | probe:unnamed-control        | 1        | noticeable | 1      |
| 63 | script-error                 | 1        | noticeable | 1      |
| 64 | template-theme               | 1        | noticeable | 1      |
| 65 | text-occlusion               | 1        | noticeable | 1      |
| 66 | text-overflow                | 1        | noticeable | 1      |
| 67 | tight-leading                | 1        | noticeable | 1      |
| 68 | tiny-text                    | 1        | noticeable | 1      |
| 69 | undersized-ui-text           | 1        | noticeable | 1      |
| 70 | unvirtualized-list           | 1        | noticeable | 1      |
| 71 | blinking-cursor              | 1        | minor      | 1      |
| 72 | breadcrumbs-in-app           | 1        | minor      | 1      |
| 73 | clipped-overflow-container   | 1        | minor      | 1      |
| 74 | codex-grid-background        | 1        | minor      | 1      |
| 75 | cream-palette                | 1        | minor      | 1      |
| 76 | glass-everywhere             | 1        | minor      | 1      |
| 77 | hard-offset-shadow           | 1        | minor      | 1      |
| 78 | hero-eyebrow-chip            | 1        | minor      | 1      |
| 79 | hover-no-focus               | 1        | minor      | 1      |
| 80 | icon-tile                    | 1        | minor      | 1      |
| 81 | icon-tile-stack              | 1        | minor      | 1      |
| 82 | invented-stat                | 1        | minor      | 1      |
| 83 | italic-serif-display         | 1        | minor      | 1      |
| 84 | organic-clip-path            | 1        | minor      | 1      |
| 85 | probe:contrast-unchecked     | 1        | minor      | 1      |
| 86 | probe:duplicate-name         | 1        | minor      | 1      |
| 87 | probe:positive-tabindex      | 1        | minor      | 1      |
| 88 | probe:question-in-copy       | 1        | minor      | 1      |
| 89 | probe:tooltip-off-control    | 1        | minor      | 1      |
| 90 | pulsing-dot                  | 1        | minor      | 1      |
| 91 | radial-halo                  | 1        | minor      | 1      |
| 92 | radial-spotlight-glow        | 1        | minor      | 1      |
| 93 | repeating-stripes-gradient   | 1        | minor      | 1      |
| 94 | straggler                    | 1        | minor      | 1      |

Totals: 94 distinct rule(s), 185 finding(s), 178 file(s) scanned.

## What this does not measure

- This is a frequency count of what the **current** detector reports, not of what is wrong with the code. A rule that does not exist yet cannot fire: a silent gap reads as a zero.
- Counts are findings (occurrences), not files. One rule firing 40 times in one file counts 40; the per-input table is where a single-file pile-up becomes visible.
- The corpus is not a sample of the web. It is one repo's fixtures, one vendored skill, and a few of one machine's own projects - so it measures those directories, and says nothing about anyone else's code.
- Probe captures are single rendered runs (a width, a theme, a zoom). A complaint that only shows at another viewport is still a zero here.
- A high count is a claim about the corpus, not a claim that the rule is worth writing next. Rarity in the corpus is not proof the complaint is rare in the world.

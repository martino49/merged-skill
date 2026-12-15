# Complaint frequency

What the detector currently complains about, and how often, measured over 7 input(s) on 2026-12-15.
This is the ranking V3-8 and the rest of the growth queue are picked from: a rule that fires
here has a number, and a rule that never fires has a zero.
**A zero below means "did not fire here" - it is never a claim that the complaint is not real.**

## How this was produced

```
node scripts/corpus.mjs test/fixtures/web vendor/unslop/skills/unslop-anything C:\Users\ADMIN\Documents\campus-website C:\Users\ADMIN\Documents\POS-System C:\Users\ADMIN\Documents\blogsmith C:\Users\ADMIN\Documents\TaskFlow-OS --probe test/fixtures/probe/slop-result.json --note "test/fixtures/web = the repo's own web fixtures (slop, clean, universal)" --note "vendor/unslop/skills/unslop-anything = upstream unslop's own skill source: its detector script" --note "C:\Users\ADMIN\Documents\campus-website = a real local project: a small static school site (9 source files)" --note "C:\Users\ADMIN\Documents\POS-System = a real local project: a point-of-sale app (60 source files)" --note "C:\Users\ADMIN\Documents\blogsmith = a real local project: a blog publishing pipeline (16 source files)" --note "C:\Users\ADMIN\Documents\TaskFlow-OS = a real local project: a local-first task manager (web Vite/React + Capacitor Android, 600 source files, carries a tastecheck context waiving icon-tile, glow-shadow and slop-gradient)" --out docs/verification/complaint-frequency.md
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
| --------------------------------------- | ----- | ------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| test/fixtures/web                       | path  | 97            | 93       | the repo's own web fixtures (slop, clean, universal)                                                                                                                                   |
| vendor/unslop/skills/unslop-anything    | path  | 4             | 24       | upstream unslop's own skill source: its detector script                                                                                                                                |
| C:\Users\ADMIN\Documents\campus-website | path  | 9             | 19       | a real local project: a small static school site (9 source files)                                                                                                                      |
| C:\Users\ADMIN\Documents\POS-System     | path  | 60            | 32       | a real local project: a point-of-sale app (60 source files)                                                                                                                            |
| C:\Users\ADMIN\Documents\blogsmith      | path  | 16            | 5        | a real local project: a blog publishing pipeline (16 source files)                                                                                                                     |
| C:\Users\ADMIN\Documents\TaskFlow-OS    | path  | 600           | 1543     | a real local project: a local-first task manager (web Vite/React + Capacitor Android, 600 source files, carries a tastecheck context waiving icon-tile, glow-shadow and slop-gradient) |
| test/fixtures/probe/slop-result.json    | probe | 0             | 32       |                                                                                                                                                                                        |

## Ranked rules

| # | rule | findings | severity | inputs |
| --- | ---------------------------- | -------- | ---------- | ------ |
| 1   | tracked-caps-label           | 557      | minor      | 2      |
| 2   | transition-all               | 171      | minor      | 3      |
| 3   | reduced-motion               | 91       | minor      | 2      |
| 4   | hover-scale                  | 82       | minor      | 1      |
| 5   | status-dot                   | 82       | minor      | 3      |
| 6   | decorative-pulse             | 79       | minor      | 2      |
| 7   | hover-only                   | 74       | minor      | 5      |
| 8   | decorative-blob              | 64       | minor      | 1      |
| 9   | focus-removed                | 57       | noticeable | 2      |
| 10  | placeholder-label            | 51       | noticeable | 2      |
| 11  | emoji-icon                   | 45       | minor      | 1      |
| 12  | glass-everywhere             | 40       | minor      | 2      |
| 13  | clickable-div                | 39       | noticeable | 2      |
| 14  | sparkle-icon                 | 38       | minor      | 2      |
| 15  | buzzword-copy                | 19       | minor      | 3      |
| 16  | pulsing-dot                  | 15       | minor      | 2      |
| 17  | gradient-text                | 13       | noticeable | 3      |
| 18  | overused-font                | 12       | minor      | 3      |
| 19  | template-punctuation         | 11       | minor      | 3      |
| 20  | unnamed-control              | 10       | noticeable | 2      |
| 21  | bounce-easing                | 10       | minor      | 3      |
| 22  | default-font                 | 10       | minor      | 3      |
| 23  | gpt-thin-border-wide-shadow  | 10       | minor      | 2      |
| 24  | oops-error                   | 9        | noticeable | 3      |
| 25  | dark-glow                    | 9        | minor      | 3      |
| 26  | ai-color-palette             | 7        | noticeable | 2      |
| 27  | nested-cards                 | 7        | noticeable | 2      |
| 28  | error-code-in-copy           | 5        | noticeable | 3      |
| 29  | extreme-negative-tracking    | 5        | noticeable | 2      |
| 30  | buried-raster                | 4        | noticeable | 2      |
| 31  | cramped-padding              | 4        | noticeable | 1      |
| 32  | aphoristic-cadence           | 4        | minor      | 1      |
| 33  | welcome-back                 | 4        | minor      | 1      |
| 34  | gray-on-color                | 3        | noticeable | 2      |
| 35  | hover-reveal                 | 3        | noticeable | 2      |
| 36  | img-no-alt                   | 3        | noticeable | 2      |
| 37  | placeholder-content          | 3        | noticeable | 1      |
| 38  | side-tab                     | 3        | noticeable | 2      |
| 39  | skipped-heading              | 3        | noticeable | 2      |
| 40  | slop-gradient                | 3        | noticeable | 2      |
| 41  | wide-tracking                | 3        | noticeable | 1      |
| 42  | accent-word                  | 3        | minor      | 1      |
| 43  | em-dash-overuse              | 3        | minor      | 2      |
| 44  | marketing-buzzword           | 3        | minor      | 2      |
| 45  | numbered-section-labels      | 3        | minor      | 1      |
| 46  | repeated-container-text      | 3        | minor      | 3      |
| 47  | probe:vocab-in-copy          | 2        | noticeable | 1      |
| 48  | entrance-everywhere          | 2        | minor      | 1      |
| 49  | glow-shadow                  | 2        | minor      | 1      |
| 50  | invented-stat                | 2        | minor      | 2      |
| 51  | kicker-above-heading         | 2        | minor      | 1      |
| 52  | kit-default-token            | 2        | minor      | 1      |
| 53  | shape-assembled-illustration | 2        | minor      | 2      |
| 54  | theater-slop-phrase          | 2        | minor      | 1      |
| 55  | vague-button                 | 2        | minor      | 1      |
| 56  | all-caps-body                | 1        | noticeable | 1      |
| 57  | body-text-viewport-edge      | 1        | noticeable | 1      |
| 58  | border-accent-on-rounded     | 1        | noticeable | 1      |
| 59  | broken-image                 | 1        | noticeable | 1      |
| 60  | content-hidden-at-rest       | 1        | noticeable | 1      |
| 61  | drawer-nav                   | 1        | noticeable | 1      |
| 62  | flat-type-hierarchy          | 1        | noticeable | 1      |
| 63  | justified-text               | 1        | noticeable | 1      |
| 64  | low-contrast                 | 1        | noticeable | 1      |
| 65  | marquee                      | 1        | noticeable | 1      |
| 66  | monotonous-spacing           | 1        | noticeable | 1      |
| 67  | oversized-h1                 | 1        | noticeable | 1      |
| 68  | probe:clickable-non-control  | 1        | noticeable | 1      |
| 69  | probe:clipped-text           | 1        | noticeable | 1      |
| 70  | probe:color-only-meaning     | 1        | noticeable | 1      |
| 71  | probe:image-no-alt           | 1        | noticeable | 1      |
| 72  | probe:low-contrast           | 1        | noticeable | 1      |
| 73  | probe:page-overflow          | 1        | noticeable | 1      |
| 74  | probe:small-target           | 1        | noticeable | 1      |
| 75  | probe:tiny-text              | 1        | noticeable | 1      |
| 76  | probe:unnamed-control        | 1        | noticeable | 1      |
| 77  | script-error                 | 1        | noticeable | 1      |
| 78  | template-theme               | 1        | noticeable | 1      |
| 79  | text-occlusion               | 1        | noticeable | 1      |
| 80  | text-overflow                | 1        | noticeable | 1      |
| 81  | tight-leading                | 1        | noticeable | 1      |
| 82  | tiny-text                    | 1        | noticeable | 1      |
| 83  | undersized-ui-text           | 1        | noticeable | 1      |
| 84  | unverified-claim             | 1        | noticeable | 1      |
| 85  | unvirtualized-list           | 1        | noticeable | 1      |
| 86  | zoom-disabled                | 1        | noticeable | 1      |
| 87  | animate-layout               | 1        | minor      | 1      |
| 88  | blinking-cursor              | 1        | minor      | 1      |
| 89  | breadcrumbs-in-app           | 1        | minor      | 1      |
| 90  | clipped-overflow-container   | 1        | minor      | 1      |
| 91  | codex-grid-background        | 1        | minor      | 1      |
| 92  | cream-palette                | 1        | minor      | 1      |
| 93  | hard-offset-shadow           | 1        | minor      | 1      |
| 94  | hero-eyebrow-chip            | 1        | minor      | 1      |
| 95  | hover-no-focus               | 1        | minor      | 1      |
| 96  | icon-tile                    | 1        | minor      | 1      |
| 97  | icon-tile-stack              | 1        | minor      | 1      |
| 98  | italic-serif-display         | 1        | minor      | 1      |
| 99  | organic-clip-path            | 1        | minor      | 1      |
| 100 | probe:contrast-unchecked     | 1        | minor      | 1      |
| 101 | probe:duplicate-name         | 1        | minor      | 1      |
| 102 | probe:positive-tabindex      | 1        | minor      | 1      |
| 103 | probe:question-in-copy       | 1        | minor      | 1      |
| 104 | probe:tooltip-off-control    | 1        | minor      | 1      |
| 105 | radial-halo                  | 1        | minor      | 1      |
| 106 | radial-spotlight-glow        | 1        | minor      | 1      |
| 107 | repeating-stripes-gradient   | 1        | minor      | 1      |
| 108 | straggler                    | 1        | minor      | 1      |

Totals: 108 distinct rule(s), 1748 finding(s), 786 file(s) scanned.

## What this does not measure

- **A zero means "did not fire here", never "not a real complaint".** Every zero in the ranking is a statement about this corpus and the rules in this build - a rule that does not exist yet, or a complaint no current rule can see, reads exactly like a clean one.
- This is a frequency count of what the **current** detector reports, not of what is wrong with the code. A rule that does not exist yet cannot fire: a silent gap reads as a zero.
- Counts are findings (occurrences), not files. One rule firing 40 times in one file counts 40; the per-input table is where a single-file pile-up becomes visible.
- The corpus is not a sample of the web. It is one repo's fixtures, one vendored skill, and a few of one machine's own projects - so it measures those directories, and says nothing about anyone else's code.
- Probe captures are single rendered runs (a width, a theme, a zoom). A complaint that only shows at another viewport is still a zero here.
- A high count is a claim about the corpus, not a claim that the rule is worth writing next. Rarity in the corpus is not proof the complaint is rare in the world.

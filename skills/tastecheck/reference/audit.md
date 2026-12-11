# The technical quality report: `audit`

`audit [screens, pages, or path]` checks what is measurable and verifiable in the implementation and documents it. It fixes nothing; `treat` fixes. It is the technical half of a "review only" run and runs alongside `critique` whenever the user asks for a technical pass.

Provenance: the five dimensions and their 0 to 4 scoring come from impeccable's `audit` playbook; the dimensions below are re-cut onto this engine's own rule families, and the evidence discipline is unslop-anything's. One voice.

## What the audit checks that a critique does not

`critique` judges the design. `audit` checks the implementation behind it: can the code carry the design at the sizes, platforms, and states it ships at. The two share one rule: a check you did not run is not a pass, and anything you could not verify from code is "not verified", never a defect.

Every dimension below names its rule family. The families are the engine's own: `looks-generated`, `tasteful-default`, `truthfulness`, `native-fit`, `a11y`, `motion`, `copy`. `node <skill-dir>/scripts/engine/detect.js <dirs> --json` prints the findings; `node <skill-dir>/scripts/engine/list-rules.js --all` prints the whole registry, one row per rule with its family, severity, and fix. A rule id in the report resolves there or it is not a rule.

## 1. Accessibility

The `a11y` family, plus `copy` where the label is the accessible name.

What you check:

- Controls a keyboard can reach but not see the focus of, or see but not reach: `focus-removed`, `hover-no-focus`, `hover-only`, `clickable-div`.
- Text that does not scale: `fixed-text-size`, `zoom-disabled`, and clipping at 200% zoom or the largest text size, which is critical on sight.
- Names, labels, and order: `img-no-alt`, `placeholder-label`, `all-caps-body` as body copy, `gray-on-color` and the other rendered-contrast reads the ports carry.
- Touch targets at least 44pt on iOS, 48dp on Android, and 24 by 24 CSS pixels on the web (44 for primary targets), padding and hit areas included.

Score 0 to 4: 0 inaccessible (fails WCAG A), 1 major gaps, 2 partial, 3 good (AA mostly met), 4 excellent (AA fully met, approaching AAA). A rendered check happens on web when a browser can look; on native, the source-level checks run and the screen reader pass is "not verified" unless it was actually run.

## 2. Native fit

The `native-fit` family: does the product behave the way its platform's users expect.

What you check:

- Phone-shaped web habits in an app: `drawer-nav`, `breadcrumbs-in-app`, `back-gesture`, `hover-only`, `keyboard-cover`, `safe-area-off`.
- Lists that will not scale: `unvirtualized-list`.
- The platform's own system used, not imitated: navigation as the platform expects it (tabs for three to five peers, push for drilling in, sheets for side tasks; real links and a working back button on the web), system controls, system text styles.
- The platform's design tokens, not hand-rolled values: the `design-system-font`, `design-system-color`, `design-system-radius`, and `design-system-font-size` ports read for exactly that drift.
- Right-to-left screens: physical properties where logical ones belong, `rtl-physical`, checked against a rendered result, not assumed.

Score 0 to 4: 0 a website in a phone or a web page that breaks the web, 1 major mismatches, 2 partial, 3 good with minor deviations, 4 a fluent user of the platform trusts every screen. On a cross-platform product, each platform is scored against its own conventions; sharing the brand is required, sharing every control is not.

## 3. Performance

Not a rule family, because the detector reads code and cannot profile. Get the static leads from the engine: `unvirtualized-list` for lists that will scroll, `transition-all`, `hover-scale`, `decorative-pulse`, `hidden-at-rest`, and `animate-layout` for animation that moves layout. Then read the changed files for the classic costs: layout-property animation, unbounded blur and shadow, images without dimensions or lazy loading, re-render churn around state that changed.

Score 0 to 4 on the evidence gathered, and say what that evidence was. A static read is never a profile: when nothing was measured, the performance line says "Not profiled." A static review says that.

## 4. Truthfulness

The `truthfulness` family, plus the rules that speak for a state.

What you check:

- Claims nobody counted: `unverified-claim`, `invented-stat`.
- Content that pretends to be real: `placeholder-content`, and `placeholder-label` for labels that were never written.
- States that lie: an error rendered as a friendly empty list, a success state when nothing was sent, "Oops! Something went wrong" with no cause and no next step, `oops-error`.

A failed load shown as an empty state is critical on sight even though no rule fires for it yet: it is checked by reading the code that renders the empty state, and reported as not verified when the code cannot say.

## 5. Implementation integrity

The question the detector is built to answer: does this code express one coherent, product-specific system, or a pile of defaults? The `looks-generated` and `tasteful-default` families and the `motion` family carry it.

What you check, by family:

- `looks-generated`: the tells that read as machine-made: `slop-gradient`, `gradient-text`, `glass-everywhere`, `glow-shadow`, `nested-cards`, `sparkle-icon`, `emoji-icon`, `decorative-blob`, plus the ported reads: `ai-color-palette`, `side-tab`, `border-accent-on-rounded`, `oversized-h1`, `flat-type-hierarchy`.
- `tasteful-default`: the 2026 machine default, which is the dangerous one because it looks clean: `template-theme`, `default-font`, `status-dot`, `tracked-caps-label`, `icon-tile`, `accent-word`, `template-punctuation`, `overused-font`, `icon-tile-stack`.
- `motion`: `transition-all`, `hover-scale`, `decorative-pulse`, `reduced-motion` not honored, `entrance-everywhere`, `hidden-at-rest`, `animate-layout`, `bounce-easing`, `pulsing-dot`.

Verify every hit in context, keep deterministic findings separate from visual judgment, and name the false positives you dropped. Score 0 to 4: 0 systemic drift, 1 major repeated failures, 2 several verified issues, 3 minor isolated issues, 4 coherent and intentional.

## The score

| # | Dimension | Score | Key finding |
|---|---|---|---|
| 1 | Accessibility | ? | the most critical a11y issue, or `--` |
| 2 | Native fit | ? | |
| 3 | Performance | ? | |
| 4 | Truthfulness | ? | |
| 5 | Implementation integrity | ? | |
| **Total** | | **??/20** | **<band>** |

Bands: 18 to 20 excellent, 14 to 17 good, 10 to 13 acceptable, 6 to 9 poor, 0 to 5 critical.

## The report

Start with the implementation integrity verdict: pass or fail, one sentence, with the evidence and the detector counts behind it. Then the score table, then the issues by P0 to P3, each with its location, its family, its impact, and a recommendation. Group the ones that share a root cause under Patterns: "hard-coded colors in 15 components" is one systemic issue, not fifteen findings. Finish with the positive findings, then the next steps as named verbs: `treat` for the fixes, `style <name>` when the answer is a design system, `critique` when the remaining problem is design rather than implementation, and `chart` when the context file is what is missing. Every step you could not run goes under Not checked.

Keep the P3s few. A long tail of minor issues buries the ones that matter.
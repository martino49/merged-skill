# Side-by-side v2: tastecheck vs the impeccable engine (re-run)

Both detectors were re-run on the **exact same targets** as v1 (2026-12-13), from their installed locations, raw command output saved as JSON. The v1 summary is preserved at `docs/verification/summary.md`; this file is the v2 recomputation.

- tastecheck: `node skills/tastecheck/scripts/cli.js detect --json <targets>` (repo copy, byte-identical to installed)
- impeccable: `vendor/impeccable-skill/scripts/impeccable.cmd detect --json <targets>` (same launcher v1 used)

All JSON outputs are kept in full in `docs/verification/v2-*.json` (see list at end).

**Exit codes, re-probed 2026-12-14:** the impeccable launcher was run again on
all five v1 targets, twice each. It exits **2** on every findings run (slop: 5
findings in both runs; repo source: 15; port fixtures: 9), **0** on the clean
fixture (`[]` in both runs) and **0** on `--list-rules` (62 rules). The two
runs per target produced byte-identical output, so there is no flake. The
result agrees with the v1 summary's Exit column exactly, and nothing in this
file's recomputation changes on account of it: the superset criterion tests
the rule ids fired, not exit codes. Nor does a contradicting record survive here:
no exit-0-on-findings claim appears in this file in any committed version, so
the "exit 0 observed" attributed to a V2-7 checkpoint paragraph has no record
left to annotate, and the v1 summary stands as the exit-code record this probe
confirms.

---

## Targets (identical to v1)

| Target | Path(s) | Notes |
|---|---|---|
| repo-source | `skills test` | Default run; tastecheck skips test/story files |
| repo-source-include-tests | `skills test --include-tests` | Both read the same file set |
| slop | `vendor/unslop/test/fixtures/slop` | Findings-rich fixture (18 files, multi-stack) |
| clean | `vendor/unslop/test/fixtures/clean` | Clean fixture (5 files) |
| port-fixtures | `test/fixtures/web --include-tests` | Repo's port fixtures: one slop/clean pair per ported id |

---

## Results (recomputed from saved JSON)

### Per-target rule-id comparison

| Target | tastecheck IDs (count) | impeccable IDs (count) | Superset holds? | Notes |
|---|---|---|---|---|
| repo-source | 18 (bounce-easing, breadcrumbs-in-app, buzzword-copy, drawer-nav, em-dash-overuse, glass-everywhere, gradient-text, img-no-alt, marketing-buzzword, marquee, oops-error, placeholder-content, reduced-motion, slop-gradient, sparkle-icon, status-dot, template-theme, transition-all) | 6 (ai-color-palette, bounce-easing, codex-grid-background, gradient-text, overused-font, side-tab) | **no** | File-selection difference: impeccable reads test fixtures (`test/fixtures/web/**`) that tastecheck skips by default. The 4 missing IDs fire only in those test files. |
| repo-source-include-tests | 62 (ai-color-palette, all-caps-body, aphoristic-cadence, blinking-cursor, border-accent-on-rounded, bounce-easing, breadcrumbs-in-app, buried-raster, buzzword-copy, clickable-div, clipped-overflow-container, codex-grid-background, cream-palette, dark-glow, decorative-pulse, default-font, drawer-nav, em-dash-overuse, extreme-negative-tracking, flat-type-hierarchy, glass-everywhere, glow-shadow, gpt-thin-border-wide-shadow, gradient-text, gray-on-color, hard-offset-shadow, hero-eyebrow-chip, hover-no-focus, icon-tile, icon-tile-stack, img-no-alt, invented-stat, italic-serif-display, kicker-above-heading, marketing-buzzword, marquee, monotonous-spacing, nested-cards, numbered-section-labels, oops-error, organic-clip-path, oversized-h1, overused-font, placeholder-content, pulsing-dot, radial-halo, radial-spotlight-glow, reduced-motion, repeated-container-text, repeating-stripes-gradient, shape-assembled-illustration, side-tab, skipped-heading, slop-gradient, sparkle-icon, status-dot, template-theme, theater-slop-phrase, tracked-caps-label, transition-all, unvirtualized-list, wide-tracking) | 6 (ai-color-palette, bounce-easing, codex-grid-background, gradient-text, overused-font, side-tab) | **yes** | Every impeccable ID also fires in tastecheck on the same file set. |
| slop | 50 (accent-word, ai-color-palette, animate-layout, back-gesture, bounce-easing, breadcrumbs-in-app, buzzword-copy, clickable-div, decorative-blob, decorative-pulse, default-font, default-lucide, drawer-nav, emoji-icon, entrance-everywhere, fixed-text-size, focus-removed, glass-everywhere, glow-shadow, gradient-text, hidden-at-rest, hover-no-focus, hover-only, hover-scale, icon-tile, img-no-alt, invented-stat, keyboard-cover, kicker-above-heading, nested-cards, oops-error, overused-font, placeholder-content, placeholder-label, pulsing-dot, reduced-motion, rtl-physical, safe-area-off, slop-gradient, sparkle-icon, status-dot, template-punctuation, template-theme, tracked-caps-label, transition-all, unverified-claim, unvirtualized-list, vague-button, welcome-back, zoom-disabled) | 4 (ai-color-palette, bounce-easing, gradient-text, overused-font) | **yes** | **Key closure:** `bounce-easing` now fires in tastecheck (was the single v1 breach). All 4 impeccable IDs present. |
| clean | 0 | 0 | **yes** | Both silent. |
| port-fixtures | 51 (ai-color-palette, all-caps-body, aphoristic-cadence, blinking-cursor, border-accent-on-rounded, bounce-easing, buried-raster, buzzword-copy, clipped-overflow-container, codex-grid-background, cream-palette, dark-glow, decorative-pulse, default-font, em-dash-overuse, extreme-negative-tracking, flat-type-hierarchy, glow-shadow, gpt-thin-border-wide-shadow, gradient-text, gray-on-color, hard-offset-shadow, hero-eyebrow-chip, icon-tile, icon-tile-stack, invented-stat, italic-serif-display, kicker-above-heading, marketing-buzzword, marquee, monotonous-spacing, nested-cards, numbered-section-labels, organic-clip-path, oversized-h1, overused-font, pulsing-dot, radial-halo, radial-spotlight-glow, reduced-motion, repeated-container-text, repeating-stripes-gradient, shape-assembled-illustration, side-tab, skipped-heading, slop-gradient, status-dot, theater-slop-phrase, tracked-caps-label, unvirtualized-list, wide-tracking) | 6 (ai-color-palette, bounce-easing, codex-grid-background, gradient-text, overused-font, side-tab) | **yes** | All 6 impeccable IDs present in tastecheck. |

### Summary table (counts only)

| Target | tastecheck files | tastecheck findings | tastecheck IDs | impeccable findings | impeccable IDs | Superset |
|---|---|---|---|---|---|---|
| repo-source | 12 | 71 | 18 | 11 | 6 | no (file-selection) |
| repo-source-include-tests | 120 | 167 | 62 | 11 | 6 | **yes** |
| slop | 18 | 120 | 50 | 5 | 4 | **yes** |
| clean | 5 | 0 | 0 | 0 | 0 | **yes** |
| port-fixtures | 89 | 81 | 51 | 9 | 6 | **yes** |

---

## The `bounce-easing` closure (v1 breach → v2 hold)

- **v1:** impeccable fired `bounce-easing` once on `vendor/unslop/test/fixtures/slop/web/styles.css:28` (`animation: bounce`); tastecheck registered `bounce-easing` as TODO (no matcher). Superset **failed** on slop fixtures.
- **v2:** tastecheck's port matcher for `bounce-easing` (implemented in V2-3, batch 1) now fires on the same line in the slop fixture. Both detectors report it. Superset **holds** on slop fixtures.

This is the only rule-id gap that existed in v1; it is now closed.

---

## Remaining differences (honest, no softening)

1. **repo-source (default run):** Superset does **not** hold because the two tools select different files by default. Tastecheck skips `test/**` and story files; impeccable reads them. The 4 IDs impeccable fires only in test fixtures (`ai-color-palette`, `codex-grid-background`, `overused-font`, `side-tab`) are absent from tastecheck's default run. This is a **file-selection difference**, not a rule gap. The `--include-tests` row proves the rule coverage is complete.

2. **Fork rules (tastecheck-only):** 45 native fork rules (mobile tells, a11y, copy, etc.) have no counterpart in impeccable's 62-rule catalog. They fire on slop fixtures and port fixtures (e.g., `back-gesture`, `drawer-nav`, `unvirtualized-list`, `clickable-div`, `rtl-physical`, `placeholder-content`, `invented-stat`, `sparkle-icon`, `emoji-icon`, etc.). This is by design — tastecheck's fork covers mobile/source-level patterns impeccable does not address.

3. **Browser-dependent rules (impeccable-only):** 52 of impeccable's 62 IDs are rules tastecheck registers as TODO (browser-dependent). They require a rendered page (contrast, occlusion, line-length, cramped-padding, animation, etc.). Tastecheck has no browser mode; these are documented gaps with names, not silent holes.

   **Live registry, re-read 2026-12-14:** the "52 of impeccable's 62 IDs … TODO" shape in this item is the v1-era snapshot and is long closed. The live registry reads **109 rules, 109 implemented and 0 registered TODO**: the 18 browser-dependent ports were implemented in Tasks V2-8 to V2-13 (they read probe data via `--probe-file`), and the four rules this repository authored (`hover-reveal`, `unnamed-control`, `kit-default-token`, `error-code-in-copy`) landed after this evidence was captured (Task V3-8) — the live-count line under item 4 states the same. This item stays as the dated record of what the v2 evidence saw; read it as history, not as the current registry.

4. **Registry counts:** The live tastecheck registry has **105 total rules**: 45 fork (all implemented) + 60 ports (60 implemented, 0 TODO). Impeccable's catalog has **62 rules**. The v1 summary reported 105/83/22; V2-7 moved to 105/87/18; the current live registry is **105/105/0**. The 18 browser-dependent ports are fully implemented (they read probe data via `--probe-file`).

**Live registry, re-read 2026-12-14:** the live registry is now **109 rules: 109 implemented and 0 registered TODO** stubs. The four rules this repository authored from the vendored upstream documentation (`hover-reveal`, `unnamed-control`, `kit-default-token`, `error-code-in-copy`) landed after this v2 evidence was captured (Task V3-8), so the 105 above stands as the dated v2 snapshot rather than the current count, and the `analyze-v2.js` recompute keeps printing it from the saved JSONs.

---

## Reproducibility

The summary numbers above are recomputed from the saved JSON files by the script `docs/verification/analyze-v2.js`. To re-verify:

```bash
# Re-run detectors (overwrites v2-*.json)
node skills/tastecheck/scripts/cli.js detect skills test --json > docs/verification/v2-repo-source.tastecheck.json
node skills/tastecheck/scripts/cli.js detect skills test --include-tests --json > docs/verification/v2-repo-source-include-tests.tastecheck.json
node skills/tastecheck/scripts/cli.js detect vendor/unslop/test/fixtures/slop --json > docs/verification/v2-slop.tastecheck.json
node skills/tastecheck/scripts/cli.js detect vendor/unslop/test/fixtures/clean --json > docs/verification/v2-clean.tastecheck.json
node skills/tastecheck/scripts/cli.js detect test/fixtures/web --include-tests --json > docs/verification/v2-port-fixtures.tastecheck.json
node skills/tastecheck/scripts/cli.js list-rules --all --json > docs/verification/v2-tastecheck-registry.json

vendor/impeccable-skill/scripts/impeccable.cmd detect --json skills test > docs/verification/v2-repo-source.impeccable.json
vendor/impeccable-skill/scripts/impeccable.cmd detect --json vendor/unslop/test/fixtures/slop > docs/verification/v2-slop.impeccable.json
vendor/impeccable-skill/scripts/impeccable.cmd detect --json vendor/unslop/test/fixtures/clean > docs/verification/v2-clean.impeccable.json
vendor/impeccable-skill/scripts/impeccable.cmd detect --json test/fixtures/web > docs/verification/v2-port-fixtures.impeccable.json
vendor/impeccable-skill/scripts/impeccable.cmd detect --list-rules --json > docs/verification/v2-impeccable-rule-catalog.json

# Recompute summary
node docs/verification/analyze-v2.js
```

---

## Saved JSON files (evidence)

- `v2-repo-source.tastecheck.json` — 71 findings, 18 IDs
- `v2-repo-source-include-tests.tastecheck.json` — 167 findings, 62 IDs
- `v2-slop.tastecheck.json` — 120 findings, 50 IDs
- `v2-clean.tastecheck.json` — 0 findings
- `v2-port-fixtures.tastecheck.json` — 81 findings, 51 IDs
- `v2-tastecheck-registry.json` — 105 registry entries
- `v2-repo-source.impeccable.json` — 11 findings, 6 IDs
- `v2-slop.impeccable.json` — 5 findings, 4 IDs
- `v2-clean.impeccable.json` — 0 findings
- `v2-port-fixtures.impeccable.json` — 9 findings, 6 IDs
- `v2-impeccable-rule-catalog.json` — 62 catalog entries

---

## Overall conclusion

**The superset criterion now holds on every target where both detectors read the same files.** The single v1 breach (`bounce-easing` on slop fixtures) is closed. The only remaining "no" is the repo-source default run, which is a documented file-selection difference, not a rule gap. Tastecheck's fork rules extend coverage beyond impeccable's catalog; impeccable's browser-dependent rules remain unimplemented in tastecheck by design (documented as 18 TODO ports).

**Live registry, re-read 2026-12-14:** the "(documented as 18 TODO ports)" phrase above is the v2-era snapshot. The live registry reads **109 rules, 109 implemented and 0 registered TODO** — the 18 browser-dependent ports were implemented in Tasks V2-8 to V2-13 (reading probe data via `--probe-file`) and the four authored rules landed after this evidence was captured (Task V3-8) — so the phrase no longer describes the registry, while the conclusion's superset claim stands: it is about rule ids fired, which the 2026-12-14 exit-code re-probe leaves untouched.
# tastecheck

tastecheck is one skill that judges UI. It is a fussy design critic for native mobile apps (SwiftUI, Jetpack Compose, Flutter, React Native) and for web apps and websites, with a static detector behind it. Reach for it when an app or a site looks generic or AI-made, when a mobile app feels like a website in a phone, or when you ask for a review, an audit, a critique, a treatment or a restyle.

It merges two upstream skills into one voice: [impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus and [unslop-anything](https://github.com/erkamyaman/unslop-anything) by Erkam Yaman. What each contributed is in [ATTRIBUTIONS.md](ATTRIBUTIONS.md); the license is [LICENSE](LICENSE).

## Install

The skill is a folder of plain files. There is no package to install, no dependency, no network and no build. It needs Node 18 or newer to run the detector, and nothing else.

Copy the folder into your agent's skills directory, keeping its name:

```
cp -r skills/tastecheck <your-agent's-skills-directory>/tastecheck
```

For opencode that directory is `~/.config/opencode/skills/` (on Windows, `C:\Users\<you>\.config\opencode\skills\`); for Claude Code it is `~/.claude/skills/`. The folder name is the skill's name, so keep it `tastecheck`.

Then route it, so a request reaches the skill at all: in an opencode `AGENT.md` router table, point the UI-slop row at it, for example "UI design, polish, 'looks AI-generated'" to `tastecheck`. The skill's own `SKILL.md` is the agent-facing entry; this README is the human-facing one.

This skill ships as part of this repository, and it carries its own attribution: `LICENSE` and `ATTRIBUTIONS.md` sit inside the skill folder, so the plain copy above takes them with it and the unslop-anything portion's MIT notice travels with every copy you redistribute.

## The verbs

`SKILL.md` is the entry the agent reads. Six verbs, all documented there: `critique` (the scored review), `follow-up` (the same review against the last visit's scores for the scope), `audit` (the technical quality report), `treat` (diagnose, agree a direction, fix at the source, verify; the only verb that edits), `style <name>` (a treatment under a ready-made design system: `material-you`, `ios-native`, `monochrome` or `editorial`) and `chart` (write the project's standing context file).

## The CLI

One front door: `node <skill-dir>/scripts/cli.js <command>`. `<skill-dir>` is the folder you copied.

### `detect [paths...]`

Scans mobile and web source for generated-looking UI, website-in-a-phone patterns, and accessibility and motion defaults.

- `--json`: the scan result as JSON. `--sarif [file.sarif]`: SARIF 2.1.0 for GitHub code scanning, to stdout or to the named file.
- `--platform mobile|web|universal`: overrides the platform read from the nearest `package.json`.
- `--fail-on critical|noticeable|minor`: the lowest severity that fails the run (default `minor`).
- `--ignore rule,rule`: waive rules for this run. Waivers can also live in `.tastecheck/config.json` (`ignoreRules`, `ignorePaths`), in `.tastecheck/context.md` (brand waivers, each with its reason) and inline as `tastecheck-ignore <rule-id>: <reason>` on the line that fired.
- `--include-tests`: read test and story files too. By default they are skipped, so a clean run is not a clean repo.
- `--report-unused-ignores`: audit the waivers. Exit 2 on a waiver that no longer swallows any finding, exit 1 on an inline ignore with no reason. The SARIF log marks such a run failed, so it cannot be read as clean.

Exit codes are the same for every command where they apply: 0 clean, 2 findings at or above the threshold, 1 an unreadable target, no supported files, or bad input.

### `record [paths...]` and `record --check`

Snapshots the project's wiring (links, fields, handlers, test ids, ids, routes, files) to `.tastecheck/wiring.json` before a treatment; `--check` afterwards exits 2 and lists everything that went missing, so a treatment cannot quietly drop a link. `--file <path>` moves the record; `--json` prints the result as JSON.

### `hook`

The edit hook. The host (Claude Code's `PostToolUse`) pipes the edit it just made in as JSON on stdin; the hook runs the detector on the edited file and hands the findings back as additional context. It only reports, so it always exits 0. Outside a project (no `.tastecheck/` directory above the file) it stays quiet unless given `--always`.

### `list-rules [--all | --include-ports] [--json]`

Prints the rule registry. The default surface is the 45 forked rules; `--all` adds the impeccable ports and the rules this repository authored from the upstream documentation, including any unimplemented spec id flagged as TODO. `--json` gives the same in machine-readable form. Every rule id named in a report resolves here, or it is not a rule.

## The rule registry

`node <skill-dir>/scripts/cli.js list-rules --all` prints it live; this README states it, and a test keeps the two in agreement.

The registry holds **109 rules**: **109 implemented** and **0 registered TODO** stubs. The 45 forked rules come from unslop-anything's detector. The 60 implemented ports of impeccable's rules are `side-tab`, `border-accent-on-rounded`, `overused-font`, `ai-color-palette`, `icon-tile-stack`, `gray-on-color`, `oversized-h1`, `all-caps-body`, `flat-type-hierarchy`, `cream-palette`, `monotonous-spacing`, `bounce-easing`, `marquee`, `skipped-heading`, `pulsing-dot`, `dark-glow`, `radial-halo`, `radial-spotlight-glow`, `repeating-stripes-gradient`, `organic-clip-path`, `hard-offset-shadow`, `gpt-thin-border-wide-shadow`, `hero-eyebrow-chip`, `kicker-above-heading`, `numbered-section-labels`, `marketing-buzzword`, `theater-slop-phrase`, `repeated-container-text`, `codex-grid-background`, `shape-assembled-illustration`, `blinking-cursor`, `italic-serif-display`, `em-dash-overuse`, `aphoristic-cadence`, `extreme-negative-tracking`, `wide-tracking`, `buried-raster`, `clipped-overflow-container`, `design-system-font`, `design-system-color`, `design-system-radius`, `design-system-font-size`, `broken-image`, `content-hidden-at-rest`, `text-occlusion`, `low-contrast`, `tiny-text`, `undersized-ui-text`, `script-error`, `cramped-padding`, `body-text-viewport-edge`, `tight-leading`, `justified-text`, `text-overflow`, `line-length`, `straggler`, `unbalanced-heading`, `heading-rhythm`, `edge-flush-cards` and `first-viewport-column-overflow`; each is transcribed from impeccable's rule spec, which the registry cites, and every ported id resolves in that spec. Two ids the fork already implements, `gradient-text` and `nested-cards`, are recorded as covered by the fork, so each id is registered exactly once.

Four further rules are **authored** for this repository rather than ported: `hover-reveal`, `unnamed-control`, `kit-default-token` and `error-code-in-copy`. Both upstreams' rule inventories are fully ported, so the first evidence-ranked batch mined the vendored upstream *documentation* (`vendor/unslop/skills/unslop-anything/reference/` and `vendor/impeccable-skill/reference/`) for tells those docs describe as detectable patterns, aimed at the complaint classes the measured ranking in [docs/verification/complaint-frequency.md](docs/verification/complaint-frequency.md) shows firing most. Each is marked `implemented: "authored"` in the registry and carries the file, line and quote it was mined from in its `derivedFrom` field, so an authored rule never reads as a spec port. None of them is in impeccable's spec, and none of them fires on a native fixture: they are web-scoped, and the batch that wrote them states their limits in [skills/tastecheck/reference/limits.md](skills/tastecheck/reference/limits.md).

All 62 spec ids are now implemented; there are no remaining TODO stubs. That count only drops as ports gain matchers. Nothing unimplemented is claimed as done. The four `design-system-*` token checks are implemented: they read the project's documented design tokens from `.tastecheck/design.md` (fonts, font sizes, colors and radii), documented in [skills/tastecheck/reference/context.md](skills/tastecheck/reference/context.md), and stay silent when a project has not written that file. A registered TODO is a gap with a name, not a finding: it never fires, so a clean run carries no evidence about it either way. That count is stated here rather than papered over, and it only drops as ports gain matchers. Nothing unimplemented is claimed as done. The four `design-system-*` token checks are implemented: they read the project's documented design tokens from `.tastecheck/design.md` (fonts, font sizes, colors and radii), documented in [skills/tastecheck/reference/context.md](skills/tastecheck/reference/context.md), and stay silent when a project has not written that file.

## What the detector cannot see

`detect` reads source files. It never runs the app, opens a browser or looks at a screen. Every question that needs a rendered page is outside it: contrast as computed, the size a user's text setting actually produces, occlusion, layout at a real viewport, and whatever only exists at runtime (a broken image, a script error, a failed load drawn as an empty list). The skill answers those with a rendered pass: capture the screenshots, measure with the browser's own computed values, and a check you could not run is reported as "not verified" under Not checked, never as a pass. The full statement is [skills/tastecheck/reference/limits.md](skills/tastecheck/reference/limits.md).

## Tests

```
node --test test/
```

The suite covers the engine's fork parity against the vendored upstream, the ported rules and their fixtures, the registry invariants, the record and the hook, the CLI and CI contract, the installed copy's parity with `skills/tastecheck/` - the same text once line endings are normalized, and byte-identical wherever both sides already carry the same endings - and the consistency of this README and ATTRIBUTIONS.md against the live registry. `vendor/` is read-only: the tests only ever read it.

## Maintaining

For whoever maintains the repository: every gate and maintainer command is written down in [CONTRIBUTING.md](CONTRIBUTING.md), with its exact command and its expected output - setup, the two gates, the opt-in browser validation, the complaint-frequency corpus, and the release path. A green run there is `npm test` and `npm run test:baseline`, both zero dependencies, both run before the commands that name them were written down.

## Repository layout

- `skills/tastecheck/`: the skill itself, `SKILL.md` plus `reference/` docs and `scripts/` (the front door `cli.js`, the engine under `scripts/engine/`, the edit hook `hook.js`), with `LICENSE` and `ATTRIBUTIONS.md` so a copy of the folder carries the attribution.
- `test/`: the suite, with its fixtures under `test/fixtures/`.
- `vendor/`: read-only pinned upstream copies - the unslop-anything repository and the impeccable skill with its rule spec.
- `docs/verification/`: saved side-by-side evidence, both detectors run on the same targets from their installed locations.
- `action.yml`: the composite GitHub action that fails a workflow with the detector's own exit code.

## Provenance

tastecheck merges two upstream skills into one voice. [unslop-anything](https://github.com/erkamyaman/unslop-anything) (MIT): the detector engine this skill forks, the treatment ordering, the fix-cost ladder, the four style presets, the visit record, and the scored report's /24 axis. [Impeccable](https://github.com/pbakaus/impeccable) by Paul Bakaus (Apache 2.0): the command vocabulary, the critique rubric and the P0-P3 priorities, the audit's technical dimensions, and the context model. Ideas are adapted in our own words; the engine's rule set is forked from unslop's detector and extended with ports of impeccable's rules. The full attribution, including what each upstream contributed and the upgrade checklist for when they drift, is [ATTRIBUTIONS.md](ATTRIBUTIONS.md).
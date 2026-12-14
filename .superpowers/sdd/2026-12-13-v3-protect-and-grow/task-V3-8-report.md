# Task V3-8 report

**Commit:** `fbb2b4c` — `v3-8: 4 new rules mined from the upstream tells, each fired on a fixture pair`
**Gate:** `npm test` **159 tests, 159 pass, 0 fail**; `node scripts/check-baseline.mjs` prints
`baseline: 0 known failure(s), 0 new`; `node test/install-parity.test.js` green.
**Registry:** **109 rules, 109 implemented, 0 registered TODO** (was 105/105/0).

## What, and why

Both upstreams' rule inventories are fully ported, so there was no spec id left to
transcribe: the batch authors four new rule ids mined from the vendored upstream
*documentation*, one per gap in the ranking's top eight. Measured first
(`docs/verification/complaint-frequency.md`, regenerated below), then mined, then
proved on a fixture pair. The mining sources named in the brief were read in full
(`unslop-anything/reference/{tells,web,treatment,styles/*}.md` and
`impeccable-skill/reference/{critique,critique-rubric,typeset,layout,colorize,polish,harden}.md`,
plus `adapt.md`, which the `reference/*.md` glob covers), every candidate was
grepped against the live registry (`rules-impeccable.mjs` and the fork's 45 ids in
`detect.js`), and the rejects are recorded in
`.superpowers/sdd/2026-12-13-v3-protect-and-grow/task-V3-8-implementation-brief.md`
so the next batch does not re-mine them.

## The registry-marker decision

Authored rules are a **third registry**, not ports. `impeccablePorts` must stay
exactly the 62 spec ids, because `test/impeccable-coverage.test.js` pins the id set
and `test/docs-consistency.test.js` requires every port id to resolve in
`vendor/impeccable-rules.txt` — an authored id can do neither. So
`rules-impeccable.mjs` exports `authoredRules` beside `impeccablePorts`, each record
marked:

```js
implemented: "authored",   // true = port with a matcher, false = registered TODO,
                           // "covered-by:<id>" = the fork's own rule, "authored" = ours
derivedFrom: "vendor/impeccable-skill/reference/adapt.md:241 - \"Critical: Don't rely on hover for functionality. Touch users can't hover.\"",
```

`implemented` keeps its existing vocabulary plus one value, so `isImplemented()` in
`list-rules.js` already counts it; `detect.js` loads `authoredRules` next to the
ports (one dynamic import, so a folder missing the file is the same loud failure a
missing ports module is); `list-rules.js` exposes `loadAuthored()` and merges the
third registry in `mergedRegistry(ports, authorized)` behind the same `--all`
surface. `test/authored.test.js` pins the marker and asserts each citation's file
and line resolve and quote what the record claims — which is how the one citation
line I got wrong (`critique-rubric.md:404`, really `:403`) was caught and fixed
before the commit.

## Per rule

### 1. `hover-reveal` — Hover-only reveal (noticeable, native-fit, web)

- **Upstream source**:
  - `vendor/impeccable-skill/reference/adapt.md:241` — "**Critical**: Don't rely on hover for functionality. Touch users can't hover." (line 150, same section: "Remove hover-dependent interactions")
  - `vendor/unslop/skills/unslop-anything/reference/tells.md:43` — "Breadcrumbs, wide tables, or hover-dependent controls [`hover-only`]"
  - `vendor/impeccable-skill/reference/critique-rubric.md:388` — persona Sam: "Cannot see hover states or visual-only indicators"
- **Why it qualifies**: the tell is documented in two upstreams, no existing id charges it, and it maps to the `hover-only` class.
- **Ranking justification**: `hover-only` is **#2 with 9 findings across 3 inputs**, and its one implementation is a native-only rule — unslop's own SKILL.md: "Phone-only rules, such as hover-only, are skipped on web and universal projects." The same complaint class therefore measured **zero** on every web input in the corpus: the largest silent gap in the ranking. After the batch it measures 11.
- **Matcher**: (a) a class list stating a hidden-at-rest utility (`opacity-0`, `invisible`, `hidden`, `max-h-0`, `h-0`, `scale-95…`, small translates) revealed by `hover:` / `group-hover:` / `peer-hover:` with no focus counterpart in the same list; (b) a CSS `:hover` rule painting a visible state over another rule for the same subject that states a hidden one, with no focus pseudo anywhere for that subject. A hover style with no hidden state (a card that lifts) stays quiet, and so does a reveal with a `group-focus-within:` counterpart.
- **Evidence** — slop-fires: `hover-reveal-slop.tsx:7,14` (the peer tooltip and the hover-only Rename button); clean-silent: `hover-reveal-clean.tsx` (the Rename button always visible); native-silent: 0 findings on `vendor/unslop/test/fixtures/{clean,slop,slop/android,clean-web}` through the CLI, and 0 with the platform gate lifted (`kind: "unknown"`), where only the matcher stands between.

### 2. `unnamed-control` — Unnamed control (noticeable, a11y, web)

- **Upstream source**:
  - `vendor/impeccable-skill/reference/critique-rubric.md:403` — persona Sam, red flags: "Unlabeled form fields or buttons"
  - `vendor/impeccable-skill/reference/critique-rubric.md:373` — persona Jordan, red flags: "Icon-only navigation with no labels"
  - `vendor/unslop/skills/unslop-anything/reference/web.md:20` — "**Real controls.** Actions are `<button>`, navigation is `<a href>`."
  - corroboration outside the docs: `vendor/unslop/docs/examples/quizhub/report.md:33` — "the mobile theme toggle and the menu button have no accessible name"
- **Ranking justification**: the `placeholder-label` class is **#3 with 6 findings**, and it covers one half of the naming floor — an input whose placeholder does the label's job. The other half, a control with no name at all, had no code-level rule anywhere: `probe:unnamed-control` needs a rendered page, so a source-only scan read this class as silent. This batch's own corpus run shows the gap was real: the rule fires **9 times across 2 inputs**, third in the whole ranking, seven of them in a real local project (`POS-System`: a logout button, an edit link and a delete button whose only child is `<i class="fas …">`).
- **Matcher**: a `<button>` or `<a href>` with no `aria-label` / `aria-labelledby` / `title` / `sr-only` text / child `img` `alt` / labelled `svg`, whose subtree carries no own text. A control whose label rides in something a source read cannot render stays quiet by design: a spread prop, a JSX expression that renders a value (`{z.name}`), or a server template's output tag (`<%= … %>`).
- **Evidence** — slop-fires: `unnamed-control-slop.tsx:5,10` (an icon-only dismiss button and an icon-only settings link); clean-silent: `unnamed-control-clean.tsx` (the same two controls named); native-silent: 0 through the CLI and 0 gate-lifted. The first version charged a named link in the vendored clean-web fixture (`Page.tsx:11`, label from an interpolation) and a role-checked sidebar link in a real project; both are now carved out, and the carve-out is documented in `reference/limits.md`.

### 3. `kit-default-token` — Design-kit default token (minor, looks-generated, web)

- **Upstream source**:
  - `vendor/unslop/skills/unslop-anything/reference/web.md:62` — "The calm generated look on the web is specific enough to name: Inter [`default-font`] or Geist everywhere, zinc or slate neutrals, `rounded-lg border shadow-sm` cards, `text-muted-foreground` under every title, a `Badge` on every row, a two-column bento grid, and a dark mode that is the same layout in gray. Kits like shadcn/ui are fine as building blocks; **untouched defaults on every surface are the tell**."
  - `vendor/unslop/skills/unslop-anything/reference/styles/monochrome.md:68` — "Don't put muted gray text under every title. Secondary text adds a fact or it goes."
  - `vendor/unslop/skills/unslop-anything/reference/tells.md:89` — "Gray secondary text under every title, repeating it in other words"
- **Ranking justification**: the `ai-color-palette` class is **#5 with 5 findings**, and it is the ranking's palette tell. Its port charges the *hue* the generator reaches for; the same complaint class also covers the *token defaults* that ship that hue decision untouched, and nothing charged those. (The other candidate mapping, `template-theme`, is not in the top eight; noted as an interpretation rather than a fact.)
- **Matcher**: a class attribute carrying `text-muted-foreground`, the one token both upstream docs name by name. A project's own named role (`text-slate-500`, `text-ink-60`, a renamed token) is that project's decision and is not charged.
- **Evidence** — slop-fires: `kit-default-token-slop.tsx:5,8` (a subtitle and two row captions on the kit's default role); clean-silent: `kit-default-token-clean.tsx` (the project's own `text-slate-500` / `text-zinc-600` roles); native-silent: 0 through the CLI and 0 gate-lifted.

### 4. `error-code-in-copy` — Error code in user-facing copy (noticeable, copy, web)

- **Upstream source**:
  - `vendor/impeccable-skill/reference/critique-rubric.md:283` — heuristic 9, "Check for": "Plain language error messages (no error codes for users)"
  - `vendor/impeccable-skill/reference/critique-rubric.md:375` — persona Jordan, red flags: "Technical jargon in error messages ("404 Not Found")"
  - `vendor/impeccable-skill/reference/harden.md:338` — "Avoid: … Leave error messages generic ("Error occurred")"
- **Ranking justification**: the `oops-error` class is **#5 with 5 findings across 2 inputs**, and its rule charges the two dead-end phrases the docs name. The same complaint class — an error that tells the user nothing — also covers a code dumped into the copy, and the corpus already showed the gap: `POS-System/server.js:49` ships `title: '404 - Not Found'` and no rule fired on it. It fires now.
- **Matcher**: a quoted string or a JSX text run carrying a 3-digit `4xx`/`5xx` code that is not glued into an identifier, a version or a URL path, together with a status or error word. Carved out: a numeric `status`/`statusCode` assignment, a `console`/`logger` call, and a thrown `Error`'s argument — a code kept in the log is doing its job.
- **Evidence** — slop-fires: `error-code-in-copy-slop.tsx:1,19` (`"Error 500: the request failed"` and the `404 - Not Found` JSX text); clean-silent: `error-code-in-copy-clean.tsx` (plain copy, plus a `response.status === 404` numeric read that stays quiet); native-silent: 0 through the CLI and 0 gate-lifted.

## Count updates (105/105/0 → 109/109/0)

| file | what changed |
| --- | --- |
| `README.md` | the `**109 rules**` / `**109 implemented**` / `**0 registered TODO**` block, the `list-rules` surface sentence (`--all` now names the authored rules too), and a paragraph naming all four ids and saying where they came from |
| `skills/tastecheck/reference/limits.md` | "Where the registry stands" counts, plus a new section, "The authored batch: what its four rules do not read", stating each matcher's under-reads |
| `skills/tastecheck/reference/context.md` | the waiver-validation sentence now names the authored rules beside the fork rules and the ports |
| `ATTRIBUTIONS.md` and `skills/tastecheck/ATTRIBUTIONS.md` | the impeccable paragraph refreshed to the true current state (all 60 non-shared spec ids implemented, 2 covered-by, 0 TODO, 18 browser-dependent) and a bullet recording what each upstream's *documentation* contributed; a registry-total line. The two copies are still byte-identical (verified by `test/install-parity.test.js`: 0 added lines) |
| `test/docs-consistency.test.js` | the registry the README counts are checked against now includes the authored rules, and the README must name every authored id |
| `test/rules-schema.test.js` | the schema loop, the family pins (a new `AUTHED_FAMILY` map), the doc universe and the mojibake/non-ASCII walk all cover the authored records |
| `test/cli-contract.test.js` | `/105 implemented/` → `/109 implemented/`; the clean-fixture file count 44 → 48 |
| `test/impeccable-coverage.test.js` | `list-rules --all` counts include the authored registry (the ports' own 62-id assertions are untouched) |
| `test/authored.test.js` (new) | the per-rule evidence itself: slop-fires, clean-silent (for every rule, not just its own), native-silent twice, line-citation guard, the marker and citation guard, gate/`--ignore`/waiver, family pins and no id collision |

Not changed, and not a count the tests pin: `CHANGELOG.md`'s V2 history line and
`docs/verification/{summary,v2-summary}.md`, which are dated evidence snapshots of
the registry as it stood when they were written.

## Install parity

`skills/tastecheck/` was re-synced to `~/.config/opencode/skills/tastecheck/`
(26 files, SHA-256 equal on each) and `test/install-parity.test.js` is green. The
sync was repeated after the last matcher fix, and the green run above is against
the synced tree.

## The ranking doc

**Refreshed.** The batch adds eight fixture files to `test/fixtures/web`, so the
corpus table's "files scanned" number changes and the doc would otherwise be
untrue. It was regenerated with the command it prints, byte for byte, unchanged
(`node scripts/corpus.mjs test/fixtures/web vendor/unslop/skills/unslop-anything <three local projects> --probe … --note … --out docs/verification/complaint-frequency.md`).
What moved: corpus 89 → 97 files for the fixtures input, 178 → 186 files and 185 →
203 findings overall; `hover-only` 9 → 11; `unnamed-control` enters at **9 (rank 3,
2 inputs)**; `error-code-in-copy` enters at 3 (rank 11); `hover-reveal` 2 and
`kit-default-token` 2. New rules firing only on their own fixtures is the expected
shape for a batch that has just shipped — the doc's own first caveat says a rule
that does not exist yet reads as a zero.

## Concerns and nits (honest)

1. **`unnamed-control` is the batch's risk.** It is the corpus's #3 rule already and
   the cheapest one to over-charge: real icon-only controls are everywhere, and an
   icon that is genuinely labelled by context (a table row's surrounding heading)
   is a judgement this source read cannot make. It is deliberately carved out
   wherever a label *might* ride (spread props, value expressions, server template
   tags), which makes it under-read on those shapes. Both directions are stated in
   `reference/limits.md`; a reviewer should watch its first week of real runs.
2. **`kit-default-token`'s class mapping is the one judgement call.** I mapped it to
   `ai-color-palette` (#5) rather than `template-theme` (not in the top eight),
   because both charge the palette the generator reaches for. A reviewer who
   prefers the `template-theme` mapping should say so; the rule does not change,
   only its ranking justification.
3. **One rule, one class, twice.** `hover-only` also fires on `hover-reveal-slop.tsx`
   (the vendored fork's native rule sees the same hover classes when no
   `package.json` fixes the project kind, as `test/fixtures/web` has none). That is
   correct behaviour, not a collision, but it means the corpus's hover-only count
   grows partly through the new fixture.
4. **`error-code-in-copy` is web-scoped like the rest of the batch.** It reads
   quoted strings and would work on any stack; restricting it to `platforms: ["web"]`
   is a conservative batch boundary, not a property of the tell. A native pass is a
   follow-up.
5. **The Step 7 `git add` list was narrower than the task needed.** It named
   `rules-impeccable.mjs`, the fixtures, `limits.md`, `README.md` and both
   `ATTRIBUTIONS.md`; the commit also carries `detect.js` and `list-rules.js` (the
   registry has to be *loaded* somewhere), `reference/context.md` (waiver
   validation prose), the four test files whose pinned numbers and invariants moved,
   `test/authored.test.js`, and the regenerated corpus doc. All of them are required
   for a green suite; nothing else was touched, and `vendor/` is unchanged.
6. **Pre-existing drift, reported not repaired** (surgical scope): the
   `ATTRIBUTIONS.md` impeccable paragraph I rewrote had been stale since V2-13
   ("54 ports implemented, 6 TODO, twelve browser-dependent" against a live 60/0/18),
   and `docs/verification/summary.md` / `v2-summary.md` still state the 105 count as
   their dated snapshot. I fixed the first because the count update required
   rewriting the sentence; the last two are historical records and were left alone.
7. **Rejected candidates worth keeping for V3-9** (in the brief): the single
   middle-dot meta join (template-punctuation's #1 class, but both upstream
   examples use two dots, so a one-dot read is our inference), the
   `type`/`autocomplete` form-input hints under web.md's `[placeholder-label]`
   bracket, and the "muted gray text under every title, *repeating it in other
   words*" tell, whose detectable half (word overlap with the heading above) would
   be a new rule in a class outside the top eight.
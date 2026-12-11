# The scored review: `critique`

`critique [screens, pages, or path]` reads, measures, and scores. It changes nothing. It is the default for "review", "audit", "critique", "check", "how does this look", and it is the diagnosing half of `treat`.

Provenance: this doc merges unslop-anything's `report.md` and impeccable's `critique` playbook into one voice. Which score is primary is stated below, once, and everything else follows from it.

## Where it runs in the workflow

`critique` is steps 1 to 8 of the numbered workflow in [../SKILL.md](../SKILL.md): read the project's context, identify the stack, set the scope, find the existing design decisions, look at the running product, form your own read, run the detector, diagnose and score. A "review only" run stops there; `treat` continues into the direction and the edits.

## Two inputs, one review

The review is a synthesis, never a concatenation.

- **Your own read first.** Before the detector runs, walk each top task as three people: a first-time user; a returning user in a hurry, one thumb on a phone or keyboard only on the web; and a user with the largest text size and a screen reader on. Note what slows each of them. This judgment is made unanchored on purpose, so the rule list does not become the review.
- **The detector second.** `node <skill-dir>/scripts/engine/detect.js <source dirs> --json` reads code and catches patterns that are easy to skim past. Every hit is verified in context before it is reported: a hit is evidence, not a finding.
- **Then synthesize.** Name where your read and the detector agree, where the detector caught something you missed, and where a detector finding is a false positive. Where the two disagree, the rendered product wins over the code and the code wins over memory: if you cannot check it, it is "not verified", not a finding.

## The primary rubric: the ten usability heuristics

The primary score is the heuristic rubric from impeccable's critique: Nielsen's ten heuristics, each 0 to 4, with the score's reason recorded. A 4 means genuinely excellent, not good enough. Most real interfaces land between 20 and 32 out of 40.

| # | Dimension | What it asks | What you do |
|---|---|---|---|
| 1 | Visibility of system status | Is the user told what is happening, in time to matter? | Check loading, confirmation of actions, progress, current location, inline validation. Score with the worst gap as the reason. |
| 2 | Match with the real world | Does it speak the user's language in a natural order? | Check terminology, order, familiar icons, domain language. |
| 3 | User control and freedom | Can the user get out of an unwanted state? | Check undo, cancel, back, clearing filters and selections, escaping long flows. |
| 4 | Consistency and standards | Do similar things look and behave the same? | Check terms, actions, platform conventions, visual and interaction consistency. |
| 5 | Error prevention | Does the design stop the mistake happening? | Check constraints, confirmation on real loss, defaults that fail safe. |
| 6 | Recognition rather than recall | Is everything visible that must be remembered? | Check options, labels, and state shown on screen rather than held in memory. |
| 7 | Flexibility and efficiency | Can an experienced user go faster? | Check shortcuts, direct routes, bulk actions. Score `n/a` on a Persuade or Experience surface (a landing page, a campaign, a portfolio) and renormalize. |
| 8 | Aesthetic and minimalist design | Is every element earning its place? | Check hierarchy, density, decoration that carries no meaning. Generator tells live here, but the detector evidences them, not this score. |
| 9 | Error recovery | Can the user recover from an error and keep their work? | Check messages with a cause and a next step, preserved input, retry that works. |
| 10 | Help and documentation | Is help findable at the moment of need? | Check inline help, onboarding, contextual docs. Score `n/a` on Persuade and Experience surfaces, as with 7. |

Scoring rules:

- A score needs a reason: the worst finding in that dimension, or what earned the 4.
- `n/a` is allowed only where the heuristic genuinely cannot apply to the surface. Renormalize the total to the applicable maximum (4 times the number scored) and read the band off the percentage: 90%+ excellent, 70%+ good, 50%+ acceptable, 30%+ poor, below that critical.
- Open with the **design specificity verdict**: does the screen read as authored for this product, or as category-interchangeable? Make that call before you quote the detector, then let the deterministic scan answer it with evidence.

## The secondary axis: the total out of 24

The second score is unslop-anything's five-point scale across six dimensions, each 0 to 4, totalling 24. It is the standing summary: the one number that travels into the visit record and lets a `follow-up` compare like for like. Score each dimension with a reason, as above.

| Dimension | Asks | 0 | 4 |
|---|---|---|---|
| Task path | Can people do what they came to do, fast, with controls where they expect them and nothing in the way? | Core task blocked or interrupted | Core task direct, thumb reachable, uninterrupted |
| Truth | Do labels, numbers, and states say what is true? | Errors shown as empty, invented data | Every number and state is real and labeled |
| Native fit | Navigation, gestures, controls, and safe areas as the platform expects; on the web, real buttons and links, working back, focus, zoom, native form controls | A website in a phone, or a web page that breaks the web | A fluent user trusts every screen |
| States and input | Loading, empty, error, offline, pressed, keyboard | Happy path only | Every state designed and reachable |
| Access | Targets, contrast, text scaling, screen reader labels and order | Unusable with a screen reader or large text | Labeled, ordered, scales cleanly |
| Specificity | Does it look like this product, not a template, old or new? | Could be any app; generated tells throughout | Built from this product's content and voice |

Bands: 21 to 24 discharged (minor polish), 16 to 20 outpatient (address the weak dimensions), 11 to 15 admitted (significant work), 0 to 10 intensive care (start with Critical and Task path).

When you reviewed from code only, mark Native fit, States and input, and Access as estimated with a `~` before the score.

## Critical on sight

These are critical the moment you see them, whatever the detector says, and one of them makes the verdict "not ready":

- A control with no accessible name, or no visible focus indicator.
- A control a pointer can reach and a keyboard cannot, or a keyboard action with no visible result.
- Content clipped at 320 px wide, at 200% zoom, or at the largest text size, or a sticky bar covering the focused input.
- Meaning carried by color alone.
- A destructive action with neither undo nor confirmation.
- An error with no way to recover, or a truncated value with no way to read the whole thing.
- A failed request shown as an empty state, or a form that claims success when nothing was sent.

The engine can only see the code-level ones, and it flags them with `criticalOnSight`: `placeholder-label`, `clickable-div`, `focus-removed`, `zoom-disabled`. The rest are seen, not scanned: if you could not look, they are "not checked", not clean.

## Severity and priority

Two systems, on purpose.

- The report's buckets are the detector's levels plus your judgment: **Critical** (a user cannot finish a task, gets wrong information, or cannot read or reach a primary control), **Noticeable** (a task is slower or more confusing, or the screen clearly looks generated), **Minor** (polish that does not affect the task). The engine itself emits only `noticeable` and `minor`; Critical comes from your read and the critical-on-sight list.
- Every individual issue also carries a **P0 to P3** priority: P0 blocking, fix immediately; P1 major, fix before release; P2 minor, workaround exists; P3 polish, fix if time permits. If you cannot decide between two levels, ask: would a user contact support about this? Then it is at least P1.

Keep Minor short: more than eight means you list the top eight and give a count for the rest. A long tail of polish buries the findings that matter.

## Evidence

- Every finding cites `file:line` and says what the code does now.
- A review from code alone cannot support a claim about how the screen looks: write "not verified" instead of a finding.
- Quote tool output as printed. A skipped check counts as not run, never as a pass.
- When one root cause shows up in many places, report it once with the count.

## The report

```text
tastecheck's diagnosis
Verdict: <one dry sentence>
Stack: <stack and platforms>
Reviewed: <screens, top tasks, and whether from a running product or code only>
Heuristics: <total>/<applicable max> <band>  <n> scored n/a
Score: <total>/24 <band>  Task path <n> · Truth <n> · Native fit <n> · States <n> · Access <n> · Specificity <n>
Performance: <"Not profiled." and the static leads, or what was profiled, how, and the numbers>

Critical
- <file:line> <what is wrong and who it hurts> -> <specific fix>

Noticeable
- <file:line> <what is wrong> -> <specific fix>

Minor
- <file:line> <what is wrong> -> <specific fix>

Ask first
- <file:line> <what is wrong> -> <proposed fix and what it would change for users>

Waived
- <rule or tell> kept because <reason>, recorded in the project's context file

Worth keeping
- <what already works and should survive the treatment>

Not checked
- <anything you could not verify, always including performance unless profiled>
```

Leave out empty sections, except Not checked. Then, in order: the heuristic table with one key issue per row, the design specificity verdict, three to five priority issues tagged P0 to P3, two or three strengths, and the questions. The questions come last, in the same message as the report, each tied to a specific finding and each carrying two or three concrete options. Fewer than three priority issues means the questions are optional.

## The verdict line

One sentence, dry, specific to this product. It names the worst thing, not the funniest. It is never cruel about the person and never about AI use; the patient is the screen.

Good: "The order button moved, the list stutters, and the dashboard reports numbers no one measured."

Bad: "Classic AI slop." It is generic, which is the thing being treated.

## Healthy screens

If the screen is healthy, the verdict says so and the report is short. Offer two or three small refinements with exact values, and apply them only if the user agrees. A report that invents problems to fill its sections is its own kind of slop.

## After a treatment

List what changed by screen. Capture before and after screenshots of the same screen, same data, same device, same appearance, when you can. Then give the new scores: a line per dimension of both axes, `Task path 2 -> 3`.

## Saving the visit

Write the report to `<project>/.tastecheck/visits/<YYYY-MM-DD-HHmm>-<scope>.md`, local time in 24-hour form, the scope a short slug of the screens ("home", "checkout-flow"). If the file exists, add `-2`, `-3` before `.md`; never overwrite a visit. Skip saving when the project's context file says `Visits: off`. Mention the path in one line.

A `follow-up` takes its scope and its before scores from the newest visit for that scope, found by reading the names: a visit name is the 15-character timestamp, a dash, the scope, and an optional counter. The scope must match exactly, so `home` does not match `my-home`. Do not end a scope slug in a number, or it reads as a counter. When two visits share a timestamp, take the one with the later modified time. Local time can repeat or step back when the clocks change; when the order looks wrong, trust the file's modified time. With no earlier visit for the scope, say so and run the visit as a fresh `critique`.
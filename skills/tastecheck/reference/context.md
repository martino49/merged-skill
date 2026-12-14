# The project context file: `.tastecheck/context.md`

## The design tokens file: `.tastecheck/design.md`

Beside the context file, in the same `.tastecheck/` folder, a project may keep its
design tokens: the fonts, font sizes, colors and border radii the design system
documents. It is read by the four `design-system-*` rules (`design-system-font`,
`design-system-color`, `design-system-radius`, `design-system-font-size`), each
of which charges a literal the documented set does not carry. A font, a color, a
radius or a size that is not documented is drift: the finding says the value
should be an intentional addition to the design system rather than a value
pasted in.

Where it lives, and what its absence means:

- `<project>/.tastecheck/design.md`, next to the project's source, found the
  same way as the context file - walking up from the scan target, so a monorepo
  keeps one at its root and a package with its own brand keeps its own.
- A missing `design.md` is not an error, and it charges nothing: a literal is
  only drift against a documented ramp. The skill asks the project for the file,
  as it does for the context file; a scan without it runs every other rule as
  usual.
- A malformed `design.md` is a loud error: the scan fails with exit 1 and a
  message that names the file and the line, the same rule a broken waiver
  follows. A token line that cannot be read is a documented ramp the engine
  silently lost, and every literal in the project would read as drift.

The machine-readable part is one section whose heading contains the word
"token" (`## Tokens` is the usual spelling), holding one entry per line as a
bullet or inside a fenced block. Each entry names a kind and its values:

| Kind | Also accepted | Holds | Example |
|---|---|---|---|
| `font` | `fonts`, `family`, `face`, `typeface` | a font family | `- font: Söhne` |
| `size` | `sizes`, `font-size`, `type-size` | a font size, in px | `- size: 16` |
| `color` | `colors`, `colour`, `palette` | a color | `- color: #18181B` |
| `radius` | `radii`, `rounded`, `border-radius` | a border radius, in px | `- radius: 8` |

One entry may carry a comma-separated list, so a ramp reads as a ramp:

```markdown
## Tokens

- font: Inter
- font: Söhne
- sizes: 12, 14, 16, 18, 20, 24, 30, 36, 48
- radius: 4, 8, 12, 16, 999
- color: #0B0C14, #101116, #18181B, #26272C
- color: #A1A1AA, #D4D4D8, #E4E4E7, #F4F4F5, #F7F0E4
- color: #FAFAFA, #FFFFFF, #000000
- color: #8B5CF6, #38BDF8
```

Sizes and radii are read in px: a bare number is px, and `rem` and `em` are read
on the 16px root, the same assumption a stylesheet's own scale rests on. A color
is read as hex, `rgb()`/`hsl()`, `oklch()`/`oklab()`, or a CSS color name, and
every color - documented or stated - is normalized to one form before it is
compared, so a documented `rebeccapurple` and a stated `#663399` are one color
and neither is drift. A font name is compared with quotes stripped, whitespace
collapsed, case folded and diacritics removed, so a project that writes `Söhne`
in the tokens file and `family=Sohne` in a font link is charging nothing.

Everything outside the tokens section is prose and is ignored, so a page of
brand writing can surround the tokens, and a bullet outside it is prose like any
other. A bullet inside it that names an unknown kind, a size or radius that is
not a number, or a color this reader cannot read is the malformed case above -
named, with the line.

The `chart` verb writes the tokens file beside the context file when the project
has a design system to write down; the detector reads either one without the
other.

A project writes one markdown file about itself, and the detector reads it before
it judges the code. The file records what the product is, who it is for, which
platform it targets, and which rules the project deliberately keeps - each with
the reason it keeps them.

It is written by a human, so the format is markdown first and machine-readable
second. Only the bullet lines are read; everything else is prose and is ignored.
There is no schema file to install and no dependency to run: Node's standard
library reads it.

Where it lives

- `<project>/.tastecheck/context.md`, next to the project's source. It is found
  by walking up from the scan target, so a monorepo can keep one file at its
  root and a package with its own brand can keep its own.
- `<project>/.tastecheck/config.json`, the same folder, stays the machine-only
  config for `ignoreRules` and `ignorePaths`. The two files are independent:
  either can exist without the other.
- A missing `context.md` is not an error. The skill asks the project for one; a
  scan without it runs every rule with no waivers.

## The machine-readable part

Every bullet line of the form `- key: value` is read. There are two kinds.

### Fields

Three fields, all free text:

| Key | Also accepted | Holds |
|---|---|---|
| `product` | `product-name`, `product_name` | what the thing is |
| `audience` | `target-audience`, `primary-audience` | who it is for |
| `platform` | `target-platform`, `platform-kind` | what it ships to |

The value is the rest of the line. A field with an empty value takes its value
from the indented lines under it, so a real description reads like one:

```markdown
- product: Ledger
- audience:
  Freelance designers and small studios who invoice through Ledger. They
  already know their own numbers; the app's job is to get out of the way.
- platform: mobile (iOS first, Android second)
```

Keys are matched case-insensitively and with spaces, hyphens and underscores
ignored, so `Product`, `product name` and `product_name` all name the same field.
If a key appears twice, the last one wins. A field the file does not name comes
back as an empty string - never an error, because a project should be able to
write half a page and still scan.

### Waivers

Inside a section whose heading contains the word "waiver" (`## Waivers` is the
usual spelling), one bullet per line:

```markdown
## Waivers

- clickable-div: the drawer surface is a div by design; focus and Enter/Space are handled in JSX with role="button" and tabIndex
- default-lucide: our icon set is the brand's own, drawn from the logo mark
```

A waiver is `- <rule-id>: <reason>`:

- `<rule-id>` must be a rule the detector knows - the 45 forked rules, the
  implemented impeccable ports, and the four rules authored from the upstream
  documentation. `tastecheck list-rules` prints every fork id,
  and `tastecheck list-rules --all` the ports and the authored ones too. A waiver naming an id that
  is not in that registry is an error that names the id, because a typo'd waiver
  that silently applies to nothing is a waived rule that keeps firing with
  everyone believing it was waived. An impeccable spec id that is still a
  registered TODO stub has no matcher yet, so it is not a rule a scan can run
  and a waiver naming it is refused the same way.
- `<reason>` is required. A waiver with no reason is refused with an error that
  names the rule, because a waiver nobody can explain is a rule nobody should
  keep. The reason is free text and may itself contain colons; only the first
  colon after the rule id separates the two.
- A waiver applies to the whole project, for that rule, wherever the rule would
  otherwise fire. It waives the rule and nothing else.

A bullet outside the waivers section is only read as a waiver when its key is a
real rule id, so prose that happens to look like a bullet is never applied - and
a waivers block written under a differently worded heading still works. Prose
paragraphs, headings, tables and code fences are ignored everywhere.

## A full example

```markdown
<!-- tastecheck-context: format 1 -->

# Context

The one page the detector reads before it judges this project. Written by the
team, not generated: only the bullet lines are read as fields and waivers.

## Product

- product: Ledger
- audience:
  Freelance designers and small studios who invoice through Ledger. They
  already know their own numbers; the app's job is to get out of the way.
- platform: mobile (iOS first, Android second)

## Voice

The voice is plain and quiet: short sentences, no exclamation marks, numbers
over adjectives. This whole section is prose the detector never applies.

## Notes

The brand palette comes from the logo mark. The gradient on the hero card of the
marketing screen is a deliberate brand surface, not a template gradient, so it
stays.

The shared stylesheet at the project root draws :focus-visible for every
control, which would also cover hover-no-focus - but that rule is deliberately
not waived here, only described: a rule id inside a sentence is prose and
suppresses nothing. Only a line under `## Waivers` does.

## Waivers

- clickable-div: the drawer surface is a div by design; focus and Enter/Space are handled in JSX with role="button" and tabIndex
```

## How it relates to the other two ways of saying "not here"

The three live at different scopes and are read differently. None of them is a
bypass of a rule: all of them remove findings, and a waived rule still runs
everywhere else.

| Where | Scope | Who writes it | Reason tracked |
|---|---|---|---|
| `.tastecheck/context.md` waiver | the whole project, by rule id | a human, once, with the reason in the file | yes, always |
| `.tastecheck/config.json` `ignoreRules` | the whole project, by rule id | a human or CI | no |
| `tastecheck-ignore` comment (inline) | one line, one rule, one file | whoever is touching the code | in the comment, if they write one |

A context waiver and a config `ignoreRules` entry are the same mechanism inside
the engine: the waivers are merged into the config's `ignoreRules` and both are
dropped by the same filter in the scan path. That is why a waived rule's findings
disappear exactly where a config-suppressed rule's would, and why both can be
checked with `tastecheck list-rules` and the exit code. `context.md` adds the reason the
config format has no room for.

The inline directive is narrower, and it keeps its upstream spellings so an
existing project keeps working:

```tsx
// tastecheck-ignore clickable-div
<div onClick={openDrawer} />
```

The upstream spellings, unslop-anything-ignore and unslopovich-ignore, are
accepted as aliases of it.

## What a broken context file does

Nothing is silently ignored. A file that cannot be read, a waiver with no reason,
a waiver naming an unknown rule id, or a bullet in the waivers section that is
not shaped like `- <rule-id>: <reason>` fails the scan with exit 1 and a message
that names the file, the line and the rule. Fix the file and re-run.
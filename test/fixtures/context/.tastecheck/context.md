<!-- tastecheck-context: format 1 -->

# Context

The one page the detector reads before it judges this project. Written by the
team, not generated: only the bullet lines are read as fields and waivers, the
rest is prose for the humans who open this file.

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
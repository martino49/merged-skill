/**
 * tastecheck: impeccable's rule set, registered as ports (Task 5).
 *
 * Stub facts generated once from vendor/impeccable-rules.txt (engine --list-rules
 * output). Hand-maintained from Task 6 on (matchers, severity, platforms, fix
 * are code, not data). The generator script remains for regenerating/verifying
 * stub facts:
 *   node skills/tastecheck/scripts/engine/gen-impeccable-stubs.mjs
 *
 * Provenance: vendor/impeccable-rules.txt, the installed impeccable engine's `--list-rules`
 * output (engine 0.1.27, 251 lines). The spec carries 62 rules -
 * 31 in the "slop" group and 31 in "quality" - and this module registers exactly
 * those 62 ids, none added, none dropped, none renamed, with every label and
 * description parsed from the spec byte for byte. From Task 6 on the records are
 * hand-maintained: 42 rules are implemented in place (matcher plus severity,
 * platforms, fix, message) - the 8 Task 6 ported, then batch 1 (Task V2-3)
 * which closed the `bounce-easing` gap the v1 side-by-side recorded and five
 * more code-level rules with it, then batch 2 (Task V2-4) which took the
 * visual-effects cluster down, then batch 3 (Task V2-5) which took the copy and
 * chrome cluster and the last two code-level reads whose line a source read can
 * hold, then batch 4 (Task V2-6) which took the remaining self-contained static
 * rules, then batch 5 (Task V2-7) which took the last four - the
 * `design-system-*` token checks - once the engine read the project's
 * `.tastecheck/design.md`. With those four, no code-level spec rule is left
 * unimplemented: every remaining stub needs a rendered page.
 * 2 (gradient-text, nested-cards) are ids the unslop fork already
 * implements and are recorded as `implemented: "covered-by:<id>"` so the merged
 * registry keeps one rule per id, and the remaining 18 are registered-TODO
 * stubs with no matcher yet, all of them browser-dependent.
 *
 * Counting note, kept loud on purpose: the implementation plan recorded 46
 * rules, which is the spec's non-advisory subset (62 - 16 advisory). The spec
 * file and the running engine both say 62, and the spec is the authority
 * here, so all 62 are registered and the 16 advisory ones carry
 * `advisory: true`. The advisory ids: bounce-easing, blinking-cursor, shape-assembled-illustration, numbered-section-labels, em-dash-overuse, gpt-thin-border-wide-shadow, repeating-stripes-gradient, codex-grid-background, theater-slop-phrase, hard-offset-shadow, straggler, unbalanced-heading, clipped-overflow-container, design-system-color, design-system-radius, design-system-font-size.
 *
 * Repaired (Task 9): the spec's typographic characters are double-encoded, so a
 * faithful transcription read an em dash as the three characters U+0393 U+00C7
 * U+00F6, an en dash as U+0393 U+00C7 U+00F4, and a multiplication sign as
 * U+251C U+00F9. The records below now carry the real characters the spec means.
 * The repair is confined to text - no matcher, family, id or label changed -
 * and a test over the whole registry pins those code points out of rule text.
 * Still carried, not changed: the "(advisory)" tag after a spec id becomes the
 * `advisory` flag and never enters the id itself.
 *
 * The unimplemented stubs are also classified by what it would take to decide
 * them (Task V2-2): `browserDependent: true` marks the 18 registered-TODO rules
 * whose tell only exists on a rendered page - computed contrast, rendered font
 * size, occlusion, layout at a real viewport, and whatever only happens at
 * runtime - which no static-source matcher can decide. Batch 1 (Task V2-3)
 * took six of those code-level rules down, batch 2 (Task V2-4) took eight more,
 * batch 3 (Task V2-5) took eight more, batch 4 (Task V2-6) took the last eight
 * of them and batch 5 (Task V2-7) took the four `design-system-*` token checks
 * (which read the project's `.tastecheck/design.md`), so what remains
 * unimplemented is exactly the browser-dependent set and no code-level TODO is
 * left. The flag is removed in the same hand edit that gives the rule its
 * matcher, so an implemented rule never carries it, and a test in
 * test/docs-consistency.test.js pins the split against the ids the plan named
 * and reference/limits.md records.
 *
 * The authored registry (Task V3-8): both upstreams' rule inventories are fully
 * ported, so the first evidence-ranked batch mined the vendored upstream
 * *documentation* instead - `vendor/unslop/skills/unslop-anything/reference/` and
 * `vendor/impeccable-skill/reference/` - and authored new ids for tells those
 * docs describe as detectable patterns, aimed at the complaint classes the V3-7
 * ranking (`docs/verification/complaint-frequency.md`) shows firing most. Four
 * rules ship as `authoredRules` below: `hover-reveal`, `unnamed-control`,
 * `kit-default-token` and `error-code-in-copy`. They are a third registry, not
 * ports: `impeccablePorts` above must stay exactly the 62 spec ids, so
 * `test/impeccable-coverage.test.js` (the id set) and
 * `test/docs-consistency.test.js` (every port id resolving in
 * `vendor/impeccable-rules.txt`) keep holding for the ports alone. Each authored
 * record carries `implemented: "authored"` (the marker: `true` is a port with a
 * matcher, `false` a registered-TODO stub, `"covered-by:<id>"` an id the fork
 * already implements, `"authored"` one this repository wrote) and a
 * `derivedFrom` line holding the file, line and quote it was mined from, so the
 * citation travels with the rule. Their `specGroup` names the upstream document
 * section the tell came from rather than a spec group, because they are not
 * transcribed from the spec.
 *
 * Stub schema (Task 4's merged schema, relaxed while a rule has no matcher):
 *   {id, label, description, specGroup, family, advisory?, browserDependent?,
 *    implemented, match}
 * - implemented: false + match: null means "registered TODO".
 * - implemented: true (Task 6) means a port with its own matcher: the record
 *   then carries the full Task 4 schema - severity, platforms, fix, message -
 *   plus `stacks` where the matcher reads only some source kinds and the matcher
 *   itself in `match`.
 * - implemented: "covered-by:<id>" means the fork already implements that id.
 *
 * Zero dependencies, plain ESM (the .mjs extension is required by the plan; the
 * CommonJS engine scripts reach it through a dynamic import).
 */

// The project's design tokens (Task V2-7), parsed by design.js next to this
// file: `.tastecheck/design.md` holds the fonts, sizes, colors and radii a
// project documents, and the four design-system-* matchers below charge a
// literal the documented set does not carry. Only this module's token
// normalizers come from there - reading the file itself is the engine's job,
// which hands the parsed tokens to every matcher as `design` (null when the
// project documents none, so all four stay silent).
import designTokens from "./design.js";

// Where the data came from, for anyone auditing this file.
export const IMPECCABLE_SPEC = "vendor/impeccable-rules.txt";

// Every spec id, in spec order. `impeccableStubs` is the subset that is still a
// registered TODO (no matcher yet); it shrinks rule by rule in Task 6.
export const impeccablePorts = [
  {
    id: "side-tab",
    label: "Side-tab accent border",
    description: "A bar down one side of a rounded box. Use a full border, a background tint, or a leading icon or label instead.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Side-tab accent border: a bar down one side of a rounded box.",
    fix: "Use a full border, a background tint, or a leading icon or label instead of a side-tab bar.",
    match: sideTabMatch,
  },
  {
    id: "border-accent-on-rounded",
    label: "Border accent on rounded element",
    description: "Thick accent border on a rounded card — the border clashes with the rounded corners. Remove the border or the border-radius.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Thick accent border on a rounded card clashes with the rounded corners.",
    fix: "Remove the border or the border-radius; pick one edge treatment per card.",
    match: borderAccentOnRoundedMatch,
  },
  {
    id: "overused-font",
    label: "Overused font",
    description: "Inter, Roboto, Fraunces, Geist, Plus Jakarta Sans, and Space Grotesk are used on so many sites they no longer feel distinctive. Each new wave of AI-generated UIs converges on the same handful of faces. Choose a face that gives your interface personality.",
    specGroup: "slop",
    family: "tasteful-default",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Overused font face: Inter, Roboto, Fraunces, Geist, Plus Jakarta Sans or Space Grotesk.",
    fix: "Choose a face that gives the interface personality and record it in the type system.",
    match: overusedFontMatch,
  },
  {
    id: "flat-type-hierarchy",
    label: "Flat type hierarchy",
    description: "Dominant heading and body roles are separated by less than 1.25× at every step, leaving the size hierarchy flat. Add at least one stronger size step.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Flat type hierarchy: every size step between the heading and body roles is under 1.25x.",
    fix: "Add at least one stronger size step between the dominant heading and the body, so the roles read apart.",
    match: flatTypeHierarchyMatch,
  },
  {
    id: "gradient-text",
    label: "Gradient text",
    description: "Gradient text is decorative rather than meaningful — a common AI tell, especially on headings and metrics. Use solid colors for text.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: "covered-by:gradient-text", // the fork already implements this id
    match: null,
  },
  {
    id: "ai-color-palette",
    label: "AI color palette",
    description: "Purple/violet gradients and cyan-on-dark are the most recognizable tells of AI-generated UIs. A gradient in one of those hues is the tell on its own; flat neon ink on a dark ground is charged once a second tell hue joins it. Choose a distinctive, intentional palette.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "AI color palette: a purple/violet gradient, or cyan/neon tell-hue ink on a dark ground.",
    fix: "Choose a distinctive, intentional palette; keep one brand accent, not the default gradient.",
    match: aiColorPaletteMatch,
  },
  {
    id: "cream-palette",
    label: "Cream / beige palette",
    description: "A warm cream or beige page background has become the default \"tasteful\" AI surface, reached for by reflex. Choose a background that comes from a deliberate palette, not the safe warm off-white.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Cream or beige page background: the safe warm off-white surface reached for by reflex.",
    fix: "Choose a page background from a deliberate palette; if the warm off-white is the brand's, record it as a Keep line.",
    match: creamPaletteMatch,
  },
  {
    id: "nested-cards",
    label: "Nested cards",
    description: "Cards inside cards create visual noise and excessive depth. Flatten the hierarchy — use spacing, typography, and dividers instead of nesting containers.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: "covered-by:nested-cards", // the fork already implements this id
    match: null,
  },
  {
    id: "monotonous-spacing",
    label: "Monotonous spacing",
    description: "The same spacing value used everywhere — no rhythm, no variation. Use tight groupings for related items and generous separations between sections.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Monotonous spacing: one spacing value all the way through, so nothing reads as grouped.",
    fix: "Use tight spacing inside a group and a larger step between groups, so the grouping reads without a border.",
    match: monotonousSpacingMatch,
  },
  {
    id: "bounce-easing",
    label: "Bounce or elastic easing",
    description: "Bounce and elastic easing feel dated and tacky. Real objects decelerate smoothly — use exponential easing (ease-out-quart/quint/expo) instead.",
    specGroup: "slop",
    family: "motion",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Bounce or elastic easing: a control point outside 0 to 1, or a bounce/elastic easing name.",
    fix: "Use exponential easing (ease-out-quart/quint/expo) or a spring, so the motion decelerates smoothly.",
    match: bounceEasingMatch,
  },
  {
    id: "pulsing-dot",
    label: "Pulsing status dot",
    description: "Small pulsing status dots simulate liveness decoratively. Reserve pulse animation for indicators tied to genuinely live, changing data; a static indicator with clear labeling is honest and calmer.",
    specGroup: "slop",
    family: "motion",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Pulsing status dot: a small round indicator that loops a pulse where nothing is live.",
    fix: "Show the status with a static indicator and a text label; keep pulse animation for genuinely live, changing data.",
    match: pulsingDotMatch,
  },
  {
    id: "blinking-cursor",
    label: "Decorative blinking cursor",
    description: "A blinking text cursor animated into a hero or landing section simulates typing where no input exists. It borrows the dev-tool aesthetic as decoration. Real editable fields draw their own caret; anywhere else, let the composition hold attention without a fake prompt.",
    specGroup: "slop",
    family: "motion",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Decorative blinking cursor: a caret that blinks where there is no input (advisory).",
    fix: "Drop the fake prompt, or if the section really invites typing, give it a real field with its own caret.",
    match: blinkingCursorMatch,
  },
  {
    id: "shape-assembled-illustration",
    label: "Shape-assembled illustration",
    description: "A large inline SVG that builds a pictorial scene from a pile of primitive shapes reads as placeholder clip art, not illustration. Icons, logos, and data graphics are fine at their scale; a hero-sized visual deserves real artwork, a photograph, or a deliberately drawn graphic.",
    specGroup: "slop",
    family: "looks-generated",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Shape-assembled illustration: a hero-sized inline SVG built from a pile of primitive shapes (advisory).",
    fix: "Ship real artwork, a photograph or a deliberately drawn graphic for a hero-sized visual; keep SVG for icons and data graphics at their own scale.",
    match: shapeAssembledIllustrationMatch,
  },
  {
    id: "dark-glow",
    label: "Glowing shadow accents",
    description: "Colored glow shadows — a zero-offset chromatic halo (box- or text-shadow) on any background, or any colored blurred shadow on a dark background — are the default \"cool\" look of AI-generated UIs. Use neutral elevation shadows and subtle, purposeful lighting instead.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Colored glow shadow: a zero-offset chromatic halo, or a colored blur on a dark surface.",
    fix: "Use neutral elevation shadows and subtle, purposeful lighting instead of a colored glow.",
    match: darkGlowMatch,
  },
  {
    id: "radial-halo",
    label: "Radial-gradient background halo",
    description: "A chromatic radial-gradient wash — saturated at the center, fading to transparent — used as a decorative background glow on a dark page. Same tell as glowing shadows, drawn with a gradient instead of a shadow. Ground the surface with a solid or subtly shifted background instead.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Chromatic radial-gradient halo: a saturated wash fading to transparent on a dark surface.",
    fix: "Ground the surface with a solid or subtly shifted background instead of a chromatic halo.",
    match: radialHaloMatch,
  },
  {
    id: "radial-spotlight-glow",
    label: "Decorative radial spotlight glow",
    description: "An accent-colored radial gradient fading to transparent, dropped behind a hero or section as a \"spotlight\" and bright enough against that surface to read as a cloud floating over the copy. It is a reflex AI decoration — the translucent cousin of the saturated radial halo. Let the surface stand on its own, or light the composition with a deliberate material accent rather than a floating colored haze.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Translucent accent radial glow behind the hero or section: a colored haze floating over the copy.",
    fix: "Let the surface stand on its own, or light the composition with a deliberate material accent.",
    match: radialSpotlightGlowMatch,
  },
  {
    id: "marquee",
    label: "Auto-scrolling marquee",
    description: "Continuously auto-scrolling content demands attention it has not earned and hides half its content at any moment. Reserve motion for content that changes; let readers move at their own pace.",
    specGroup: "slop",
    family: "motion",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Auto-scrolling marquee: content that loops forever, moving on its own and hiding half of itself.",
    fix: "Let the content stand still and scroll at the reader's own pace, or keep motion for content that really changes.",
    match: marqueeMatch,
  },
  {
    id: "icon-tile-stack",
    label: "Icon tile stacked above heading",
    description: "A small rounded-square icon container above a heading is the universal AI feature-card template — every generator outputs this exact shape. Try a side-by-side icon and heading, or let the icon sit in flow without its own container.",
    specGroup: "slop",
    family: "tasteful-default",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Icon tile stacked above a heading: the generated feature-card template.",
    fix: "Run the icon beside the heading, or let the icon sit in flow without its own rounded-square container.",
    match: iconTileStackMatch,
  },
  {
    id: "italic-serif-display",
    label: "Italic serif display headline",
    description: "Oversized italic serif (Fraunces, Recoleta, Playfair, Newsreader-italic) as the primary hero headline reads as taste in isolation but has become the universal AI-startup landing page hero. Set roman, or move to a non-serif display face. Editorial / magazine register may legitimately want this — judge by context.",
    specGroup: "slop",
    family: "tasteful-default",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Italic serif display headline: the oversized italic serif hero the generated landing page reaches for.",
    fix: "Set the hero in roman, or move to a non-serif display face; an editorial register may keep an italic serif on purpose.",
    match: italicSerifDisplayMatch,
  },
  {
    id: "hero-eyebrow-chip",
    label: "Hero eyebrow / pill chip",
    description: "A tiny uppercase letter-spaced label sitting immediately above an oversized hero headline — or the same shape rendered as a pill chip — is now the default AI SaaS hero. Drop the eyebrow, integrate the kicker into the headline, or run it as a navigation breadcrumb instead.",
    specGroup: "slop",
    family: "tasteful-default",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Hero eyebrow: a tiny tracked uppercase label above an oversized hero headline, or the same shape as a pill chip.",
    fix: "Drop the eyebrow, work its words into the headline, or run it as a navigation breadcrumb.",
    match: heroEyebrowChipMatch,
  },
  {
    id: "kicker-above-heading",
    label: "Kicker / eyebrow label above heading",
    description: "A tiny tracked uppercase or small-caps label sitting as its own block directly above a heading is banned outright, repeated or not. Generated kickers never earn their place: the heading carries its own weight. Delete the label and let the heading speak; if the words matter, work them into the heading or the body.",
    specGroup: "slop",
    family: "tasteful-default",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Kicker above a heading: a tiny tracked uppercase label sitting as its own block directly above it.",
    fix: "Delete the label and let the heading speak, or work its words into the heading or the body.",
    match: kickerAboveHeadingMatch,
  },
  {
    id: "numbered-section-labels",
    label: "Tiny numbered section labels",
    description: "Small numeric index labels riding next to section headings, repeated section after section, are AI editorial scaffolding — a page numbering its own chapters instead of earning structure. Let hierarchy, content, and rhythm carry the sequence.",
    specGroup: "slop",
    family: "tasteful-default",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Numbered section labels: small numeric indexes riding next to heading after heading (advisory).",
    fix: "Let hierarchy, content and rhythm carry the sequence instead of numbering the page's own chapters.",
    match: numberedSectionLabelsMatch,
  },
  {
    id: "em-dash-overuse",
    label: "Em-dash overuse",
    description: "Em-dash saturation in body copy is an AI cadence tell. Advisory only: humans use em-dashes legitimately, so this fires only on saturation — at least 8 em-dashes (— or --) at a density near one per 500 characters of body text — never on a long article that uses a few. Prefer commas, colons, periods, or parentheses.",
    specGroup: "slop",
    family: "copy",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Em-dash overuse: eight or more em-dashes at a density near one per 500 characters of body copy (advisory).",
    fix: "Prefer commas, colons, periods, or parentheses; a few em-dashes in a long piece are legitimate.",
    match: emDashOveruseMatch,
  },
  {
    id: "marketing-buzzword",
    label: "Marketing buzzword",
    description: "Generic SaaS phrases (streamline / empower / supercharge / world-class / enterprise-grade / next-generation / cutting-edge / etc) are instant AI tells. Pick a specific verb and noun that says what the product literally does.",
    specGroup: "slop",
    family: "copy",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Marketing buzzword: a generic SaaS phrase where a specific verb and noun belong.",
    fix: "Pick a specific verb and noun that says what the product literally does.",
    match: marketingBuzzwordMatch,
  },
  {
    id: "aphoristic-cadence",
    label: "Aphoristic-cadence copy",
    description: "Three or more sections landing on a short rebuttal sentence (\"X. No Y.\" / \"X. Just Y.\") or a manufactured-contrast aphorism (\"Not a feature. A platform.\") reads as AI cadence, not voice. Once is fine; the pattern is the tell.",
    specGroup: "slop",
    family: "copy",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Aphoristic cadence: three or more sections landing on the rebuttal or the manufactured-contrast sentence.",
    fix: "Say the thing once, plainly. One such sentence is a voice; three of them is a cadence.",
    match: aphoristicCadenceMatch,
  },
  {
    id: "oversized-h1",
    label: "Oversized hero headline",
    description: "A full-sentence headline set at display size ends up dominating the viewport, leaving no room for anything else above the fold. A punchy one- or two-word headline at that size is fine — the problem is a long headline blown up too large. Set long headlines smaller, or tighten the copy.",
    specGroup: "slop",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Oversized hero headline: a full-sentence headline at display size dominates the fold.",
    fix: "Set long headlines smaller on the type scale, or tighten the copy to a punchy phrase.",
    match: oversizedH1Match,
  },
  {
    id: "extreme-negative-tracking",
    label: "Crushed letter spacing",
    description: "Letter-spacing pulled tighter than the point where characters keep their own shapes costs legibility. Tighten display type optically, not destructively.",
    specGroup: "slop",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Crushed letter spacing: tracking at or past -0.05em on body copy costs legibility.",
    fix: "Tighten display type optically rather than destructively; keep body copy at or above -0.05em.",
    match: extremeNegativeTrackingMatch,
  },
  {
    id: "gpt-thin-border-wide-shadow",
    label: "Hairline border with wide shadow",
    description: "Every card of this row wears a hairline border paired with a wide, diffuse shadow, which is a recurring generated-UI signature. One floating panel earns both; a whole row wearing them reads as a default nobody chose. Across the row, commit to one: a defined edge or a soft elevation.",
    specGroup: "slop",
    family: "looks-generated",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Hairline border paired with a wide, diffuse shadow: the generated card-row signature (advisory).",
    fix: "Across the row, commit to one edge treatment: a defined border or a soft elevation, not both on every card.",
    match: gptThinBorderWideShadowMatch,
  },
  {
    id: "repeating-stripes-gradient",
    label: "Repeating-gradient stripes",
    description: "Repeating-gradient stripes used as surface decoration are a recurring generated-UI signature. Reach for a deliberate texture or leave the surface plain.",
    specGroup: "slop",
    family: "looks-generated",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Repeating-gradient stripes used as surface decoration.",
    fix: "Reach for a deliberate texture, or leave the surface plain.",
    match: repeatingStripesGradientMatch,
  },
  {
    id: "codex-grid-background",
    label: "Decorative grid-line background",
    description: "A decorative grid or line-field background drawn with hairline linear-gradient layers tiled by a fixed pixel cell is a recurring generated-UI signature. Reserve grid overlays for actual canvas, map, blueprint, or measurement surfaces; elsewhere use product structure or a plain surface.",
    specGroup: "slop",
    family: "looks-generated",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Decorative grid background: hairline gradient layers tiled by a fixed pixel cell (advisory).",
    fix: "Leave the surface plain, or reserve the grid overlay for a canvas, map or measurement surface.",
    match: codexGridBackgroundMatch,
  },
  {
    id: "theater-slop-phrase",
    label: "Theater framing copy",
    description: "Dismissing something as \"theater\" is a recurring generated-copy tic. Say plainly what the thing does or does not do.",
    specGroup: "slop",
    family: "copy",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Theater framing copy: something dismissed as theater instead of described (advisory).",
    fix: "Say plainly what the thing does or does not do.",
    match: theaterSlopPhraseMatch,
  },
  {
    id: "organic-clip-path",
    label: "Organic contour drawn as clip-path",
    description: "A clip-path polygon with many arbitrary vertices, or a curved clip-path path(), is CSS approximating a torn edge, blob, or silhouette. It reads as the cheap version of the effect and is usually a produced or photographic material replaced with code. Derive an alpha matte from the real image, or ship the shape as a cut-out raster; keep clip-path for geometry (cut corners, diagonals, hexagons).",
    specGroup: "quality",
    family: "looks-generated",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Organic contour drawn in CSS: a many-vertex polygon, or a curved clip-path path().",
    fix: "Derive an alpha matte from the real image, or ship the shape as a cut-out raster; keep clip-path for geometry.",
    match: organicClipPathMatch,
  },
  {
    id: "buried-raster",
    label: "Raster buried under a wash or opacity",
    description: "A background image under a near-opaque gradient wash, or a raster on an element at near-zero opacity, never reaches the screen: the page shows the wash, and the produced texture or photo ships as a compliance token. Let the material show (a tint under 0.9 alpha, a blend mode, an opacity you can see) or remove the file.",
    specGroup: "quality",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Raster buried under a wash or opacity: a background image behind a near-opaque gradient, or a raster at near-zero opacity.",
    fix: "Let the material show - a tint under 0.9 alpha, a blend mode, an opacity you can see - or remove the file.",
    match: buriedRasterMatch,
  },
  {
    id: "hard-offset-shadow",
    label: "Hard offset shadow",
    description: "A visible, unblurred shadow displaced by at least 4px can belong to an intentional neobrutalist direction. Check whether it fits the intended design; this is a review prompt, not evidence of AI authorship or a request to remove it automatically. Waive intentional uses with data-impeccable-ignore=\"hard-offset-shadow\".",
    specGroup: "quality",
    family: "looks-generated",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Hard offset shadow: an unblurred shadow displaced by 4px or more. Advisory: check it fits the intended direction; waive an intentional use.",
    fix: "Keep it only where the neobrutalist direction is intended and waive it there; otherwise soften it into an elevation shadow.",
    match: hardOffsetShadowMatch,
  },
  {
    id: "broken-image",
    label: "Broken or placeholder image",
    description: "<img> tags with empty src, missing src, or placeholder values ship as broken-image boxes. Use real images, generated assets, or remove the tag.",
    specGroup: "quality",
    family: "truthfulness",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "An image has no alt attribute or a placeholder src.",
    fix: "Give every image an alt (empty for decoration) and a real src; remove placeholder images.",
    browserDependent: true,
    match: brokenImageMatch,
  },
  {
    id: "script-error",
    label: "Uncaught script error on load",
    description: "A script threw an uncaught exception or failed to parse while the page loaded. Broken JavaScript silently kills reveals, interactions, and dynamic content, and can leave most of a page invisible. Fix the error before judging anything else.",
    specGroup: "quality",
    family: "truthfulness",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "An uncaught script error occurred during page load.",
    fix: "Fix the script error before judging anything else; it may leave most of the page invisible.",
    browserDependent: true,
    match: scriptErrorMatch,
  },
  {
    id: "content-hidden-at-rest",
    label: "Content invisible at rest",
    description: "A large share of the page text sits at opacity 0 or visibility hidden even after every reveal handler had a chance to run. This is the failed-reveal signature: the content shipped but never becomes visible. Make content visible by default and let JavaScript enhance its entrance instead of gating its existence.",
    specGroup: "quality",
    family: "motion",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Content is invisible at rest (opacity 0 or visibility hidden).",
    fix: "Make content visible by default; let JavaScript enhance its entrance instead of gating its existence.",
    browserDependent: true,
    match: contentHiddenAtRestMatch,
  },
  {
    id: "edge-flush-cards",
    label: "Cards flush against the scroller edge",
    description: "Cards inside a horizontal scroller or tab panel sit flush against the container edge at rest while keeping a gutter on the other side, so their edges and rounded corners get cut off. Usually the panel is sized wider than its clip box. Keep a consistent inset on both sides.",
    specGroup: "quality",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Cards inside a horizontal scroller sit flush against the container edge at rest.",
    fix: "Keep a consistent inset on both sides of the scroller so cards' edges and rounded corners are not cut off.",
    browserDependent: true,
    match: edgeFlushCardsMatch,
  },
  {
    id: "text-occlusion",
    label: "Text occluded by an overlapping element",
    description: "Text is painted under an opaque element or a second text run, so part of it cannot be read. A decorative box, a stacked layer, or an inline element with leaked padding lands on the words instead of beside them. Give overlapping layers room, or move the text out from under the layer above it.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Text is occluded by an overlapping element.",
    fix: "Give overlapping layers room, or move the text out from under the layer above it.",
    browserDependent: true,
    match: textOcclusionMatch,
  },
  {
    id: "first-viewport-column-overflow",
    label: "One column stretches the first viewport",
    description: "A multi-column opening section lets one column run far past the fold while its sibling fits in a single viewport, so the short column floats in dead space and the fold falls deep inside one section. Balance the columns, cap the tall one, or let the long content flow below the opening row.",
    specGroup: "quality",
    family: "looks-generated",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "A multi-column opening section lets one column run far past the fold while its sibling fits.",
    fix: "Balance the columns, cap the tall one, or let the long content flow below the opening row.",
    browserDependent: true,
    match: firstViewportColumnOverflowMatch,
  },
  {
    id: "gray-on-color",
    label: "Gray text on colored background",
    description: "Gray text looks washed out on colored backgrounds. Use a darker shade of the background color instead, or white/near-white for contrast.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Gray text on a colored background reads washed out.",
    fix: "Use a darker shade of the background color, or white/near-white for contrast.",
    match: grayOnColorMatch,
  },
  {
    id: "low-contrast",
    label: "Low contrast text",
    description: "Text does not meet WCAG AA contrast requirements (4.5:1 for body, 3:1 for large text). Increase the contrast between text and background.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Text renders under the WCAG AA contrast ratio.",
    fix: "Darken the text or lighten what is behind it to 4.5:1 (3:1 for large text), dark mode included.",
    browserDependent: true,
    match: lowContrastMatch,
  },
  {
    id: "line-length",
    label: "Line length too long",
    description: "Text lines wider than ~80 characters are hard to read. The eye loses its place tracking back to the start of the next line, so it is measured on the lines that rendered and charged when more than one of them runs long. Add a max-width (65ch to 75ch) to text containers.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Text lines exceed ~80 characters, making them hard to read.",
    fix: "Add a max-width (65ch to 75ch) to text containers.",
    browserDependent: true,
    match: lineLengthMatch,
  },
  {
    id: "cramped-padding",
    label: "Cramped padding",
    description: "Text is too close to the edge of its container. Two shapes: (1) an element with its own text where the space between the rendered text and the border box is too small for the font size, and (2) a wrapper whose children's text lands flush against a visible boundary (border, outline, or non-transparent background) with nothing to inset it. Add at least 8px (ideally 12–16px) of space inside bordered, outlined, or colored containers.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Text is too close to the edge of its container, or overflows it: a gap under 8px from a visible boundary, or a negative one.",
    fix: "Add at least 8px (ideally 12–16px) of padding inside bordered, outlined, or colored containers.",
    browserDependent: true,
    match: crampedPaddingMatch,
  },
  {
    id: "body-text-viewport-edge",
    label: "Body text touching viewport edge",
    description: "Body paragraphs render flush against the left or right viewport edge with no container providing horizontal padding: closer than 16px, or 12px on viewports 480px wide or narrower. Wrap content in a container with at least 16px (ideally 24-32px) of horizontal padding, or apply max-width with mx-auto. Body text that runs past the viewport edge is reported once per page as overflow, naming the widest element: constrain that element's width instead of adding padding.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Body text renders flush against the viewport edge without horizontal padding.",
    fix: "Wrap content in a container with at least 16px (ideally 24–32px) of horizontal padding, or apply max-width with mx-auto.",
    browserDependent: true,
    match: bodyTextViewportEdgeMatch,
  },
  {
    id: "tight-leading",
    label: "Tight line height",
    description: "Line height below 1.3x the font size makes multi-line text hard to read. Use 1.5 to 1.7 for body text so lines have room to breathe.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Line height is below 1.3x the font size, making multi-line text hard to read.",
    fix: "Use 1.5 to 1.7 for body text so lines have room to breathe.",
    browserDependent: true,
    match: tightLeadingMatch,
  },
  {
    id: "skipped-heading",
    label: "Skipped heading level",
    description: "Heading levels should not skip (e.g. h1 then h3 with no h2). Screen readers use heading hierarchy for navigation. Skipping levels breaks the document outline.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Skipped heading level: this heading jumps more than one level below the heading above it.",
    fix: "Keep the levels in order (h1 then h2 then h3), so the document outline stays navigable by heading.",
    match: skippedHeadingMatch,
  },
  {
    id: "heading-rhythm",
    label: "Heading crowded against the previous block",
    description: "A heading binds to the content it introduces, so the rendered space above it should exceed the space below it. When headings across a page sit as close or closer to the block above than to their own content, every section reads as if it captions the previous one. Open up the space above each heading.",
    specGroup: "quality",
    family: "tasteful-default",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "A heading sits as close or closer to the block above than to its own content.",
    fix: "Open up the space above each heading so it binds to the content it introduces.",
    browserDependent: true,
    match: headingRhythmMatch,
  },
  {
    id: "justified-text",
    label: "Justified text",
    description: "In a column this narrow, justifying without hyphenation stretches the word spaces until vertical rivers of white run down the block. Use text-align: left, widen the measure, or enable hyphens: auto if you must justify. Scripts that justify on a character grid or by elongating glyphs, such as CJK, Thai and Arabic, are not affected and are not reported.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Text is justified without hyphenation, creating hard-to-read word spacing.",
    fix: "Use text-align: left, widen the measure, or enable hyphens: auto if you must justify.",
    browserDependent: true,
    match: justifiedTextMatch,
  },
  {
    id: "straggler",
    label: "Straggler",
    description: "The last line of this paragraph holds one word, which leaves a hole under the block. Set text-wrap: pretty on body copy (Chrome, Safari) to pull a word down beside it. Where a browser ignores it, edit the last sentence or bind the last two words with a no-break space. Keep it if the break is intended.",
    specGroup: "quality",
    family: "tasteful-default",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "The last line of this paragraph holds one word, leaving a hole under the block.",
    fix: "Set text-wrap: pretty on body copy (Chrome, Safari) to pull a word down beside it. Where a browser ignores it, edit the last sentence or bind the last two words with a no-break space.",
    browserDependent: true,
    match: stragglerMatch,
  },
  {
    id: "unbalanced-heading",
    label: "Unbalanced heading",
    description: "This heading wraps with its last line far shorter than the line above, often one word alone. Set text-wrap: balance on headings so the lines come out near even, or rewrite it to fit. Keep it if the break carries weight on purpose.",
    specGroup: "quality",
    family: "tasteful-default",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "This heading wraps with its last line far shorter than the line above, often one word alone.",
    fix: "Set text-wrap: balance on headings so the lines come out near even, or rewrite it to fit.",
    browserDependent: true,
    match: unbalancedHeadingMatch,
  },
  {
    id: "tiny-text",
    label: "Tiny body text",
    description: "Body text below 12px is hard to read, especially on high-DPI screens. Use at least 14px for body content, 16px is ideal.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Text renders under 12px.",
    fix: "Keep body text at 16px and UI text at 12px or more; never ship a size the eye needs a zoom for.",
    browserDependent: true,
    match: tinyTextMatch,
  },
  {
    id: "undersized-ui-text",
    label: "Undersized functional text",
    description: "Interactive and content-bearing UI text (links, buttons, nav items, labels, table cells, meta rows, timecodes) below 11px is a legibility failure, not a style choice. WCAG sets no absolute pixel floor, but functional text under 11px is a defensible quality bar: it fails on high-DPI and small viewports and it degrades tap and read targets. The 11px floor holds even inside a footer; only non-interactive legal smallprint gets the softer 10px floor. Being ON the DESIGN.md size ramp does not exempt a value here: adding 8px to the ramp launders the token but not the legibility problem, and that is exactly the escape hatch this rule closes. Exempts sup/sub, visually-hidden (sr-only) text, and code/terminal contexts. Decorative letterspaced micro-labels are still functional and stay in scope.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Functional UI text (button, link, label, etc.) renders under 11px.",
    fix: "Keep functional UI text at 11px or more; 12px is the practical minimum. Reserve 10px for non-interactive legal smallprint only.",
    browserDependent: true,
    match: undersizedUiTextMatch,
  },
  {
    id: "all-caps-body",
    label: "All-caps body text",
    description: "Long passages in uppercase are hard to read. We recognize words by shape (ascenders and descenders), which all-caps removes. Reserve uppercase for short labels and headings. Only a run that reads as a sentence counts: 80 characters or more of an element's own text. Buttons, nav items, kickers and eyebrows set in caps are a convention and stay silent.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "All-caps body text: a long run set in uppercase is hard to read.",
    fix: "Set body copy in sentence case; reserve uppercase for short labels and headings.",
    match: allCapsBodyMatch,
  },
  {
    id: "wide-tracking",
    label: "Wide letter spacing on body text",
    description: "Letter spacing above 0.05em on body text disrupts natural character groupings and slows reading. Reserve wide tracking for short uppercase labels only.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Wide letter spacing on body text: tracking past 0.05em slows reading.",
    fix: "Keep body copy at or under 0.05em and reserve wide tracking for short uppercase labels.",
    match: wideTrackingMatch,
  },
  {
    id: "text-overflow",
    label: "Content overflowing its container",
    description: "Content renders wider than its container and the spill does harm: a clipping ancestor cuts it off, it runs into another box, or it reaches the viewport edge. Let text wrap, constrain widths, or give the region a deliberate scroll affordance.",
    specGroup: "quality",
    family: "a11y",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Content overflows its container and is clipped or runs into another box.",
    fix: "Let text wrap, constrain widths, or give the region a deliberate scroll affordance.",
    browserDependent: true,
    match: textOverflowMatch,
  },
  {
    id: "repeated-container-text",
    label: "Same text repeated inside one container",
    description: "The same literal text rendered three or more times in structurally different spots inside a single card or panel is redundant messaging — usually a status or label wired into every slot of a template. Say it once, in the slot where it matters most.",
    specGroup: "quality",
    family: "copy",
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Repeated container text: the same literal text three or more times inside one card or panel.",
    fix: "Say it once, in the slot where it matters most.",
    match: repeatedContainerTextMatch,
  },
  {
    id: "clipped-overflow-container",
    label: "Positioned child clipped by overflow container",
    description: "A clipping container (overflow hidden or clip) wrapping an absolutely-positioned child cuts off tooltips, menus, and popovers that need to escape. Let the overflow be visible, or move the positioned layer out of the clip.",
    specGroup: "quality",
    family: "looks-generated",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web"],
    message: "Positioned child clipped by an overflow container: a tooltip, menu or popover that cannot escape (advisory).",
    fix: "Let the overflow be visible, or move the positioned layer out of the clipping container.",
    match: clippedOverflowContainerMatch,
  },
  {
    id: "design-system-font",
    label: "Font outside DESIGN.md",
    description: "A font is used that is not declared in DESIGN.md typography. Use the documented type system or update DESIGN.md if this is an intentional brand addition.",
    specGroup: "quality",
    family: "native-fit",
    implemented: true,
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Font outside the design system: a font family the project's design tokens do not document.",
    fix: "Use a documented font family, or record the addition in the project's design tokens.",
    match: designSystemFontMatch,
  },
  {
    id: "design-system-color",
    label: "Color outside DESIGN.md",
    description: "A literal color is outside the DESIGN.md palette and sidecar tonal ramps. This may be legitimate, but it should be an intentional design-system addition rather than drift.",
    specGroup: "quality",
    family: "native-fit",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Color outside the design system: a literal color the project's design tokens do not document (advisory).",
    fix: "Use a documented color or token, or record the addition in the project's design tokens.",
    match: designSystemColorMatch,
  },
  {
    id: "design-system-radius",
    label: "Radius outside DESIGN.md",
    description: "A border-radius value is outside the DESIGN.md rounded scale. Use a documented radius token or update the design system if the new shape is intentional.",
    specGroup: "quality",
    family: "native-fit",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Radius outside the design system: a literal border-radius the project's design tokens do not document (advisory).",
    fix: "Use a documented radius, or record the new shape in the project's design tokens.",
    match: designSystemRadiusMatch,
  },
  {
    id: "design-system-font-size",
    label: "Font size outside DESIGN.md",
    description: "A literal font-size is off the type ramp documented in DESIGN.md typography. Use a documented size step or update the design system if the new step is intentional.",
    specGroup: "quality",
    family: "native-fit",
    advisory: true,
    implemented: true,
    severity: "minor",
    platforms: ["web"],
    stacks: ["js","web","css"],
    message: "Font size outside the design system: a literal font size the project's documented type ramp does not carry (advisory).",
    fix: "Use a documented size step, or record the new step in the project's design tokens.",
    match: designSystemFontSizeMatch,
  },
];

// ---------- ported matchers (Task 6) ----------
// The eight rules implemented in place ship Task 4's full schema (severity,
// platforms, fix, message) plus the matcher below. The engine calls it with
// { code, stack, file } exactly as it calls a fork rule's find(): the port
// returns indexes into the comment-blanked `code`, one per hit, and the engine
// turns each one into a finding with the same rule id, file:line, snippet and
// waiver handling as any other rule.
//
// These ports are static-source approximations of what the spec describes as a
// rendered-page tell: the spec talks about pixels and this detector reads code,
// so a port fires on the source shapes that produce the described tell. Each
// port declares the stacks it reads (js, web, css), so the engine's stacks
// filter keeps it off Swift, Kotlin, Dart and Android XML before its matcher
// runs, and each is proven silent on every native fixture in test/ports.test.js.
//
// The helpers here are private to this module on purpose: the engine's own
// helpers are not exported, and this module must load (and be audited) without
// the engine. Zero dependencies, plain function declarations so the records
// above can name them.

// HSL of a six-digit hex, as the engine computes it: hue in degrees, s and l
// from 0 to 1.
function portHsl(hex) {
  const n = parseInt(hex, 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

// #RGB/#RGBA/#RRGGBB/#AARRGGBB and 0x[AARRGGBB] to six-digit uppercase hex, or
// null when the token is not a hex color of a length this helper reads.
function portExpandHex(value) {
  let hex = value.replace(/^#/, '').replace(/^0x/i, '');
  if (hex.length === 10 && hex.slice(0, 2).toLowerCase() === 'ff') hex = hex.slice(2);
  if (hex.length === 8) hex = hex.slice(0, 6);
  if (hex.length === 4) hex = hex.slice(0, 3).split('').map((c) => c + c).join('');
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  return hex.length === 6 ? hex.toUpperCase() : null;
}

// The hue, saturation and lightness of one color token (hex, rgb()/rgba() or
// hsl()/hsla()), or null when the token is not a color this port can read.
function portHslOfToken(token) {
  const hex = token.startsWith('#') || /^0x/i.test(token) ? portExpandHex(token) : null;
  if (hex) return portHsl(hex);
  const call = /^(rgba?|hsla?)\(([^)]*)\)$/i.exec(token.trim());
  if (!call) return null;
  const parts = call[2].split(/[\s,/]+/).filter(Boolean);
  const num = (v) => Number(v.replace(/%$/, ''));
  if (call[1].toLowerCase().startsWith('r')) {
    const channel = (v) => {
      const pct = v.endsWith('%');
      const n = num(v);
      return Math.round(Math.min(255, Math.max(0, pct ? (n * 255) / 100 : n)));
    };
    const to2 = (v) => v.toString(16).padStart(2, '0');
    const [r, g, b] = parts.slice(0, 3).map(channel);
    if ([r, g, b].some(Number.isNaN)) return null;
    return portHsl(to2(r) + to2(g) + to2(b));
  }
  if (parts.length < 3) return null;
  const unit = /(deg|grad|rad|turn)$/i.exec(parts[0]);
  const scale = { deg: 1, turn: 360, rad: 180 / Math.PI, grad: 0.9 }[(unit ? unit[1] : 'deg').toLowerCase()] || 1;
  const h = num(parts[0]) * scale;
  return {
    h: (((h % 360) + 360) % 360),
    s: Math.min(1, Math.max(0, num(parts[1]) / 100)),
    l: Math.min(1, Math.max(0, num(parts[2]) / 100)),
  };
}

// Every color token in a snippet: hex, 0xRRGGBB, rgb()/rgba(), hsl()/hsla().
function portColorTokens(text) {
  const tokens = new Set();
  for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b|0x[fF]{2}[0-9a-fA-F]{6}\b|0x[0-9a-fA-F]{6}\b|\b(?:rgba?|hsla?)\([^)]{3,60}\)/g)) {
    tokens.add(m[0]);
  }
  return [...tokens];
}

// The hue names a palette rule cares about, and the band each belongs to.
const PORT_HUES = '(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)';
const PORT_TELL_NAMES = '(?:violet|purple|fuchsia|indigo|pink|rose)';
const PORT_CYAN_NAMES = '(?:cyan|teal|sky)';

// The band a color token sits in: "tell" for the purple/violet/pink range,
// "cyan" for the cyan/teal/sky range, null for anything else (including a
// near-gray, which carries no hue).
function portTokenBand(token) {
  const hsl = portHslOfToken(token);
  if (!hsl || hsl.s < 0.3 || hsl.l < 0.15) return null;
  if (hsl.h >= 235 && hsl.h <= 340 && hsl.l <= 0.85) return 'tell';
  if (hsl.h >= 160 && hsl.h <= 200 && hsl.l <= 0.8) return 'cyan';
  return null;
}

// The band a Tailwind-style color token names (from-violet-500, text-cyan-400,
// ...), or null when it names no tell hue.
function portHueFamily(token) {
  const named = new RegExp(`^(?:from|via|to|text|bg|border|fill|stroke)-(${PORT_TELL_NAMES}|${PORT_CYAN_NAMES})-\\d{2,4}$`, 'i').exec(token);
  if (!named) return null;
  return new RegExp(`^${PORT_TELL_NAMES}$`, 'i').test(named[1]) ? 'tell' : 'cyan';
}

// Every class attribute string in the file, with where it starts and where its
// value starts. The two differ by the `class="` prefix, and a reader that hands
// a chunk-relative offset to the attribute's start instead of the value's cites
// a line a few characters off the one the class sits on.
function* portClassStrings(code) {
  const attr = /class(?:Name)?\s*=\s*(?:\{\s*)?(["'`])([^"'`\n]+)\1/g;
  let m;
  while ((m = attr.exec(code))) {
    yield { index: m.index, valueStart: m.index + m[0].indexOf(m[2]), value: m[2] };
  }
}

// Every CSS declaration block's body, with the body's own start offset and the
// head that opened it, so a caller can check the head reads as a selector. A
// nested rule is read as a block of its own.
function* portCssBodies(code) {
  const block = /([^{}]{1,400})\{([^{}]{1,1200})\}/g;
  let m;
  while ((m = block.exec(code))) {
    yield { index: m.index + m[1].length + 1, value: m[2], head: m[1] };
  }
}

// The index just past a tag's closing ">", with attribute quotes respected, or
// -1 when the tag never closes.
function portTagEnd(code, from) {
  let quote = null;
  for (let i = from; i < code.length; i += 1) {
    const c = code[i];
    if (quote) {
      if (c === '\\') i += 1;
      else if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '>') return i + 1;
  }
  return -1;
}

// The index just past the close tag that matches the element opened at `from`,
// counting same-name nesting, or -1 when it never closes.
function portElementEnd(code, name, from) {
  const token = new RegExp(`<${name}(?=[\\s/>])|</${name}\\s*>`, 'gi');
  token.lastIndex = from;
  let depth = 1;
  let m;
  while ((m = token.exec(code))) {
    if (m[0][1] === '/') {
      depth -= 1;
      if (depth === 0) return m.index + m[0].length;
    } else depth += 1;
    if (depth > 40) break;
  }
  return -1;
}

// The first hex literal inside a matched token, or null.
function portHexIn(token) {
  return /#[0-9a-fA-F]{3,8}\b/.exec(token)?.[0] || null;
}

// overused-font: one of the six faces the spec names, loaded or set as a font
// family. Read from font-family / fontFamily declarations and the family=
// parameter of a font provider's link or @import; the face has to be named in a
// font position, so the word turning up in prose does not count.
const PORT_OVERUSED_FACE = /(?<![\w-])(?:inter|roboto|fraunces|geist|plus\s+jakarta\s+sans|space\s+grotesk)(?![\w-])/i;
function overusedFontMatch({ code }) {
  const hits = [];
  const declarations = /font-family\s*:[ \t]*([^;}\n]{1,160})|fontFamily\s*:[ \t]*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|[^,}\n]{1,80})|family=([^"'&)\s]{2,60})/gi;
  let m;
  while ((m = declarations.exec(code))) {
    let value = m[1];
    if (value === undefined && m[2] !== undefined) value = m[2].replace(/^["'`]|["'`]$/g, '');
    if (value === undefined && m[3] !== undefined) value = m[3].split(':')[0].replace(/\+/g, ' ');
    if (value && PORT_OVERUSED_FACE.test(value)) hits.push(m.index);
  }
  return hits;
}

// True when a chunk of source sits on a dark ground: a dark Tailwind
// background token, a dark bracket background, or a dark background(-color)
// declaration.
function portIsDark(text) {
  if (/\bbg-(?:black|slate|zinc|gray|neutral|stone)-(?:800|900|950)\b/.test(text)) return true;
  const bracket = /\bbg-\[#[0-9a-fA-F]{3,8}]/.exec(text);
  if (bracket) {
    const hsl = portHslOfToken(portHexIn(bracket[0]) || '');
    if (hsl && hsl.l <= 0.25) return true;
  }
  const background = /(?:background|background-color)\s*:[^;}]{3,80}/i.exec(text);
  if (!background) return false;
  return portColorTokens(background[0]).some((token) => {
    const hsl = portHslOfToken(token);
    return hsl && hsl.l <= 0.25;
  });
}

// The tag name at the start of a chunk, or null.
function portTagName(chunk) {
  return /^<([A-Za-z][\w:.-]*)/.exec(chunk)?.[1] || null;
}

// True when the element carrying a class attribute, or one of its ancestors,
// satisfies the ground predicate. The cyan-on-dark tell usually puts the dark
// surface on the page and the cyan ink on a child, so the ground is looked up
// the tree; gray-on-color asks the same walk about a chromatic ground.
function portGroundOf(code, classIndex, isGround) {
  let tagStart = code.lastIndexOf('<', classIndex);
  for (let depth = 0; tagStart !== -1 && depth < 12; depth += 1) {
    const tagEnd = portTagEnd(code, tagStart);
    if (tagEnd === -1) return false;
    if (isGround(code.slice(tagStart, Math.min(tagEnd + 200, tagStart + 600)))) return true;
    const name = portTagName(code.slice(tagStart, tagEnd));
    if (!name) return false;
    const close = portElementEnd(code, name, tagEnd);
    if (close === -1) return false;
    // The nearest enclosing open tag: the nearest earlier '<' that opens a tag
    // whose element still spans this one.
    let at = tagStart;
    let parent = -1;
    while (at > 0) {
      const prev = code.lastIndexOf('<', at - 1);
      if (prev === -1) break;
      if (code[prev + 1] === '/' || portTagEnd(code, prev) > tagStart) { at = prev; continue; }
      const parentName = portTagName(code.slice(prev, portTagEnd(code, prev)));
      if (!parentName) { at = prev; continue; }
      if (portElementEnd(code, parentName, portTagEnd(code, prev)) >= tagStart) { parent = prev; break; }
      at = prev;
    }
    if (parent === -1) return false;
    tagStart = parent;
  }
  return false;
}

// The dark-ground read as a predicate the shared walk takes, so ai-color-palette
// keeps exactly the read it was proven with.
function portDarkGround(code, classIndex) {
  return portGroundOf(code, classIndex, portIsDark);
}

// ai-color-palette: the two shapes the spec names. A gradient whose stops sit
// in the purple/violet band is the tell on its own (a CSS gradient function, or
// Tailwind's from-/via-/to- tokens on a gradient class). Flat ink on a dark
// ground is charged when a second tell hue joins it: cyan-family ink on a dark
// surface reads on its own, and two different tell families on a dark surface
// together are the palette the spec is pointing at.
function aiColorPaletteMatch({ code }) {
  const hits = [];
  // (1) the gradient itself: a CSS gradient function, or a gradient class with
  //     purple/violet stops in Tailwind tokens.
  const gradient = /(?:repeating-)?(?:linear|radial|conic)-gradient\s*\(/gi;
  let g;
  while ((g = gradient.exec(code))) {
    const open = g.index + g[0].length - 1;
    let depth = 1;
    let i = open + 1;
    for (; i < code.length && depth; i += 1) {
      if (code[i] === '(') depth += 1;
      else if (code[i] === ')') depth -= 1;
    }
    const stops = code.slice(open + 1, Math.max(open + 1, i - 1));
    if (portColorTokens(stops).some((token) => portTokenBand(token) === 'tell')) hits.push(g.index);
  }
  for (const cls of portClassStrings(code)) {
    if (!/\bbg-(?:gradient|radial|conic)(?:-to-[a-z]+)?\b/.test(cls.value)) continue;
    const families = (cls.value.match(/(?:from|via|to)-[a-z]{3,12}-\d{2,3}/g) || []).map(portHueFamily);
    if (families.includes('tell')) hits.push(cls.index);
  }
  // (2) flat tell ink on a dark ground: the ink and the ground on one element,
  //     one CSS rule, or the ink on an element inside a dark one.
  for (const block of portClassStrings(code)) {
    const families = new Set(
      (block.value.match(/[a-z]+-(?:cyan|teal|sky|violet|purple|fuchsia|indigo|pink|rose)-\d{2,3}/gi) || [])
        .map(portHueFamily).filter(Boolean),
    );
    for (const token of portColorTokens(block.value)) {
      const band = portTokenBand(token);
      if (band) families.add(band);
    }
    if (!families.size) continue;
    if (!portIsDark(block.value) && !portDarkGround(code, block.index)) continue;
    if (families.has('cyan') || (families.has('tell') && families.size > 1)) hits.push(block.index);
  }
  for (const block of portCssBodies(code)) {
    // The same selector guard gray-on-color makes: a component's render body is
    // not a stylesheet rule, and reading one as CSS cites the file's first line
    // instead of the element that carries the tell.
    if (!portIsCssSelector(block.head)) continue;
    const families = new Set(portColorTokens(block.value).map(portTokenBand).filter(Boolean));
    if (!families.size) continue;
    if (!portIsDark(block.value)) continue;
    if (families.has('cyan') || (families.has('tell') && families.size > 1)) hits.push(block.index);
  }
  return hits;
}

// icon-tile-stack: a small rounded-square icon container sitting directly above
// a heading - the feature-card template every generator outputs. Read as a class
// attribute with a rounded token and equal width/height (20-96px, with a bare
// Tailwind number read on its 4px spacing scale), an icon or SVG child, and a
// heading as the element's next sibling.
function iconTileStackMatch({ code }) {
  const hits = [];
  const px = (name, value) => {
    const scale = new RegExp(`\\b${name}-(\\d{1,3})\\b`).exec(value);
    if (scale) return Number(scale[1]) * 4;
    const bracket = new RegExp(`\\b${name}-\\[(\\d{1,3})px\\]`).exec(value);
    return bracket ? Number(bracket[1]) : null;
  };
  for (const cls of portClassStrings(code)) {
    if (!/rounded-(?:sm|md|lg|xl|2xl|3xl|\[)/.test(cls.value)) continue;
    const width = px('w', cls.value);
    const height = px('h', cls.value);
    if (!(width && width === height && width >= 20 && width <= 96)) continue;
    const tagStart = code.lastIndexOf('<', cls.index);
    if (tagStart === -1) continue;
    const tagEnd = portTagEnd(code, tagStart);
    if (tagEnd === -1) continue;
    const name = /^<([A-Za-z][\w:.-]*)/.exec(code.slice(tagStart, tagEnd));
    if (!name) continue;
    const end = portElementEnd(code, name[1], tagEnd);
    if (end === -1) continue;
    const body = code.slice(tagEnd, Math.min(end, tagEnd + 400));
    if (!/<svg\b|<[A-Z][\w.]*|<[A-Za-z][\w-]*[Ii]con[\s/>]/.test(body)) continue;
    const rest = code.slice(end, end + 240).replace(/^\s+/, '');
    if (!/^<(?:h[1-6]|Heading)[\s/>]/.test(rest)) continue;
    hits.push(cls.index);
  }
  return hits;
}

// gray-on-color: gray text on a colored background. Read as a Tailwind pair on
// one element (a hue background with gray-family ink), or a CSS rule whose
// background is chromatic and whose color is a near-gray.
function grayOnColorMatch({ code }) {
  const hits = [];
  const grayInk = /\btext-(?:gray|slate|zinc|neutral|stone)-(?:300|400|500|600)\b/;
  const hueBg = new RegExp(`\\bbg-${PORT_HUES}-(?:400|500|600|700)\\b`, 'i');
  const chromaticBg = (text) => {
    if (hueBg.test(text)) return true;
    const bracket = /\bbg-\[#[0-9a-fA-F]{3,8}\]/.exec(text);
    if (bracket && portTokenBand(portHexIn(bracket[0]))) return true;
    const background = /(?:background|background-color)\s*:[^;}]{3,80}/i.exec(text);
    if (!background) return false;
    return portColorTokens(background[0]).some((token) => {
      const hsl = portHslOfToken(token);
      return hsl && hsl.s >= 0.2 && hsl.l <= 0.9;
    });
  };
  const grayInkCss = (text) => {
    if (grayInk.test(text)) return true;
    const color = /(?:(?:^|[{;\s])color\s*:[^;}]{3,80})/i.exec(text);
    if (!color) return false;
    if (/\b(?:gray|grey|slate|zinc|neutral|stone)\b/i.test(color[0])) return true;
    return portColorTokens(color[0]).some((token) => {
      const hsl = portHslOfToken(token);
      return hsl && hsl.s < 0.12 && hsl.l >= 0.3 && hsl.l <= 0.85;
    });
  };
  for (const cls of portClassStrings(code)) {
    // The ink and the ground usually sit on different elements - a colored card
    // with gray text inside it - so the ground is looked up the tree, the same
    // walk ai-color-palette makes, and the finding lands on the gray ink's own
    // line.
    if (!grayInkCss(cls.value)) continue;
    if (chromaticBg(cls.value) || portGroundOf(code, cls.index, chromaticBg)) hits.push(cls.index);
  }
  for (const block of portCssBodies(code)) {
    // A block whose head is not a selector is JavaScript wearing a brace: a
    // component's render body is not a stylesheet rule, and reading it as one
    // charged the file's first line with whatever its elements carry. The
    // markup walk above reads that shape and cites the ink's line.
    if (!portIsCssSelector(block.head)) continue;
    if (grayInkCss(block.value) && chromaticBg(block.value)) hits.push(block.index);
  }
  return hits;
}

// side-tab: a bar down one side of a rounded box. Read as a rounded element
// with a left or right border in an accent hue, or a CSS rule pairing a side
// border with a border-radius and an accent border color. A full border, a
// neutral border, or a box without a radius is a different treatment and stays
// quiet.
const PORT_SIDE_BORDER = /\bborder-(?:l|r)(?:-(?:0|2|4|8|\[[^\]]*\]))?\b/;
function sideTabMatch({ code }) {
  const hits = [];
  const accentClass = new RegExp(`\\bborder-(?:(?:l|r)-)?${PORT_HUES}-(?:300|400|500|600|700)\\b`, 'i');
  for (const cls of portClassStrings(code)) {
    if (!/rounded-(?:sm|md|lg|xl|2xl|3xl|\[)/.test(cls.value)) continue;
    if (!PORT_SIDE_BORDER.test(cls.value)) continue;
    if (accentClass.test(cls.value)) { hits.push(cls.index); continue; }
    const bracket = /\bborder-(?:l|r)?-\[#[0-9a-fA-F]{3,8}\]/.exec(cls.value);
    if (bracket && portTokenBand(portHexIn(bracket[0]))) hits.push(cls.index);
  }
  for (const block of portCssBodies(code)) {
    const side = /border-(?:left|right|inline-start|inline-end)\s*:[^;}]{3,80}/i.exec(block.value);
    if (!side) continue;
    if (!/border-radius\s*:/i.test(block.value)) continue;
    if (new RegExp(`\\b${PORT_HUES}\\b`, 'i').test(side[0])) { hits.push(block.index); continue; }
    if (portColorTokens(side[0]).some((token) => {
      const hsl = portHslOfToken(token);
      return hsl && hsl.s >= 0.25;
    })) hits.push(block.index);
  }
  return hits;
}

// border-accent-on-rounded: a thick accent border all the way round a rounded
// card. Read as a rounded element with a 2px+ border in an accent hue, or a CSS
// rule pairing a solid 2px+ border with a border-radius. A hairline neutral
// border, or a thick border on square corners, stays quiet.
function borderAccentOnRoundedMatch({ code }) {
  const hits = [];
  const accentClass = new RegExp(`\\bborder-${PORT_HUES}-(?:300|400|500|600|700)\\b`, 'i');
  const thick = /\bborder-(?:2|4|8)\b|\bborder-\[[2-9]\d?px\]/;
  for (const cls of portClassStrings(code)) {
    if (!/rounded-(?:sm|md|lg|xl|2xl|3xl|\[)/.test(cls.value)) continue;
    if (!thick.test(cls.value)) continue;
    if (accentClass.test(cls.value)) { hits.push(cls.index); continue; }
    const bracket = /\bborder-\[#[0-9a-fA-F]{3,8}\]/.exec(cls.value);
    if (bracket && portTokenBand(portHexIn(bracket[0]))) hits.push(cls.index);
  }
  for (const block of portCssBodies(code)) {
    const all = /\bborder\s*:\s*(?:[2-9]|\d{2,})px\s+solid\s+[^;}]{3,80}/i.exec(block.value);
    if (!all) continue;
    if (!/border-radius\s*:/i.test(block.value)) continue;
    if (new RegExp(`\\b${PORT_HUES}\\b`, 'i').test(all[0])) { hits.push(block.index); continue; }
    if (portColorTokens(all[0]).some((token) => portTokenBand(token))) hits.push(block.index);
  }
  return hits;
}

// oversized-h1: a full-sentence headline at display size. Read as an h1 whose
// class or inline style sets a display size (text-5xl and up, an arbitrary
// 48px+ size, or a 3rem+/48px+ fontSize) holding six or more words of its own
// text. A punchy headline at that size, or a sentence at a body size, stays
// quiet.
function oversizedH1Match({ code }) {
  const hits = [];
  for (const m of code.matchAll(/<h1\b/gi)) {
    const tagEnd = portTagEnd(code, m.index);
    if (tagEnd === -1) continue;
    const attrs = code.slice(m.index, tagEnd);
    let display = false;
    if (/\btext-(?:[5-9]xl)\b/.test(attrs)) display = true;
    const arbitrary = /\btext-\[(\d{2,4})px\]/.exec(attrs);
    if (arbitrary && Number(arbitrary[1]) >= 48) display = true;
    const inline = /\bfontSize\s*:\s*["']?(\d+(?:\.\d+)?)(rem|px)?["']?/i.exec(attrs);
    if (inline && (inline[2] === 'rem' ? Number(inline[1]) >= 3 : Number(inline[1]) >= 48)) display = true;
    if (!display) continue;
    const close = code.slice(tagEnd).search(/<\/h1\s*>/i);
    if (close === -1) continue;
    const text = code.slice(tagEnd, tagEnd + close)
      .replace(/\{[^{}]*\}/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (text.split(' ').filter(Boolean).length >= 6) hits.push(m.index);
  }
  return hits;
}

// all-caps-body: a long run of the element's own text in uppercase. Read as a
// text node of 80+ letters that is at least 90% capitals, or the same length of
// text inside an element the stylesheet uppercases (an `uppercase` class or
// text-transform). Buttons, nav items, labels, kickers and eyebrows are a
// convention and stay quiet; so does anything inside script, style or a
// textarea.
function allCapsBodyMatch({ code }) {
  const hits = [];
  const EXEMPT_TAG = /^(?:button|a|nav|label|script|style|textarea|th|option|svg)$/i;
  const EXEMPT_CLASS = /\b(?:btn|button|nav|kicker|eyebrow|badge|chip)\b/i;
  for (const m of code.matchAll(/(?<=>)([^<>{}]{80,})(?=<)/g)) {
    const run = m[1];
    const letters = (run.match(/[A-Za-z]/g) || []).length;
    if (letters < 80) continue;
    const openAt = code.lastIndexOf('<', m.index);
    if (openAt === -1) continue;
    const tagEnd = portTagEnd(code, openAt);
    if (tagEnd !== m.index) continue;
    const name = /^<([A-Za-z][\w:.-]*)/.exec(code.slice(openAt, tagEnd));
    if (!name || EXEMPT_TAG.test(name[1])) continue;
    const attrs = code.slice(openAt, tagEnd);
    if (EXEMPT_CLASS.test(attrs)) continue;
    const caps = (run.match(/[A-Z]/g) || []).length;
    const uppercased = /\buppercase\b|text-transform\s*:\s*uppercase/.test(attrs);
    if (uppercased || caps / letters >= 0.9) hits.push(m.index);
  }
  return hits;
}

// ---------- ported matchers, batch 1 (Task V2-3) ----------
// Six more rules implemented in place, in spec order: flat-type-hierarchy,
// cream-palette, monotonous-spacing, bounce-easing, marquee and
// skipped-heading. The helpers above are reused where they fit (the class,
// color and CSS-block readers); the ones below are the shapes these six need.
//
// Shared conventions, the same as the Task 6 ports: a matcher returns indexes
// into the comment-blanked code, one per hit, and the engine turns each one
// into a finding with the rule's id, file:line and snippet. Every one declares
// the stacks it reads, so the engine's stacks filter keeps it off Swift,
// Kotlin, Dart and Android XML before it runs, and every one is proven silent
// on the native fixtures (test/ports.test.js, both through the CLI and with
// the platform gate lifted).

// A CSS rule's selector and its body, brace-matched, so a nested block - an
// @media rule, an @keyframes register - stays inside its parent's body instead
// of being read back as a selector of its own.
function* portCssRules(code) {
  const head = /[^{}]{1,400}\{/g;
  let m;
  while ((m = head.exec(code))) {
    const open = m.index + m[0].length - 1;
    let depth = 1;
    let i = open + 1;
    for (; i < code.length && depth; i += 1) {
      if (code[i] === '{') depth += 1;
      else if (code[i] === '}') depth -= 1;
    }
    yield {
      selector: m[0].slice(0, -1).trim(),
      index: m.index,
      bodyStart: open + 1,
      body: code.slice(open + 1, Math.max(open + 1, i - 1)),
    };
  }
}

// An @keyframes register by name, with its own body. The index is the
// `@keyframes` keyword's, which is where a reader editing the animation starts.
function* portKeyframes(code) {
  const head = /@keyframes\s+([A-Za-z_][\w-]*)\s*\{/g;
  let m;
  while ((m = head.exec(code))) {
    const open = m.index + m[0].length - 1;
    let depth = 1;
    let i = open + 1;
    for (; i < code.length && depth; i += 1) {
      if (code[i] === '{') depth += 1;
      else if (code[i] === '}') depth -= 1;
    }
    yield { name: m[1], index: m.index, body: code.slice(open + 1, Math.max(open + 1, i - 1)) };
  }
}

// The value of one attribute on an already-sliced attribute string, or null.
// JSX writes the class attribute as class= or className=, and the value may sit
// inside an expression container (className={"..."}).
function portAttrValue(attrs, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:\\{\\s*)?["'\`]([^"'\`\\n]+)`, 'i').exec(attrs);
  return m ? m[1] : null;
}

// Tailwind's default type scale, in px. A named step is the only way a
// Tailwind class states a size, so these names are the source of truth for it.
const PORT_TEXT_STEPS = {
  xs: 12, sm: 14, base: 16, lg: 18, xl: 20,
  '2xl': 24, '3xl': 30, '4xl': 36, '5xl': 48, '6xl': 60, '7xl': 72, '8xl': 96, '9xl': 128,
};

// Every font size a class value states, in px: a named Tailwind step (text-lg),
// an arbitrary value (text-[1.375rem]), or a px value. A color token such as
// text-zinc-600 states no size and is not read.
function portClassSizes(value) {
  const out = [];
  for (const token of String(value).split(/\s+/)) {
    const named = /^text-([a-z0-9]+)$/i.exec(token);
    if (named && PORT_TEXT_STEPS[named[1]]) {
      out.push(PORT_TEXT_STEPS[named[1]]);
      continue;
    }
    const arbitrary = /^text-\[(\d+(?:\.\d+)?)(px|rem|em)\]$/i.exec(token);
    if (arbitrary) out.push(Number(arbitrary[1]) * (/re/i.test(arbitrary[2]) ? 16 : 1));
  }
  return out;
}

// The font size an inline style object states, in px, or null. A bare number is
// RN's own unit, which is dp and reads as px here.
function portInlineSize(attrs) {
  const m = /\bfontSize\s*:\s*["']?(\d+(?:\.\d+)?)\s*(rem|px|em)?["']?/i.exec(attrs);
  if (!m) return null;
  return Number(m[1]) * (m[2] && /re/i.test(m[2]) ? 16 : 1);
}

// The font size a CSS declaration states, in px, or null. rem and em are read
// on the 16px root default, the same assumption a stylesheet's type scale rests
// on; a keyword such as `larger` states no readable step and is skipped.
const PORT_CSS_SIZE = /(?:^|[;{\s])font-size\s*:\s*(\d+(?:\.\d+)?)\s*(px|rem|em)\b/i;

// flat-type-hierarchy: the dominant heading and body roles separated by less
// than 1.25x at every size step. Read off the sizes the file actually states,
// each classified by the element or selector it sits on: a size on a heading
// element or selector is a heading role, one on p, li, body or html is a body
// role, and a size on anything else (a card, a badge, a caption) states no
// dominant role and is not counted. A file that states only one role, or whose
// steps reach 1.25x, has a hierarchy that reads and stays quiet.
function flatTypeHierarchyMatch({ code }) {
  const sizes = [];
  const add = (px, role, index) => {
    if (px && px > 0 && role) sizes.push({ px, role, index });
  };
  // Markup: a heading element with its own size, and a paragraph or list item.
  for (const m of code.matchAll(/<(h[1-6]|p|li)\b([^>]*)>/gi)) {
    const role = /^h[1-6]$/i.test(m[1]) ? 'heading' : 'body';
    const attrs = m[2];
    // The class attribute and nothing else: a size named in another attribute
    // (an id, an aria-label) states no type step.
    const cls = portAttrValue(attrs, 'class') || portAttrValue(attrs, 'className') || '';
    for (const size of portClassSizes(cls)) add(size, role, m.index);
    add(portInlineSize(attrs), role, m.index);
  }
  // Stylesheets: the selector names the role.
  for (const rule of portCssRules(code)) {
    const tags = [...rule.selector.matchAll(/\b(?:h[1-6]|p|li|body|html)\b/gi)].map((tag) => tag[0].toLowerCase());
    if (!tags.length) continue;
    const role = tags.some((tag) => /^h[1-6]$/.test(tag)) ? 'heading' : 'body';
    const size = PORT_CSS_SIZE.exec(rule.body);
    if (size) add(Number(size[1]) * (/re/i.test(size[2]) ? 16 : 1), role, rule.index);
  }
  if (!sizes.some((size) => size.role === 'heading')) return [];
  if (!sizes.some((size) => size.role === 'body')) return [];
  const ladder = [...new Set(sizes.map((size) => size.px))].sort((a, b) => a - b);
  if (ladder.length < 2) return [];
  // Every step under 1.25x: one step that reaches it is a hierarchy that reads,
  // and the rule is about the ladder that never leaves 1.25x anywhere.
  for (let at = 1; at < ladder.length; at += 1) {
    if (ladder[at] / ladder[at - 1] >= 1.25) return [];
  }
  // Charged once per file, at the top of the flat ladder: the heading a reader
  // would give the stronger step.
  return [sizes.find((size) => size.role === 'heading').index];
}

// The warm-off-white band: a cream or beige page surface. Hue in the amber to
// yellow range, light, and carrying enough chroma to be a color rather than a
// white or a near-gray - a cool gray, a pure white and a stone-100 warm gray
// are a different surface and none of them is the tell.
function portIsCream(token) {
  const hsl = portHslOfToken(token);
  if (!hsl) return false;
  if (hsl.h < 20 || hsl.h > 75) return false;
  if (hsl.l < 0.82) return false;
  return hsl.s >= 0.12;
}

// Tailwind's warm off-white steps as hex, so a named token goes through the
// same band test as a hex literal instead of being matched by name. Two of
// these carry real chroma and are the surface the spec names; the stone steps
// are warm grays with almost none, and the test below keeps them quiet.
const PORT_WARM_BG_STEPS = {
  'amber-50': '#fffbeb', 'amber-100': '#fef3c7',
  'orange-50': '#fff7ed', 'orange-100': '#ffedd5',
  'yellow-50': '#fefce8', 'yellow-100': '#fef9c3',
  'stone-50': '#fafaf9', 'stone-100': '#f5f5f4',
};

// cream-palette: a warm cream or beige page background. The page surface is the
// body/html/:root rule, or the outermost element of a page (body, main), or a
// page background custom property; a cream card on a neutral page is a
// different thing and stays quiet.
function creamPaletteMatch({ code }) {
  const hits = [];
  for (const rule of portCssRules(code)) {
    const isPage = /:root/.test(rule.selector)
      || /\b(?:body|html)\b/.test(rule.selector)
      || /--(?:page|surface|background)\b/.test(rule.selector);
    if (!isPage) continue;
    const background = /(?:^|[;{\s])(?:background|background-color)\s*:[^;}]{3,120}/i.exec(rule.body);
    if (background && portColorTokens(background[0]).some(portIsCream)) hits.push(rule.index);
  }
  for (const m of code.matchAll(/<(body|main)\b([^>]*)>/gi)) {
    const attrs = m[2];
    const cls = portAttrValue(attrs, 'class') || portAttrValue(attrs, 'className') || '';
    const tokens = [cls.split(/\s+/).some((token) => {
      const hex = PORT_WARM_BG_STEPS[token.replace(/^bg-/, '').toLowerCase()];
      return Boolean(hex && portIsCream(hex));
    })];
    const bracket = /\bbg-\[(#[0-9a-fA-F]{3,8})\]/.exec(cls);
    if (bracket) tokens.push(portIsCream(bracket[1]));
    // An inline background on the same element, in a style object.
    const inline = /(?:background|backgroundColor)\s*:\s*["']?(#[0-9a-fA-F]{3,8})/i.exec(attrs);
    if (inline) tokens.push(portIsCream(inline[1]));
    // One finding per element, however many of its own shapes carry the color.
    if (tokens.some(Boolean)) hits.push(m.index);
  }
  return hits;
}

// The Tailwind spacing prefixes, and the value each states in px. A bare number
// is a step on Tailwind's 4px scale; an arbitrary value is a length.
const PORT_SPACING_CLASS = /^(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[?((?:\d+(?:\.\d+)?)(?:px|rem|em)?)\]?$/i;

function portSpacingValue(token) {
  const m = PORT_SPACING_CLASS.exec(token);
  if (!m) return null;
  const arbitrary = /^(\d+(?:\.\d+)?)(px|rem|em)$/i.exec(m[1]);
  if (arbitrary) return Number(arbitrary[1]) * (/re/i.test(arbitrary[2]) ? 16 : 1);
  return Number(m[1]) * 4;
}

// monotonous-spacing: one spacing value everywhere - no tight grouping, no
// generous separation, nothing that reads as rhythm. Read across the spacing
// declarations the file states (Tailwind's spacing utilities and CSS padding,
// margin and gap), and charged when the whole file states the same value at
// least four times. A file with two different padding values already has
// rhythm, however quiet, so only the file that never varies fires.
function monotonousSpacingMatch({ code }) {
  const values = [];
  for (const cls of portClassStrings(code)) {
    for (const token of cls.value.split(/\s+/)) {
      const value = portSpacingValue(token);
      if (value !== null && value > 0) values.push({ value, index: cls.index });
    }
  }
  for (const rule of portCssRules(code)) {
    const declarations = /(?:^|[;{\s])(?:padding|padding-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?|margin|margin-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?|gap|row-gap|column-gap)\s*:[^;}]{1,60}/gi;
    let m;
    while ((m = declarations.exec(rule.body))) {
      for (const token of portLengthTokens(m[0])) {
        values.push({ value: token, index: rule.index + m.index });
      }
    }
  }
  if (values.length < 4) return [];
  const first = values[0].value;
  if (values.some((entry) => entry.value !== first)) return [];
  return [values[0].index];
}

// Every length in a declaration, in px, with rem and em read on the 16px root.
function portLengthTokens(text) {
  const out = [];
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)(px|rem|em)/gi)) {
    out.push(Number(m[1]) * (/re/i.test(m[2]) ? 16 : 1));
  }
  return out;
}

// The named easings whose whole character is the overshoot: the back family
// (anticipation then overshoot) and the bounce and elastic families. Written
// separator- and case-agnostic, so easeOutBack, ease-out-back and ease_out_back
// are the same name, and a bare word such as `backwards` (the animation-fill-mode
// keyword) or `backend` is not.
const PORT_BOUNCE_NAME = /\b(?:ease[-_ ]?(?:in[-_ ]?out[-_ ]?|in[-_ ]?|out[-_ ]?)?)?(?:bounce|elastic)\b|\b(?:back[-_ ]?(?:out|in|in[-_ ]?out))\b/i;

// True when the token sits in a position that states an easing: an animation,
// a transition, a timing-function declaration, or an ease/easing field. Read
// back to the previous statement boundary, so the word `bounce` in a class name
// or a label does not count on its own.
function portInEasingPosition(code, at) {
  const before = code.slice(Math.max(0, at - 120), at);
  const stop = Math.max(before.lastIndexOf(';'), before.lastIndexOf('{'), before.lastIndexOf('}'), before.lastIndexOf('\n'));
  const statement = before.slice(stop + 1);
  return /(?:animation|transition|timing-function|easing|\bease\b|--ease)/i.test(statement);
}

// bounce-easing: an easing that overshoots or anticipates. Three shapes:
//   - a cubic-bezier with a control point outside 0 to 1 (the anticipation and
//     overshoot that the name describes),
//   - the same curve as a number array in a JS timing object,
//   - a bounce/elastic easing name, or an animation whose keyframes are named
//     for one, in an easing position.
// Real deceleration (ease-out-quart = cubic-bezier(0.25, 1, 0.5, 1)) stays
// inside 0 to 1 and is the shape the spec recommends, so it never fires.
function bounceEasingMatch({ code }) {
  const hits = [];
  const outside = (values) => values.some((value) => value < 0 || value > 1);
  for (const m of code.matchAll(/cubic-bezier\(([^)]{3,120})\)/gi)) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean);
    if (parts.length < 4) continue;
    const numbers = parts.slice(0, 4).map(Number);
    if (numbers.some(Number.isNaN)) continue;
    // x1, y1, x2, y2: only the control points on the y axis can leave 0 to 1
    // without the easing inverting time.
    if (outside([numbers[1], numbers[3]])) hits.push(m.index);
  }
  for (const m of code.matchAll(/\b(?:ease|easing|timingFunction)\s*[:=]\s*\[\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*\]/gi)) {
    if (outside([Number(m[2]), Number(m[4])])) hits.push(m.index);
  }
  const names = new RegExp(PORT_BOUNCE_NAME.source, 'gi');
  let m;
  while ((m = names.exec(code))) {
    if (portInEasingPosition(code, m.index)) hits.push(m.index);
  }
  return hits;
}

// The animation declarations that state a scroll that never ends: the
// shorthand, or an animation-name. The register name is what the shorthand's
// first token holds, so a name that names a scroll is matched as a whole token
// and not as a word inside another one (`scrollable` is not a scroll loop).
const PORT_ANIMATION_DECL = /(?:^|[;{\s])animation(?:-name)?\s*:\s*([^;}{]{1,160})/gi;
const PORT_SCROLL_NAME = /\b(?:marquee|ticker|scroll)\b/i;

// marquee: content that scrolls on its own and never stops. Two shapes:
//   - an animation that runs forever with a name that names a scroll,
//   - a scroll-named @keyframes register that translates horizontally, used by
//     an animation declaration naming it.
// A one-shot slide-in or scroll-reveal names its register for that and runs
// once, so it never matches the pair: the tell is the loop.
function marqueeMatch({ code }) {
  const hits = [];
  const registers = [...portKeyframes(code)];
  for (const register of registers) {
    if (!PORT_SCROLL_NAME.test(register.name)) continue;
    if (!/translateX|translate\s*\(|\bvar\(\s*--/.test(register.body)) continue;
    for (const m of code.matchAll(PORT_ANIMATION_DECL)) {
      if (m[1].includes(register.name)) hits.push(m.index + (m[0].length - m[1].length));
    }
  }
  for (const m of code.matchAll(PORT_ANIMATION_DECL)) {
    if (!/\binfinite\b/i.test(m[1])) continue;
    if (!PORT_SCROLL_NAME.test(m[1])) continue;
    hits.push(m.index + (m[0].length - m[1].length));
  }
  // The HTML element itself, which is the marquee without any animation.
  for (const m of code.matchAll(/<marquee\b/gi)) hits.push(m.index);
  return hits;
}

// skipped-heading: heading levels that jump. A heading more than one level
// below the heading before it breaks the outline screen readers navigate by;
// starting a page at h2 is a different (common, legal) shape and is not a skip,
// so only a jump from one heading to the next counts.
function skippedHeadingMatch({ code }) {
  const hits = [];
  let previous = 0;
  for (const m of code.matchAll(/<h([1-6])\b/gi)) {
    const level = Number(m[1]);
    if (previous && level > previous + 1) hits.push(m.index);
    previous = level;
  }
  return hits;
}

// ---------- ported matchers, batch 2 (Task V2-4) ----------
// Eight more rules implemented in place: pulsing-dot, dark-glow, radial-halo,
// radial-spotlight-glow, repeating-stripes-gradient, organic-clip-path,
// hard-offset-shadow and gpt-thin-border-wide-shadow - the visual-effects
// cluster the controller's ranking put next. Same contract as the batches
// above: the engine calls each matcher with {code, stack, file}, the matcher
// returns indexes into the comment-blanked code, one per finding's line, and
// every port declares the stacks it reads.

// Every opening tag in the file, with its own attribute slice. The class list
// and the inline style are read off the tag itself, so a value in another
// element never lends itself to this one.
function* portTags(code) {
  for (const m of code.matchAll(/<([A-Za-z][\w:.-]*)/g)) {
    const end = portTagEnd(code, m.index + m[1].length);
    if (end === -1) continue;
    yield { name: m[1], attrs: code.slice(m.index + m[1].length, end - 1), index: m.index, end };
  }
}

// A selector this port will read as CSS. A `function X() {` or a `const x = {`
// in markup is JavaScript wearing a brace, and reading it as a stylesheet
// rule charges the file's first line with whatever its body happens to hold;
// no real selector states an assignment or a statement keyword.
function portIsCssSelector(selector) {
  return !/=/.test(selector)
    && !/\b(?:function|const|let|var|return|export|import|class|extends)\b/.test(selector);
}

// The class attribute's value off a tag's attribute slice, or "" when the tag
// carries none. JSX writes it as class= or className=.
function portClassOf(attrs) {
  return portAttrValue(attrs, 'className') || portAttrValue(attrs, 'class') || '';
}

// The inline style off a tag's attribute slice: style="...", style={{ ... }}
// or a style object. RN's style array is not read.
function portStyleValue(attrs) {
  return portStyleValueAt(attrs).value;
}

// The inline style with where its value starts inside the slice. A multi-line
// style object sits hundreds of characters past the tag that carries it, so a
// chunk-relative offset read off the value has to be handed the value's own
// start: adding the tag's index instead cites a line near the tag.
function portStyleValueAt(attrs) {
  const m = /(?<![\w-])style\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\{([\s\S]*?)\}\})/i.exec(attrs);
  if (!m) return { value: '', start: -1 };
  const value = m[1] || m[2] || m[3] || '';
  return { value, start: m.index + m[0].length - value.length };
}

// The alpha of one color token, or null when the token states none: the last
// pair of an 8-digit hex, or the fourth component of rgb()/hsl().
function portColorAlpha(token) {
  const hex = /^#([0-9a-fA-F]{8})\b/.exec(token.trim());
  if (hex) return parseInt(hex[1].slice(6), 16) / 255;
  const call = /^rgba?\(([^)]*)\)$/i.exec(token.trim());
  if (!call) return null;
  const parts = call[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 4) return null;
  const raw = parts[3];
  const n = Number(raw.replace('%', ''));
  if (Number.isNaN(n)) return null;
  return raw.endsWith('%') ? n / 100 : n;
}

// True when a gradient's own stops end in nothing: a `transparent` stop, or a
// color stop at zero alpha. A gradient that stays opaque lands on a surface
// and is not the decorative glow this port reads.
function portFadesOut(stops) {
  if (/(?:^|[,\s])transparent(?:$|[,\s])/i.test(stops)) return true;
  const tokens = portColorTokens(stops);
  if (tokens.some((token) => portColorAlpha(token) === 0)) return true;
  return /rgba?\(\s*[\d.\s,%]+?[\s,]0\s*\)/i.test(stops);
}

// A stop a reader would call saturated: a hue with real chroma, opaque enough
// to reach the screen as itself.
function portIsSaturatedStop(token) {
  const hsl = portHslOfToken(token);
  if (!hsl || hsl.s < 0.45 || hsl.l < 0.35) return false;
  const alpha = portColorAlpha(token);
  return alpha === null || alpha >= 0.9;
}

// A stop a reader would call translucent: it carries a hue and an alpha, and
// the alpha lets the surface under it through. This is what tells the
// spotlight haze apart from the saturated halo: the haze is a tint, not a
// paint.
function portIsTranslucentStop(token) {
  const hsl = portHslOfToken(token);
  if (!hsl || hsl.s < 0.2) return false;
  const alpha = portColorAlpha(token);
  return alpha !== null && alpha > 0 && alpha <= 0.85;
}

// Every radial-gradient call in a chunk, with its own stops.
function* portRadialGradients(chunk) {
  for (const m of chunk.matchAll(/(?<![\w-])radial-gradient\s*\(/gi)) {
    const open = m.index + m[0].length - 1;
    let depth = 1;
    let i = open + 1;
    for (; i < chunk.length && depth; i += 1) {
      if (chunk[i] === '(') depth += 1;
      else if (chunk[i] === ')') depth -= 1;
    }
    yield { index: m.index, stops: chunk.slice(open + 1, Math.max(open + 1, i - 1)) };
  }
}

// The positions a decoration sits "behind" per the spec: a hero or a section,
// under any of the names a landing page gives it. Read off a selector, an
// element name or a class list.
const PORT_SPOTLIGHT_NAME = /(?:^|[\s_"'`.#])(?:hero|section|spotlight|panel|banner|masthead|feature|cta)(?![\w-])/i;
const PORT_SPOTLIGHT_TAG = /^(?:section|header|main|footer)$/i;

// Every background declaration in a chunk, with the value's own start offset
// inside it: `background` and `background-image`, the two that carry a
// gradient layer.
function* portBackgroundDeclarations(chunk, base = 0) {
  const re = /(?<![\w-])background(?:-image)?\s*:\s*([^;}"']{1,400})/gi;
  let m;
  while ((m = re.exec(chunk))) {
    const start = m.index + m[0].length - m[1].length;
    yield { index: base + start, value: m[1] };
  }
}

// radial-halo: a chromatic radial-gradient wash, saturated at the center and
// fading to transparent, on a dark surface. The dark ground is read only where
// the source states it - another layer of the same declaration, the rule's own
// background, or the element's own background class - so a glow the source
// never grounds goes unreported rather than guessed at.
function radialHaloMatch({ code }) {
  const hits = [];
  const tells = (chunk, base) => {
    for (const g of portRadialGradients(chunk)) {
      if (!portFadesOut(g.stops)) continue;
      if (!portColorTokens(g.stops).some(portIsSaturatedStop)) continue;
      hits.push(base + g.index);
      return;
    }
  };
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    if (!portIsDark(rule.body) && !portIsDark(rule.selector)) continue;
    for (const decl of portBackgroundDeclarations(rule.body, rule.index)) tells(decl.value, decl.index);
  }
  for (const cls of portClassStrings(code)) {
    // Tailwind's arbitrary value spells its spaces as underscores; the swap is
    // one-for-one, so the indexes still point into the file.
    tells(cls.value.replace(/_/g, ' '), cls.index);
  }
  return [...new Set(hits)];
}

// radial-spotlight-glow: the halo's translucent cousin - an accent radial
// gradient in alpha-bearing stops, fading to transparent, dropped behind a
// hero or section. The alpha is what keeps this tell and radial-halo apart:
// the halo paints, the spotlight hazes.
function radialSpotlightGlowMatch({ code }) {
  const hits = [];
  const tells = (chunk, base) => {
    for (const g of portRadialGradients(chunk)) {
      if (!portFadesOut(g.stops)) continue;
      const tokens = portColorTokens(g.stops);
      if (!tokens.length) continue;
      if (!tokens.some(portIsTranslucentStop)) continue;
      if (tokens.some(portIsSaturatedStop)) continue;
      hits.push(base + g.index);
      return;
    }
  };
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    if (!PORT_SPOTLIGHT_NAME.test(rule.selector)) continue;
    for (const decl of portBackgroundDeclarations(rule.body, rule.index)) tells(decl.value, decl.index);
  }
  for (const tag of portTags(code)) {
    const cls = portClassOf(tag.attrs);
    const named = PORT_SPOTLIGHT_TAG.test(tag.name) || PORT_SPOTLIGHT_NAME.test(cls);
    if (!named) continue;
    tells(cls.replace(/_/g, ' '), tag.index);
    tells(portStyleValue(tag.attrs), tag.index);
  }
  return [...new Set(hits)];
}

// A shadow value's layers, split on top-level commas (an rgba() color carries
// commas of its own).
function* portShadowLayers(value) {
  let depth = 0;
  let start = 0;
  for (let i = 0; i <= value.length; i += 1) {
    const c = value[i];
    if (c === '(') depth += 1;
    else if (c === ')') depth = Math.max(0, depth - 1);
    if ((c === ',' && depth === 0) || i === value.length) {
      yield { value: value.slice(start, i).trim() };
      start = i + 1;
    }
  }
}

// One shadow layer's lengths and color: the first length is the x offset, the
// second the y, the third the blur, the fourth the spread, and whatever
// follows is the color. A layer with no blur is unblurred, which is the
// hard-offset tell.
function portShadowParts(layer) {
  const colorStart = layer.value.search(/(?:rgba?|hsla?|#|0x)[\s(]/i);
  const head = colorStart === -1 ? layer.value : layer.value.slice(0, colorStart);
  const lengths = [];
  for (const m of head.matchAll(/(-?\d*\.?\d+)(px|rem|em)?/gi)) {
    lengths.push(Number(m[1]) * (m[2] ? (/re/i.test(m[2]) ? 16 : 1) : 1));
  }
  return { lengths, color: portColorTokens(layer.value)[0] || null };
}

// Every shadow declaration in a chunk, with the value's start offset: the CSS
// longhands, the JS style-object spellings, and Tailwind's arbitrary
// shadow-[...] class (underscores normalized to spaces).
function* portShadowDeclarations(chunk) {
  const re = /(?<![\w-])(?:box|text)[-_]?shadow\s*:\s*(?:"([^"]{1,240})"|'([^']{1,240})'|`([^`]{1,240})`|([^;}"'`]{1,240}))/gi;
  let m;
  while ((m = re.exec(chunk))) {
    const value = m[1] ?? m[2] ?? m[3] ?? m[4];
    yield { index: m.index + m[0].length - value.length, value };
  }
  for (const m of chunk.matchAll(/(?<![\w-])shadow-\[([^\]]{1,160})\]/g)) {
    yield { index: m.index, value: m[1].replace(/_/g, ' ') };
  }
}

// True when a color carries a hue of its own: chroma on the HSL read, bright
// enough to reach the screen. A neutral (black, gray, white) shadow states no
// hue and is the elevation shadow the spec recommends.
function portIsChromatic(token) {
  const hsl = portHslOfToken(token);
  return Boolean(hsl && hsl.s >= 0.2 && hsl.l > 0.05);
}

// dark-glow: a chromatic shadow in the two shapes the spec names. A
// zero-offset halo - no displacement, so the color reads as a light of its own
// - fires on any ground; a colored blur fires on a dark surface, which is
// where the colored glow has become the default look.
function darkGlowMatch({ code }) {
  const hits = [];
  const tells = (chunk, base, ground) => {
    for (const decl of portShadowDeclarations(chunk)) {
      for (const layer of [...portShadowLayers(decl.value)].map(portShadowParts)) {
        if (layer.lengths.length < 2 || !layer.color || !portIsChromatic(layer.color)) continue;
        const zero = layer.lengths[0] === 0 && layer.lengths[1] === 0;
        const blurred = layer.lengths.length > 2 && layer.lengths[2] > 0;
        if (zero || (blurred && ground)) { hits.push(base + decl.index); return; }
      }
    }
  };
  // The base is where the chunk itself starts, not where the thing carrying it
  // starts: a declaration's offset is chunk-relative, so `rule.index` or
  // `cls.index` (the attribute's start, not the value's) lands a few characters
  // early - and a few characters is a whole line once the file is CRLF, where
  // the first ci run's checkout cited the line above the box-shadow.
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    tells(rule.body, rule.bodyStart, portIsDark(rule.body) || portIsDark(rule.selector));
  }
  for (const cls of portClassStrings(code)) {
    tells(cls.value.replace(/_/g, ' '), cls.valueStart, portIsDark(cls.value));
  }
  for (const tag of portTags(code)) {
    const style = portStyleValueAt(tag.attrs);
    if (style.start === -1) continue;
    tells(style.value, tag.index + tag.name.length + style.start, portIsDark(tag.attrs));
  }
  return [...new Set(hits)];
}

// A small, fully round shape, read off a class list or a declaration block:
// Tailwind's rounded-full (or a 9999px / 100% radius) at a size step between
// 1.5 and 3 (6-12px), an arbitrary px size of 3-12px, or a CSS width or height
// of 3-12px. A dot that is not small, or not round, is not this shape.
function portSmallRound(text) {
  const round = /(?<![\w-])rounded-full(?![\w-])|border-radius\s*:\s*(?:\d{3,4}px|100%|50%|[1-9]\d?rem)/i.test(text);
  if (!round) return false;
  if (/(?<![\w-])(?:h|w|size)-(?:1\.5|2|2\.5|3)(?![\w-])/.test(text)) return true;
  const arbitrary = /(?<![\w-])(?:h|w|size)-\[(\d+(?:\.\d+)?)px\]/.exec(text);
  if (arbitrary) return Number(arbitrary[1]) >= 3 && Number(arbitrary[1]) <= 12;
  const css = /(?:^|[;{\s])(?:width|height)\s*:\s*(\d+(?:\.\d+)?)px/i.exec(text);
  return Boolean(css && Number(css[1]) >= 3 && Number(css[1]) <= 12);
}

// A looping pulse animation on the same chunk: the animate-pulse / animate-ping
// utility, or an animation naming a pulse/ping register that runs forever. A
// pulse anywhere else in the file does not make this element a status dot.
const PORT_PULSE_NAME = /(?<![\w-])(?:pulse|ping)(?![\w-])/i;
function portPulsesHere(chunk) {
  if (/(?<![\w-])animate-(?:pulse|ping)(?![\w-])/.test(chunk)) return true;
  for (const m of chunk.matchAll(PORT_ANIMATION_DECL)) {
    if (/\binfinite\b/i.test(m[1]) && PORT_PULSE_NAME.test(m[1])) return true;
  }
  return false;
}

// pulsing-dot: a small round indicator that loops a pulse. The dot shape and
// the pulse have to sit on the same element or in the same rule, so a pulsing
// button or a static status dot is not this tell. The spec's carve-out - an
// indicator tied to genuinely live, changing data - cannot be read from
// source, so the port reports the shape and the reviewer judges it.
function pulsingDotMatch({ code }) {
  const hits = [];
  for (const tag of portTags(code)) {
    if (!portSmallRound(tag.attrs) || !portPulsesHere(tag.attrs)) continue;
    hits.push(tag.index);
  }
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    if (!portSmallRound(`${rule.selector} ${rule.body}`)) continue;
    if (!portPulsesHere(rule.body)) continue;
    hits.push(rule.index);
  }
  return [...new Set(hits)];
}

// A hairline border: the 1px default a bare border utility states, or a CSS
// width of at most 1px. A thicker accent border is a different edge treatment
// and is not this tell.
const PORT_HAIRLINE_CLASS = /(?<![\w-])border(?:-[xytblres])?(?![-[\w])/;
function portHairlineBorder(text) {
  if (PORT_HAIRLINE_CLASS.test(text)) return true;
  const css = /(?:^|[;{\s])border(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?(?:-width)?\s*:\s*(\d*\.?\d+)px/i.exec(text);
  return Boolean(css && Number(css[1]) <= 1);
}

// True when one of a shadow's layers is wide and diffuse: a blur of 20px or
// more. A Tailwind named shadow states no blur in the source, so a card that
// reads its elevation from a named utility is not charged here.
const PORT_WIDE_BLUR_PX = 20;
function portWideDiffuseShadow(layers) {
  return layers.some(({ lengths }) => lengths.length > 2 && lengths[2] >= PORT_WIDE_BLUR_PX);
}

// gpt-thin-border-wide-shadow: the generated card row, read per card: one
// hairline border and one wide, diffuse shadow on the same element. The spec's
// tell is the row wearing both; a source read can only charge the card, so a
// single card carrying both is what this port reports and the row-wide shape
// is the reviewer's to confirm.
function gptThinBorderWideShadowMatch({ code }) {
  const hits = [];
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    if (!portHairlineBorder(rule.body) && !portHairlineBorder(rule.selector)) continue;
    for (const decl of portShadowDeclarations(rule.body)) {
      if (portWideDiffuseShadow([...portShadowLayers(decl.value)].map(portShadowParts))) {
        hits.push(rule.index);
        break;
      }
    }
  }
  for (const cls of portClassStrings(code)) {
    if (!portHairlineBorder(cls.value)) continue;
    for (const decl of portShadowDeclarations(cls.value.replace(/_/g, ' '))) {
      if (portWideDiffuseShadow([...portShadowLayers(decl.value)].map(portShadowParts))) {
        hits.push(cls.index);
        break;
      }
    }
  }
  for (const tag of portTags(code)) {
    if (!portHairlineBorder(tag.attrs)) continue;
    for (const decl of portShadowDeclarations(portStyleValue(tag.attrs))) {
      if (portWideDiffuseShadow([...portShadowLayers(decl.value)].map(portShadowParts))) {
        hits.push(tag.index);
        break;
      }
    }
  }
  return [...new Set(hits)];
}

// hard-offset-shadow: a shadow displaced by 4px or more with no blur. The
// spec treats it as a review prompt - a neobrutalist direction earns it - so
// the message says so, and the waiver the spec names goes through the engine's
// normal ignore machinery.
const PORT_HARD_OFFSET_PX = 4;
function hardOffsetShadowMatch({ code }) {
  const hits = [];
  const tells = (chunk, base) => {
    for (const decl of portShadowDeclarations(chunk)) {
      for (const { lengths } of [...portShadowLayers(decl.value)].map(portShadowParts)) {
        if (lengths.length < 2) continue;
        const offset = Math.max(Math.abs(lengths[0]), Math.abs(lengths[1]));
        const blur = lengths.length > 2 ? lengths[2] : 0;
        if (blur === 0 && offset >= PORT_HARD_OFFSET_PX) { hits.push(base + decl.index); return; }
      }
    }
  };
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    tells(rule.body, rule.index);
  }
  for (const cls of portClassStrings(code)) tells(cls.value.replace(/_/g, ' '), cls.index);
  for (const tag of portTags(code)) tells(portStyleValue(tag.attrs), tag.index);
  return [...new Set(hits)];
}

// repeating-stripes-gradient: stripes tiled by a repeating gradient - the
// three the CSS grammar defines - used as surface decoration. Read in the
// background positions only: a background or background-image declaration, a
// Tailwind bg-[...] value, or an inline style. A mask layer is left alone - a
// repeating gradient that masks an image is a material, not a surface
// decoration.
function repeatingStripesGradientMatch({ code }) {
  const hits = [];
  const tells = (chunk, base) => {
    const m = /(?<![\w-])repeating-(?:linear|radial|conic)-gradient\s*\(/i.exec(chunk);
    if (m) hits.push(base + m.index);
  };
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    for (const decl of portBackgroundDeclarations(rule.body, rule.index)) tells(decl.value, decl.index);
  }
  for (const cls of portClassStrings(code)) tells(cls.value.replace(/_/g, ' '), cls.index);
  for (const tag of portTags(code)) tells(portStyleValue(tag.attrs), tag.index);
  return [...new Set(hits)];
}

// A clip-path that approximates an organic contour in two shapes: a polygon
// with many arbitrary vertices (8 or more), or a path() whose data carries a
// curve command. Geometry - cut corners, a chamfer, a hexagon, a circle -
// stays quiet.
function portIsOrganicClip(value) {
  const polygon = /(?<![\w-])(?:clip-path|clipPath|clip-\[)\s*:?\s*["']?\s*polygon\(([^)]{1,600})\)/i.exec(value)
    || /polygon\(([^)]{1,600})\)/i.exec(value);
  if (polygon) {
    const vertices = polygon[1].split(/[\s,]+/).filter((token) => /[\d.]/.test(token)).length;
    return vertices >= 16; // an x and a y for each of 8 or more points
  }
  const path = /path\(\s*["']([^"']{1,600})["']/i.exec(value);
  if (path) return /[csqta]/i.test(path[1].replace(/\s+/g, ''));
  return false;
}

// organic-clip-path: a torn edge, blob or silhouette approximated in CSS. The
// two shapes are read off clip-path declarations, style objects and Tailwind's
// arbitrary clip-[...] value. A polygon whose vertices are cut by a nested
// calc() is under-counted, so the read is deliberately conservative.
function organicClipPathMatch({ code }) {
  const hits = [];
  const tells = (chunk, base) => {
    if (portIsOrganicClip(chunk)) hits.push(base);
  };
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    const re = /(?<![\w-])clip-path\s*:\s*([^;}]{1,400})/gi;
    let m;
    while ((m = re.exec(rule.body))) {
      const start = m.index + m[0].length - m[1].length;
      tells(m[1], rule.index + start);
    }
  }
  for (const cls of portClassStrings(code)) tells(cls.value.replace(/_/g, ' '), cls.index);
  for (const tag of portTags(code)) tells(portStyleValue(tag.attrs), tag.index);
  return [...new Set(hits)];
}

// ---------- ported matchers, batch 3 (Task V2-5) ----------
// Eight more rules implemented in place: the copy and chrome cluster -
// hero-eyebrow-chip, kicker-above-heading, numbered-section-labels,
// marketing-buzzword, theater-slop-phrase and repeated-container-text - then
// codex-grid-background and shape-assembled-illustration, the two remaining
// code-level reads whose line a source read can hold. Same contract as the
// batches above: the engine calls each matcher with {code, stack, file}, the
// matcher returns indexes into the comment-blanked code, and every port
// declares the stacks it reads.

// Every element in the file, with the span of its own subtree and the text at
// its head, so the element after it - the sibling a reader sees under it - can
// be read. A self-closing tag has no subtree; a void HTML element (br, img,
// input) declares none, so its elementEnd is -1 and the callers below skip it.
// The text is read from the first 300 characters of the subtree because a label
// is short, and a long one would otherwise cost a slice per element.
function* portElements(code) {
  for (const tag of portTags(code)) {
    const end = /\/>$/.test(code.slice(tag.index, tag.end)) ? tag.end : portElementEnd(code, tag.name, tag.end);
    const text = end === -1 ? '' : code
      .slice(tag.end, Math.min(end, tag.end + 300))
      .replace(/<[^>]*>/g, ' ').replace(/\{[^{}]*\}/g, ' ').replace(/\s+/g, ' ').trim();
    yield { name: tag.name, attrs: tag.attrs, index: tag.index, tagEnd: tag.end, elementEnd: end, text };
  }
}

// A heading: the h1-h6 tags, or a component named for one. Three positions a
// label can ride in relative to one - directly above it, directly below its
// close, or as its first child.
const PORT_HEADING_OPEN = /^<(?:h[1-6]|Heading)\b/i;
const PORT_HEADING_OPEN_END = /<(?:h[1-6]|Heading)\b[^>]*>$/i;
const PORT_HEADING_CLOSE = /<\/(?:h[1-6]|Heading)\s*>$/i;

// Every font size a chunk states, in px: a class list (Tailwind's named steps
// and arbitrary values, through the batch-1 reader), an inline style's
// fontSize, or a CSS font-size declaration. A chunk that states no readable
// size states none, and the reads below never guess one.
function portStatedSizes(text) {
  const out = portClassSizes(text);
  const inline = /\bfontSize\s*:\s*["']?(\d+(?:\.\d+)?)\s*(rem|px|em)?["']?/i.exec(text);
  if (inline) out.push(Number(inline[1]) * (inline[2] && /re/i.test(inline[2]) ? 16 : 1));
  const css = PORT_CSS_SIZE.exec(text);
  if (css) out.push(Number(css[1]) * (/re/i.test(css[2]) ? 16 : 1));
  return out.filter((px) => px > 0);
}

// A tiny label: every size the chunk states is at most 14px, and it states one.
// A size that comes from a parent, a variable or a stylesheet class the element
// only names is not readable here, which is the deliberate under-report.
const PORT_TINY_PX = 14;
function portIsTiny(text) {
  const sizes = portStatedSizes(text);
  return sizes.length > 0 && sizes.every((px) => px <= PORT_TINY_PX);
}

// A tracked label: letter-spacing wider than the face's own. Tailwind's
// tracking-wider and tracking-widest, an arbitrary tracking value at 0.05em or
// more (0.75px or more), or a letter-spacing declaration past the same line.
// tracking-wide (0.025em) is under the line and is not read.
function portIsTracked(text) {
  if (/(?<![\w-])tracking-(?:wider|widest)(?![\w-])/.test(text)) return true;
  const arbitrary = /(?<![\w-])tracking-\[(\d+(?:\.\d+)?)(em|rem|px)\]/i.exec(text);
  if (arbitrary) return Number(arbitrary[1]) >= (arbitrary[2] === 'px' ? 0.75 : 0.05);
  const css = /(?:^|[;{\s])letter-spacing\s*:\s*(-?\d*\.?\d+)(em|rem|px)/i.exec(text);
  if (!css) return false;
  return Number(css[1]) >= (css[2] === 'px' ? 0.75 : 0.05);
}

// An uppercased label: the utility, the CSS keyword, the font-variant spelling,
// or the element's own text written in capitals. The spec names both registers,
// and a label the author typed in capitals is as much an uppercase label as one
// a stylesheet uppercases - the vendored web fixture writes QUICK ACTIONS in the
// markup and uppercases nothing.
const PORT_LABEL_LETTERS = 4;
function portIsUpperOrSmallCaps(text, own = '') {
  if (/(?<![\w-])uppercase(?![\w-])/i.test(text)) return true;
  if (/(?:text-transform|font-variant(?:-caps)?)\s*:\s*[^;}]{0,24}small-caps/i.test(text)) return true;
  const letters = (own.match(/[A-Za-z]/g) || []).length;
  if (letters < PORT_LABEL_LETTERS) return false;
  return (own.match(/[A-Z]/g) || []).length / letters >= 0.9;
}

// The style-carrying part of an element's attribute slice: its class value and
// its inline style. The readers above parse a class *value*, so handing them the
// whole slice (class="text-xs ...") would read no size at all; a size, a
// tracking or a radius stated in another attribute (an id, an aria-label)
// states nothing about the element's look either.
function portStyleOf(attrs) {
  return `${portClassOf(attrs)} ${portStyleValue(attrs)}`;
}

// The label shape both chrome rules read: tiny, tracked, and set in uppercase
// or small caps, all three on the same element.
function portIsKickerLabel(style, text) {
  return portIsTiny(style) && portIsTracked(style) && portIsUpperOrSmallCaps(style, text);
}

// A display size - the step a hero headline is set at. The same read
// oversized-h1 makes, off an attribute slice or a declaration body.
function portIsDisplaySize(text) {
  if (/(?<![\w-])text-(?:[5-9]xl)(?![\w-])/.test(text)) return true;
  const arbitrary = /(?<![\w-])text-\[(\d{2,4})px\]/.exec(text);
  if (arbitrary && Number(arbitrary[1]) >= 48) return true;
  const inline = /\bfontSize\s*:\s*["']?(\d+(?:\.\d+)?)(rem|px|em)?["']?/i.exec(text);
  if (inline) return Number(inline[1]) >= (/re/i.test(inline[2] || '') ? 3 : 48);
  const css = PORT_CSS_SIZE.exec(text);
  if (css) return Number(css[1]) * (/re/i.test(css[2]) ? 16 : 1) >= 48;
  return false;
}

// A pill: fully rounded ends. Tailwind's rounded-full, a border-radius at or
// past 999px, or a 50% radius.
function portIsPill(text) {
  if (/(?<![\w-])rounded-full(?![\w-])/.test(text)) return true;
  const radius = /(?:^|[;{\s])border-radius\s*:\s*(\d+(?:\.\d+)?)(px|rem|em|%)/i.exec(text);
  if (!radius) return false;
  if (radius[2] === '%') return Number(radius[1]) >= 50;
  return Number(radius[1]) * (/^re/i.test(radius[2]) ? 16 : 1) >= 999;
}

// kicker-above-heading: a tiny tracked uppercase label sitting as its own block
// directly above a heading, repeated or not. The position is part of the read,
// so a label that sits anywhere else, and a stylesheet that defines the class
// without ever placing it beside a heading, both go unreported.
function kickerAboveHeadingMatch({ code }) {
  const hits = [];
  for (const el of portElements(code)) {
    if (el.elementEnd === -1) continue;
    if (!portIsKickerLabel(portStyleOf(el.attrs), el.text)) continue;
    const after = code.slice(el.elementEnd, el.elementEnd + 400).replace(/^\s+/, '');
    if (PORT_HEADING_OPEN.test(after)) hits.push(el.index);
  }
  return [...new Set(hits)];
}

// hero-eyebrow-chip: the same label shape sitting immediately above an
// oversized hero headline, or the same shape rendered as a pill chip. The two
// rules overlap where a hero eyebrow sits above an oversized headline: the spec
// describes one shape twice, so a reviewer sees two ids on that line and reads
// each for what it says.
function heroEyebrowChipMatch({ code }) {
  const hits = [];
  for (const el of portElements(code)) {
    if (el.elementEnd === -1) continue;
    const style = portStyleOf(el.attrs);
    if (!portIsKickerLabel(style, el.text)) continue;
    if (portIsPill(style)) {
      hits.push(el.index);
      continue;
    }
    const after = code.slice(el.elementEnd, el.elementEnd + 400).replace(/^\s+/, '');
    const heading = PORT_HEADING_OPEN.exec(after);
    if (!heading) continue;
    const attrs = after.slice(heading.index, portTagEnd(after, heading.index + heading[0].length));
    if (portIsDisplaySize(attrs)) hits.push(el.index);
  }
  return [...new Set(hits)];
}

// numbered-section-labels: a small numeric index label riding next to a section
// heading, repeated section after section. Read as an element whose whole own
// text is a number, set small, beside a heading; the file has to carry the
// pattern, because the spec's tell is the repetition and not the one label.
function numberedSectionLabelsMatch({ code }) {
  const labels = [];
  for (const el of portElements(code)) {
    if (el.elementEnd === -1) continue;
    const text = code.slice(el.tagEnd, el.elementEnd)
      .replace(/<[^>]*>/g, ' ').replace(/\{[^{}]*\}/g, ' ').replace(/\s+/g, ' ').trim();
    if (!/^\d{1,2}\.?$/.test(text)) continue;
    if (!portIsTiny(portStyleOf(el.attrs))) continue;
    const before = code.slice(0, el.index).replace(/\s+$/, '');
    const after = code.slice(el.elementEnd, el.elementEnd + 400).replace(/^\s+/, '');
    if (!PORT_HEADING_OPEN.test(after)
      && !PORT_HEADING_CLOSE.test(before)
      && !PORT_HEADING_OPEN_END.test(before)) continue;
    labels.push(el.index);
  }
  return labels.length >= 2 ? [...new Set(labels)] : [];
}

// A container a reader would call one card, panel or slot: a tag that names one,
// or an element whose class names one. The spec's tell is inside a single card
// or panel, so the read never treats the page or the document as the container.
// Table-structure tags (table, thead, tbody, tfoot, tr, td, th) are NOT
// containers: one status value per column across three rows is a data table
// reporting a fact, not a label wired into every slot of a template, and the
// spec's tell is the second one.
const PORT_CONTAINER_TAG = /^(?:section|article|aside|dialog|fieldset|figure|li|details|form|ul|ol)$/i;
const PORT_CONTAINER_NAME = /(?:^|[\s_"'`.#-])(?:card|panel|tile|surface|box|sheet|dialog|modal|drawer|popover|tooltip|callout|alert|banner|toast|stat|metric|badge|chip|slot|cell|row|item|section|block|container)(?!\w)/i;

// Table-structure tags: a data table's own elements, in every breadth. The
// tell is a label wired into every slot of a template; a column of the same
// status value is a table reporting a fact, so its cells never feed the count
// below - whether the table sits alone or inside a card.
const PORT_TABLE_TAG = /^(?:table|thead|tbody|tfoot|tr|td|th)$/i;

// repeated-container-text: the same literal text three or more times inside one
// container. Read off the text nodes inside the container's own span, so a
// string wired through a prop, a map() or a component slot never repeats
// literally in source and goes unreported - the rendered repeat count is the
// authority and this is the source read. The innermost container carrying the
// repeat is charged, not the section around it.
const PORT_REPEAT_MIN = 3;
function repeatedContainerTextMatch({ code }) {
  const elements = [...portElements(code)];
  const tables = elements
    .filter((el) => el.elementEnd !== -1 && PORT_TABLE_TAG.test(el.name))
    .map((el) => [el.index, el.elementEnd]);
  const inTable = (index) => tables.some(([from, to]) => index > from && index < to);
  const containers = [];
  for (const el of elements) {
    if (el.elementEnd === -1) continue;
    if (!PORT_CONTAINER_TAG.test(el.name) && !PORT_CONTAINER_NAME.test(portClassOf(el.attrs))) continue;
    const counts = new Map();
    for (const m of code.slice(el.tagEnd, el.elementEnd).matchAll(/(?<=>)([^<>{}]{1,300})(?=<)/g)) {
      if (inTable(el.tagEnd + m.index)) continue;
      const text = m[1].replace(/\s+/g, ' ').trim();
      if (text.length < 3) continue;
      counts.set(text, (counts.get(text) || 0) + 1);
    }
    if ([...counts.values()].some((count) => count >= PORT_REPEAT_MIN)) {
      containers.push({ index: el.index, end: el.elementEnd });
    }
  }
  return containers
    .filter((one) => !containers.some((other) => other.index > one.index && other.end <= one.end))
    .map((one) => one.index);
}

// Every text run in the file, with where it starts: a text node between tags,
// and a quoted string. Those are the two places prose lives in source, so a
// phrase inside a class name, an identifier or a comment counts for nothing.
function* portTextRuns(code) {
  for (const m of code.matchAll(/(?<=>)([^<>{}]{1,600})(?=<)/g)) yield { index: m.index, value: m[1] };
  for (const m of code.matchAll(/"([^"\n]{1,300})"|'([^'\n]{1,300})'|`([^`\n]{1,300})`/g)) {
    const value = m[1] ?? m[2] ?? m[3];
    yield { index: m.index + m[0].length - value.length, value };
  }
}

// The generic SaaS phrases, read as phrases. The spec names single verbs
// (streamline, empower, supercharge) alongside its compounds, but a bare
// generic verb turns up in ordinary product copy - the vendored native fixture
// says "Unlock your potential with seamless planning" and means it - so the
// port reads two-word-and-longer cliches and leaves the bare verbs to a
// reviewer. The list is the spec's own examples plus the canonical
// generated-landing cliches. Task V2-5's review removed four entries that
// turned up in ordinary engineering prose ("deep dive", "dive deep", "delve
// into", "built to scale") and the one bare adjective ("frictionless"); they
// stay with the reviewer rather than charge a documentation page.
const PORT_BUZZWORD_PHRASES = [
  'streamline your', 'streamline the', 'streamlined workflow', 'streamlined workflows',
  'streamline operations', 'streamline processes',
  'empower your', 'empowering your',
  'supercharge your',
  'world-class', 'enterprise-grade', 'next-generation', 'next generation',
  'cutting-edge', 'state-of-the-art', 'best-in-class', 'bleeding-edge',
  'seamless integration', 'seamlessly integrate', 'seamlessly integrates',
  'seamless experience', 'seamless workflow',
  'all-in-one', 'all in one',
  'fast-paced world', 'ever-evolving landscape', 'ever-changing landscape',
  'revolutionize your', 'revolutionize the way',
  'game-changing', 'game changer',
  'harness the power', 'leverage the power', 'unlock the power', 'unlock the full',
  'to the next level',
  'actionable insights',
  'future-proof', 'mission-critical',
  'at your fingertips',
  'say goodbye to',
  'designed to help',
  'elevate your', 'transform your', 'transform the way',
  'robust and scalable', 'highly scalable', 'infinitely scalable',
];
const PORT_BUZZWORD_RE = new RegExp(
  `(?<![\\w-])(?:${PORT_BUZZWORD_PHRASES
    .map((phrase) => phrase.split(/\s+/).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'))
    .join('|')})(?![\\w-])`,
  'i',
);

// marketing-buzzword: a generic SaaS phrase in a text position. One finding per
// run, however many phrases the run carries.
function marketingBuzzwordMatch({ code }) {
  const hits = [];
  for (const run of portTextRuns(code)) {
    const m = PORT_BUZZWORD_RE.exec(run.value);
    if (m) hits.push(run.index + m.index);
  }
  return [...new Set(hits)];
}

// The word, both spellings, and the two reads that make it a dismissal rather
// than a place: a dismissal marker in the run before it, or one of the domains
// the tic names in a "<domain> theater" compound. Every literal theater - a
// movie theater, the operating theater, the theatre of war - is absent from
// both reads, so none of them is charged.
const PORT_THEATER_WORD = /(?<![\w-])(?:theater|theatre)(?![\w-])/gi;
const PORT_THEATER_DISMISSAL = /(?<![\w-])(?:not|no|nothing|isn'?t|aren'?t|beyond|more|less|just|merely|hardly|rather|instead|without|pure|mere|only|simply|stop|quit|cheap|fake|nonsense|pointless)(?![\w-])[^.;!?\n]{0,40}$/i;
const PORT_THEATER_DOMAIN = /(?<![\w-])(?:security|compliance|product|growth|venture|marketing|design|roadmap|release|data|feature|launch|brand|procurement|enterprise|platform|process|demo|deck|meeting|workshop|standup|agile|innovation|transformation)(?![\w-])\s$/i;

function theaterSlopPhraseMatch({ code }) {
  const hits = [];
  for (const run of portTextRuns(code)) {
    for (const m of run.value.matchAll(PORT_THEATER_WORD)) {
      const before = run.value.slice(Math.max(0, m.index - 60), m.index);
      if (PORT_THEATER_DISMISSAL.test(before) || PORT_THEATER_DOMAIN.test(before)) {
        hits.push(run.index + m.index);
        break;
      }
    }
  }
  return [...new Set(hits)];
}

// Every linear-gradient call in a chunk, with its own argument list, paren
// matched the way portRadialGradients matches a radial-gradient.
function* portLinearGradients(chunk) {
  for (const m of chunk.matchAll(/(?<![\w-])(?:repeating-)?linear-gradient\s*\(/gi)) {
    const open = m.index + m[0].length - 1;
    let depth = 1;
    let i = open + 1;
    for (; i < chunk.length && depth; i += 1) {
      if (chunk[i] === '(') depth += 1;
      else if (chunk[i] === ')') depth -= 1;
    }
    yield { index: m.index, args: chunk.slice(open + 1, Math.max(open + 1, i - 1)) };
  }
}

// A hairline layer: a gradient whose stops step a line of at most 2px. The
// codex grid recipe paints one vertical and one horizontal line this way and
// tiles the pair with a fixed pixel cell.
function portIsHairlineGradient(args) {
  for (const m of args.matchAll(/(\d+(?:\.\d+)?)px/gi)) {
    if (Number(m[1]) <= 2) return true;
  }
  return false;
}

// The surfaces the spec reserves a grid overlay for: a canvas, a map, a
// blueprint, a chart. Named out, so the rule reads a decorative background and
// not a working instrument panel.
const PORT_GRID_SURFACE = /(?:^|[\s_"'`.#-])(?:canvas|map|blueprint|chart|plot|graph|floorplan|survey|cad|gis|measurement|isometric)(?!\w)/i;

// Tailwind's arbitrary background value, which carries no `background:` keyword:
// bg-[linear-gradient(...) linear-gradient(...)]. The underscores Tailwind spells
// its spaces with are normalized by the caller before this reads.
function* portArbitraryBackgrounds(chunk, base = 0) {
  for (const m of chunk.matchAll(/(?<![\w-])bg-\[([^\]]{1,400})\]/g)) {
    yield { index: base + m.index, value: m[1] };
  }
}

// Every background position in a chunk, in the spellings a style object uses as
// well as the two a stylesheet does. The batch-2 declaration reader covers
// `background:` and `background-image:`; a camelCase `backgroundImage:` in a
// style object is the same position and is added here rather than by widening
// that reader, so the batch-2 rules keep the read they were proven with.
function* portBackgroundPositions(chunk, base = 0) {
  yield* portBackgroundDeclarations(chunk, base);
  for (const m of chunk.matchAll(/(?<![\w-])backgroundImage\s*:\s*["']([^"']{1,400})["']/gi)) {
    yield { index: base + m.index, value: m[1] };
  }
}

// A fixed pixel cell: a background-size that states a length in px, in a
// declaration or in Tailwind's arbitrary size spellings. A percentage, cover or
// contain tiles nothing and is not the recipe.
function portStatesPixelCell(text) {
  const size = /(?:^|[;{\s,])(?:background-size|backgroundSize)\s*:\s*["']?([^;}"']{1,60})/i.exec(text);
  if (size && /\d+(?:\.\d+)?px/i.test(size[1])) return true;
  return /\[(?:background-)?(?:size|length):[^\]]{0,40}\d+(?:\.\d+)?px/i.test(text);
}

// codex-grid-background: a decorative grid drawn with two hairline
// linear-gradient layers tiled by a fixed pixel cell. Read in a background
// position - a declaration, a Tailwind arbitrary value, an inline style - with
// the cell stated in the same chunk that carries the layers: the rule's body,
// the class list, or the element's own style. A grid whose layers sit in the
// class list and whose cell sits in an inline style (or the other way round) is
// two reads apart and goes unreported. A single hairline layer is stripes, which
// repeating-stripes-gradient reads; a repeating gradient that tiles itself
// states no cell and is not this tell either.
function codexGridBackgroundMatch({ code }) {
  const hits = [];
  // `base` is where the chunk starts in the file, and the two readers below
  // already carry it: portBackgroundPositions and portArbitraryBackgrounds both
  // take it and yield file-absolute indexes, so the index they hand back is the
  // one to cite. Adding `base` again here cited the chunk twice on every path
  // whose base is not zero - the JSX inline-style and Tailwind-class paths, where
  // a tag or a class attribute starts well past the first character - which is
  // the wrong-line defect Task V2-6 repaired. A port that composes a base-offset
  // helper must not add the base a second time, and the base it is handed has to
  // be where the chunk itself starts: an inline style object sits hundreds of
  // characters past the tag carrying it, so handing the tag's index to offsets
  // read off the style value lands on a line near the tag instead of on the
  // declaration.
  const tells = (chunk, base) => {
    const backgrounds = [
      ...portBackgroundPositions(chunk, base),
      ...portArbitraryBackgrounds(chunk, base),
    ];
    for (const decl of backgrounds) {
      const layers = [...portLinearGradients(decl.value)].filter((layer) => portIsHairlineGradient(layer.args));
      if (layers.length >= 2 && portStatesPixelCell(chunk)) {
        hits.push(decl.index);
        return;
      }
    }
  };
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    if (PORT_GRID_SURFACE.test(rule.selector)) continue;
    tells(rule.body, rule.bodyStart);
  }
  for (const cls of portClassStrings(code)) {
    if (PORT_GRID_SURFACE.test(cls.value)) continue;
    tells(cls.value.replace(/_/g, ' '), cls.valueStart);
  }
  for (const tag of portTags(code)) {
    // The carve-out reads the class and the inline style - the places that name
    // the surface. An aria-label, a data attribute or an id says nothing about
    // the surface the grid is drawn on, so a decorative grid that carries the
    // carved word in one of those is still charged.
    if (PORT_GRID_SURFACE.test(portStyleOf(tag.attrs))) continue;
    const style = portStyleValueAt(tag.attrs);
    if (style.start === -1) continue;
    tells(style.value, tag.index + style.start);
  }
  return [...new Set(hits)];
}

// The primitives a pictorial scene is assembled from. Icons and logos use these
// too, which is why both gates below have to be met before this rule fires.
const PORT_SVG_PRIMITIVE = /<(?:rect|circle|ellipse|path|polygon|polyline|line)(?=[\s/>])/gi;

// The names that keep an SVG out of this read: an icon, a logo, a chart or a
// data graphic is fine at its own scale, exactly as the spec says.
const PORT_SVG_CARVED_OUT = /(?:icon|logo|brand|sprite|chart|graph|plot|diagram|avatar|badge|glyph|symbol|flag|payment)/i;

// The largest size an svg states, in px: its own width and height attributes
// (JSX's numeric spelling included), its viewBox, its class sizes, or its inline
// style. A size the source never states is not read.
function portSvgExtent(attrs) {
  const sizes = [];
  for (const m of attrs.matchAll(/(?<![\w-])(?:width|height)\s*=\s*(?:\{\s*)?["']?(\d+(?:\.\d+)?)(px|rem|em)?/gi)) {
    sizes.push(Number(m[1]) * (/re/i.test(m[2] || '') ? 16 : 1));
  }
  const viewBox = /viewBox\s*=\s*["']?[-\d.\s]+?\s+([-\d.]+)\s+([-\d.]+)/i.exec(attrs);
  if (viewBox) sizes.push(Number(viewBox[1]), Number(viewBox[2]));
  for (const m of attrs.matchAll(/(?<![\w-])[wh]-(\d{1,3})(?![\w/-])/g)) sizes.push(Number(m[1]) * 4);
  const inline = /(?:width|height)\s*:\s*["']?(\d+(?:\.\d+)?)(px|rem|em)?/gi;
  let m;
  while ((m = inline.exec(attrs))) sizes.push(Number(m[1]) * (/re/i.test(m[2] || '') ? 16 : 1));
  return sizes.filter((px) => px > 0);
}

// shape-assembled-illustration: a large inline SVG building a pictorial scene
// from a pile of primitive shapes. Both gates have to be met - eight or more
// primitives inside the svg, and the largest size it states at 200px or more -
// so an icon set and a chart stay quiet, and an svg whose size the source never
// states goes unreported rather than guessed at. The spec marks it advisory: a
// deliberately assembled graphic is a real direction, so this is a review
// prompt, not a verdict.
const PORT_SVG_PILE = 8;
const PORT_SVG_HERO_PX = 200;
function shapeAssembledIllustrationMatch({ code }) {
  const hits = [];
  const opens = /<svg\b/gi;
  let open;
  while ((open = opens.exec(code))) {
    const tagEnd = portTagEnd(code, open.index);
    if (tagEnd === -1) continue;
    const attrs = code.slice(open.index, tagEnd);
    if (PORT_SVG_CARVED_OUT.test(attrs)) continue;
    const close = code.slice(tagEnd).search(/<\/svg\s*>/i);
    if (close === -1) continue;
    const primitives = (code.slice(tagEnd, tagEnd + close).match(PORT_SVG_PRIMITIVE) || []).length;
    if (primitives < PORT_SVG_PILE) continue;
    if (Math.max(0, ...portSvgExtent(attrs)) >= PORT_SVG_HERO_PX) hits.push(open.index);
  }
  return hits;
}

// ---------- ported matchers, batch 4 (Task V2-6) ----------
// Eight more rules implemented in place, the self-contained static rules the
// earlier batches left: blinking-cursor and italic-serif-display (the type and
// motion registers), em-dash-overuse and aphoristic-cadence (the two copy
// cadence tells, read as document-level counts with the spec's own thresholds),
// extreme-negative-tracking and wide-tracking (the letter-spacing extremes on
// body copy), buried-raster and clipped-overflow-container (the two shapes the
// page computes but the source states). Same contract as every batch above.

// True when the position sits inside one of the given tags: the code before it
// holds more opens than closes of that name. Used to keep code samples, scripts
// and editable fields out of the copy reads.
function portInsideAny(code, index, alternation) {
  const token = new RegExp(`<(?:${alternation})(?=[\\s/>])|</(?:${alternation})\\s*>`, 'gi');
  const upto = code.slice(0, index);
  let depth = 0;
  let m;
  while ((m = token.exec(upto))) depth += m[0][1] === '/' ? -1 : 1;
  return depth > 0;
}

// The own text of the element opened at `tagStart`, or "" when it cannot be
// read: the first 300 characters of its subtree with tags and expressions
// blanked, whitespace collapsed. A void or self-closing element has none.
function portOwnText(code, tagStart) {
  const tagEnd = portTagEnd(code, tagStart);
  if (tagEnd === -1) return '';
  const name = /^<([A-Za-z][\w:.-]*)/.exec(code.slice(tagStart, tagEnd))?.[1];
  if (!name) return '';
  const end = portElementEnd(code, name, tagEnd);
  if (end === -1) return '';
  return code
    .slice(tagEnd, Math.min(end, tagEnd + 300))
    .replace(/<[^>]*>/g, ' ').replace(/\{[^{}]*\}/g, ' ').replace(/\s+/g, ' ').trim();
}

// True when the element at `index` sits inside a hero or landing section: a
// main, header or section element, or one whose own class names the surface.
// The spec scopes the blinking cursor to that section, so a caret anywhere else
// in the file is not the tell.
const PORT_LANDING_SURFACE = /(?:^|[\s_"'`.#-])(?:hero|landing|masthead|banner|headline|typewriter|terminal|prompt)(?![\w-])/i;
function portInLandingSection(code, index) {
  let at = code.lastIndexOf('<', index);
  for (let depth = 0; at !== -1 && depth < 12; depth += 1) {
    const tagEnd = portTagEnd(code, at + 1);
    if (tagEnd !== -1) {
      const slice = code.slice(at, Math.min(tagEnd, at + 400));
      const name = /^<([A-Za-z][\w:.-]*)/.exec(slice)?.[1] || '';
      const elementEnd = name ? portElementEnd(code, name, tagEnd) : -1;
      if (elementEnd === -1 || elementEnd > index) {
        if (/^(?:main|header|section)$/i.test(name)) return true;
        if (PORT_LANDING_SURFACE.test(portStyleOf(slice))) return true;
      }
    }
    at = code.lastIndexOf('<', at - 1);
  }
  return false;
}

// A caret bar: a width of at most 4px beside a readable height, the shape a
// typed caret is drawn with. A width or a height the source never states is not
// read.
function portCaretBar(text) {
  const width = /(?<![\w-])(?:w-(?:0\.5|px|\[[1-4](?:\.\d+)?px\])|width\s*:\s*[1-4](?:\.\d+)?px)/i.test(text);
  if (!width) return false;
  return /(?<![\w-])(?:h-(?:\d{1,2}|1[0-9]|20|24|\[\d+(?:\.\d+)?(?:px|rem|em)\])|height\s*:\s*(?:\d{2,}(?:\.\d+)?px|[1-9]\d?(?:\.\d+)?(?:rem|em)))/i.test(text);
}

// A caret glyph: the element's own text is one block or bar character.
const PORT_CARET_GLYPH = /^[\u258d\u258e\u258c\u2502|_]$/;

// A blink on the same chunk: Tailwind's animate-blink (and its arbitrary
// spelling), or an animation naming a blink, caret or typing register that runs
// in steps or forever. A pulse is a different rule's tell and is not read here.
function portBlinkHere(chunk) {
  if (/(?<![\w-])animate-(?:blink|caret|typing)(?![\w-])/i.test(chunk)) return true;
  if (/(?<![\w-])animate-\[[^\]]{0,90}(?:blink|caret|typing|typewriter)(?![\w-])/i.test(chunk)) return true;
  for (const m of chunk.matchAll(PORT_ANIMATION_DECL)) {
    if (/\b(?:infinite|steps\s*\()/i.test(m[1])
      && /(?<![\w-])(?:blink|caret|typing|typewriter)(?![\w-])/i.test(m[1])) return true;
  }
  return false;
}

// blinking-cursor: a caret drawn where there is no input, blinking, inside a
// hero or landing section. The shape and the blink have to sit on the same
// element, and a caret inside a real field, a code sample or an editable region
// is carved out: those draw their own caret.
function blinkingCursorMatch({ code }) {
  const hits = [];
  for (const el of portElements(code)) {
    if (/^(?:input|textarea|script|style|pre|code|kbd|samp)$/i.test(el.name)) continue;
    if (/contenteditable|role\s*=\s*["']textbox["']/i.test(el.attrs)) continue;
    if (portInsideAny(code, el.index, 'pre|code|kbd|samp|textarea|script|style')) continue;
    const style = portStyleOf(el.attrs);
    const glyph = PORT_CARET_GLYPH.test(el.text);
    if (!glyph && !portCaretBar(style)) continue;
    if (!portBlinkHere(style)) continue;
    if (!portInLandingSection(code, el.index)) continue;
    hits.push(el.index);
  }
  return [...new Set(hits)];
}

// The serif faces the spec names, plus the serif display faces that ship beside
// them in the same generated hero. Read in a font position, never as prose.
const PORT_SERIF_DISPLAY_FACE = /(?<![\w-])(?:fraunces|recoleta|playfair(?:\s+display)?|newsreader|instrument\s+serif|dm\s+serif(?:\s+display)?|lora|merriweather|pt\s+serif|source\s+serif(?:\s+4)?|crimson(?:\s+(?:text|pro))?|libre\s+caslon|eb\s+garamond|garamond|spectral|cormorant)(?![\w-])/i;

// An italic register: the utility, the CSS keyword, or an inline fontStyle.
function portIsItalic(text) {
  return /(?<![\w-])italic(?![\w-])/i.test(text)
    || /font-(?:style|variant)\s*:\s*[^;}]{0,24}italic/i.test(text);
}

// A serif display face: one of the named faces, Tailwind's font-serif, or a
// font-family value whose stack ends in the serif keyword.
function portIsSerifDisplay(text) {
  if (PORT_SERIF_DISPLAY_FACE.test(text)) return true;
  if (/(?<![\w-])font-serif(?![\w-])/i.test(text)) return true;
  return /font-?[Ff]amily\s*:\s*[^;}]{0,200}\bserif\b/i.test(text);
}

// The primary hero headline: an h1 or h2, a display-size line, or an element
// whose own class names the hero or the headline. A body paragraph, a caption
// or a pull quote set in italic serif is a different role and stays quiet.
const PORT_HERO_ROLE_NAME = /(?:^|[\s_"'`.#-])(?:hero|headline|display|title|masthead|landing)(?![\w-])/i;
function portIsHeroRole(name, style) {
  return /^h[12]$/i.test(name) || portIsDisplaySize(style) || PORT_HERO_ROLE_NAME.test(style);
}

// italic-serif-display: an italic register and a serif display face on the
// primary hero headline. Read off an element's own class and inline style, or
// off a font link that requests an italic serif face for a file whose headline
// is an h1. A stylesheet that only names the class the hero carries goes
// unreported, the same documented under-read as the chrome ports make; the
// spec's editorial carve-out is left to the reviewer, and the message says so.
function italicSerifDisplayMatch({ code }) {
  const hits = [];
  for (const el of portElements(code)) {
    const style = portStyleOf(el.attrs);
    if (!portIsItalic(style) || !portIsSerifDisplay(style)) continue;
    if (!portIsHeroRole(el.name, style)) continue;
    hits.push(el.index);
  }
  // A font provider's link or import asking for an italic serif face, in a file
  // whose own h1 is the headline it is loaded for.
  for (const m of code.matchAll(/family=([^"'&)\s]{2,90})/gi)) {
    const value = m[1].replace(/\+/g, ' ');
    if (!PORT_SERIF_DISPLAY_FACE.test(value) || !/\bital\b/i.test(value)) continue;
    if (/<h1\b/i.test(code)) hits.push(m.index);
    break;
  }
  return [...new Set(hits)];
}

// The spelled forms the spec names: the em dash itself and the ASCII double
// hyphen standing in for it.
const PORT_EM_DASH = /\u2014|--/g;
const PORT_EM_DASH_ONE = /\u2014|--/;

// Body copy: the text nodes between tags, with the code contexts carved out - a
// comment, a script, a style, a textarea or a code sample is not UI copy, and a
// `--flag` inside one of them is not a dash an author typed.
const PORT_COPY_EXEMPT = 'script|style|textarea|code|pre|kbd|samp';
function* portBodyCopyRuns(code) {
  // The cap is a whole article paragraph, not the short-label read the chrome
  // rules make: the density the spec names is counted over body text, and a
  // 600-character cap cut a long paragraph's dashes off before they were counted.
  for (const m of code.matchAll(/(?<=>)([^<>{}]{1,20000})(?=<)/g)) {
    const openAt = code.lastIndexOf('<', m.index);
    if (openAt === -1) continue;
    const tagEnd = portTagEnd(code, openAt);
    const name = /^<([A-Za-z][\w:.-]*)/.exec(code.slice(openAt, tagEnd === -1 ? openAt + 400 : tagEnd))?.[1] || '';
    if (new RegExp(`^(?:${PORT_COPY_EXEMPT})$`, 'i').test(name)) continue;
    if (portInsideAny(code, openAt, PORT_COPY_EXEMPT)) continue;
    const value = m[1]
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/\/\*[\s\S]*?\*\//g, ' ');
    if (!value.trim()) continue;
    yield { index: m.index, value };
  }
}

// The spec's own threshold and density: at least eight em-dashes, near one per
// 500 characters of body text. A long article that uses eight of them across
// 9,000 characters is a 1-in-1125 density and stays quiet.
const PORT_EM_DASH_MIN = 8;
const PORT_EM_DASH_PER_CHARS = 500;

// em-dash-overuse: a document-level count over the file's body copy, not a
// per-line check - the tell is the density. One finding, on the densest run:
// the line a reviewer should read first.
function emDashOveruseMatch({ code }) {
  const runs = [...portBodyCopyRuns(code)];
  let dashes = 0;
  let chars = 0;
  for (const run of runs) {
    dashes += (run.value.match(PORT_EM_DASH) || []).length;
    chars += run.value.replace(/\s+/g, ' ').trim().length;
  }
  if (dashes < PORT_EM_DASH_MIN) return [];
  if (chars / dashes > PORT_EM_DASH_PER_CHARS * 1.25) return [];
  let densest = null;
  for (const run of runs) {
    const own = (run.value.match(PORT_EM_DASH) || []).length;
    if (own > 0 && (!densest || own > densest.count)) densest = { index: run.index, value: run.value, count: own };
  }
  if (!densest) return [];
  return [densest.index + densest.value.search(PORT_EM_DASH_ONE)];
}

// The rebuttal sentence the spec names - "X. No Y." / "X. Just Y." A bare noun
// phrase led by a rebuttal marker, at most four words and 32 characters: "No
// bugs remain in the parser." is a full sentence wearing the same first word
// and is not the tell, and an ordinary short declarative starts no rebuttal.
const PORT_REBUTTAL_LEAD = /^(?:no|not|nothing|never|just|only|merely)\b/i;
function portIsRebuttalSentence(sentence) {
  const text = sentence.trim();
  const words = text.split(/\s+/).filter(Boolean);
  return words.length >= 1 && words.length <= 4 && text.length <= 32 && PORT_REBUTTAL_LEAD.test(text);
}

// The manufactured contrast: "Not a feature. A platform."
const PORT_CONTRAST_PAIR = /\bnot a [^.!?]{1,48}\.\s+a [^.!?]{1,48}\./gi;

// The tell has to land after another sentence in the same run: the spec's shape
// is a section that states something and then lands on the rebuttal, so a
// one-line "No." is not counted.
function portAphorismsIn(run) {
  const out = [];
  let seen = 0;
  for (const m of run.value.matchAll(/[^.!?]{1,120}[.!?]+(?=\s|$)/g)) {
    seen += 1;
    if (seen > 1 && portIsRebuttalSentence(m[0])) out.push(m.index);
  }
  for (const m of run.value.matchAll(PORT_CONTRAST_PAIR)) out.push(m.index);
  return out;
}

// The spec's own count: three or more sections landing on the shape. Once is a
// voice, twice is a coincidence, and only the pattern is the tell - so the
// occurrences are collected across the whole file and returned together or not
// at all.
const PORT_APHORISM_MIN = 3;

// aphoristic-cadence: the document-level count of the tell's shape over the
// file's body copy, one finding per occurrence once the pattern is there.
function aphoristicCadenceMatch({ code }) {
  const hits = [];
  for (const run of portBodyCopyRuns(code)) {
    for (const at of portAphorismsIn(run)) hits.push(run.index + at);
  }
  return hits.length >= PORT_APHORISM_MIN ? [...new Set(hits)] : [];
}

// The letter-spacing a chunk states, in em: a Tailwind tracking step, an
// arbitrary value, or a letter-spacing / letterSpacing declaration. A px value
// is read on the 16px root, the same conversion the label readers make; a chunk
// that states none reads none and the rules below never guess one.
function portTrackingEm(text) {
  const named = /(?<![\w-])tracking-(tighter|tight|normal|wide|wider|widest)(?![\w-])/i.exec(text);
  if (named) {
    return { tighter: -0.05, tight: -0.025, normal: 0, wide: 0.025, wider: 0.05, widest: 0.1 }[named[1].toLowerCase()];
  }
  const arbitrary = /(?<![\w-])tracking-\[(-?\d*\.?\d+)(em|rem|px)\]/i.exec(text);
  if (arbitrary) return arbitrary[2] === 'px' ? Number(arbitrary[1]) / 16 : Number(arbitrary[1]);
  const css = /(?:^|[;{\s])letter-spacing\s*:\s*(-?\d*\.?\d+)\s*(em|rem|px)/i.exec(text);
  if (css) return css[2] === 'px' ? Number(css[1]) / 16 : Number(css[1]);
  const inline = /letterSpacing\s*:\s*["'](-?\d*\.?\d+)(em|rem|px)["']/i.exec(text);
  if (inline) return inline[2] === 'px' ? Number(inline[1]) / 16 : Number(inline[1]);
  return null;
}

// The spec scopes both tracking rules to body text. Read off the element or
// selector that states the tracking: a body element, or a class or selector
// naming body copy. A heading, a display line, a caption or a tiny label is a
// different role and stays out of the read - display type is where tight
// tracking is a legitimate optical move.
const PORT_BODY_TAG = /^(?:p|li|dd|dt|blockquote|figcaption|caption|td|th|label|small|article)$/i;
const PORT_BODY_NAME = /(?:^|[\s_"'`.#-])(?:body|copy|prose|paragraph|para|description|desc|content|article|docs?|readable|text-block|longform|rich-text)(?![\w-])/i;
function portIsBodyText(name, chunk) {
  return (name && PORT_BODY_TAG.test(name)) || PORT_BODY_NAME.test(chunk);
}

// Every chunk that states a letter-spacing, with where it starts in the file,
// the role that states it, and the own text of the element carrying it ("" for
// a stylesheet rule, whose text lives in the markup). Shared by the two
// tracking rules so both read the same scope.
function* portTrackingChunks(code) {
  for (const rule of portCssRules(code)) {
    // The same selector guard the color ports make: a component's render body
    // is not a stylesheet rule, and reading one as CSS would charge the file's
    // first line instead of the element that states the tracking.
    if (!portIsCssSelector(rule.selector)) continue;
    yield { chunk: rule.body, base: rule.index, role: rule.selector, own: '' };
  }
  for (const el of portElements(code)) {
    yield { chunk: portStyleOf(el.attrs), base: el.index, role: el.name, own: el.text };
  }
}

// The spec's line for extreme-negative-tracking, which states no number: pulled
// tighter than the point where characters keep their own shapes. -0.05em is
// that point at body sizes, the mirror of wide-tracking's 0.05em, and it is
// stated here rather than buried in a comparison.
const PORT_CRUSHED_EM = -0.05;

// extreme-negative-tracking: body copy whose tracking reaches the crushed line.
// Headings and display lines are out of scope, which is what keeps a tight
// display headline from charging this rule.
function extremeNegativeTrackingMatch({ code }) {
  const hits = [];
  for (const found of portTrackingChunks(code)) {
    if (!portIsBodyText(found.role, found.chunk)) continue;
    const em = portTrackingEm(found.chunk);
    if (em !== null && em <= PORT_CRUSHED_EM) hits.push(found.base);
  }
  return [...new Set(hits)];
}

// The spec's line for wide-tracking, stated in the spec itself: above 0.05em on
// body text. Exactly 0.05em is on the line, not past it.
const PORT_WIDE_EM = 0.05;

// The spec's carve-out: reserve wide tracking for short uppercase labels only.
// The read is the batch-3 label read - the utility, the CSS keyword, or the
// author typing the label in capitals, which is how the vendored web fixture
// spells QUICK ACTIONS - and the run stays at most 40 letters, because a
// paragraph is body copy however wide its tracking is.
function portIsTrackedLabel(chunk, own) {
  if (!portIsUpperOrSmallCaps(chunk, own)) return false;
  const letters = (own.match(/[A-Za-z]/g) || []).length;
  return own === '' || letters <= 40;
}

// wide-tracking: body copy whose tracking passes the spec's line, with the
// short-uppercase-label carve-out the spec names.
function wideTrackingMatch({ code }) {
  const hits = [];
  for (const found of portTrackingChunks(code)) {
    if (!portIsBodyText(found.role, found.chunk)) continue;
    const em = portTrackingEm(found.chunk);
    if (em === null || em <= PORT_WIDE_EM) continue;
    if (portIsTrackedLabel(found.chunk, found.own)) continue;
    hits.push(found.base);
  }
  return [...new Set(hits)];
}

// A raster reference: a url() in a background position, or Tailwind's arbitrary
// url class (whose underscores the caller has normalized).
const PORT_RASTER_URL = /\burl\(\s*['"]?([^)"'\s]{1,200})/i;
function portHasRaster(text) {
  return PORT_RASTER_URL.test(text);
}

// An image element carrying a real source: a raster file extension, which is
// what keeps a data URI or a spacer out of the read.
const PORT_IMG_RASTER = /(?<![\w-])src\s*=\s*["'][^"']{1,200}\.(?:jpe?g|png|webp|avif|gif|bmp|tiff?)(?:[?#][^"']*)?["']/i;

// The spec's own line: a tint under 0.9 alpha lets the material through, so a
// wash at or above it is what buries the raster.
const PORT_OPAQUE_WASH_ALPHA = 0.9;
function portHasOpaqueWash(chunk) {
  const gradients = [...portLinearGradients(chunk), ...portRadialGradients(chunk)];
  for (const g of gradients) {
    const args = g.args ?? g.stops;
    for (const token of portColorTokens(args)) {
      const alpha = portColorAlpha(token);
      if (alpha !== null && alpha >= PORT_OPAQUE_WASH_ALPHA) return true;
    }
  }
  return false;
}

// The opacity a chunk states, or null: the named steps, the arbitrary value or
// the declaration. An exact zero is a reveal's starting point and is left to
// the reviewer - the near-zero band the spec names is what a reader cannot see.
const PORT_NEAR_ZERO_OPACITY = 0.15;
function portStatedOpacity(text) {
  const named = /(?<![\w-])opacity-(0|5|10|15)(?![\w-])/i.exec(text);
  if (named) return Number(named[1]) / 100;
  const arbitrary = /(?<![\w-])opacity-\[(\d*\.?\d+)\]/.exec(text);
  if (arbitrary) return Number(arbitrary[1]);
  const css = /(?:^|[;{\s])opacity\s*:\s*["']?(\d*\.?\d+)["']?/i.exec(text);
  if (css) return Number(css[1]);
  return null;
}

// buried-raster: the two shapes the spec names, both in the same read. A raster
// under a near-opaque gradient wash in one chunk, or a raster the same element
// or rule draws at near-zero opacity. A tint below the 0.9 line, a blend mode
// and an opacity a reader can see all stay quiet.
function buriedRasterMatch({ code }) {
  const hits = [];
  const nearZero = (opacity) => opacity !== null && opacity > 0 && opacity <= PORT_NEAR_ZERO_OPACITY;
  const tells = (chunk, base) => {
    if (!portHasRaster(chunk)) return;
    if (portHasOpaqueWash(chunk)) hits.push(base);
  };
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector)) continue;
    tells(rule.body, rule.index);
    if (portHasRaster(rule.body) && nearZero(portStatedOpacity(rule.body))) hits.push(rule.index);
  }
  for (const el of portElements(code)) {
    const style = portStyleOf(el.attrs).replace(/_/g, ' ');
    const img = /^img$/i.test(el.name) && PORT_IMG_RASTER.test(el.attrs);
    if ((img || portHasRaster(style)) && nearZero(portStatedOpacity(style))) {
      hits.push(el.index);
      continue;
    }
    tells(style, el.index);
  }
  return [...new Set(hits)];
}

// A clipping container: overflow hidden or clip, the two values the spec names.
function portClips(text) {
  return /(?<![\w-])overflow-(?:hidden|clip)(?![\w-])/i.test(text)
    || /overflow(?:-x|-y)?\s*:\s*(?:hidden|clip)/i.test(text);
}

// A positioned layer, and the spellings that place it outside its container:
// top-full and its siblings, a negative inset, or an absolute position at 100%
// or a negative offset. Those are where tooltips, menus and popovers open - a
// slide track's `absolute inset-0` or a cropper's `absolute inset-0` image
// carries no escaping placement and is not this tell.
function portIsPositioned(text) {
  return /(?<![\w-])(?:absolute|fixed)(?![\w-])/i.test(text)
    || /position\s*:\s*["']?(?:absolute|fixed)/i.test(text);
}
function portEscapesItsBox(text) {
  if (/(?<![\w-])(?:top|right|bottom|left)-full(?![\w-])/i.test(text)) return true;
  if (/(?:^|\s)-(?:top|right|bottom|left)-\d/i.test(text)) return true;
  return /position\s*:\s*["']?absolute[^;}]{0,80}(?:top|right|bottom|left)\s*:\s*["']?(?:100%|-\d)/i.test(text);
}

// clipped-overflow-container: a clipping element with an absolutely-positioned
// descendant whose placement escapes the container's box. The pairing is read
// off the markup, so a stylesheet that only names the two classes goes
// unreported; the spec marks the rule advisory because which layer needed to
// escape is a judgement a source read cannot make.
function clippedOverflowContainerMatch({ code }) {
  const hits = [];
  for (const el of portElements(code)) {
    if (el.elementEnd === -1) continue;
    if (!portClips(portStyleOf(el.attrs))) continue;
    const inside = code.slice(el.tagEnd, el.elementEnd);
    let escaped = false;
    for (const child of portElements(inside)) {
      const style = portStyleOf(child.attrs);
      if (portIsPositioned(style) && portEscapesItsBox(style)) { escaped = true; break; }
    }
    if (escaped) hits.push(el.index);
  }
  return [...new Set(hits)];
}

// ---------- ported matchers, batch 5 (Task V2-7) ----------
// The four design-system token checks, and the last of the spec's code-level
// rules. They read a documented token set - `.tastecheck/design.md`, parsed by
// design.js next to this file and handed to every matcher as `design` - and
// charge a literal the documented set does not carry. A project that has not
// written the file gets null, and all four stay silent: a literal is only drift
// against a documented ramp, so no ramp documented is no drift charged. That is
// the same silence-and-later precedent the context file follows (the skill asks
// the project for one), and the engine turns a malformed token file into a loud
// error at load time, as it does for a broken waiver.
//
// Same contract as the batches above: the engine calls the matcher with
// { code, stack, file, design }, the matcher returns indexes into the
// comment-blanked code, one per finding's line, and each port declares the
// stacks it reads (js, web and css), so the stacks filter keeps it off Swift,
// Kotlin, Dart and Android XML and the platform gate keeps it off a mobile
// project - which is why test/ports.test.js proves them silent on every native
// fixture both ways, with no gate of their own.

// One declaration in a slice of code: its property, its value, and where the
// value starts. A CSS rule body and an inline style object are both read
// through it, so `font-size: 13px` and `fontSize: "13px"` are one shape.
function* portDeclarations(text, base) {
  for (const m of text.matchAll(/[-\w]+\s*:\s*[^;}{]{1,240}/g)) {
    const colon = m[0].indexOf(":");
    yield {
      prop: m[0].slice(0, colon).trim().toLowerCase(),
      value: m[0].slice(colon + 1),
      index: base + colon + 1,
    };
  }
}

// Every value a design token can be stated in: a CSS declaration's value, a
// class attribute string, or an inline style object's value. `named` marks a
// position where a bare CSS keyword is the keyword itself (`color: white`), as
// against a class string, where the same word is a utility name (`bg-white`)
// and the framework's own palette, not this project's literal color. A rule
// whose head is not a selector is skipped - "JavaScript wearing a brace", the
// shape portIsCssSelector refuses - and so is an at-rule: a `@font-face` block
// is where a face is defined, not where one is used.
function* portTokenValues(code) {
  for (const rule of portCssRules(code)) {
    if (!portIsCssSelector(rule.selector) || rule.selector.startsWith("@")) continue;
    for (const decl of portDeclarations(rule.body, rule.bodyStart)) yield { ...decl, named: true };
  }
  for (const cls of portClassStrings(code)) yield { prop: "", value: cls.value, index: cls.valueStart, named: false };
  for (const el of portTags(code)) {
    const style = portStyleValueAt(el.attrs);
    if (style.start >= 0) {
      for (const decl of portDeclarations(style.value, style.start)) yield { ...decl, named: true };
    }
  }
}

// A font stack's parts, each with where it starts in the slice it came from, so
// a charge cites the family's own position rather than the declaration's.
function* portFontStack(value) {
  for (const m of value.matchAll(/[^,]+(,|$)/g)) {
    const name = m[0].replace(/,$/, "").trim().replace(/^["']|["']$/g, "").trim();
    if (name) yield { name, at: m.index + m[0].indexOf(name) };
  }
}

// A property as this reader compares it: hyphens dropped and lower-cased, so
// `font-family`, `fontFamily` and `fontfamily` are one name.
const portPropKey = (prop) => prop.replace(/-/g, "");

// design-system-font: a font family the project's documented type system does
// not name. Read off a font-family stack, a Tailwind arbitrary family
// (font-['Söhne'], with its underscores for spaces), or a font provider's link
// asking for a face. A generic family (`serif`, `sans-serif`, `system-ui`) and
// a CSS-wide keyword name no project font and never charge.
function designSystemFontMatch({ code, design }) {
  if (!design || !design.fonts.length) return [];
  const documented = new Set(design.fonts);
  const hits = [];
  const charge = (name, at) => {
    const key = designTokens.normalizeFontName(name);
    if (!key || documented.has(key)) return;
    if (designTokens.CSS_GENERIC_FAMILIES.has(key)) return;
    hits.push(at);
  };
  for (const chunk of portTokenValues(code)) {
    if (portPropKey(chunk.prop) === "fontfamily") {
      for (const face of portFontStack(chunk.value)) charge(face.name, chunk.index + face.at);
      continue;
    }
    // Tailwind's arbitrary family class: font-['Playfair_Display'].
    const arbitrary = /font-\[([^\]]+)\]/.exec(chunk.value);
    if (arbitrary) {
      charge(arbitrary[1].replace(/_/g, " "), chunk.index + arbitrary.index);
    }
  }
  // A font provider's link asking for a face, in family=Inter+Söhne form. The
  // `:wght@400;600` specifier after the family name is cut off, the same way
  // overused-font reads the same parameter.
  for (const m of code.matchAll(/family=([^"'&)\s]{2,90})/gi)) {
    charge(m[1].split(":")[0].replace(/\+/g, " "), m.index);
  }
  return [...new Set(hits)];
}

// A literal color in a value: hex, or a color function. A CSS named color is
// read only where a bare keyword is the color itself, so `color: rebeccapurple`
// charges and `bg-white` does not.
const PORT_COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab)\([^)]{3,90}\)/g;

// design-system-color: a literal color the project's documented palette does not
// carry. Read in every position a color can be stated in: a declaration, a class
// string (an arbitrary value such as bg-[#663399]) or an inline style. Every
// token is normalized to hex first, so a documented `rebeccapurple` and a stated
// `#663399` are one color and neither is drift.
function designSystemColorMatch({ code, design }) {
  if (!design || !design.colors.length) return [];
  const documented = new Set(design.colors.map(designTokens.normalizeColorToken).filter(Boolean));
  const named = designTokens.CSS_NAMED_COLORS;
  const hits = [];
  for (const chunk of portTokenValues(code)) {
    for (const m of chunk.value.matchAll(PORT_COLOR_LITERAL)) {
      const hex = designTokens.normalizeColorToken(m[0]);
      if (hex && !documented.has(hex)) hits.push(chunk.index + m.index);
    }
    if (!chunk.named) continue;
    // A bare word bounded by non-word characters: `color: white` is the
    // keyword, while the `white` inside `url(hero-white.png)` is a file name.
    for (const m of chunk.value.matchAll(/(?<![\w.\-])[A-Za-z]{3,20}(?![\w.\-])/g)) {
      // `transparent` and `currentColor` are CSS's own keywords, not a palette
      // entry a project drift pastes in.
      const key = m[0].toLowerCase();
      if (key === "transparent" || key === "currentcolor") continue;
      const hex = named[key];
      if (hex && !documented.has(hex)) hits.push(chunk.index + m.index);
    }
  }
  return [...new Set(hits)];
}

// A literal length in a value, in px, with where it starts. rem and em are read
// on the 16px root - the assumption the port's other size readers make of a
// stylesheet's scale - and a keyword (`larger`), a percentage (`50%`) or a
// calculation states no readable step and is left to the reviewer.
function* portLiteralLengths(text) {
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)(px|rem|em)\b/gi)) {
    yield { px: Number(m[1]) * (/^re/i.test(m[2]) ? 16 : 1), at: m.index + m[0].indexOf(m[1]) };
  }
}

// design-system-radius and design-system-font-size, one read with two ramps: a
// literal the documented scale does not carry. A token can be stated as a
// declaration (`border-radius: 5px`, `font-size: 13px`), an inline style value
// (`borderRadius: "5px"`) or a Tailwind arbitrary class (`rounded-[7px]`,
// `text-[13px]`), and each is read in its own position. A named step -
// `rounded-lg`, `text-base` - resolves to the framework's own value rather than
// a literal, so it is not this rule's business.
function designTokenRampMatch(code, design, which) {
  const documented = which === "radius" ? design.radii : design.sizes;
  if (!documented.length) return [];
  const prop = portPropKey(which === "radius" ? "border-radius" : "font-size");
  const arbitrary = which === "radius"
    ? /rounded-\[(\d+(?:\.\d+)?)(px|rem|em)\]/gi
    : /text-\[(\d+(?:\.\d+)?)(px|rem|em)\]/gi;
  const hits = [];
  for (const chunk of portTokenValues(code)) {
    if (portPropKey(chunk.prop) === prop) {
      for (const length of portLiteralLengths(chunk.value)) {
        if (!documented.includes(length.px)) hits.push(chunk.index + length.at);
      }
      continue;
    }
    for (const m of chunk.value.matchAll(arbitrary)) {
      const px = Number(m[1]) * (/^re/i.test(m[2]) ? 16 : 1);
      if (!documented.includes(px)) hits.push(chunk.index + m.index);
    }
  }
  return [...new Set(hits)];
}

function designSystemRadiusMatch({ code, design }) {
  return design ? designTokenRampMatch(code, design, "radius") : [];
}

function designSystemFontSizeMatch({ code, design }) {
  return design ? designTokenRampMatch(code, design, "size") : [];
}

// ---------- authored matchers (Task V3-8) ----------
// Four rules this repository authored, mined from the vendored upstream
// documentation rather than transcribed from a rule spec (both inventories are
// fully ported, so there is no spec id left). The engine calls each matcher with
// {code, stack, file}, the matcher returns indexes into the comment-blanked
// code - one per finding's line - and each record carries the file, line and
// quote it was mined from in `derivedFrom`, so the citation is auditable next to
// the code instead of living only in a document.

// hover-reveal: the two shapes that make content hover-only.
//
// (a) A class list that states a hidden-at-rest utility and reveals it on hover,
//     with no focus counterpart in the same list. The utility idiom's fix rides
//     beside it (`group-focus-within:opacity-100` on the same element), so the
//     counterpart is read off the same list rather than guessed.
// (b) A CSS rule that carries :hover and paints a visible state, over another
//     rule for the same subject that states a hidden one, where no rule anywhere
//     in the file carries a focus pseudo for that subject. A hovered rule with no
//     hidden base (a card that lifts, an opacity that rises from .6) is a hover
//     style, not a hover reveal, and stays quiet.
const AUTH_HIDDEN_AT_REST = /(?:^|\s)(?:opacity-0|invisible|hidden|max-h-0|h-0|scale-95|scale-90|scale-0|translate-y-[124]|-translate-y-[124]|translate-x-[124]|-translate-x-[124])(?:\s|$)/;
const AUTH_HOVER_REVEAL = /(?:^|\s)(?:(?:group|peer)-)?hover:(?:opacity-(?:100|1)\b|opacity-\[1(?:\.0+)?\]|visible\b|block\b|flex\b|grid\b|inline(?:-block)?\b|translate-y-0\b|scale-100\b|h-auto\b|max-h-\[|h-\[|w-auto\b)/;
const AUTH_FOCUS_COUNTERPART = /(?:^|\s)(?:(?:group|peer)-)?focus(?:-within|-visible)?:/;

// The declarations that state a hidden state and the ones that state a visible
// one, for the CSS read.
const AUTH_CSS_HIDDEN = /(?:^|[;{\s])(?:opacity\s*:\s*0(?:\.[0-9]+)?(?:\s*!important)?|visibility\s*:\s*hidden|display\s*:\s*none)/i;
const AUTH_CSS_VISIBLE = /(?:^|[;{\s])(?:opacity\s*:\s*(?:1(?:\.0+)?|0?\.[6-9]\d*)|visibility\s*:\s*visible|display\s*:\s*(?:block|flex|grid|inline-block|inline)\b)/i;
const AUTH_CSS_FOCUS = /:focus(?:-within|-visible)?(?![\w-])/;

// One stylesheet head split into its selectors, with an at-rule prelude dropped:
// a rule nested in @media is read as the rule it holds.
const authCssSelectors = (head) => head
  .replace(/@media[^{]*\{\s*/g, ' ')
  .split(',')
  .map((part) => part.replace(/\s+/g, ' ').trim())
  .filter(Boolean);

// The subject a selector paints: its last compound, hover removed. `.group:hover
// .menu` and `.group .menu` and `.group:focus-within .menu` all name `.menu`.
const authSubject = (selector) => {
  const compounds = selector.replace(/:hover(?![\w-])/g, '').split(/[\s>+~]+/).filter(Boolean);
  return compounds[compounds.length - 1] || '';
};

function hoverRevealMatch({ code }) {
  const hits = [];
  for (const cls of portClassStrings(code)) {
    if (!AUTH_HIDDEN_AT_REST.test(cls.value)) continue;
    if (!AUTH_HOVER_REVEAL.test(cls.value)) continue;
    if (AUTH_FOCUS_COUNTERPART.test(cls.value)) continue;
    hits.push(cls.index);
  }
  const blocks = [...portCssBodies(code)];
  const selectors = [];
  for (const block of blocks) {
    for (const part of authCssSelectors(block.head)) selectors.push({ block, part });
  }
  for (const block of blocks) {
    const hovered = authCssSelectors(block.head).filter((part) => /:hover(?![\w-])/.test(part));
    if (!hovered.length) continue;
    if (!AUTH_CSS_VISIBLE.test(block.value)) continue;
    for (const part of hovered) {
      const subject = authSubject(part);
      if (!subject) continue;
      // Every other rule that paints the same subject, hovered or not: one of
      // them must state the hidden state, and none may carry a focus pseudo.
      const same = selectors.filter((one) => one.part !== part && authSubject(one.part) === subject);
      if (!same.some((one) => AUTH_CSS_HIDDEN.test(one.block.value))) continue;
      if (same.some((one) => AUTH_CSS_FOCUS.test(one.part))) continue;
      hits.push(block.index);
      break;
    }
  }
  return hits;
}

// unnamed-control: a button or link whose only content is an icon, with no
// accessible name anywhere - no aria-label, no aria-labelledby, no title, no
// sr-only text, no alt on a child image, no labelled svg. An aria-hidden icon
// inside is the tell itself, not a carve-out. A tag whose props are spread may
// take its name from the spread, so it is left to the reviewer.
// Task V4-10: a control whose children are all component references is left
// quiet too - its name rides in a component subtree this file does not show.
const AUTH_NAME_ATTR = /(?:^|\s)(?:aria-label|aria-labelledby|aria-hidden|title)\s*=/i;
const AUTH_PROP_SPREAD = /\{\s*\.\.\./;
const AUTH_HREF_ATTR = /(?:^|\s)href\s*=/i;
const AUTH_IMG_WITH_ALT = /<img\b[^>]*\balt\s*=\s*(?:"[^"]+"|'[^']+')/i;
const AUTH_SVG_NAMED = /<svg\b[^>]*(?:aria-label\s*=|role\s*=\s*["']img["'])/i;
const AUTH_SR_ONLY = /\bsr-only\b/;
const AUTH_VOID_OR_SELF_CLOSING = /\/>$/;
// A component reference: a PascalCase tag name, the shape a component library's
// icon or wrapper is written as. A lowercase tag name is a host element, never
// a component reference, which is what keeps this read from widening.
const AUTH_COMPONENT_REF = /^[A-Z]/;

function unnamedControlMatch({ code }) {
  const hits = [];
  for (const tag of portTags(code)) {
    const lower = tag.name.toLowerCase();
    if (lower !== 'button' && lower !== 'a') continue;
    if (AUTH_NAME_ATTR.test(` ${tag.attrs} `)) continue;
    if (AUTH_PROP_SPREAD.test(tag.attrs)) continue;
    if (lower === 'a' && !AUTH_HREF_ATTR.test(` ${tag.attrs} `)) continue;
    const selfClosing = AUTH_VOID_OR_SELF_CLOSING.test(code.slice(tag.index, tag.end));
    const end = selfClosing ? tag.end : portElementEnd(code, tag.name, tag.end);
    if (end === -1) continue;
    const inner = code.slice(tag.end, end);
    // The control's own content, if any. Only markup tags are stripped here, so a
    // label that rides in a template output tag (`<%= ... %>`, `{{ ... }}`,
    // `{% ... %}`) or in a JSX expression stays in `bare` and reads as the
    // control's name: the sidebar link whose label comes from a role check is a
    // named link, not an icon-only one, and this is a source read that cannot see
    // the rendered string.
    const bare = inner.replace(/<\/?[A-Za-z][^>]*>/g, ' ');
    if (bare.replace(/\s+/g, ' ').trim()) continue;
    if (AUTH_SR_ONLY.test(inner)) continue;
    if (AUTH_IMG_WITH_ALT.test(inner)) continue;
    if (AUTH_SVG_NAMED.test(inner)) continue;
    // Task V4-10 carve-out: a control whose children are ALL component
    // references (`<TrashIcon />`) carries no readable name in this file - the
    // label rides in the component's own subtree, which a read of this file
    // cannot render, the same under-read limits.md records for a spread prop
    // and for an expression label. Charging a named control is worse than
    // missing an unnamed one. A lowercase tag (`svg`, `span`, `img`) is a host
    // element, not a component reference, so an icon-only control that only
    // names host elements is still charged.
    const innerTags = [...inner.matchAll(/<([A-Za-z][\w.:-]*)/g)].map((m) => m[1]);
    if (innerTags.length > 0 && innerTags.every((name) => AUTH_COMPONENT_REF.test(name))) continue;
    hits.push(tag.index);
  }
  return hits;
}

// kit-default-token: the design kit's default secondary-text role, named by both
// upstreams as the web's new default. Read as the kit's own class token; a
// project's named role (text-slate-500, text-ink-60, text-secondary renamed) is
// that project's decision and is not this tell.
const AUTH_KIT_TOKEN = /(?:^|[\s"'`{])text-muted-foreground(?![\w-])/;

function kitDefaultTokenMatch({ code }) {
  const hits = [];
  for (const cls of portClassStrings(code)) {
    if (AUTH_KIT_TOKEN.test(` ${cls.value} `)) hits.push(cls.index);
  }
  return hits;
}

// error-code-in-copy: a bare status code printed in user-facing copy. Read over
// the two places prose lives - a quoted string and a JSX text node - so a code in
// an identifier, a URL path, a version literal or a numeric status assignment is
// not charged, and the developer surfaces (a console call, a thrown Error's
// argument) are carved out: a code kept in the log is doing its job.
// Task V4-10: a run whose nearest text ancestor is a code block is carved out
// too - a code printed in a code block is documentation of the code, not copy
// shown to a user.
const AUTH_STATUS_CODE = /(?<![\w.\/-])(?:4\d\d|5\d\d)(?![\w.\-])/;
const AUTH_ERROR_WORD = /(?<![\w-])(?:error|errors|failed|failure|not found|forbidden|unauthorized|unavailable|denied|timeout|timed out|bad request|too many requests|service unavailable|gateway|internal server)(?![\w-])/i;
const AUTH_DEVELOPER_SURFACE = /(?:(?:console|logger|log|syslog|sentry|bugsnag|datadog)\s*\.\s*[\w$]+\s*\(|(?:throw\s+new\s+)?[\w$]*Error\s*\(|(?:status|statusCode|code|httpStatus|response\.status)\s*[:=])\s*$/i;
// A code block's own element names, and HTML's void elements - which never
// close, so a walk over the file's tags must not push them: an `img` inside a
// code block would otherwise read as that block's nearest open element.
const AUTH_CODE_BLOCK = new Set(['pre', 'code']);
const AUTH_VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

// The nearest still-open element before `index`, walking every tag before it.
// A close tag that matches an open one deeper in the stack closes everything
// above it as well, so unmatched markup cannot shadow the answer.
function authNearestOpenElement(text, index) {
  const stack = [];
  for (const m of text.slice(0, index).matchAll(/<(\/?)([A-Za-z][\w:.-]*)[^>]*>/g)) {
    const name = m[2].toLowerCase();
    if (m[1] === '/') {
      const at = stack.lastIndexOf(name);
      if (at !== -1) stack.length = at;
    } else if (!/\/>$/.test(m[0]) && !AUTH_VOID_TAGS.has(name)) {
      stack.push(name);
    }
  }
  return stack.length > 0 ? stack[stack.length - 1] : null;
}

function errorCodeInCopyMatch({ code }) {
  const runs = [];
  for (const m of code.matchAll(/"([^"\n]{1,300})"|'([^'\n]{1,300})'/g)) {
    const value = m[1] ?? m[2];
    runs.push({ index: m.index + m[0].length - value.length, value });
  }
  for (const m of code.matchAll(/(?<=>)([^<>{}]{1,300})(?=<)/g)) runs.push({ index: m.index, value: m[1] });
  const hits = [];
  for (const run of runs) {
    if (!AUTH_STATUS_CODE.test(run.value)) continue;
    if (!AUTH_ERROR_WORD.test(run.value)) continue;
    const before = code.slice(Math.max(0, run.index - 80), run.index);
    if (AUTH_DEVELOPER_SURFACE.test(before)) continue;
    // Task V4-10 carve-out: a code block prints its codes for a reader who
    // asked for them, so the run is not copy a user is shown.
    if (AUTH_CODE_BLOCK.has(authNearestOpenElement(code, run.index))) continue;
    hits.push(run.index);
  }
  return hits;
}

// ---------- browser-dependent matchers (Task V2-11) ----------
// These matchers read probe data (from --probe-file) instead of source code.
// They are called from detect.js when a probe file is provided, with the
// validated probe result and the probe file path. Each returns an array of
// finding objects (not indexes) with the same shape as probeFindings produces:
// { rule, family, severity, file, line, snippet, message, fix, source: "browser", viewport }.

// Helper to create a standard browser-sourced finding
function browserFinding(ruleId, family, severity, probeFile, viewport, snippet, message, fix) {
  return {
    rule: ruleId,
    family,
    severity,
    file: String(probeFile).split(/[\\/]/).join("/"),
    line: 1,
    snippet: String(snippet).replace(/\s+/g, " ").trim().slice(0, 160),
    message,
    fix,
    source: "browser",
    viewport,
  };
}

// broken-image: probe imgNoAlt count
function brokenImageMatch(probeResult, probeFile) {
  const findings = [];
  if (probeResult.imgNoAlt > 0) {
    findings.push(browserFinding(
      "broken-image",
      "truthfulness",
      "noticeable",
      probeFile,
      probeResult.viewport,
      `count: ${probeResult.imgNoAlt}`,
      `${probeResult.imgNoAlt} image(s) have no alt attribute or a placeholder src.`,
      "Give every image an alt (empty for decoration) and a real src; remove placeholder images."
    ));
  }
  return findings;
}

// content-hidden-at-rest: probe meaningAlone entries
function contentHiddenAtRestMatch(probeResult, probeFile) {
  const findings = [];
  for (const label of probeResult.meaningAlone) {
    findings.push(browserFinding(
      "content-hidden-at-rest",
      "motion",
      "noticeable",
      probeFile,
      probeResult.viewport,
      label,
      "Content is invisible at rest (opacity 0 or visibility hidden).",
      "Make content visible by default; let JavaScript enhance its entrance instead of gating its existence."
    ));
  }
  return findings;
}

// text-occlusion: probe clipped entries
function textOcclusionMatch(probeResult, probeFile) {
  const findings = [];
  for (const text of probeResult.clipped) {
    findings.push(browserFinding(
      "text-occlusion",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      text,
      "Text is occluded by an overlapping element.",
      "Give overlapping layers room, or move the text out from under the layer above it."
    ));
  }
  return findings;
}

// low-contrast: probe contrastFails entries
function lowContrastMatch(probeResult, probeFile) {
  const findings = [];
  for (const record of probeResult.contrastFails) {
    findings.push(browserFinding(
      "low-contrast",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      `${record.color} on rgb(${record.bg}) at ${record.size}px: "${record.sample}"`,
      `Text renders at ${record.ratio}:1 (${record.n} node(s) at ${record.size}px), under WCAG AA.`,
      "Darken the text or lighten what is behind it to 4.5:1 (3:1 for large text), dark mode included."
    ));
  }
  return findings;
}

// tiny-text: probe smallText count + sizes entries < 12px
function tinyTextMatch(probeResult, probeFile) {
  const findings = [];
  if (probeResult.smallText > 0) {
    // Also report the specific sizes under 12px from the sizes map
    const smallSizes = Object.entries(probeResult.sizes)
      .filter(([size]) => Number(size) < 12)
      .map(([size, count]) => `${size}px (${count} node(s))`)
      .join(", ");
    findings.push(browserFinding(
      "tiny-text",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      `count: ${probeResult.smallText}`,
      `${probeResult.smallText} text node(s) render under 12px. ${smallSizes ? `Sizes: ${smallSizes}.` : ""}`,
      "Keep body text at 16px and UI text at 12px or more; never ship a size the eye needs a zoom for."
    ));
  }
  return findings;
}

// undersized-ui-text: heuristic using sizes entries < 11px
// LIMITATION: The probe does not distinguish functional text (inside buttons, links, inputs)
// from body text. This matcher uses all text nodes under 11px as a proxy, which may
// over-report on pages with small body text. A future probe extension should capture
// functional text sizes specifically.
function undersizedUiTextMatch(probeResult, probeFile) {
  const findings = [];
  const undersizedEntries = Object.entries(probeResult.sizes)
    .filter(([size]) => Number(size) < 11)
    .map(([size, count]) => ({ size: Number(size), count }));
  const totalUndersized = undersizedEntries.reduce((sum, e) => sum + e.count, 0);
  if (totalUndersized > 0) {
    const sizeDetails = undersizedEntries.map((e) => `${e.size}px (${e.count} node(s))`).join(", ");
    findings.push(browserFinding(
      "undersized-ui-text",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      `count: ${totalUndersized} (heuristic: all text under 11px)`,
      `${totalUndersized} text node(s) render under 11px (heuristic: probe does not distinguish functional UI text from body text). Sizes: ${sizeDetails}.`,
      "Keep functional UI text (buttons, links, labels, etc.) at 11px or more; 12px is the practical minimum. Reserve 10px for non-interactive legal smallprint only."
    ));
  }
  return findings;
}

// ---------- browser-dependent matchers (Task V2-12) ----------
// Six more rules implemented using probe data.

// script-error: probe scriptErrors entries
function scriptErrorMatch(probeResult, probeFile) {
  const findings = [];
  for (const error of probeResult.scriptErrors) {
    findings.push(browserFinding(
      "script-error",
      "truthfulness",
      "noticeable",
      probeFile,
      probeResult.viewport,
      error,
      "An uncaught script error occurred during page load.",
      "Fix the script error before judging anything else; it may leave most of the page invisible."
    ));
  }
  return findings;
}

// cramped-padding: probe crampedPadding entries
// A negative gap is overflow, not closeness: the text box runs past the
// container's border box rather than sitting near it. The probe's own check
// (`minGap < 8`) covers both, so the message names the overflow case beside the
// crowded one (Task V4-11) - a string change, no logic.
function crampedPaddingMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.crampedPadding) {
    findings.push(browserFinding(
      "cramped-padding",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      entry,
      "Text is too close to the edge of its container, or overflows it: a gap under 8px from a visible boundary, or a negative one.",
      "Add at least 8px (ideally 12–16px) of padding inside bordered, outlined, or colored containers."
    ));
  }
  return findings;
}

// body-text-viewport-edge: probe overflowOffenders + pageOverflow
// Fires once per page if any body text touches viewport edge
// Priority (Task V4-11, recorded in reference/limits.md): the overflowOffenders
// branch charges ANY overflow offender that reaches the viewport edge, once per
// page - a page-level finding about the layout, not one charge per body-text
// element. The probe names the widest offender, and narrowing that to
// body-text-shaped elements would need rendered-shape knowledge a source read
// does not have, so the page-level framing is the honest one and the narrowing
// was considered and rejected for V4.
function bodyTextViewportEdgeMatch(probeResult, probeFile) {
  const findings = [];
  const viewportWidth = probeResult.viewport[0];
  const threshold = viewportWidth <= 480 ? 12 : 16;
  // Check overflowOffenders for body-like text elements near viewport edge
  if (probeResult.overflowOffenders.length > 0) {
    findings.push(browserFinding(
      "body-text-viewport-edge",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      probeResult.overflowOffenders.join("; "),
      `Body text renders flush against the viewport edge without horizontal padding (threshold: ${threshold}px).`,
      "Wrap content in a container with at least 16px (ideally 24–32px) of horizontal padding, or apply max-width with mx-auto."
    ));
  } else if (probeResult.pageOverflow > 0) {
    findings.push(browserFinding(
      "body-text-viewport-edge",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      `page overflow: ${Math.round(probeResult.pageOverflow)}px`,
      `The page overflows the viewport by ${Math.round(probeResult.pageOverflow)}px, indicating body text at the edge.`,
      "Wrap content in a container with at least 16px (ideally 24–32px) of horizontal padding, or apply max-width with mx-auto."
    ));
  }
  return findings;
}

// tight-leading: probe tightLeading entries
function tightLeadingMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.tightLeading) {
    findings.push(browserFinding(
      "tight-leading",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      entry,
      "Line height is below 1.3x the font size, making multi-line text hard to read.",
      "Use 1.5 to 1.7 for body text so lines have room to breathe."
    ));
  }
  return findings;
}

// justified-text: probe justifiedText entries
function justifiedTextMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.justifiedText) {
    findings.push(browserFinding(
      "justified-text",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      entry,
      "Text is justified without hyphenation, creating hard-to-read word spacing.",
      "Use text-align: left, widen the measure, or enable hyphens: auto if you must justify."
    ));
  }
  return findings;
}

// text-overflow: probe clipped + overflowOffenders
// Fires once per page if any content overflows its container
// Priority: `clipped` is reported before `overflowOffenders` when a page carries
// both, so a page whose content is genuinely cut off names the clipping rather
// than the spill (Task V4-11, recorded in reference/limits.md).
function textOverflowMatch(probeResult, probeFile) {
  const findings = [];
  if (probeResult.clipped.length > 0) {
    findings.push(browserFinding(
      "text-overflow",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      probeResult.clipped.join("; "),
      "Content is clipped mid-word with ellipsis and no title to recover it.",
      "Let the text wrap or the container scroll, or carry the full text in a title."
    ));
  } else if (probeResult.overflowOffenders.length > 0) {
    findings.push(browserFinding(
      "text-overflow",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      probeResult.overflowOffenders.join("; "),
      "Content overflows its container and is clipped or runs into another box.",
      "Let text wrap, constrain widths, or give the region a deliberate scroll affordance."
    ));
  }
  return findings;
}

// ---------- browser-dependent matchers (Task V2-13) ----------
// The final 6 browser-dependent rules implemented using probe data.

// line-length: probe lineLengths entries (lines > 80 chars)
function lineLengthMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.lineLengths) {
    findings.push(browserFinding(
      "line-length",
      "a11y",
      "noticeable",
      probeFile,
      probeResult.viewport,
      entry,
      "Text lines exceed ~80 characters, making them hard to read.",
      "Add a max-width (65ch to 75ch) to text containers."
    ));
  }
  return findings;
}

// straggler: probe stragglers entries (last line single word)
function stragglerMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.stragglers) {
    findings.push(browserFinding(
      "straggler",
      "tasteful-default",
      "minor",
      probeFile,
      probeResult.viewport,
      entry,
      "The last line of this paragraph holds one word, leaving a hole under the block.",
      "Set text-wrap: pretty on body copy (Chrome, Safari) to pull a word down beside it. Where a browser ignores it, edit the last sentence or bind the last two words with a no-break space."
    ));
  }
  return findings;
}

// unbalanced-heading: probe unbalancedHeadings entries
function unbalancedHeadingMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.unbalancedHeadings) {
    findings.push(browserFinding(
      "unbalanced-heading",
      "tasteful-default",
      "minor",
      probeFile,
      probeResult.viewport,
      entry,
      "This heading wraps with its last line far shorter than the line above, often one word alone.",
      "Set text-wrap: balance on headings so the lines come out near even, or rewrite it to fit."
    ));
  }
  return findings;
}

// heading-rhythm: probe headingRhythm entries (space above <= space below)
function headingRhythmMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.headingRhythm) {
    findings.push(browserFinding(
      "heading-rhythm",
      "tasteful-default",
      "noticeable",
      probeFile,
      probeResult.viewport,
      entry,
      "A heading sits as close or closer to the block above than to its own content.",
      "Open up the space above each heading so it binds to the content it introduces."
    ));
  }
  return findings;
}

// edge-flush-cards: probe edgeFlushCards entries
function edgeFlushCardsMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.edgeFlushCards) {
    findings.push(browserFinding(
      "edge-flush-cards",
      "looks-generated",
      "noticeable",
      probeFile,
      probeResult.viewport,
      entry,
      "Cards inside a horizontal scroller sit flush against the container edge at rest.",
      "Keep a consistent inset on both sides of the scroller so cards' edges and rounded corners are not cut off."
    ));
  }
  return findings;
}

// first-viewport-column-overflow: probe columnOverflows entries
function firstViewportColumnOverflowMatch(probeResult, probeFile) {
  const findings = [];
  for (const entry of probeResult.columnOverflows) {
    findings.push(browserFinding(
      "first-viewport-column-overflow",
      "looks-generated",
      "noticeable",
      probeFile,
      probeResult.viewport,
      entry,
      "A multi-column opening section lets one column run far past the fold while its sibling fits in a single viewport.",
      "Balance the columns, cap the tall one, or let the long content flow below the opening row."
    ));
  }
  return findings;
}

// The authored rules (Task V3-8): ids this repository wrote, mined from the
// vendored upstream documentation rather than transcribed from a rule spec, so
// they are registered apart from the 62 spec ids above. The marker is
// `implemented: "authored"`; `derivedFrom` carries the file, line and quote each
// one was mined from. Every record declares the full schema, exactly as a port
// implemented in place does.
export const authoredRules = [
  {
    id: "hover-reveal",
    label: "Hover-only reveal",
    description: "Content that only appears on hover. A menu, tooltip or action button held at opacity 0, invisible or display none and shown by a hover rule is unreachable without a pointer: a keyboard user gets no focus counterpart and a touch user gets nothing. Hover-only styling is fine; hover-only functionality is not.",
    specGroup: "impeccable:adapt.md",
    family: "native-fit",
    implemented: "authored",
    derivedFrom: "vendor/impeccable-skill/reference/adapt.md:241 - \"Critical: Don't rely on hover for functionality. Touch users can't hover.\" (line 150: \"Remove hover-dependent interactions\")",
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js", "web", "css"],
    message: "Content is revealed on hover only: no focus counterpart, so a keyboard or touch user never sees it.",
    fix: "Reveal it on :focus-within (or focus-within:) as well as on hover, or keep the content visible at rest.",
    match: hoverRevealMatch,
  },
  {
    id: "unnamed-control",
    label: "Unnamed control",
    description: "A button or link whose only content is an icon, with no accessible name: no aria-label, no aria-labelledby, no title, no sr-only text, no alt on a child image. Screen readers announce it as \"button\" and nothing else.",
    specGroup: "impeccable:critique-rubric.md",
    family: "a11y",
    implemented: "authored",
    derivedFrom: "vendor/impeccable-skill/reference/critique-rubric.md:403 - persona Sam, red flags: \"Unlabeled form fields or buttons\" (line 373: persona Jordan, \"Icon-only navigation with no labels\")",
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js", "web"],
    message: "An icon-only button or link has no accessible name.",
    fix: "Name it: an aria-label, a visible label, or sr-only text beside the icon.",
    match: unnamedControlMatch,
  },
  {
    id: "kit-default-token",
    label: "Design-kit default token",
    description: "The component kit's default muted-foreground role left on secondary text - the web's new default, named by both upstreams. Untouched defaults on every surface are the tell: a secondary text role should come from this product's palette.",
    specGroup: "unslop:web.md",
    family: "looks-generated",
    implemented: "authored",
    derivedFrom: "vendor/unslop/skills/unslop-anything/reference/web.md:62 - \"... text-muted-foreground under every title ... untouched defaults on every surface are the tell\"",
    severity: "minor",
    platforms: ["web"],
    stacks: ["js", "web"],
    message: "The kit's default text-muted-foreground role left on secondary text.",
    fix: "Give secondary text a role of your own, derived from the surface or the brand hue, or say something the title does not.",
    match: kitDefaultTokenMatch,
  },
  {
    id: "error-code-in-copy",
    label: "Error code in user-facing copy",
    description: "An error string that shows a bare status or internal code to the user - \"Error 500: the request failed\", \"404 Not Found\", \"403 Forbidden\". A code is not a cause and not a next step; the same sentence in plain words is both.",
    specGroup: "impeccable:critique-rubric.md",
    family: "copy",
    implemented: "authored",
    derivedFrom: "vendor/impeccable-skill/reference/critique-rubric.md:283 - heuristic 9: \"Plain language error messages (no error codes for users)\" (vendor/impeccable-skill/reference/critique.md:175: persona Jordan, \"Technical jargon in error messages (404 Not Found)\")",
    severity: "noticeable",
    platforms: ["web"],
    stacks: ["js", "web"],
    message: "A user-facing error message carries a bare status code: not a cause, not a next step.",
    fix: "Say what failed in the product's words and what the user can do; keep the code in the log.",
    match: errorCodeInCopyMatch,
  },
];

export const AUTHORED_RULE_COUNT = authoredRules.length;

export const impeccableStubs = impeccablePorts.filter((port) => port.implemented === false);

// Counts, derived from the array above rather than typed in: Task 6 edits these
// records in place (matchers, severity, platforms, fix), and a baked number
// would quietly go stale the first time it did.
export const IMPECCABLE_RULE_COUNT = impeccablePorts.length;
export const IMPECCABLE_STUB_COUNT = impeccableStubs.length;
export const IMPECCABLE_COVERED_BY_FORK = impeccablePorts
  .filter((port) => typeof port.implemented === 'string' && port.implemented.startsWith('covered-by:'))
  .map((port) => port.id);

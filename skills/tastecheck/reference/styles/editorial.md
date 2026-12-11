# editorial

Built like a good publication: a serif for headlines, a real type scale, text set at a comfortable measure, images with captions, and almost no chrome. The content is the design.

## Fits

- Reading apps, news, newsletters, recipes, documentation, portfolios, restaurants, and content sites.
- The marketing site of a product whose app uses another style.
- Any platform, with each platform's own navigation and controls underneath.
- Not a dense tool used all day. Long measure and large type waste a dashboard.

## Brand

- The brand color is the accent: links, the one primary action, the bright spot. Body text and headlines stay in the text color.
- A brand serif carries the headlines. Without one, use the platform's serif: New York on Apple platforms, the serif font family on Android, and on the web a stack such as `ui-serif, Georgia, serif`. A web font needs the user's yes.
- Body text may stay in the platform sans. Pick one and use it everywhere.

## Tokens

**Color.** Sample values with contrast against the page. A warm paper tone is optional; plain white is fine.

| Role | Light | Dark |
|---|---|---|
| Page | `#FBFAF7` | `#151412` |
| Text | `#1C1B19`, 16.5:1 | `#E8E4DD`, 14.5:1 |
| Secondary text (bylines, dates, captions) | `#5C5853`, 6.8:1 | `#A39E96`, 6.9:1 |
| Rules | 1px in the secondary text color at low opacity | the same |
| Accent | the brand | the brand, lightened if it fails 4.5:1 |

**Type.** One ratio, about 1.25 to 1.33 between steps. Headlines in the serif at 1.1 to 1.2 line height. Body at 1.5 to 1.6.

- Web: body 18 to 20px, a measure of about 60 to 75 characters (`max-width: 65ch` on the text column), headlines scaled with the window through a clamp, balanced wrapping on headlines and pretty wrapping on paragraphs.
- Mobile: the platform's dynamic type and sp, starting from the body style for text, the large title style and titles in the serif for headlines.

**Shape.** Square or nearly square. Images and embeds full width of the text column or wider, with a caption.

**Depth.** None. Rules and space separate sections.

## Components

| Stack | Use |
|---|---|
| Web | `article`, `header`, `figure` and `figcaption`, the `time` element. Links underlined in body text. The table of contents as a real list of links. Prose styles scoped to the content column. |
| SwiftUI, UIKit | The system serif design for headlines, plain reading text at the body style, a plain list or scroll view for articles, the share link for sharing. |
| Jetpack Compose | A typography scheme with the serif font family on the display and headline roles, a lazy column for the feed, a max-width constraint to hold the measure on tablets. |
| Android Views (XML) | A Material 3 child theme with the paper page color and neutral surfaces; text appearance styles with a serif font family for headlines, body text in the platform sans at a comfortable size. |
| Flutter | A text theme with the serif on the display and headline styles, a constrained box for the measure on wide screens. A bundled serif needs the user's yes. |
| React Native, Expo | The brand serif if the app bundles one; otherwise the platform serif per platform for headlines. The font-scaling multiplier left unset so text scales. |
| Ionic, Capacitor | The roles as Ionic theme variables: the background and text colors, the primary color for the brand, plus the background and text color step variables where they help; content with a max width for the measure, headlines in the serif stack. |

## Do

- One headline per screen that says what is there, in the product's words.
- Bylines, dates, reading time, and sources in plain secondary text, in sentence case.
- Images earn their place and say what they show in the caption.
- A list of articles as a list: headline, one line, date. Thumbnails only when the picture helps the choice.
- Pull quotes only when they quote someone real, with attribution.

## Don't

- Don't put articles in cards with shadows. Space and a rule between items.
- Don't use eyebrow labels in tracked capitals above every headline (`tracked-caps-label`).
- Don't run text the full width of a desktop window, or below 16px anywhere.
- Don't use drop caps, ornaments, or fake paper textures as decoration.
- Don't invent quotes, bylines, or reading counts (`unverified-claim`, `invented-stat`).
- Don't fade sections in on scroll (`reduced-motion`).

## Waives

Choosing this style accepts one tell on the record: on the web, a serif web font replacing system type, when the user approves the font. Record it as a waiver in the project's context file, with the reason and the date. Every other tell still applies.

## Check

- The measure: count the characters in a full line of body text at 1280 and at 1920 wide.
- 200% zoom on the web and the largest text size on mobile: headlines wrap, nothing clips.
- Light and dark, with the serif loaded and with it blocked (the fallback stack must still read well).
- Run the detector on the changed files. `tracked-caps-label`, `reduced-motion`, and `unverified-claim` must not fire.
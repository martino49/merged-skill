# Styles

A style is a ready-made design system the user picks by name: `style material-you`, `style monochrome`. It sets the tokens and the component rules. It does not set the content, the brand, or the platform. Read this file, then the one style file the user named.

Provenance: the four presets and the section format are unslop-anything's, adapted to the merged vocabulary. The engine's rule families are the tell vocabulary used inside them.

| Style | For | File |
|---|---|---|
| `material-you` | Android apps. Material 3: tonal color from the brand, the M3 type and shape scales, real M3 components. | [styles/material-you.md](styles/material-you.md) |
| `ios-native` | iPhone and iPad apps. Apple's HIG: SF Pro and SF Symbols, semantic colors, inset grouped lists, one tint. | [styles/ios-native.md](styles/ios-native.md) |
| `monochrome` | Tools people use all day. Black, white, and grays, one accent with a job, dense type, hairlines instead of cards. | [styles/monochrome.md](styles/monochrome.md) |
| `editorial` | Reading apps and content sites. A serif for headlines, a real type scale, a comfortable measure, almost no chrome. | [styles/editorial.md](styles/editorial.md) |

## Names

Match what the user typed to a style before anything else. Spaces, case, and hyphens do not matter.

- `material-you`: materialyou, material, m3, material 3
- `ios-native`: ios, hig, cupertino, apple
- `monochrome`: mono, black and white, vercel
- `editorial`: serif, magazine, reading

An unknown name, or `style` with no name: print the table above and ask which one. Do not guess.

## How a style is applied

`style <name> [screens]` is `treat` with the style as part of the direction. Run every step of `treat`, with these changes:

1. **The context file.** If the project's context file already names a style for this platform and it is a different one, say so and ask before replacing it.
2. **The platform.** Check the style against the platforms in the scope (see Platforms below) before planning anything.
3. **The direction.** Write the five lines from [treat.md](treat.md). Product, Use, the bright spot, and the signature still come from the product. Character comes from the style and the brand together. Under the five lines, list the tokens the style will change and the files they live in. Wait for the user's answer, as in any heavy case.
4. **The source.** Tokens first, because a style is mostly tokens: color roles, type scale, radius, elevation, spacing. Then shared components. Then the scoped screens. Changing a token changes every screen that uses it; say that in the direction, and list the screens outside the scope that will look different.
5. **The record.** Record the style in the project's context file (a `Style:` line among its notes is enough), and record the style's accepted tells as waivers under its `## Waivers` heading, each with the reason and the date. If there is no context file, create one with what you already know (stack, platforms, brand, the style and its waivers) and leave the rest for `chart`.

The triage in [treat.md](treat.md) still runs, but a style is a change the user asked for: a healthy screen still gets the style. Friction and truth findings are still fixed first. A style never hides a broken task path behind a new look.

## The brand stays

A style sets the system around the brand. It never replaces it.

- The brand color stays the accent, or the seed the style builds its palette from. The style file says which.
- The logo, the brand typeface for display moments, and anything the context file keeps stay.
- If the brand color fails the style's contrast rules in a role, keep the hue and adjust lightness for that role only, and say which role changed.
- Replacing the brand color or typeface needs the user to say so in words. Record it in the context file.
- No brand color and no context file: ask for one. Do not invent one, and do not fall back to the style's sample values in a shipping app.

## Platforms

- `material-you` is for Android. `ios-native` is for iOS and iPadOS. Each is that platform's own system, so neither belongs on the other. On a cross-platform app, apply the style to its platform and ask whether the other platform gets its own or keeps what it has. A user who wants one look on both platforms can say so; record it, and keep each platform's navigation, back behavior, and system controls anyway.
- On the web, `material-you` applies tokens and components where the project already uses Material, and the tokens alone otherwise. `ios-native` does not apply to a website; say so and offer `monochrome` or `editorial`. Ionic and Capacitor apps use `mode="ios"` on iOS and `mode="md"` on Android.
- `monochrome` and `editorial` work on every platform, with each platform's native controls and navigation underneath.

## What a style cannot do

- Waive the floor in [treat.md](treat.md). Targets, contrast, text scaling, focus, and states hold in every style.
- Move, remove, or redefine a frequently used control, or change the navigation structure, without asking.
- Add a dependency or a font without asking. Use the platform's own type, and the project's components and theming.
- Pass the self-check by itself. Cover the logo: a screen in a style must still look like this product, because its content, nouns, bright spot, and signature are this product's. Two apps in the same style should differ in everything but the system.

## Adding a style

A style file follows the format of the four, with these sections in this order: Fits, Brand, Tokens, Components, Do, Don't, Waives, Check. Tokens are values or named platform roles, not adjectives. Components are named per stack. Every claim about a platform API or guideline is one a reader can check in the platform's documentation. Add the style to the table and the names list here.
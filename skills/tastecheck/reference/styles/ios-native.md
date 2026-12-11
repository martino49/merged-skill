# ios-native

Apple's Human Interface Guidelines, applied all the way down: system type, semantic colors, SF Symbols, system lists and sheets, and one tint. The goal is an app a long-time iPhone user trusts at a glance, with the brand in the tint and the content.

## Fits

- iPhone and iPad apps in SwiftUI, UIKit, Flutter, React Native, Ionic, or Capacitor.
- The iOS side of a cross-platform app. The Android side is a separate question; see Platforms in [../styles.md](../styles.md).
- Not a website, and not an Android app. Both are Native fit findings.

## Brand

- The brand color is the tint: the accent color asset in SwiftUI, the tint color in UIKit. It colors interactive elements and the selected tab, nothing else.
- If the tint fails 4.5:1 on the system background in light or dark, give the asset a separate dark appearance and a darker light one, same hue.
- A brand typeface may carry large titles and display moments, scaled with Dynamic Type. Body, labels, and controls stay on the system face.

## Tokens

**Color.** Semantic colors only, so dark mode and Increase Contrast work for free.

| Role | SwiftUI and UIKit |
|---|---|
| Text, secondary, tertiary | `.primary`, `.secondary`; the label, secondary label, and tertiary label colors |
| Page | `systemBackground`, or the grouped background behind grouped lists |
| Grouped rows | the secondary grouped background |
| Dividers | `separator` |
| Interactive | the tint |
| Destructive | red through the destructive role, not a custom red |

**Type.** Dynamic Type text styles. Sizes in points at the default Large setting.

| Style | Size | Style | Size |
|---|---|---|---|
| Large Title | 34 | Body | 17 |
| Title 1 | 28 | Callout | 16 |
| Title 2 | 22 | Subheadline | 15 |
| Title 3 | 20 | Footnote | 13 |
| Headline | 17, semibold | Caption 1 | 12 |
| | | Caption 2 | 11 |

**Shape.** Let system containers set their own radius. A custom container uses a continuous corner, and an inner radius equals the outer radius minus the padding.

**Depth.** System materials belong to the navigation layer: bars, tab bars, toolbars, sheets. Built with a current SDK, the system bars and controls get their system material without code. Content stays opaque.

**Spacing.** The system list and form margins. Touch targets 44 by 44pt.

## Components

| Stack | Use |
|---|---|
| SwiftUI | `NavigationStack` with a navigation title and large titles at the top level, `TabView`, `List` with the inset grouped list style for settings-shaped content, swipe actions, `refreshable`, `searchable`, `sheet` with presentation detents, `Menu`, context menus, confirmation dialogs, the system empty-state view, labels with SF Symbols, sensory feedback. |
| UIKit | `UINavigationController` with large titles, `UITabBarController`, a collection view with list configurations (inset grouped), context menu interaction, sheet presentation controller, menus, the system no-content configuration. |
| Flutter | `CupertinoApp` or Cupertino widgets on iOS: the Cupertino tab scaffold, a sliver navigation bar for large titles, inset grouped list sections, Cupertino page routes, and the adaptive constructors for switches and sliders. |
| React Native, Expo | The native stack with a large title, native tabs where the project's navigation supports them, the platform semantic colors for labels and backgrounds, SF Symbols through expo-symbols if the project has it, the iOS action sheet for choices. |
| Ionic, Capacitor | `mode="ios"`, the list component with insets, the modal component with breakpoints, the large title header (collapsing). |

## Do

- Large titles on top-level screens, collapsing on scroll; inline titles deeper in.
- Settings and forms as inset grouped lists with sentence-case section headers.
- SF Symbols at the text style's weight and scale, in the text color or the tint.
- Swipe actions for row actions people repeat; a context menu for the rest.
- Sheets for short side tasks; a confirmation dialog before a real loss.
- Haptics for confirmations and selection changes only.

## Don't

- Don't draw a custom tab bar, back button, or switch.
- Don't put glass or blur on content: cards, rows, or backgrounds behind text (`glass-everywhere`).
- Don't put a card behind each row. A grouped list already groups.
- Don't use the tint for headings, icons that do nothing, or decoration.
- Don't use a web icon set, or Material Symbols, on iOS.
- Don't fix text sizes; every text style scales with Dynamic Type (`fixed-text-size`).

## Waives

Nothing. The HIG is iOS's native system, so every tell in the engine still applies.

## Check

- Light, dark, Increase Contrast, and the largest accessibility text size on a small phone; an iPad in Split View if iPad is a target.
- Edge-swipe back on every pushed screen.
- VoiceOver on the changed screens: every control named, in reading order.
- Run the detector on the changed files. `glass-everywhere` and `fixed-text-size` must not fire.
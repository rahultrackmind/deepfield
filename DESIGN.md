# Deepfield design system

One set of tokens styles both the Angular app and the 3D explorer, so the product feels like a single instrument.
The live reference is the `/design` page in the app; this file explains the choices.

- **Tokens:** `apps/deepfield/public/design/tokens.css` (CSS custom properties, the single source of truth)
- **Fonts:** `apps/deepfield/public/design/fonts.css` + `fonts/` (self-hosted, SIL Open Font License 1.1)
- **Loaded by:** `apps/deepfield/src/index.html` and `apps/deepfield/public/explorer/index.html` (as `../design/…`)
- **Shared components:** `packages/ui` (`df-slider`, `df-segmented`, `df-stat`, `df-line-chart`, `df-lab-header`, `df-source`, `df-starfield`)

## Principles

1. **The Universe is the picture.** Interface surfaces are dark, quiet glass; space, planets and data stay in front.
2. **Friendly, then precise.** Plain words first; the exact model, units and source in small print beside the number.
3. **Numbers are instruments.** Measured values use the mono face with tabular digits, so they align and read like a readout.
4. **One accent means "you can act".** Ion blue marks what is interactive or selected; Solar amber marks what to look at.

## Colour

| Token                                   | Value                                  | Use                                              |
| --------------------------------------- | -------------------------------------- | ------------------------------------------------ |
| `--color-bg`                            | `#060912`                              | Page and canvas background                       |
| `--color-surface-1/2/3`                 | `#0c1220` / `#131b2e` / `#1b2540`      | Cards, raised controls, pressed and hover states |
| `--color-surface-glass`                 | `rgb(10 15 28 / .72)` + blur           | Overlays on top of the 3D scene                  |
| `--color-text`                          | `#edf2fb`                              | Primary text (16.6:1 on surface-1)               |
| `--color-text-muted`                    | `#a9b4cb`                              | Secondary text (9.0:1)                           |
| `--color-text-subtle`                   | `#8591ab`                              | Captions, sources (5.9:1, passes WCAG AA)        |
| `--color-accent`                        | `#7cc4ff` Ion                          | Interactive, selected, links                     |
| `--color-highlight`                     | `#ffb648` Solar                        | Stars, the Sun, callouts, landing sites          |
| `--color-dark-matter`                   | `#a78bfa` Nebula                       | Dark matter and other unseen things              |
| `--color-positive` / `--color-negative` | `#4ade9b` / `#ff6b6b`                  | Good / bad outcomes                              |
| `--color-data-1…6`                      | Ion, Solar, Nebula, green, pink, white | Chart series, in this order                      |

Text on the accent uses `--color-on-accent` (`#04121f`, 10.1:1).

## Type

| Family             | Role                                         |
| ------------------ | -------------------------------------------- |
| **Sora**           | Display and headings: geometric and friendly |
| **Inter**          | Interface and reading text                   |
| **JetBrains Mono** | Measured values, axes, time readouts         |

Composite tokens set weight, size, line height and family together: `--text-display`, `--text-h1`, `--text-h2`, `--text-h3`,
`--text-body` (16 px), `--text-small` (14 px), `--text-caption` (12 px), `--text-value`, `--text-value-lg`.
Use them with the `font` shorthand: `font: var(--text-h2);`. Nothing smaller than 12 px.

## Space, shape, depth

- Spacing on a 4 px grid: `--space-1` (4) … `--space-8` (64).
- Radius: `--radius-sm` 8, `--radius-md` 12 (icon buttons, inputs), `--radius-lg` 18 (cards), `--radius-xl` 24 (sheets, tab bar), `--radius-pill` (buttons, segmented controls).
- Depth: `--shadow-1` for cards, `--shadow-2` for floating sheets and bars, `--glow-accent` for hover on primary cards.
- Touch targets are at least `--touch-target` (44 px).

## Motion

`--duration-fast` 120 ms (hover, press), `--duration-base` 200 ms (state changes), `--duration-slow` 360 ms (page and panel entrances), on `--ease-out`.
Route changes use the browser's View Transitions. All durations become 0 under `prefers-reduced-motion`, and the starfield stops moving.

## Components

- **Buttons** `.df-btn` / `.df-btn.primary`: pill, 44 px tall; one primary per group.
- **Segmented control** `df-segmented`: for switching views or presets; scrolls sideways on phones and keeps the chosen option in view.
- **Slider** `df-slider`: label left, mono value right, filled track; supports log scales.
- **Stat** `df-stat`: caption label, mono value, optional hint.
- **Chart** `df-line-chart`: SVG, mono ticks, legend below; series colours from `--color-data-*`.
- **Callout** `.df-callout`: one sentence about what to notice.
- **Source note** `df-source`: required under every figure that shows real or modelled numbers.

## 3D explorer

- The 3D view fills the screen; controls float over it on glass (`--color-surface-glass` + `--blur-glass`).
- Top left: where you are (Solar System › target, distance in mono Ion blue). Right: a column of 44 px icon buttons. Bottom centre: the time bar, with play as the one Ion button.
- Info panel: bottom-left sheet on desktop, a compact bottom sheet on phones (collapsed by default, tap the handle). Order: name and type, Go to, NASA photo with credit, plain-English summary, fact grid in mono, what is approximate (Solar amber rule), source link.
- Labels in the scene: 12 px Inter with a ring marker; moons smaller and dimmer; spacecraft in Solar amber with a diamond; the selection turns Ion blue.
- Every interaction has a key (`?` lists them), and nothing depends on hover.

## Rules for new work

- Never hard-code a colour, font or size in a component: use a token. Canvas code that needs literal colours uses the token's hex value and says which token in a comment.
- Every number from the real world names its source (NASA, ESA, ISRO, JPL, a paper) next to it, and every simplification is stated.
- Test at 412 px wide first, then desktop.

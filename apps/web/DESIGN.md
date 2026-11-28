---
name: Vivienda en Crisis
description: Public open-data housing observatory with an agitprop poster voice.
colors:
  red: "#cc0000"
  red-dark: "#a30000"
  red-on-ink: "#ff5a4d"
  ink: "#1a1a1a"
  paper: "#f5e6c8"
  card: "#faf7f0"
  gray: "#3d3d3d"
typography:
  display:
    fontFamily: "Russo One, Oswald, Arial Narrow, sans-serif"
    fontSize: "clamp(2.25rem, 1.4rem + 3.6vw, 4.25rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.02em"
  headline:
    fontFamily: "Russo One, Oswald, Arial Narrow, sans-serif"
    fontSize: "clamp(2rem, 1.4rem + 2.6vw, 3.25rem)"
    fontWeight: 400
    lineHeight: 1
  title:
    fontFamily: "Oswald, Arial Narrow, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "IBM Plex Mono, ui-monospace, Courier New, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  reading:
    fontFamily: "Newsreader, Georgia, Times New Roman, serif"
    fontSize: "clamp(1.125rem, 1.05rem + 0.35vw, 1.3125rem)"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Oswald, Arial Narrow, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    letterSpacing: "0.06em"
  number:
    fontFamily: "Russo One, Oswald, Arial Narrow, sans-serif"
    fontSize: "clamp(2.125rem, 1.6rem + 2.2vw, 3.25rem)"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "tnum, lnum"
  data:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontFeature: "tnum"
rounded:
  none: "0"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "16": "64px"
  "20": "80px"
components:
  button-primary:
    backgroundColor: "{colors.red}"
    textColor: "{colors.card}"
    rounded: "{rounded.none}"
    padding: "12px 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.card}"
    textColor: "{colors.red-dark}"
  button-secondary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "24px"
  input:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "44px"
  tag-red:
    backgroundColor: "{colors.red}"
    textColor: "{colors.card}"
    rounded: "{rounded.none}"
---

# Design System: Vivienda en Crisis

## Overview

**Creative North Star: "The Public Wall Newspaper"**

A 1920s constructivist street poster pasted onto aged newsprint, carrying verified public statistics. The voice is urgency, denunciation and collective action, but the content is a serious observatory: every claim is a number with a source and a period, and every number can be read as a table. The poster gets attention and the data earns trust.

Surfaces are flat paper with a faint grain and fibre texture, built from inline SVG noise of about 0.4 KB with no bitmaps. Composition is asymmetric: red diagonal wedges cut into headers and footers, thick ink rules separate sections, and display type is condensed and uppercase. Halftone dot fields add print texture on decorative elements only. The worn-press speck tile (`--texture-press`, ≈2 KB) is part of the paper: an absolutely positioned layer spanning the whole document, so it scrolls with the content like ink (never a fixed, screen-attached layer); it sits below fixed UI and is removed under reduced transparency, forced colours and print.

**Key Characteristics:**

- Cream newsprint ground, ink-black bands, red as the single voice of action and alarm.
- Condensed uppercase display type, with big tabular numerals for statistics.
- Square corners everywhere, solid 2–4px ink borders and no shadows.
- Diagonal wedges (clip-path), with halftone dots as print texture.
- Accessible first: AA contrast, visible red focus rings, trends spelled out in words as well as colour, and a `<details>` table under every chart.

## Colors

The palette is restricted and high-contrast, faithful to constructivist print economy.

### Primary

- **Agitprop Red** (#cc0000): primary buttons, wedges, section bars, focus rings and alarming trends. On cream it reaches 4.8:1 (AA for body text), but prefer red-dark for running text links.
- **Dried Blood Red** (#a30000): text links, error text and hover text on light paper (about 6.6:1).
- **Signal Red on Ink** (#ff5a4d): red text or accents on black bands (AA on #1a1a1a).

### Neutral

- **Printer's Ink** (#1a1a1a): text, borders, navbar/footer bands and table headers.
- **Newsprint Cream** (#f5e6c8): page ground, under grain and fibre textures.
- **Off-white Card** (#faf7f0): cards, inputs and tables, lifted from the ground by a border rather than a shadow.
- **Lead Gray** (#3d3d3d): secondary text and leads.

### Named Rules

**The One Voice Rule.** Red marks action, alarm or structure (wedge/bar). It is never used for decoration on body copy or for large reading surfaces.
**The Colour-Is-Never-Alone Rule.** A trend, a notice tone or a map class must also be stated in text or with an icon.

## Typography

**Display Font:** Russo One 400 (`--font-display`; Oswald / Arial Narrow fallback), a heavy geometric poster face with constructivist proportions. SIL OFL 1.1.
**Condensed Font:** Oswald, variable (`--font-condensed`, aliased as `--font-heading`), for h3/h4, buttons, nav links, labels, tags and table headers.
**Teletype Font:** IBM Plex Mono 300/400/600 (`--font-mono`, also `--font-body`): the default voice for short text: footer, captions, chart and data labels, metadata, eyebrows, breadcrumbs, table cells, form hints and small notes. 300 only at `--text-sm` and up on high-contrast grounds (the footer); 400 elsewhere.
**Reading Font:** Newsreader, variable with optical sizes (`--font-serif`, `.prose` / `.serif`): long-form paragraphs (methodology, privacy, FAQ answers, glossary, about pages) and PageHeader leads (italic). Set at `--text-serif` with a 62ch measure (≈65–70 characters per line).

**Character:** a geometric poster shout (Russo One) and condensed stencil labels (Oswald) over the teletype of a press agency (Plex Mono); when the page asks to be read, it switches to a newspaper column (Newsreader). Four families, each with one job; all SIL OFL 1.1, self-hosted by next/font with `display: swap` and latin + latin-ext subsets.

Russo One has no tabular figures, so animated figures (CountUp) keep the final value in the flow, invisible, and paint the counting value over it: the box is fixed from first paint and never resizes.

Russo One ships in a single weight: never request 700 from `--font-display` (it would be faux-bolded). KONSTRUKT was evaluated and discarded because its OFL licence could not be verified at an original source.

### Hierarchy

- **Display** (Russo One 400, `--text-display`, line-height 0.95): the landing hero headline only.
- **Headline** (Russo One 400, `--text-4xl`): the page h1, uppercase and balanced.
- **Section** (Russo One 400, `--text-3xl`): h2 in SectionHeader, uppercase.
- **Title** (600, Oswald, `--text-xl`): h3 and card titles.
- **Body** (Plex Mono 400, 0.9375rem, line-height 1.6): UI copy and short text.
- **Reading** (Newsreader 400/italic, `--text-serif`, line-height 1.6, measure 62ch via `.prose`).
- **Label** (600, Oswald, 0.875rem, uppercase, tracking 0.06em): stat labels, field labels and breadcrumbs.
- **Number** (Russo One 400, fluid up to `--text-number`): StatCard figures. The size follows the card width (container query units) and long values (dates, "Sin cargas") step down and wrap, so a value never overflows its card.

## Layout

The page is a 1200px container with a 16px gutter. Editorial grids are asymmetric (for example 1.2fr / 2fr in the footer). The spacing scale is 4/8/12/16/24/32/48/64/80px, with more space above headings than below them. Inner pages start with a PageHeader (breadcrumbs, h1, lead, right-edge red wedge with halftone), followed by sections separated by SectionHeader bars. Layouts are mobile-first: grids collapse to one column below 768px, and the nav links wrap to their own row below 640px.

## Elevation & Depth

Elevation is flat by design and the system uses no box-shadows. Depth comes from tone (an off-white card on cream paper, cream text on an ink band), thick ink borders, and overlapping diagonal wedges.

## Shapes

`border-radius: 0` applies everywhere. Recurring silhouettes:

- **Wedge:** a red triangle or trapezoid made with `clip-path`, on the right edge of PageHeader, the top-right corner of a `Card wedge`, and above the footer.
- **Bar:** a short, thick red bar with a 45° cut end, used above section titles.
- **Diamond / triangle:** error bullets, trend arrows, the disclosure caret and breadcrumb separators (45° red strokes).

### Photomontage

The geometric language gets a photographic layer, after constructivist photomontage: cut-out photo fragments (raised fists, hands with keys, a crowd, apartment windows, a «SE ALQUILA» sign) repeated in rhythmic rows, each copy slightly rotated, cut against flat diagonal red/black blocks with the display type on top (`FragmentRepeat`, `AgitpropBand`, `PageHeader fragment`).

- Fragments are always printed: `scripts/images/cutout.mts` removes the flat background and prints them as two-ink halftone (red + black, red plate off register, worn ink) on a transparent sheet. The `-ink` variant (black plate only) goes over red blocks, where red dots would vanish.
- They are decorative (`alt=""`, `aria-hidden`), lazy, with explicit dimensions, under 40 KB each. Text never sits on them: slogans go on a solid black sheet, hero copy on its off-white sheet.
- The row's drift is scroll-driven and disabled under `prefers-reduced-motion`.

## Components

All components live in `src/components/ui/`. They work on the server (no "use client"), and their copy comes from the `ui` messages namespace.

### Buttons (`Button`)

- **Variants:** `primary` (red), `secondary` (ink), `outline` (ink border), `link` (red underline bar). Sizes are `md` (44px) and `lg` (56px).
- **Hover:** colours invert. An optional `arrow` slides 4px on hover.
- **Focus:** a 3px red outline with a 3px offset. Passing `href` renders a Next `Link`.

### Cards (`Card`, `StatCard`)

- `Card` has a 2px ink border and tones `paper`, `ink` or `red`. An optional `wedge` adds a red corner triangle.
- `StatCard` shows a big tabular figure with an uppercase label (the label comes first in the DOM), a 4px red top rule, a trend triangle plus a signed percentage with the direction in visually-hidden text, and a footnote for period and source. `upIsBad` controls whether an upward move is coloured as alarming.

### Section and page headings (`SectionHeader`, `PageHeader`, `Breadcrumbs`)

- `SectionHeader`: a red cut bar, an uppercase h2/h3 with `id` for `aria-labelledby`, an optional description and an action slot.
- `PageHeader`: the page's single h1, with breadcrumbs (where "Inicio" is prepended automatically), a lead paragraph and the right-edge wedge.

### Data (`DataTable`, `ChartDataDetails`)

- `DataTable` provides a caption, `scope="col"` headers and optional `scope="row"` row headers. Numeric columns are right-aligned in mono with tabular numerals. The scroll region is focusable, and an empty state is supported.
- `ChartDataDetails` wraps a DataTable in a native `<details>` with the summary "Ver los datos del gráfico en una tabla". It is required under every chart.

### Forms (`Field`, `Input`, `Select`, `Textarea`, `Choice`, `Fieldset`)

- `Field` is a render prop that wires `id`, `aria-describedby` (hint and error) and `aria-invalid`. A required marker is shown as text.
- Controls have a 2px ink border on off-white, 44px minimum height and a red caret. Focus is a 3px red outline, and the invalid state uses a 3px red-dark border plus a diamond-bulleted error message.
- The Select chevron is drawn in CSS. For comboboxes, use Input with `list` and a datalist.

### Feedback (`Notice`, `Skeleton`, `Tag`)

- `Notice` comes in four tones: info, success, warning and error. Each has an icon and a visually-hidden tone prefix, and `live` sets role status or alert.
- `Skeleton` is a halftone block that pulses, stays static under reduced motion, and can announce "Cargando…".
- `Tag` is an uppercase condensed label in `outline`, `ink` or `red`.

### Navigation

The bar is black with a red 4px bottom rule, the geometric BrandMark and "Vivienda en Crisis" (accent in red-on-ink), and uppercase Oswald links whose hover/current state is a red underline. The footer is an ink band with a red wedge, the slogan, sitemap columns, sources and legal links.

## Do's and Don'ts

### Do:

- **Do** use CSS variables from `globals.css` (`--color-*`, `--text-*`, `--space-*`, `--halftone-*`, `--texture-*`), never raw hex.
- **Do** give every statistic a period and source in its footnote.
- **Do** put `ChartDataDetails` under every chart and give each chart an `aria-label` summary.
- **Do** keep red text on cream at red-dark (#a30000) for small text, and use red-on-ink on black.
- **Do** honour `prefers-reduced-motion`. Motion is limited to short colour/transform transitions.

### Don't:

- **Don't** round corners, add box-shadows or use gradients (halftone dot patterns are the only exception).
- **Don't** put eyebrow/kicker labels above headings. The bar and the heading carry the weight.
- **Don't** use emoji or unicode glyphs as icons; draw SVG with square strokes.
- **Don't** reproduce existing constructivist artworks. Use original compositions in the style, or public-domain works with credits in `assets/CREDITS.json`.
- **Don't** convey meaning by colour alone (trends, tones, map classes).

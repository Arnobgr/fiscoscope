---
name: Fiscoscope
description: A microscope on French public money — one lens of 1 000 dots, ten area colours, verdicts beside their yardstick.
colors:
  navy: "#0b1f4b"
  ink-soft: "#424d6e"
  cream: "#f4f1ea"
  cream-deep: "#ece7db"
  paper: "#fbfaf6"
  white: "#ffffff"
  rule: "#e2dccd"
  sand: "#d3cab4"
  taupe: "#6d6a60"
  coral: "#cc785c"
  area-retraites: "#003ca6"
  area-sante: "#ff7e2e"
  area-social: "#ffcd00"
  area-education: "#007852"
  area-economie: "#cf009e"
  area-administration: "#756c00"
  area-dette: "#62259d"
  area-defense: "#704b1c"
  area-securite: "#fa9aba"
  area-cadre-de-vie: "#6eca97"
typography:
  verdict:
    fontFamily: "Gloock, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(33px, 3.7vw, 56px)"
    fontWeight: 400
    lineHeight: 1.07
    letterSpacing: "-0.015em"
  answer:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(26px, 2.5vw, 37px)"
    fontWeight: 400
    lineHeight: 1.16
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(26px, 2.4vw, 34px)"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Gloock, Georgia, serif"
    fontSize: "clamp(2.6rem, 6vw, 3.6rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "'Albert Sans', system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  label:
    fontFamily: "'Albert Sans', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "normal"
rounded:
  sm: "6px"
  lg: "12px"
  plate: "26px"
  pill: "99px"
  lens: "50%"
spacing:
  s1: "0.25rem"
  s2: "0.5rem"
  s3: "0.75rem"
  s4: "1rem"
  s5: "1.5rem"
  s6: "2rem"
  s7: "3rem"
  s8: "4.5rem"
components:
  lens:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    rounded: "{rounded.lens}"
  view-button:
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  view-button-pressed:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  data-button:
    backgroundColor: "{colors.cream}"
    textColor: "{colors.navy}"
    rounded: "{rounded.pill}"
    padding: "0 22px"
    height: "48px"
  kpi-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
---

# Design System: Fiscoscope

## 1. Overview

**Creative North Star: "The Microscope"**

The name is meant literally. One lens is always on screen, and the reader looks through it at
1 000 € of French public money. Going from the whole budget to an area, a question and its data is
one zoom, not four sections of a site.

Fiscoscope is an **examiner**: it compares, says the result plainly, and shows the yardstick beside
it. It never says whether spending more is right. The design serves that: the verdict is the page
title, both figures sit under it, and the source is one level deeper.

It rejects the **government portal** (dense, undifferentiated), anything **partisan** (outrage, red
for "too much"), the **generic SaaS dashboard** (metric tiles, gradient accents) and **fintech
flash** (neon, tickers).

**Key Characteristics:**
- A white, round lens with a thick navy rim, holding 1 000 dots worth one euro each.
- Ten colours, one per spending area. Colour identifies an area and nothing else.
- Cream page for the whole budget; the page takes the area's colour once an area is open.
- Gloock for titles, verdicts and large figures; Albert Sans for everything else.
- Motion shows where the dots go. It never delays reading, and stops within 5 seconds.

## 2. Colors

A cream and navy base, a coral accent, and ten saturated area colours. The base is in
`frontend/src/styles/tokens.css`, the areas in `frontend/src/data/streams.ts`.

### Primary
- **Navy** (#0b1f4b): text, the rim of the lens, the line of France in charts, and "the whole
  budget". Question and data pages opened without an area are navy, with cream text.

### Secondary
- **Coral** (#cc785c): the accent. The tick before a section title, the border of a card under the
  pointer, checkboxes, and one group of dots in views that are not split by area. It is 2.9:1 on
  cream: never text, and never the only sign of something.

### Tertiary: the ten areas

| Area | Colour | Text on it | Edge of its dots |
|---|---|---|---|
| Retraites et vieillesse | #003ca6 | white | same |
| Santé | #ff7e2e | navy | #d9600f |
| Autres aides sociales | #ffcd00 | navy | #a07f00 |
| Éducation | #007852 | white | same |
| Économie et transports | #cf009e | white | same |
| Administration générale | #756c00 | white | same |
| Intérêts de la dette | #62259d | white | same |
| Défense | #704b1c | white | same |
| Police, justice, secours | #fa9aba | navy | #d9527f |
| Cadre de vie et culture | #6eca97 | navy | #2f9a63 |

Text on each colour is at least 4.5:1. The four light ones are under 3:1 on white: their dots and
bars take the darker edge.

### Neutral
- **Ink Soft** (#424d6e): secondary text, and the border of fields and menus.
- **Taupe** (#6d6a60): every average, always dashed or outlined as well.
- **Sand** (#d3cab4): "the rest" in a drawing, axis lines, strong rules. Too light to border a field.
- **Cream** (#f4f1ea): the page. **Cream Deep** (#ece7db): the footer and table heads.
- **Paper** (#fbfaf6): cards and panels. **White** (#ffffff): only inside the lens.
- **Rule** (#e2dccd): hairline borders.

### Named Rules
**The Colour-Is-An-Area Rule.** A saturated colour means one of the ten areas. Never use one for a
state, a category of another kind, or decoration. There is no good or bad colour, and no arrow is
coloured.

**The Never-Alone Rule.** A colour always comes with a name and an amount. An average is dashed or
outlined, not only grey.

**The `--fg` Rule.** A page sets `--bg`, `--fg`, `--area` and `--edge`. A panel that changes the
background sets `--fg` and `color` on itself. `--ink` and `--ink-soft` stay navy: use them only on
light surfaces.

## 3. Typography

**Display Font:** Gloock (with Georgia, "Times New Roman", serif)
**Body Font:** Albert Sans (with system-ui, sans-serif)

**Character:** Gloock is a high-contrast display serif with one weight; it gives verdicts the voice
of a headline. Albert Sans is plain and round, and carries the explanations.

### Hierarchy
- **Verdict** (Gloock 400, clamp(33px, 3.7vw, 56px), 1.07): the title of the homepage and of an area.
  The area's name sits above it, inside the `h1`, in Albert Sans 700, 18px.
- **Answer** (Gloock 400, clamp(26px, 2.5vw, 37px), 1.16): the title of a question page.
- **Headline** (Gloock 400, clamp(26px, 2.4vw, 34px), 1.12): sections below the lens.
- **Figure** (Gloock 400, clamp(2.6rem, 6vw, 3.6rem), 1): the value of an indicator.
- **Lead** (Albert Sans 400, 18px, 1.5): the sentence under a verdict, 46ch at most.
- **Body** (Albert Sans 400, 17px, 1.6; 16px on phones): prose, 64ch at most.
- **Label** (Albert Sans 600, 14px, 1.15): names in the lens. Nothing is smaller than 14px.

### Named Rules
**The Heavy-Minus Rule.** Gloock's minus sign is a hairline: −5 % would read as 5 %. U+2212 comes
from a system font, through `@font-face "Minus"`, first in `--font-display`.

**The Displayed-Figure Rule.** A comparison never contradicts the figures beside it: two values equal
once rounded are never "plus" or "moins".

## 4. Elevation

Flat, except the lens. Depth comes from tone (cream page, paper panel) and 1px rules.

### Shadow Vocabulary
- **Lens** (`0 22px 44px -14px rgba(11, 31, 75, 0.4)`): the only object with real depth at rest.
- **Card at rest** (`0 1px 2px rgba(11, 31, 75, 0.04)`): barely visible.
- **Lift** (`0 12px 30px -12px rgba(11, 31, 75, 0.22)`): a card under the pointer, and chart tooltips.

### Named Rules
**The One-Object Rule.** The lens is the only thing that looks like an object. Nothing else competes.

## 5. Components

### The lens (signature)
A white circle with a 9px navy rim (6px under 1 200px). The dots are drawn on one `<canvas>`, hidden
from assistive technology; the groups are real links or text placed over them, with their name and
amount. Small groups show a short name, or none on phones, where `GroupList` lists them under the
lens. The positions of the dots outlive the page, so they travel from one page to the next.

### The plate
On question and data pages the circle becomes a rounded plate (26px) holding a chart or a drawing.
Square above 1 200px; below, as tall as its content.

### The magnification scale
Four steps beside the lens, a row under it on narrow screens: ×1 L'ensemble, ×10 Un poste,
×100 Une question, ×1000 Les données. The current one has a border and `aria-current="step"`; a step
out of reach is faded and is not a link. It replaces breadcrumbs.

### The area bar
Fixed at the bottom once an area is open: the ten areas, as wide as their share. The current one is
taller and has `aria-current`. It scrolls sideways on phones. `scroll-padding-bottom` keeps a focused
link above it.

### Pair bars
France filled, the yardstick outlined, the figure at the end of each bar. Areas always have two pairs:
the share (€ per 1 000 €) and the effort (% of GDP).

### Buttons
- **View buttons:** pills with a 1.5px border, 44px high; the pressed one is filled.
- **Data button:** a filled pill, 48px high, in the page's text colour.
- **Retry:** underlined text, "Réessayer", under the message of what failed.

### Links
The colour of the text, underlined. In lists of questions, no underline until hover, with an arrow.
Focus is a 2px outline in `--fg`, 3px on dots and rows. Never removed, except on the `h1` that the
script focuses after a navigation.

### Fields and menus
Cream fill, 1px Ink Soft border, 6px radius, on a paper panel. Native `select`, `input` with a
`datalist`, native radio buttons and checkboxes.

### KPI cards
Paper, 1px rule, 12px radius. Title, value with its year, what it is a share of, change over one year,
small curve, verdict, and one dot per area concerned. On hover: a 3px lift and a coral border.

### Charts
Recharts. France is a solid navy line over a fill in the area's colour at 35 %; the average is dashed
taupe; other countries are thin muted lines, off by default. On a coloured page, charts sit on a
cream sheet. Axes and tooltips are written in French with their unit. Every main chart has a text
alternative, and its values are in a table on the data page.

### Navigation
The wordmark and four links: Explorer, Toutes les questions, Tous les indicateurs, Près de chez vous.
The current one is underlined. No bar on the homepage: it would repeat the dots.

### Motion

| Moment | What happens | Length |
|---|---|---|
| First visit | Grey dots gather into groups | 1 s |
| Zoom | The lens blurs briefly, dots regroup | 1 s |
| Another area | The colour spreads from the click | 0.85 s |
| A question opens | The circle becomes the plate | 0.8 s |

Dots drift, then rest within 5 seconds. With `prefers-reduced-motion`, every state appears at once.

## 6. Do's and Don'ts

### Do:
- **Do** put the yardstick and both figures beside every verdict.
- **Do** write verdicts with plus, moins, comparable, au-dessus, en dessous.
- **Do** say a deficit is a deficit ("un déficit plus élevé que"), never compare negative numbers.
- **Do** keep targets at 44px or more for the main controls, and text at 14px or more.
- **Do** check a new colour pair: 4.5:1 for text, 3:1 for a mark or the border of a field.

### Don't:
- **Don't** use bon, mauvais, trop, seulement, dérapage or an exclamation mark.
- **Don't** use red, green or any area colour to mean good, bad, success or error.
- **Don't** compare amounts in current euros with an earlier year in a verdict: it may be inflation.
- **Don't** let motion block a click or delay a text.
- **Don't** add a third type family, a coloured stripe on the side of a box, or a gradient.
- **Don't** put a chart directly on an area colour.

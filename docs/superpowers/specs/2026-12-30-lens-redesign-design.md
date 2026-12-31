# Fiscoscope: the lens redesign

**Status:** approved by the owner on 2026-12-30, with one change: the page with all the KPIs stays (section 6.6). The plan says what is built.
**Date:** 2026-12-30.
**Replaces:** the look and structure of Session Q ("Le trajet"), and its "describes and never judges" rule.

Decisions marked **(owner)** were made by the owner in conversation. Decisions marked
**(proposed)** are the author's and are listed again in section 13 for checking.

## 1. Intent

Visitors arrive, see a large title and a black bar, and have no reason to stay. The
site has strong findings, but it buries them. Its sections (Le trajet, Les questions,
Tous les indicateurs, Finances locales) look like four separate sites.

The redesign makes the name literal. Fiscoscope is a microscope: one lens, always on
screen, through which the reader looks at 1 000 € of French public money. Every
section becomes a zoom level or a way of looking through that lens.

**Success:** a first-time visitor reads one real finding without scrolling, clicks a
group of dots out of curiosity, and reaches the source of a figure by zooming, without
ever feeling they changed site.

## 2. Goals, non-goals, anti-goals

**Goals**

- Open on a finding, not on a question or a label.
- Tell a story and give a verdict, always against a visible yardstick **(owner)**.
- Connect areas, questions and KPIs in one path.
- Bring in colour and motion that carry meaning.

**Non-goals**

- Backend or pipeline changes. Everything here uses payloads already served.
- Pupils' results (PISA). It is the missing efficiency question for education, and a
  separate project (`docs/known-gaps.md`).
- Communes, CSV download, dark theme, English version.
- New npm dependencies.

**Anti-goals: it fails if**

- a sceptic can call it partisan. No verdict without its yardstick, no "good" or
  "bad", no red for "too much";
- motion delays reading, or colour means two different things;
- a figure becomes harder to trace to its source than today.

## 3. Constraints

- **Published links keep working** (section 9).
- **Every displayed figure and comparison word is computed from the payload.** The
  figures in this document are a snapshot of 30 December 2026, for checking only.
- **Methodology and source text come from the API payload**, as today.
- WCAG 2.1 AA, 360 px phones, keyboard, `prefers-reduced-motion`.
- The project name is always written Fiscoscope. Interface copy is in French.
- The repo is public: no reference to private briefs or server access.

## 4. Approaches

**The opening.** Three were mocked up with real figures:

| Approach | Trade-off | Outcome |
|---|---|---|
| A. The lens: 1 000 dots seen through an eyepiece | The most distinctive; dots compare less precisely than bars | **Picked (owner)**, without its purple palette |
| B. The network: coloured lines, like a métro map | Shows change over time; the lines fill the screen and are unclear to click | Rejected (owner), its colours kept |
| C. The verdict: one full-screen colour and one judgement | The boldest; reads like a slideshow | **Merged into A (owner)**, as the zoomed-in page |

**Drawing the dots (proposed).**

| Approach | Trade-off |
|---|---|
| **One `<canvas>` for the dots, real HTML buttons on top (picked)** | Smooth with 1 000 moving dots, no dependency; labels and clicks stay accessible HTML |
| 1 000 SVG circles in React | Simpler to inspect; heavy to animate on a phone |
| An animation library | Less code to write; a new dependency for one effect |

**Delivery (proposed).** Build in steps on `dev`, publish once. Publishing page by page
would show visitors two different designs at once.

## 5. Structure

### 5.1 Four zoom levels

| Level | The reader sees | Address |
|---|---|---|
| ×1 L'ensemble | All the money, in one of four views | `/`, `/?vue=dou`, `/?vue=qui`, `/?vue=quoi` |
| ×10 Un poste | One spending area and its verdict | `/postes/:id` |
| ×100 Une question | One answer and its chart | `/questions/:slug` |
| ×1000 Les données | Full series, source, method | `/kpi/:slug` |

A **magnification scale** beside the lens shows the four levels, marks the current one
(`aria-current="step"`), and links to the levels above it. It replaces breadcrumbs.
Levels that cannot be reached from the current page are shown but disabled.

An area opened from a question must be remembered: `/questions/:slug?poste=dette` and
`/kpi/:slug?poste=dette`. Without a valid `poste`, the page uses the navy colour and
×10 is disabled.

### 5.2 Four views of the same money (×1)

Most questions are about the whole budget, not one area. The four views give each
question a home. Buttons, in this order, introduced by the visible words
"L'argent public :" so that "il" is clear **(proposed)**:

| Button | Groups in the lens | Headline (snapshot) | Data |
|---|---|---|---|
| **Où il va** | The ten areas | "Sur 1 000 € d'argent public, 235 partent aux retraites." | `spending_breakdown` |
| **D'où il vient** | Revenue, borrowing | "Sur 1 000 € dépensés, 101 sont empruntés." (EU: 64) | `borrowed` |
| **Qui il paie** | Public employees, everything else | "217 € sur 1 000 paient les agents publics." (six countries: 208) | `overhead_rate` × 10 |
| **Ce qu'il donne** | Targets met, improving, not improving, not reported | "L'État atteint 38 de ses objectifs sur 100." | `performance` |

- "Où il va" is the default. Its text says what changed since the first year and
  invites a click. Its groups are buttons; the other views' groups are not, and they
  list their questions instead.
- "Qui il paie" uses the same year as the area split, for France and for the average.
- "Ce qu'il donne" changes unit: 100 large dots, each worth 1 % of the State's targets.
  Its text must say so.
- If a view's own payload fails, only that view shows an error with "Réessayer".

### 5.3 Where each question lives

| View | Questions (KPI id) |
|---|---|
| Où il va | `pensions`, `outcomes`, `pension_investment`, *education ×2*, `productive_spend`, `friction_ratio`, `debt_service` |
| D'où il vient | `tax_burden`, `tax_expenditure`, `sustainability`, `deficit_subsector`, `forecast_errors` |
| Qui il paie | `overhead_rate`, `public_employment`, `admin_overhead`, `wage_ratio` |
| Ce qu'il donne | `performance`, `procurement_competition`, `monthly_execution`, and `outcomes` a second time **(proposed)**, because life expectancy is a result |

| Area (id in `streams.ts`) | Questions |
|---|---|
| `retraites` | `pensions` |
| `sante` | `outcomes` |
| `social` | `pension_investment` |
| `education` | the two new ones (section 7) |
| `economie` | `productive_spend` |
| `administration` | `admin_overhead`, `friction_ratio` |
| `dette` | `debt_service`, `sustainability` |
| `defense`, `securite` | `friction_ratio` |
| `cadre-de-vie` | `productive_spend` |

Both tables live in `questions.ts`: `theme` becomes the view, and `streams` holds the
areas. A test checks that every question has a view and every area has a question.

## 6. Pages

### 6.1 Homepage (×1)

```
Fiscoscope    Explorer   Toutes les questions   Tous les indicateurs   Près de chez vous

L'argent public :                              .-""""""-.
(Où il va)(D'où il vient)(…)                 .'  ooo  oo  '.      ×1  L'ensemble
                                            /  ooooo  ooo   \     ×10 Un poste
Sur 1 000 € d'argent                       |  oo  ooo  ooooo |    ×100 Une question
public, 235 partent                         \  ooo  ooooo   /     ×1000 Les données
aux retraites.                               '.   oo  oo  .'
C'est 39 € de plus qu'en 1995…                 '-......-'
```

No coloured bar here: it would repeat the dots **(owner)**.

### 6.2 Area page (×10)

- The page takes the area's colour. The lens keeps only that area's dots, regrouped by
  what they pay for (`streamParts`). Areas made of a single line, such as pensions and
  debt interest, stay as one group.
- Name, verdict as the page title, then two pairs of bars, France and EU 27: **la part**
  (€ per 1 000 €) and **l'effort** (% of GDP). Then the change since the first year, what
  the area covers, the "counted elsewhere" note when there is one, and its questions.
- Below **(proposed)**: "Depuis 1995" (the area's share, France and EU 27) and "Chez nos
  voisins" (share and effort for the five countries). They keep what today's homepage
  offers with its year slider and country columns. The slider itself goes.
- The ×1000 link goes to `/depenses`, the full table.

**The coloured bar** appears only once an area is open, at ×10, ×100 and ×1000. It
shows the ten areas in proportion and jumps from one to another without zooming out.
The current one is raised and has `aria-current`.

### 6.3 Question page (×100)

- The lens opens into a rounded plate holding the chart. Around it: the question, the
  answer as the page title, the yardstick sentence, up to three reference points, "Voir
  les données et la méthode", and up to two questions to look at next (same area first,
  then same view).
- The chart is the question's current page visual (`page` or `visual`), restyled. The
  country comparison checkboxes stay on the ×1000 page.
- "Ce que ce chiffre ne dit pas" stays on this page, below the first screen. It must
  not be hidden one level down **(proposed, differs from the prototype)**.

### 6.4 Data page (×1000)

`/kpi/:slug` keeps everything it has: explainer, € per inhabitant view, comparison
countries, secondary charts, tables, link to `/performance`, source and method. The
main chart sits in the plate; the rest follows below. A table of values by year is
added. It links back to its question.

### 6.5 Toutes les questions

One index at `/questions`, grouped by view. Each line has the question, its bold
one-sentence answer, and one dot per area concerned. It replaces today's list of
drawings.

### 6.6 Tous les indicateurs (owner)

The overview dashboard stays at `/indicateurs`: every KPI on one page, for readers who
want the figures at a glance. Questions answer in sentences; this page answers in numbers.

- All KPIs, the two education ones included, in **today's three sections**, "Efficacité
  administrative" first. Grouping by the four views would have removed that title; the owner
  chose to keep it for now (2026-12-31).
- Each card: title, latest value and year, what it is a share of, change over one year,
  small curve, and the comparison with its yardstick when there is one (section 8).
- Each card carries the dots of the areas it concerns, in their colours. Cards about the
  whole budget are navy. No good or bad colours.
- A card opens `/kpi/:slug` (×1000), which links to its question.
- Loading and failure stay per card, as today.
- `education_levels` has no series: its card shows the largest level and no curve.

### 6.7 Près de chez vous (proposed, not in the prototype)

Local accounts are published by type of expense, not by the ten areas, so this is a
change of slide, not a deeper zoom. The page must say so. Same URL and parameters.

- **Before a choice:** a finding from the data and a searchable list of départements and
  régions, using the platform's own input, not an empty page.
- **After a choice:** 1 000 dots for 1 000 € spent locally, in three groups: staff,
  equipment, other spending (`staff`, `capex` and the rest of `total_spending`).
- **Verdict:** years needed to repay the debt, against the median of all départements (or
  régions) in the same year, and the territory's own past. Snapshot: Gironde, 106.7 years
  in 2025, median 4.9, and 4.5 in 2022. When gross savings are negative, the page says
  that the duration cannot be calculated, and never ranks it.
- The nine existing charts follow, under "Les données".

### 6.8 Other pages

`/depenses`, `/performance`, `/methodologie` and the 404 page take the new fonts and
colours and keep their content. `/methodologie` gains a section on how verdicts work,
including the 6 % rule.

## 7. The two education questions

Both use `spending_breakdown`, through two new registry entries that read that payload.
No backend change.

**Dépense-t-on moins qu'avant pour l'éducation ?** (`education_effort`)

- Function GF09 in % of GDP: amount ÷ total × `pct_gdp`. France from 1995, EU 27 from 2010.
- Snapshot: 5.1 % in 2024, 5.8 % in 1995, EU 4.7 %. In current euros, 70 then 149 billion.
- Limits: a falling share is not a falling budget; it ignores pupil numbers and says
  nothing about results.

**À quel niveau va l'argent de l'éducation ?** (`education_levels`)

- Each level as a share of 100 € of GF09, France and EU 27, latest year.
- Snapshot: lower and upper secondary 43 € (EU 36), pre-primary and primary 28 € (EU 35),
  support services 13 € (EU 7), higher education 8 € (EU 16), other 7 € (EU 6).
- **Higher education carries a visible warning next to its bar, and is never used in a
  verdict.** University research is not always counted in this function, so the gap
  with Europe may come from classification.
- Other limit: countries do not split schooling at the same ages.

## 8. Verdicts

Fiscoscope is an **examiner (owner)**: it compares, says the result plainly, and shows
the yardstick. It never says whether spending more is right.

1. **Every verdict names its yardstick and shows both figures.** Allowed yardsticks:
   European or OECD average, the series' own past, the State's own targets or
   forecasts, other départements or régions.
2. **Areas always get two yardsticks**, because they can disagree. Education takes a
   smaller share than in Europe (89 € against 97 €) but a bigger effort (5.1 % of GDP
   against 4.7 %), since France spends more overall. The sentence gives both.
3. **Comparable** means within 6 % of the yardstick **(proposed)**, or equal once rounded
   as displayed. One constant, explained on `/methodologie`.
4. **Same year on both sides.** Projections are never used in a verdict.
5. **Words:** plus, moins, comparable, au-dessus, en dessous. Never bon, mauvais, trop,
   seulement, dérapage, or an exclamation mark.
6. **Deficits** are worded as deficits ("un déficit plus élevé que…"), never by comparing
   negative numbers.
7. **No fair yardstick, no verdict.** `monthly_execution`, `deficit_subsector` and
   `tax_expenditure` only describe. The last one is in current euros: it is up since 2014
   (75.7 to 88.0 Md€), but down per inhabitant once corrected for inflation.

Area sentence, built from the two comparisons:

| Share | Effort | Verdict |
|---|---|---|
| lower | higher | Une plus petite part qu'en Europe, mais un effort plus grand. |
| same | higher | Une part comparable à l'Europe, mais un effort plus grand. |
| same | same | Une part et un effort comparables à l'Europe. |
| higher | higher | Une plus grande part qu'en Europe, et un effort plus grand. |
| lower | same | Une plus petite part qu'en Europe, pour un effort comparable. |
| *others* | | Same pattern, all nine cases covered and tested |

"Same" is written "comparable", never "la même": the two figures often differ a little (156 € against
150 €) and are shown just below (owner, 2026-12-31).

For questions, use the average when the payload has one, otherwise the value ten years
earlier, otherwise the start of the series.

## 9. Addresses

| Today | After |
|---|---|
| `/` | Homepage, view "Où il va" |
| `/?flux=<id>` | Redirects to `/postes/<id>`; an unknown id goes to `/` |
| `/questions`, `/questions/:slug` | Same address, new page |
| `/indicateurs` | Same address, restyled dashboard |
| `/kpi/:slug`, `?vue=habitant` | Same address |
| `/finances-locales?niveau=&code=` | Same address |
| `/depenses`, `/performance`, `/methodologie` | Same address |

Redirects are done in React Router with `replace`, so Back is not trapped. Header:
**Explorer, Toutes les questions, Tous les indicateurs, Près de chez vous**. "Le trajet" disappears **(owner)**.

## 10. Look

### 10.1 Colour

Colour identifies an area and nothing else. The cream page and coral accent stay from
today's theme. Navy replaces brown-black for text and is the colour of "the whole budget".

| Area | Colour | Text on it | Contrast |
|---|---|---|---|
| Retraites et vieillesse | `#003ca6` | white | 9.6 |
| Santé | `#ff7e2e` | navy | 6.3 |
| Autres aides sociales | `#ffcd00` | navy | 10.7 |
| Éducation | `#007852` | white | 5.5 |
| Économie et transports | `#cf009e` | white | 5.1 |
| Administration générale | `#756c00` | white | 5.4 |
| Intérêts de la dette | `#62259d` | white | 9.3 |
| Défense | `#704b1c` | white | 7.7 |
| Police, justice, secours | `#fa9aba` | navy | 7.9 |
| Cadre de vie et culture | `#6eca97` | navy | 8.1 |

- Navy `#0b1f4b`, cream `#f4f1ea`, coral `#cc785c`, sand `#d3cab4`.
- Orange, yellow, pink and light green are under 3:1 on the white lens. Their dots need a
  thin darker edge that reaches it **(proposed)**.
- Colour never works alone: every group has its name and amount.
- In charts, France is a solid navy line over a fill in the area's colour. The average is
  dashed grey.

### 10.2 Type

Gloock for titles, verdicts and large figures; Albert Sans for everything else, both
from Google Fonts as today. Verdicts 33 to 56 px, question answers 26 to 37 px, text
17 px, nothing under 14 px. Lora and Inter are removed.

### 10.3 Motion

| Moment | What happens | About |
|---|---|---|
| First visit | Grey dots gather into coloured groups | 1 s after data arrives |
| Zoom in or out | The lens blurs briefly, other groups leave, dots regroup | 1 s |
| Change of area | The colour spreads from the click | 0.85 s |
| Question opens | The circle becomes the plate, the chart appears | 0.8 s |

- Text and buttons are usable at once; motion never blocks a click.
- Dots drift slightly, then come to rest within 5 seconds, and drawing stops. This
  meets the WCAG rule on moving content and saves battery **(proposed)**.
- With `prefers-reduced-motion`, every state appears directly.

### 10.4 Phones

- One column. Question pages: answer, then chart, then reference points and next
  questions. In the prototype the chart comes too late **(proposed)**.
- Small groups have no room for their name, so the ten areas are also listed under the
  lens with name and amount **(proposed)**.
- The coloured bar scrolls sideways, with names and 44 px targets **(proposed)**.
- The magnification scale becomes a row under the lens.

### 10.5 Accessibility

- The canvas is hidden from assistive technology. Groups are real buttons or text, in
  reading order, with name and amount.
- On each navigation, focus moves to the page title and the page title changes.
- Charts keep a text alternative. The ×1000 table gives every value.
- One `h1` per page.

## 11. States

| Case | Behaviour |
|---|---|
| Loading | Lens with grey dots, text placeholders, no layout jump |
| Payload fails | The lens stays grey, with a plain message and "Réessayer"; other parts still work |
| No EU figure for the year | The bar and that half of the verdict are left out, never guessed |
| Unknown area, question or view | 404 page for addresses, default for parameters |
| Several visits to a page | Payloads stay cached in memory, as today |

## 12. Building it

**Order, with a review by the owner after each step:**

1. Colours, fonts, header; verdict functions with tests.
2. The lens and the four views.
3. Area pages, coloured bar, `?flux` redirect.
4. Question and data pages, index of questions, dashboard.
5. Education questions.
6. Près de chez vous.
7. Other pages, share image, accessibility pass, documentation.

**Checks**

- Unit tests: nine verdict cases, 6 % edge, equal after rounding, missing average,
  negative values, projections left out; dots per view add up to 1 000 (or 100);
  every question has a view, every area a question.
- Existing tests are updated with the pages they cover. The dashboard has one card per KPI.
- Playwright: the path area → question → data → Back; every address at 360, 768 and
  1 280 px without sideways scroll; reduced motion.
- All 20 answers and 10 area verdicts read by a person against live data before release.

**Documentation:** rewrite `DESIGN.md`; update `PRODUCT.md`, whose neutral, no-verdict
position is replaced by section 8; update `CLAUDE.md` and `docs/roadmap.md`; add a
session note to `docs/runtime-discoveries.md`.

**Release:** frontend only. `spending_breakdown` is already served, so nothing has to run
on the VPS first.

**Left to the builder:** component and file layout, how the packing of dots is computed
or cached, exact easing, and chart internals. Existing helpers (`streamValues`,
`streamParts`, `referencesOf`, `format.ts`) are reused. Code that no page uses any more
is deleted.

**Prototype:** a clickable version exists on the owner's machine
(`.superpowers/brainstorm/`, not committed). It is a reference for feel, not code to copy.
Where it differs from this document, this document wins.

## 13. Choices checked with the owner

Shown to the owner on 2026-12-30. Point 1 was refused and changed; the others were approved.

1. ~~"Tous les indicateurs" disappears as a page.~~ It stays, as an overview (section 6.6).
2. The 1995–2024 slider goes; area pages show the same history as a curve.
3. Près de chez vous: three groups of dots, and a verdict against the median.
4. "Comparable" means within 6 %.
5. "Ce que ce chiffre ne dit pas" stays on the question page.
6. Santé and life expectancy also appear under "Ce qu'il donne".
7. The dots come to rest after a few seconds.
8. One release at the end, not page by page.

# Lens Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Fiscoscope's front end into one microscope: a lens of 1 000 dots that zooms from the whole budget to an area, a question and its data, with verdicts against visible yardsticks.

**Architecture:** Pure data modules (verdicts, views, location) feed one shared page layout, `LensPage`, which draws a scene of dots on a canvas with real links on top. Dot positions live in a module, so the animation carries on when React Router swaps pages. Page colour and the area bar live in `AppShell`, derived from the address alone.

**Tech Stack:** React 19, React Router 7, Recharts 3, TypeScript 6, Vite 8, Vitest 4, Playwright. All already installed.

**Spec:** `docs/superpowers/specs/2026-12-30-lens-redesign-design.md`

## Start here (new conversation, no earlier context needed)

Fiscoscope is a live public dashboard about French public money (https://fiscoscope.pages.dev). The owner found the front end bland and split into unrelated sections. They approved a redesign on 2026-12-30, after mockups and a clickable prototype. It is built in seven steps, on `dev`; "Where things stand" says which are done.

**Read, in this order:** the spec (it wins over the prototype); this plan; `CLAUDE.md` (loaded automatically). Then open the prototype in a browser for the feel, and read its source when a visual detail is missing: `.superpowers/brainstorm/28030-1798650659/content/lens-v5.html`. It is one standalone file, is not committed, and must not be. It has no dashboard and no "Près de chez vous".

**Decided by the owner, not to be reopened:** the examiner's tone (verdicts, always with a yardstick); the lens of dots; today's cream and coral with the ten area colours, no purple theme; no coloured bar on the homepage; the name "Le trajet" goes; the page with all KPIs stays at `/indicateurs`; two education questions; one release at the end. The word "efficacité" stays in the dashboard introduction and on `/methodologie`.

**Decided on 2026-12-31:** the dashboard keeps the section title "Efficacité administrative" for now, so `/indicateurs` keeps its three sections instead of the four views. `/questions` is still grouped by the four views. Close figures are "comparables", never "la même part".

**How to run it:** `superpowers:executing-plans`, in the main conversation, directly on `dev` (no worktree, no new branch). Do not start other agents, including a final reviewer, unless the owner asks. That skill says not to pause between tasks: here the owner reviews below win. Its ledger already exists on the owner's machine, `.superpowers/sdd/2026-12-30-lens-redesign/progress.md`: continue it. The text of a task can be older than the code: "What step N left" below wins over it.

**Owner reviews:** there are seven. At each one, take Playwright screenshots at 1 440 and 390 px and check them yourself. Take them window by window while scrolling: the page colour is fixed to the window, so a full-page picture cuts it, which is not a defect. A script does it, on the owner's machine: with `npm run dev` running, `node .superpowers/sdd/2026-12-30-lens-redesign/shots.mjs 1440 900 /questions /indicateurs` (width, height, then paths). It saves the pictures in `shots/` beside it, and prints for each page the number of `h1`, the page width, whether the plate scrolls, text under 14 px and console errors. Update "Where things stand" here and `STATUS.md`, and commit. Then leave `npm run dev` running, give the owner http://localhost:5173 and the pages to look at, and **wait for their answer** before the next task.

## Where things stand

- **Step 1 (Tasks 1 and 2): done**, commits `bba9570`, `ab42c3b`, `f72ca5a`, `9dca6bd`. Pushed to `dev`, not published.
- **Step 2 (Tasks 3 to 6): done**, commits `481c3ce`, `36a5046`, `22cfa4e`, `5ba4be8`. Pushed to `dev`, not published. Accepted by the owner on 2026-12-31.
- **Step 3 (Task 7): done**, commits `b21a0ce`, `b554a02`, and the "comparable" wording after them. Pushed to `dev`, not published. Accepted by the owner on 2026-12-31.
- **Step 4 (Tasks 8 and 9): done**, commits `b04dd2c`, `e8c9fb0`, and `d2ea4d9` after a review. Pushed to `dev`, not published. Accepted by the owner on 2026-12-31.
- **Step 5 (Task 10): done**, commits `d6609e5`, and `2059805` after a review. Pushed to `dev`, not published. Accepted by the owner on 2026-12-31.
- **Step 6 (Task 11): done**, commits `75b9561`, and `1059a8e` after a review. Pushed to `dev`, not published. Accepted by the owner on 2026-12-31.
- **Step 7 (Task 12): done**, commit `4372f64` and the fixes after it. Accepted by the owner on 2026-12-31, who asked for the release the same day.
- **Next:** nothing in this plan.
- **Checked before Task 12:** `git branch --show-current` prints `dev`; `git status --short` shows only the four folders that must not be committed; from `frontend/`, `npx vitest run` passes 345 tests; from the root, `bash scripts/check.sh` ends with "Checks passed." (tests, lint, build, 4 browser tests).

What step 1 left, where it differs from the text of Tasks 1 and 2:

- Verdicts round as the page does: `wage_ratio` reads "50 € contre 54 €". A deficit compared with its own past is worded as a deficit. A gap of exactly 6 % is not comparable.
- `num` in `format.ts` writes thousands with `\u00a0`, no longer U+202F.
- `--ink-soft` is a soft navy (`#424d6e`), `--taupe` is the grey of averages (`#6d6a60`), `--sand` and `--rule-strong` are the same colour.
- `body`, links and the focus outline use `--fg`. A dark panel sets `--fg: var(--cream); color: var(--fg)` on itself. Most other text uses `--ink` or `--ink-soft`, which stay navy on any background.
- The chart's vertical axis is 76 px wide: narrower cuts the minus signs off.
- `side`, `areaVerdict`, `yardstick`, `streamEffort` and the area colours exist and are tested.

What step 2 left, where it differs from the text of Tasks 3 to 6:

- An unknown question or indicator has no level and stays cream.
- `Scene` with `groups: []` waits in grey; `null` makes every dot leave. `Group` also has `short`, used for small groups and in a lens under 540 px (container query). A group is small under 10 % of its scene.
- `LensPage` puts `below` after the lens. A `.next-list` in it goes under the text on wide screens. Two columns start above 1 200 px.
- `usePayload(name)` in `useData.ts` returns `{ data, error, retry }` for any payload; `detailedYears(data)` in `streams.ts` lists the years with French detail.
- `/depenses` already has its title before its data, and its links already say "Vue d’ensemble" (Task 7 asks for it).
- The footer is as wide as the header on every page.
- For Task 12: the area bar shows "Sécurité" and "Social", but their accessible names are the full ones (WCAG 2.5.3).

What step 3 left, where it differs from the text of Task 7:

- `LensPage`: a `.lens-page__more` in `below` goes under the text on wide screens and after the lens on narrow ones (it replaces the `.next-list` rule). `.lens-page__sheet` is the cream sheet for charts on a coloured page.
- `GroupList` lists the groups of the lens by name on narrow screens (homepage and areas).
- `streamParts` also gives a `short` name. In the lens, a full name over 24 characters gives way to it. A group takes at least 3 % of the lens.
- `TimeSeriesChart` accepts a block of a `KpiView` directly.
- The area bar must have no vertical overflow: it would scroll when a link takes the focus. The current area is taller, not moved.
- An area page names every provisional year it shows, and gives an error message when no year has the detail (`detailedYears` is empty).
- In `Lens`, the drawing loop keeps the canvas in a variable: React clears the ref before the last frame. A browser test covers it.

What step 4 left, where it differs from the text of Tasks 8 and 9:

- `Question.visual` is `"line"` (the KPI's curve with its average) or a function that returns a drawing; `page` is gone. Every grid has ten columns; `perRow` is gone.
- `verdictOf(question, view, show?)`: question pages write the yardstick as the answer is (4,20 €), dashboard cards in the unit of their own figure (4,20 %).
- `tax_expenditure` has `yardstick: null` (found in review): in current euros, "Plus qu’en 2014" was inflation. The general rule in `verdict.ts` is unchanged.
- `nextQuestions` starts after the current question and wraps round, so that every question is linked from another.
- Without an area, ×1 goes back to the question's own view; with one, to `/`.
- An unknown `/kpi/x` shows the 404 page.
- The plate is square above 1 200 px and its chart fills it (`.chart__plot`); below, it is as tall as its content. Drawings in it use `--edge`, the area's colour at 3:1 on white.
- KPI pages: a chart with one line is filled. The explanation follows the chart on narrow screens. `ValuesTable` lists the values of the chart in the lens, not those of the charts below it.
- "Pour situer ce chiffre" and "Vérifier par soi-même" are gone; the source is under the limits.
- The minus sign of titles and figures comes from a system font (`@font-face "Minus"` in `tokens.css`): Gloock's is a hairline, and −5,07 % read as 5,07 %.

What step 5 left, where it differs from the text of Task 10:

- `Question.yardstick` receives `show` too: the card of `education_levels` writes its verdict in %, the question page in €, as for the other KPIs.
- `education_levels` uses the last year that France splits by level: the pipeline can publish a year with functions only. Europe without the split counts as missing.
- The rounding note names the country ("99 € pour la France"): Europe's shares add up to 100.
- Limits of the effort: "il suffit que le PIB augmente plus vite" replaces "le PIB a augmenté plus vite", which would be wrong the day the share rises.
- `education_effort` has the unit `percent1`: one decimal everywhere, as Eurostat publishes it. It is worked out from a share of GDP rounded to one decimal, so a second one would be a guess.
- The levels say which figures are provisional. Both explanations say how the figures are worked out: the method of the payload describes `/depenses`.
- `load` in `api.ts` caches the request, not the answer: two KPIs now share a payload, which was downloaded twice.
- A KPI with `series: []` shows its first table in the lens (`KpiDetail`).

What step 6 left, where it differs from the text of Task 11:

- The field is controlled: it shows the typed text, and the current place again once left. With `defaultValue`, the menu's link "Près de chez vous" would leave the old name in it. It is there from the start, disabled until the places are known.
- It also accepts a bare name, whatever the accents, capitals and punctuation ("ile de france"): some phone browsers show no suggestions, and nobody types "33 — Gironde" by hand.
- The number alone works for a département, not for a région: 75 is also the code of Nouvelle-Aquitaine.
- `PlaceField` keeps the typed text to itself: in the page, each key drew the nine charts again (190 ms on a slow phone, 8 ms now).
- How the duration is calculated is always shown, before a choice too, and says that the median leaves out the places with negative savings.
- On phones, `GroupList` comes right after the lens, before the text.
- The lens is at the top of the page, not centred on the text, which is long. `.lens-page__sheet.is-bare` has no padding: the sheet is cream on cream.
- `.kpi-detail*` is gone from `global.css`: this page was the last one to use it.
- For Task 12: the border of the fields and of the `select` (`--rule-strong`) is under 3:1 on its background.

What step 7 left, where it differs from the text of Task 12:

- The browser tests run three at a time. `PerformanceDetail.test.tsx` has longer time limits: it timed out on a busy machine.
- On area pages, `scroll-padding-bottom` keeps the link that takes the focus above the fixed bar.
- The share image is made by hand from the homepage: labels hidden, name, tagline and address added.
- Sentences read against the live API on 2026-12-31. The owner chose to fix 2 and 5 before the release, then 1, 3 and 4 the same day:
  1. **Fixed. False by rounding:** the effort of `/postes/sante` is 9.0 % of GDP, the health question says 8.9 % (Eurostat). Both now say 8.9 % (`total_pct_gdp` in the backend).
  2. **Fixed. Two years for one subject:** 38 targets met out of 100 is for 2024; `/performance` opened on 2025 (684 of 1 937, or 35 %). It now opens on 2024.
  3. **Fixed. No year:** the headlines and texts of the four views did not say that the figures are for 2024. Each text now ends with "Chiffres de 2024."
  4. **Fixed. Said twice:** three answers gave the average, then the verdict gave it again (`pension_investment`, `productive_spend`, `tax_burden`). `admin_overhead` said "C’est la moyenne européenne", then "2,85 € contre 2,85 €". Only the verdict gives it now.
  5. **Fixed. Unclear subject:** on the health question, "Plus qu’en 2014" followed a sentence about both spending and life expectancy. It now reads "La dépense de santé pèse plus qu’en 2014".
  6. **Looks wrong, is right:** "21 sur 100 contre 22 sur 100" reads as "moins", because the gap before rounding is 7.4 %. `/methodologie` says so.

## Traps in this codebase

- `src/styles/global.css` loads **after** the page styles and wins ties in specificity. New page rules need one more class than the rule they override.
- With `VITE_API_BASE` empty (development and tests), data comes from `src/fixtures/*.json`. They hold the same snapshot as the figures in this plan. Large fixtures contain the words "trajet" and "Inter": leave them out of any search.
- `getKpi(name)` in `src/data/api.ts` caches every payload in memory, so several components may ask for the same one.
- jsdom has no canvas, `matchMedia`, `ResizeObserver` or `Element.animate`. Components must work without them (`window.matchMedia?.(…)`, `getContext` returning null).
- Every KPI has exactly one question and every question has one KPI: 20 today.
- On the owner's machine, a check meant for `git push` also stops long shell commands that push nothing. Write files with the file tools and keep commands short.
- `KpiView.series[0]` is read without a check in several places. `education_levels` has no series.
- Never compare amounts in current euros with an earlier year in a verdict: the rise may be only inflation. Shares and percentages are safe.

## Words used in the tests

- `plain(s)`: non-breaking spaces turned into spaces, as in `questions.test.ts`. Text comparisons use it even when not written.
- `renderAt(path)`: `<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>`, as in `App.test.tsx`.
- `data`, `overhead`, `performance`: the fixtures `spending_breakdown`, `kpi_overhead_rate`, `kpi_performance`. `FRA`: `data.years["2024"].FRA`. `dette`, `education`: the entries of `STREAMS`.
- `viewOf(kpiId, change?)` and `say(kpiId, change?)`: already in `questions.test.ts` (the view built from a fixture; the answer as one sentence). `verdict(kpiId)`: `verdictOf(questionForKpi(kpiId)!, viewOf(kpiId))`.
- `gironde`: the entity with code 33 of `local_departements`. `departements`, `regions`: the `entities` of the two local fixtures.

## Global Constraints

- Frontend only: no change under `backend/`, no new npm dependency.
- The project is always written **Fiscoscope**. Interface copy is in French, with non-breaking spaces (`\u00a0`) before `€ % ? : !`.
- Every displayed figure and comparison word is computed from the payload. Snapshot values appear in tests only.
- Source and methodology text come from the payload.
- Verdict words: plus, moins, comparable, au-dessus, en dessous. Never bon, mauvais, trop, seulement, dérapage, "!".
- Colour identifies an area and nothing else. No good/bad colour.
- WCAG 2.1 AA; 360 px without sideways scroll; keyboard; `prefers-reduced-motion`; one `h1` per page; no text under 14 px.
- Existing addresses keep working (spec section 9): `/`, `/questions`, `/questions/:slug`, `/indicateurs`, `/kpi/:slug` with `?vue=habitant`, `/finances-locales?niveau=&code=`, `/depenses`, `/performance`, `/methodologie`. `/?flux=<id>` redirects.
- Work on `dev`. Stage files by path, never `git add -A` or `git add .`: `frontend-redesign/`, `.superpowers/`, `.claude/` and `.impeccable/critique/` must not be committed. Do not push and do not touch `main`: pushing `main` publishes the site. The repo is public: never commit private paths, server access or the owner's email.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- ESLint reports no error: add none. Test counts are in "Where things stand".
- Test and build commands run from `frontend/`; git paths below are relative to `frontend/` too.
- Each task ends with all unit tests passing and `npm run build` succeeding. When a task changes a page, it also updates that page's existing tests and any test elsewhere that quotes its text.

## Review Focus

1. **A deep link opened cold** (`/kpi/debt_service?poste=dette`): right colour, bar and scale on first paint, with no earlier page to inherit from. *Task 5.*
2. **Fast clicking** through areas while dots are still moving: dots continue from where they are, and the last click wins. *Task 4.*
3. **A new data year where Europe is not published yet:** the European half of the verdict disappears, with no "NaN" and no older year used silently. *Tasks 1 and 7.*
4. **One payload down** (`kpi_performance`): the three other views still work. *Task 6.*
5. **Invalid parameters** (`?poste=xyz`, `?vue=xyz`, `/postes/xyz`): navy page, default view and 404 respectively. *Tasks 3, 6 and 7.*

## File Structure

Paths are under `frontend/src/`.

- `data/verdict.ts` : Comparison rule and every verdict sentence
- `data/streams.ts` : *Modified:* colours, short names, effort in % of GDP
- `data/views.ts` : The four views: groups, headline, text, questions
- `data/where.ts` : Address → area, page tone, zoom level, scale links
- `data/questions.ts`, `registry.ts`, `adapters.ts`, `types.ts` : *Modified:* view of each question, education KPIs
- `data/local.ts` : Local groups, median, local verdict
- `components/lens/pack.ts` : Circle packing and dot placement, pure
- `components/lens/dots.ts` : The 1 000 dots, their positions between pages, one animation step
- `components/lens/Lens.tsx` : Canvas, group labels and links, plate
- `components/lens/Scale.tsx` : ×1 to ×1000
- `components/lens/LensPage.tsx` : The grid shared by all lens pages
- `components/AreaBar.tsx`, `components/Flood.tsx`, `components/PairBars.tsx` : Coloured bar, spreading colour, France/EU bars
- `pages/Home.tsx`, `pages/Area.tsx` : New. `Home` replaces `Trajet`
- `styles/tokens.css`, `styles/lens.css` : Tokens; lens, bar, scale, page grid

Deleted in Task 7: `pages/Trajet.tsx` and its test, `components/trajet/`, `styles/trajet.css`.

---

### Task 1: Verdict rules

**Files:**
- Create: `src/data/verdict.ts`
- Modify: `src/data/streams.ts`
- Test: `src/data/verdict.test.ts`, `src/data/streams.test.ts`

**Interfaces — Produces:**

```ts
// verdict.ts
export const COMPARABLE = 0.06;
export type Side = -1 | 0 | 1;
/** 0 when within COMPARABLE of the yardstick, or equal once written by `show`. For two negatives, compares sizes. */
export function side(value: number, yardstick: number, show: (v: number) => string): Side;
/** `effort` null: the share half alone. `share` null: undefined (no verdict). */
export function areaVerdict(share: Side | null, effort: Side | null): string | undefined;
export function yardstick(view: KpiView, show: (v: number) => string): string | undefined;

// streams.ts: Stream gains
short: string; color: string; ink: string; edge: string;
export function streamEffort(s: Stream, y: SpendingYear): number | null; // % of GDP; null when pct_gdp is null
```

Values, in the order short name, `color`, `ink`, `edge` (the outline of the dots, equal to `color` when not given):

- `retraites`: Retraites, `#003ca6`, `#ffffff`
- `sante`: Santé, `#ff7e2e`, `#0b1f4b`, `#d9600f`
- `social`: Social, `#ffcd00`, `#0b1f4b`, `#a07f00`
- `education`: Éducation, `#007852`, `#ffffff`
- `economie`: Économie, `#cf009e`, `#ffffff`
- `administration`: Admin., `#756c00`, `#ffffff`
- `dette`: Dette, `#62259d`, `#ffffff`
- `defense`: Défense, `#704b1c`, `#ffffff`
- `securite`: Sécurité, `#fa9aba`, `#0b1f4b`, `#d9527f`
- `cadre-de-vie`: Cadre de vie, `#6eca97`, `#0b1f4b`, `#2f9a63`

- [x] **Step 1: Write the failing tests**

```ts
// verdict.test.ts — `plain` turns non-breaking spaces into spaces, as in questions.test.ts
const whole = (v: number) => fmtEurHab(v), tenth = (v: number) => fmtPercent(v, 1);
it("calls comparable what is within 6 %, or written the same", () => {
  expect(side(105.9, 100, whole)).toBe(0);
  expect(side(106, 100, whole)).toBe(1);
  expect(side(94, 100, whole)).toBe(-1);
  expect(side(0.04, 0.03, tenth)).toBe(0); // both read 0,0 %
  expect(side(-5.8, -2.9, tenth)).toBe(1); // a larger deficit
});
it("words the nine cases", () => {
  expect(areaVerdict(-1, 1)).toBe("Une plus petite part qu’en Europe, mais un effort plus grand.");
  expect(areaVerdict(-1, 0)).toBe("Une plus petite part qu’en Europe, pour un effort comparable.");
  expect(areaVerdict(-1, -1)).toBe("Une plus petite part qu’en Europe, et un effort plus faible.");
  expect(areaVerdict(0, 1)).toBe("Une part comparable à l’Europe, mais un effort plus grand.");
  expect(areaVerdict(0, 0)).toBe("Une part et un effort comparables à l’Europe.");
  expect(areaVerdict(0, -1)).toBe("Une part comparable à l’Europe, mais un effort plus faible.");
  expect(areaVerdict(1, 1)).toBe("Une plus grande part qu’en Europe, et un effort plus grand.");
  expect(areaVerdict(1, 0)).toBe("Une plus grande part qu’en Europe, pour un effort comparable.");
  expect(areaVerdict(1, -1)).toBe("Une plus grande part qu’en Europe, mais un effort plus faible.");
});
it("says only what it knows", () => {
  expect(areaVerdict(1, null)).toBe("Une plus grande part qu’en Europe.");
  expect(areaVerdict(null, 1)).toBeUndefined();
});
it("compares with the average, in a year both have", () => {
  expect(of("tax_burden")).toBe("Au-dessus de la moyenne de l’OCDE : 43,46 € contre 34,06 € en 2024.");
  expect(of("debt_service")).toBe("Comparable à la moyenne de l’UE à 27 : 4,20 € contre 4,08 € en 2025.");
  expect(of("overhead_rate")).toBe("Comparable à la moyenne de six pays européens : 21,70 € contre 20,78 € en 2024.");
});
it("words a deficit as a deficit", () => {
  expect(of("sustainability")).toMatch(/^Un déficit plus élevé que la moyenne de six pays européens : −\d,\d\d % contre −2,93 % en 2024\.$/);
});
it("falls back to ten years earlier, and never uses a projection", () => {
  expect(of("tax_expenditure")).toBe("Plus qu’en 2014 : 88,0 Md€ contre 75,7 Md€.");
  expect(of("wage_ratio")).toBe("Moins qu’en 2015 : 49,99 € contre 54,16 €.");
});
it("falls back to the start of a short series", () => {
  expect(of("procurement_competition")).toMatch(/^Moins qu’en 2024 : 20,48 % contre 21,9\d? %\.$/);
});
// streams.test.ts
it("gives each area the verdict of the approved design, 2024", () => {
  // sides: for each stream, [side of streamValues with fmtEurHab, side of streamEffort with fmtPercent(v, 1)], FRA against EU27_AVG
  expect(sides).toEqual({ retraites: [1, 1], sante: [0, 1], social: [0, 1], education: [-1, 1], economie: [-1, 1],
    administration: [-1, 0], dette: [-1, 0], defense: [1, 1], securite: [-1, 0], "cadre-de-vie": [1, 1] });
  expect(streamEffort(education, FRA)).toBeCloseTo(5.09, 2);
});
it("has readable text on every colour, and visible dots", () => {
  // contrast(color, ink) >= 4.5 and contrast(edge, "#ffffff") >= 3 for each stream; write `contrast` in the test
});
```

In these tests `of(kpiId)` builds the view from the fixture, sets `unit` to the question's, and calls `yardstick(view, question.figure ?? (v => fmtValue(v, question.unit)))`.

- [x] **Step 2: Run** `npx vitest run src/data/verdict.test.ts src/data/streams.test.ts` — expected: FAIL, `verdict` not found.
- [x] **Step 3: Implement.** `yardstick` order: `view.comparison` at the latest year ≤ `view.latest.year` present in both series; else France ten years before `latest.year`; else the first point. Names: `OECD_REP` "la moyenne de l’OCDE", `EU27_AVG` "la moyenne de l’UE à 27", `OECD_AVG` "la moyenne de six pays européens". Openings: "Au-dessus de", "Comparable à", "En dessous de"; deficits "Un déficit plus élevé que / comparable à / plus faible que"; past "Plus / À peu près autant / Moins qu’en {year}". Streams' share uses whole euros (`streamValues`), effort uses `values[code][0] / total_eur_bn × pct_gdp`.
- [x] **Step 4: Run** the same command — expected: PASS. Then `npx vitest run` — 195 earlier tests still pass.
- [x] **Step 5: Commit** `feat: verdict rules and area colours`

### Task 2: Fonts, colours, header

**Files:**
- Modify: `index.html`, `src/styles/tokens.css`, `src/styles/global.css`, `src/styles/questions.css`, `src/components/AppShell.tsx`, `src/components/TimeSeriesChart.tsx`, `src/components/Sparkline.tsx`
- Test: `src/components/AppShell.test.tsx`

**Interfaces — Produces** (CSS custom properties used by every later task): `--cream #f4f1ea`, `--navy #0b1f4b`, `--coral #cc785c`, `--sand #d3cab4` (it exists with another value), `--bg`, `--fg` (page colour and its text, default cream and navy), `--area` (area colour, default navy), `--font-display "Gloock"`, `--font-body "Albert Sans"`, `--ease-out cubic-bezier(.16,1,.3,1)`.

- [x] **Step 1: Change the header test**

```ts
expect(links).toEqual([["Explorer", "/"], ["Toutes les questions", "/questions"],
  ["Tous les indicateurs", "/indicateurs"], ["Près de chez vous", "/finances-locales"]]);
expect(nav.getByRole("link", { current: "page" })).toHaveTextContent("Explorer");
```

- [x] **Step 2: Run** `npx vitest run src/components/AppShell.test.tsx` — expected: FAIL on "Le trajet".
- [x] **Step 3: Implement.** Google Fonts: `Gloock` and `Albert+Sans:wght@400;600;700`; remove Lora and Inter. `--ink` becomes navy; `--bleu`, `--rouge` and `--coral-ink` are replaced by navy at each use, then removed. Gloock has one weight: set `font-weight: 400` where headings used 600. Text and links inherit `--fg`; links are underlined, not coloured. Remove the coral line at the top of the page. In charts, France is `#0b1f4b` and the average `#6d6a60`, dashed.
- [x] **Step 4: Run** `npx vitest run && npm run build` — expected: PASS except tests naming "Le trajet" in the header, updated here. `grep -rnE "Lora|\"Inter\"|--bleu|--rouge|--coral-ink" src/styles src/components src/pages index.html` prints nothing.
- [x] **Step 5: Look** at `/indicateurs`, `/depenses` and `/methodologie` at 1 440 and 360 px: no text lower than 4.5:1, nothing overflowing.
- [x] **Step 6: Commit** `feat: navy, Gloock and Albert Sans, new header`

**Owner review 1** (spec step 1): shown on 2026-12-30.

### Task 3: Where am I

**Files:** Create `src/data/where.ts`; Test `src/data/where.test.ts`

**Interfaces — Produces:**

```ts
export type Level = 1 | 2 | 3 | 4;
export interface Where { level: Level | null; area?: Stream; tone: "cream" | "navy" | "area" }
export function where(pathname: string, search: string): Where;
export function withArea(path: string, area?: Stream): string; // adds ?poste=id
export function scaleLinks(at: { level: Level; view?: ViewId; area?: Stream; question?: { slug: string; kpiId: string } }): { level: Level; label: string; to?: string }[];
```

- [x] **Step 1: Write the failing tests**

```ts
it.each([
  ["/", "", { level: 1, tone: "cream" }], ["/", "?vue=dou", { level: 1, tone: "cream" }],
  ["/questions/combien-coute-la-dette", "", { level: 3, tone: "navy" }],
  ["/questions/combien-coute-la-dette", "?poste=xyz", { level: 3, tone: "navy" }],
  ["/questions", "", { level: null, tone: "cream" }], ["/indicateurs", "", { level: null, tone: "cream" }],
  ["/postes/xyz", "", { level: null, tone: "cream" }], ["/finances-locales", "?code=33", { level: null, tone: "cream" }],
])("%s%s", (path, search, expected) => expect(where(path, search)).toEqual(expected));
it("knows the area of a page", () => {
  expect(where("/postes/dette", "")).toMatchObject({ level: 2, tone: "area", area: { id: "dette" } });
  expect(where("/kpi/debt_service", "?poste=dette&vue=habitant")).toMatchObject({ level: 4, tone: "area", area: { id: "dette" } });
});
it("links every level it can reach", () => {
  const to = (at: Parameters<typeof scaleLinks>[0]) => scaleLinks(at).map((l) => l.to);
  expect(to({ level: 1, view: "ou" })).toEqual(["/", undefined, undefined, undefined]);
  expect(to({ level: 2, area: dette })).toEqual(["/", "/postes/dette", undefined, "/depenses"]);
  expect(to({ level: 3, area: dette, question })).toEqual(["/", "/postes/dette", "/questions/combien-coute-la-dette?poste=dette", "/kpi/debt_service?poste=dette"]);
  expect(to({ level: 4, view: "dou", question })).toEqual(["/?vue=dou", undefined, "/questions/combien-coute-la-dette", "/kpi/debt_service"]);
});
```

In these tests `question` is `{ slug: "combien-coute-la-dette", kpiId: "debt_service" }`. An unknown `poste` or area id is ignored, never an error.

Labels: "L’ensemble", "Un poste", "Une question", "Les données". `ViewId = "ou" | "dou" | "qui" | "quoi"` is declared here and re-used by Task 6.

- [x] **Step 2: Run** `npx vitest run src/data/where.test.ts` — expected: FAIL, module not found.
- [x] **Step 3: Implement** the three functions.
- [x] **Step 4: Run** again — expected: PASS.
- [x] **Step 5: Commit** `feat: read the zoom level and area from the address`

### Task 4: The lens

**Files:** Create `src/components/lens/pack.ts`, `dots.ts`, `Lens.tsx`, `src/styles/lens.css`; Test `src/components/lens/pack.test.ts`, `dots.test.ts`, `Lens.test.tsx`

**Interfaces — Produces:**

```ts
// pack.ts — coordinates in the unit circle of the lens
export interface Circle { x: number; y: number; r: number }
export function pack(sizes: number[]): Circle[];                       // deterministic, memoised on sizes
export function placeDot(c: Circle, index: number, count: number): { x: number; y: number; r: number };
// dots.ts
export interface Group { id: string; label: string; amount: string; count: number; color: string; edge?: string; to?: string }
export interface Scene { key: string; offset: number; groups: Group[] } // the groups take dots offset, offset + 1, …
export interface Dot { x: number; y: number; r: number; color: string; edge: string; visible: boolean }
export function aim(scene: Scene | null, now: number): void;           // null: every dot leaves
export function step(now: number, still: boolean): { dots: readonly Dot[]; settled: boolean };
export function resetDots(): void;                                     // tests
// Lens.tsx
export function Lens(props: { scene: Scene | null; loading?: boolean; children?: ReactNode }): JSX.Element; // children: the plate
```

The prototype (`lens-v5.html`, about 300 lines) already draws this. Useful functions: `pack` (line 149), `at` and the first positions of the dots (just after), `target` (170), `aim` and `draw` (180), `spots` for the labels (189). In `spots`, a label sits at `50 + x × 50 %` of the lens and is as wide as its circle. Rewrite them in TypeScript with the interfaces above; the numbers in the steps below win.

- [x] **Step 1: Write the failing tests**

```ts
// pack.test.ts, for [235,156,180,89,99,73,35,33,31,69], [899,101], [50,40,29,24,22,15], [35]
it("keeps every circle inside the lens, without overlap, sized by amount");  // hypot(x,y)+r <= 1; pairs: distance >= r1+r2; r²/size constant within 1 %
it("gives the same result every time");
it("keeps every dot inside its circle");                                    // hypot(dot - circle) + dot.r <= circle.r * 1.05
it("ignores empty groups");                                                 // pack([0, 5]) returns r 0 for the first, no NaN
// dots.test.ts
// home: a scene of 1000 dots, offset 0, ten groups; area: offset 571, 89 dots (Éducation). Call resetDots() before each test.
it("shows exactly the dots of the scene", () => {
  aim(home, 0); expect(step(5000, false).dots.filter((d) => d.visible)).toHaveLength(1000);
  aim(area, 6000); const { dots } = step(11000, false);
  expect(dots.flatMap((d, i) => (d.visible ? [i] : []))).toEqual(Array.from({ length: 89 }, (_, i) => 571 + i));
});
it("continues from where the dots are when the scene changes midway", () => {
  const xy = () => step(300, false).dots.map((d) => [d.x, d.y]);
  aim(home, 0); const before = xy(); aim(area, 300);
  expect(xy()).toEqual(before);
});
it("ends on the last scene asked for", () => {
  const rest = () => step(6000, false).dots.filter((d) => d.visible).map((d) => [d.x, d.y]);
  aim(home, 0); step(50, false); aim(area, 50); const fast = rest();
  resetDots(); aim(area, 0); expect(fast).toEqual(rest());
});
it("comes to rest within 5 seconds", () => { aim(home, 0); step(0, false); expect(step(5000, false).settled).toBe(true); });
it("goes straight to the end with reduced motion", () => { aim(home, 0); expect(step(0, true).settled).toBe(true); });
// Lens.test.tsx (jsdom has no canvas: getContext returns null and nothing may throw)
it("names every group with its amount, as links when they lead somewhere", () => {
  expect(screen.getByRole("link", { name: "Éducation, 89 €" })).toHaveAttribute("href", "/postes/education");
});
it("hides the groups when it holds a plate", () => { /* children given: no group link, the child is visible */ });
it("says it is loading", () => { /* loading: text "Chargement…", no link */ });
```

- [x] **Step 2: Run** `npx vitest run src/components/lens` — expected: FAIL, modules not found.
- [x] **Step 3: Implement `pack.ts`.** For each of 40 starts: place circles of radius `√size` on a spiral, run 350 rounds of pull to the centre (× 0.98) and pairwise separation, find the smallest enclosing circle by moving towards the farthest one (300 steps of `1/(k+1)`), keep the tightest result, and scale it to 0.95. Finish with one separation pass so the no-overlap test holds. Dots follow a sunflower spiral: angle `j × 2.39996`, dot radius `d = min(0.66 × r / √n, 0.12)`, distance `(r − d) × √((j + 0.5) / n)`. Every dot of a scene then has the same size, up to that cap. Do not copy the prototype's sizes (`0.74`, `r × 0.95`): in small groups its dots stick out and fail the test. These values were measured on the four test cases: no dot leaves its circle, and neighbours touch at most slightly.
- [x] **Step 4: Implement `dots.ts`.** Move for 1 000 ms, ease `1 − (1 − t)⁴`, from current positions. Before the first scene, the 1 000 dots are grey and spread over the whole lens. Leaving dots move outwards by 2.4 lens radii from their position, and are not `visible` once arrived. Then drift by up to 15 % of a dot's radius, fading out by 5 000 ms after `aim`. `settled` once at rest.
- [x] **Step 5: Implement `Lens.tsx` and its CSS.** Canvas is `aria-hidden`, device pixel ratio capped at 2, one `requestAnimationFrame` loop that stops when `settled` or when the tab is hidden, and restarts on `aim` or resize. White circle, 9 px navy rim (6 px on phones), width `min(48vw, 100vh − 190px)`, on phones `min(90vw, 520px)`. With a plate: radius 26 px, 0.8 s. 6 px blur for 0.35 s when the scene key changes. Labels appear after the move, but links work at once. Groups under 100 dots show their name below the group, and on phones only their amount.
- [x] **Step 6: Run** the same tests — expected: PASS.
- [x] **Step 7: Commit** `feat: the lens`

### Task 5: Page layout, spreading colour, area bar

**Files:** Create `src/components/lens/Scale.tsx`, `src/components/lens/LensPage.tsx`, `src/components/Flood.tsx`, `src/components/AreaBar.tsx`; Modify `src/components/AppShell.tsx`, `src/App.tsx`, `src/pages/KpiDetail.tsx`, `src/styles/global.css`, `src/styles/lens.css`; Test `src/components/AreaBar.test.tsx`, `src/App.test.tsx`

**Interfaces:**
- Consumes: `where`, `scaleLinks`, `Lens`, `Scene`, `Stream`.
- Produces:

```tsx
<LensPage scene={Scene | null} scale={ReturnType<typeof scaleLinks> | null} loading?={boolean} plate?={ReactNode} below?={ReactNode}>{text}</LensPage>
<AreaBar area={Stream} />   // fetches spending_breakdown itself; renders nothing on failure
<Flood color={string} />
```

- [x] **Step 1: Write the failing tests**

```tsx
it("shows the bar only once an area is open", async () => {
  renderAt("/"); expect(screen.queryByRole("navigation", { name: "Les postes de dépense" })).toBeNull();
  renderAt("/kpi/debt_service?poste=dette");
  const bar = within(await screen.findByRole("navigation", { name: "Les postes de dépense" }));
  expect(bar.getAllByRole("link")).toHaveLength(10);
  expect(bar.getByRole("link", { current: "true" })).toHaveAccessibleName("Intérêts de la dette, 35 €");
});
it("opens a deep link in its own colour", () => {
  renderAt("/kpi/debt_service?poste=dette");
  expect(document.querySelector<HTMLElement>(".app-shell")!.style.getPropertyValue("--bg")).toBe("#62259d");
});
it("moves focus to the title on a new page", async () => {
  renderAt("/"); await userEvent.click(screen.getByRole("link", { name: "Tous les indicateurs" }));
  await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveFocus());
});
```

- [x] **Step 2: Run** `npx vitest run src/App.test.tsx src/components/AreaBar.test.tsx` — expected: FAIL.
- [x] **Step 3: Implement.** `AppShell` calls `where(pathname, search)` and sets `--bg`, `--fg`, `--area` (cream/navy/navy; navy/white/navy; area colour/ink/colour). `Flood` is a fixed layer behind the page: a new colour grows as a `clip-path` circle for 0.85 s from the last pointer position, or from the centre for the keyboard; nothing animates on first load or with reduced motion. A link of the bar goes to `/postes/<id>`. Every page has its `h1` from the first render, before its data: on the homepage "1\u00a0000\u00a0€ d’argent public", on an area its label, on a question the question. Focus goes to `h1` (`tabIndex={-1}`, `preventScroll`) in the existing effect of `App.tsx`, on new paths only. `Scale`: `<nav aria-label="Grossissement">`, current level `aria-current="step"`, unreachable levels as plain text. The bar is fixed at the bottom, 58 px high, widths in proportion with a 62 px minimum, current area raised 14 px; on phones it scrolls sideways with 44 px targets and brings the current area into view. The page keeps enough bottom padding for it.

  Four things the current code makes easy to miss:
  - `body` reads `--bg` and `--fg` from `:root`, so values set on `.app-shell` do not reach it. `.app-shell` needs its own `color: var(--fg)`, and `Flood` paints the colour.
  - The footer keeps its cream band: give it `--fg: var(--navy); color: var(--fg)`, or its text turns white on cream.
  - **Question and KPI pages keep their old design until Task 8**, with navy text that would vanish on a navy page. Until then, at levels 3 and 4, `<main>` gets a class `is-sheet`: cream background, `--fg: var(--navy)`, rounded corners, padding. Task 8 removes it.
  - `KpiDetail` has no `h1` while it loads or when it fails: show `bySlug(slug)?.title` from the first render. Its unknown addresses keep today's message. A title focused by the script shows no outline (`h1:focus { outline: none }`).
- [x] **Step 4: Run** the same tests, then `npx vitest run && npm run build` — expected: PASS.
- [x] **Step 5: Look** at `/questions/combien-coute-la-dette`, `/kpi/debt_service?poste=dette` and `/indicateurs` at 1 440 and 360 px: all text readable, footer included, and the bar hides nothing at the bottom.
- [x] **Step 6: Commit** `feat: page colour, magnification scale and area bar`

### Task 6: Homepage and its four views

**Files:** Create `src/data/views.ts`, `src/pages/Home.tsx`; Modify `src/data/questions.ts`, `src/App.tsx`, `src/pages/Questions.tsx`, `src/pages/QuestionPage.tsx`; Test `src/data/views.test.ts`, `src/pages/Home.test.tsx`, `src/data/questions.test.ts`, `src/App.test.tsx`, `src/pages/Questions.test.tsx`, `src/pages/QuestionPage.test.tsx`

**Interfaces — Produces:**

```ts
export const VIEWS: { id: ViewId; label: string }[]; // Où il va, D’où il vient, Qui il paie, Ce qu’il donne
export interface ViewContent { headline: string; text: string; scene: Scene }
export function spendingView(data: SpendingBreakdownData): ViewContent;
export function sourceView(data: SpendingBreakdownData): ViewContent;
export function staffView(data: SpendingBreakdownData, raw: StdSeriesKpi): ViewContent;
export function resultsView(raw: PerformanceKpi): ViewContent;
// questions.ts: `theme: ThemeId` becomes `views: ViewId[]` (first one = home view); `streams: StreamId[]` is required, may be empty
export const questionsOf: (view: ViewId) => Question[];
export const questionsAbout: (id: StreamId) => Question[];
```

- [x] **Step 1: Write the failing tests**

```ts
it("adds up", () => {
  const total = (v: ViewContent) => v.scene.groups.reduce((n, g) => n + g.count, 0);
  expect([spendingView(data), sourceView(data), staffView(data, overhead), resultsView(performance)].map(total)).toEqual([1000, 1000, 1000, 100]);
});
it("tells the 2024 snapshot", () => {
  expect(plain(spendingView(data).headline)).toBe("Sur 1 000 € d’argent public, 235 partent aux retraites.");
  expect(plain(spendingView(data).text)).toMatch(/^C’est 39 € de plus qu’en 1995\./);
  expect(plain(sourceView(data).headline)).toBe("Sur 1 000 € dépensés, 101 sont empruntés.");
  expect(plain(sourceView(data).text)).toMatch(/La moyenne de l’Union européenne est de 64 €/);
  expect(plain(staffView(data, overhead).headline)).toBe("217 € sur 1 000 paient les agents publics.");
  expect(plain(staffView(data, overhead).text)).toMatch(/comparable à la moyenne de six pays européens\s: 208 €/);
  expect(plain(resultsView(performance).headline)).toBe("L’État atteint 38 de ses objectifs sur 100.");
  expect(plain(resultsView(performance).text)).toMatch(/un point n’est plus un euro\s: il représente 1 % des objectifs/);
});
it("still makes sense when nothing is borrowed", () => { // on a copy with FRA.borrowed = 0
  expect(plain(sourceView(balanced).headline)).toBe("En 2024, aucun euro n’est emprunté.");
});
it("always rounds the targets to 100 dots", () => { // on a copy with 37.8, 14.6, 27.7, 19.9
  expect(resultsView(unrounded).scene.groups.map((g) => g.count)).toEqual([38, 14, 28, 20]);
});
// questions.test.ts
it("places every question in a view and gives every area but education a question", () => {
  expect(questionsOf("dou").map((q) => q.kpiId)).toEqual(["tax_burden", "tax_expenditure", "sustainability", "deficit_subsector", "forecast_errors"]);
  expect(questionsOf("quoi").map((q) => q.kpiId)).toEqual(["performance", "procurement_competition", "monthly_execution", "outcomes"]);
  expect(questionsAbout("dette").map((q) => q.kpiId)).toEqual(["debt_service", "sustainability"]);
  for (const s of STREAMS) if (s.id !== "education") expect(questionsAbout(s.id).length, s.id).toBeGreaterThan(0);
});
// Home.test.tsx
it("opens on the areas", ...);        // "/": 10 links to /postes/, button "Où il va" pressed, no question link
it("reads the view in the address", ...); // "/?vue=dou": "D’où il vient" pressed, 5 links to /questions/
it("uses the default view for an unknown one", ...);   // "/?vue=xyz": "Où il va" pressed
it("keeps the other views when performance is down", ...); // getKpi rejects kpi_performance: "/?vue=quoi" shows "Réessayer";
                                                       // clicking "D’où il vient" shows its headline; "Réessayer" works once restored
it("lists the ten areas under the lens", ...);         // list named "Les dix postes": "Éducation 89 €", linking to /postes/education
```

- [x] **Step 2: Run** the three test files — expected: FAIL.
- [x] **Step 3: Questions.** Set `views` and `streams` from the two tables of spec 5.3 (education comes in Task 10):
  - Move `pension_investment` before `productive_spend`, and `debt_service` right after `friction_ratio`.
  - `outcomes` has views `["ou", "quoi"]`; every other question has one view.
  - `friction_ratio` has streams `["defense", "securite", "administration"]`, `productive_spend` `["economie", "cadre-de-vie"]`, `sustainability` `["dette"]`.
  - `questionsOf(view)`: questions whose first view it is, in file order, then the others. `questionsAbout(id)`: the same rule with the first area. The tests above depend on it.
  - `Questions.tsx` and `QuestionPage.tsx` read `theme`: switch them to `views[0]` here, without redesigning them. The headings of `/questions` become the labels of `VIEWS`, and `THEMES` leaves `questions.ts` now. `FEATURED` stays until Task 9. The `THEMES` of `registry.ts` is another list, used by `/indicateurs`: leave it until Task 9.
  - The entries with `kpiId: null` (`Pending`, never shown) also have a `theme`: give them `views` too.
  - `questionForStream` is still used by the old homepage files until Task 7. Make it `questionsAbout(id)[0]`; otherwise "administration" would lead to `friction_ratio`, now that it lists that area.
  - Existing tests that change: in `questions.test.ts`, the count per theme becomes 6, 5, 4, 3 in the order of `VIEWS`, and `cadre-de-vie` now leads to `productive_spend`; in `Questions.test.tsx`, the headings; in `QuestionPage.test.tsx`, the neighbours of the debt question (it is now last of "Où il va", after `friction_ratio`).
- [x] **Step 4: Copy of the views.** Figures come from the latest year; `{…}` are computed:
  - *Où il va*: headline "Sur 1 000 € d’argent public, {montant} partent {to du premier poste}." Text: "C’est {écart} € de plus|de moins qu’en {première année}. Chaque point est un euro. Choisissez un groupe pour le regarder de plus près."
  - *D’où il vient*: "Sur 1 000 € dépensés, {n} sont empruntés." Text: "La moyenne de l’Union européenne est de {n} €. La France finance donc une plus grande|plus petite part de ses dépenses par l’emprunt." The second sentence is left out when comparable, both when Europe is missing. Groups: "Impôts, cotisations, autres recettes", "Emprunt". When `borrowed` is null, the view shows its error message.
  - *Qui il paie*: "{n} € sur 1 000 paient les agents publics." Text: "C’est comparable à|plus que|moins que la moyenne de six pays européens : {n} €. On y compte les enseignants, les soignants et les policiers." Groups: "Agents publics", "Toutes les autres dépenses".
  - *Ce qu’il donne*: "L’État atteint {n} de ses objectifs sur 100." Text: "Ici, un point n’est plus un euro : il représente 1 % des objectifs que l’État s’est fixés. Le repère est donc le sien." Groups, amounts without "€": "Atteints", "En progrès", "Sans progrès", "Sans résultat publié".
- [x] **Step 5: Home page.** Buttons follow the visible words "L’argent public :", use `aria-pressed`, and write `?vue=` with `replace` (none for the default). "Où il va" has no question list; the others list theirs with `questionsOf`. Largest remainder for the 100 dots. View colours: navy with coral (borrowing), navy with sand (staff); results use navy, `#7f9bd6` with edge `#5f7fc4`, coral, and sand with edge `#9a8f73`. Document title: `usePageTitle("Où vont 1\u00a0000\u00a0€ d’argent public\u00a0?")`, as today. `App.test.tsx`: the first test waits for the new headline; the scroll test clicks a view button instead of "Santé". `/?flux=` comes in Task 7.
- [x] **Step 6: Run** `npx vitest run && npm run build && npx playwright test` — expected: PASS. No route leads to `Trajet.tsx` any more, but its files stay until Task 7.
- [x] **Step 7: Commit** `feat: homepage with four views of the same money`

**Owner review 2** (spec step 2). Show `/`, `/?vue=dou`, `/?vue=qui`, `/?vue=quoi`, and `/kpi/debt_service?poste=dette` for the coloured bar. Check the motion yourself too: first visit, change of view, fast clicks, reduced motion. Tell the owner what is unfinished on purpose: a click on an area, in the lens or in the bar, gives "Page introuvable" until step 3 (`/postes/:id`), and question and KPI pages sit on a cream sheet in their old design until step 4. Update "Where things stand" above, then wait.

### Task 7: Area pages

**Files:** Create `src/pages/Area.tsx`, `src/components/PairBars.tsx`; Modify `src/App.tsx`, `src/pages/Home.tsx`, `src/components/TimeSeriesChart.tsx`; Delete the Trajet files; Test `src/pages/Area.test.tsx`, `src/App.test.tsx`

**Interfaces — Produces:**

```tsx
<PairBars title={string} rows={{ label: string; value: number; text: string; main?: boolean }[]} />
// TimeSeriesChart gains: fill?: string (area under France), compare?: boolean (default true; false hides the checkboxes)
```

- [x] **Step 1: Write the failing tests**

```tsx
it("gives the verdict and both yardsticks", async () => {
  renderAt("/postes/education");
  const title = await screen.findByRole("heading", { level: 1 });
  expect(title).toHaveTextContent("Éducation");
  expect(title).toHaveTextContent("Une plus petite part qu’en Europe, mais un effort plus grand.");
  // text of the page contains 89 €, 97 €, 5,1 %, 4,7 % and "Depuis 1995, la part a perdu 14 €."
});
it("splits the area in the lens, or keeps one group", ...);  // social: "Maladie et invalidité, 50 €" and 5 more; dette: one group
it("says what is counted elsewhere", ...);  // sante: text contains "sont comptées dans « Autres aides sociales »"
it("compares with the neighbours", ...);    // Allemagne, Espagne, Italie, Pays-Bas, Suède, each with a share and an effort
it("leaves Europe out when it is not published", ...);  // EU27_AVG removed from 2024: h1 is "Éducation" alone, no "UE à 27" bar, no "NaN"
it("shows the 404 page for an unknown area", ...);      // /postes/xyz: heading "Page introuvable"
it("sends old links to the area", ...);     // "/?flux=dette" → path /postes/dette; "/?flux=xyz" → "/"; the entry is replaced
```

- [x] **Step 2: Run** — expected: FAIL.
- [x] **Step 3: Implement** spec 6.2. The `h1` holds the area name (small line) and the verdict. Copy: "La part, sur 1 000 € dépensés"; "L’effort, en % de la richesse produite (PIB)"; bars "France" and "UE à 27"; "Depuis {première année}, la part a gagné|perdu {n} €." or "… n’a pas changé."; then `covers`, `elsewhereText` and the questions. Countries without the detail (`hasDetail`) are left out. The filled area of `TimeSeriesChart` needs Recharts' `ComposedChart` with `Area`; without `fill` nothing changes. The scene's `offset` is the sum of the areas before it, so its own dots stay in the lens. Below the lens: "Depuis 1995" (share, France and EU 27) and "Chez nos voisins". Question links use `withArea`.
- [x] **Step 4: Delete** `pages/Trajet.tsx`, `pages/Trajet.test.tsx`, `components/trajet/`, `styles/trajet.css`; move any rule still used to `lens.css`. Remove `biggestMoves`, `questionForStream` and their tests: `questionsAbout` replaces the second. The error message of `/depenses` also links to "Le trajet". Point the "← Le trajet" links of `/depenses` to "Vue d’ensemble".
- [x] **Step 5: Run** `npx vitest run && npm run build` — expected: PASS. `grep -rniE "trajet|biggestMoves" src --include=*.ts --include=*.tsx --include=*.css` prints nothing.
- [x] **Step 6: Commit** `feat: area pages with their verdict`

**Owner review 3** (spec step 3).

### Task 8: Question and data pages

**Files:** Modify `src/pages/QuestionPage.tsx`, `src/pages/KpiDetail.tsx`, `src/data/questions.ts`, `src/components/AppShell.tsx`, `src/components/questions/VisualFigure.tsx`, `src/styles/questions.css`, `lens.css`, `global.css`; Create `src/components/ValuesTable.tsx`; Test the two pages' test files, `src/data/questions.test.ts`, `src/App.test.tsx`

**Interfaces — Produces:**

```ts
// Question gains: overrides the general rule; null = describes only
yardstick?: ((view: KpiView) => string) | null;
export function verdictOf(q: Question, view: KpiView): string | undefined;
export function nextQuestions(q: Question, area?: Stream): Question[]; // up to 2: same area first, then same view
<ValuesTable view={KpiView} />  // newest first, one column per series and average, "n.d." for gaps
```

**What the code looks like today (checked 2026-12-31):**

- `QuestionPage` and `KpiDetail` are one-column pages. `AppShell` puts them on a cream sheet: `level > 2` gives `main` the class `is-sheet`. Remove it there and in its two blocks of `global.css`; every page with a level then takes `is-wide`.
- Model to follow: `pages/Area.tsx`. `const { area } = where(pathname, search)`; `<LensPage scene={null} loading={…} plate={…} scale={scaleLinks({ level: 3, area, question })} below={…}>`. Give `plate` only once the KPI is loaded: without a plate, `Lens` shows the grey waiting dots, which spec 11 wants while loading and after a failure. With one, the dots leave.
- The plate is white, fills the square lens and scrolls inside. `TimeSeriesChart` is 360 px high whatever the room.
- Without `?poste=`, both pages are **navy with white text**. `--ink` and `--ink-soft` stay navy, so text outside the plate must use `--fg`. `questions.css` uses the two navy ones about fifteen times. `.lens-page__sheet` is the cream sheet for what cannot sit on a colour (secondary charts, tables, method).
- `yardstick(view, show)` is in `data/verdict.ts`. `verdictOf` is `q.yardstick` when it is set, else `yardstick(view, q.figure ?? ((v) => fmtValue(v, q.unit)))`, as `verdict.test.ts` does. `performance` and `forecast_errors` have their own sentence; `monthly_execution` and `deficit_subsector` have `null`. The private `verdictOf` of `Area.tsx` is another function.
- "À regarder ensuite" replaces the previous and next links. A link keeps `?poste=` (`withArea`) only if the next question is about that area (`streams`): otherwise its page would wear the wrong colour.
- Spec 6.3 does not list "← Toutes les questions"; the header has that link. Remove it.
- Every `edge` colour of `streams.ts` reaches 3:1 on white. The `color` of some areas does not.
- Keep: the `h1` before the data and the same element after it (`App.test.tsx`); the "€ par habitant" switch, which keeps `?poste=`; the text version of the chart (`sr-only`, in `QuestionPage`); `notice` on both pages.

- [x] **Step 1: Write the failing tests**

```ts
expect(verdict("performance")).toBe("Repère : les objectifs que l’État s’est fixés.");
expect(verdict("forecast_errors")).toBe("Repère : la prévision du gouvernement lui-même.");
expect(verdict("monthly_execution")).toBeUndefined(); expect(verdict("deficit_subsector")).toBeUndefined();
for (const { kpiId } of QUESTIONS) expect(`${say(kpiId)} ${verdict(kpiId) ?? ""}`).not.toMatch(/\b(bon|mauvais|trop|seulement|dérapage)\b|!/i);
// QuestionPage: the h1 holds the question and its answer; the yardstick sentence; up to 3 references; "Ce que ce chiffre
// ne dit pas"; source; link "Voir les données et la méthode" → /kpi/debt_service?poste=dette when opened with ?poste=dette
// KpiDetail: keeps every existing assertion; adds the values table (2025, 4,20 %, 4,08 %) and ×100 linking to the question
```

- [x] **Step 2: Run** — expected: FAIL.
- [x] **Step 3: Implement** spec 6.3 and 6.4. The question is the small first line of the `h1`; the answer is its large text. The KPI page keeps its "← Tous les indicateurs" link. Block titles: "À regarder ensuite", "Ce que ce chiffre ne dit pas". The chart is the plate; on the question page `compare={false}` with the average shown, `fill` = `--area`. `VisualFigure` colours: `on` navy, or the area's colour when its edge reaches 3:1; sand otherwise. On phones the order is answer, chart, references, next questions: put the plate after the text's first block with CSS grid areas, keeping the reading order in the DOM the same. While loading, the `h1` shows the question alone. Remove the temporary `is-sheet` class of Task 5 and its CSS.
- [x] **Step 4: Run** `npx vitest run` — expected: PASS.
- [x] **Step 5: Commit** `feat: questions and their data inside the lens`

### Task 9: Index of questions and dashboard

**Files:** Modify `src/pages/Questions.tsx`, `src/pages/Overview.tsx`, `src/components/KpiCard.tsx`, `src/data/registry.ts`; Create `src/components/AreaDots.tsx`; Test the matching test files

**Interfaces — Produces:** `<AreaDots streams={StreamId[]} />`: one dot per area, with the names as visually hidden text ("Postes : Défense, Sécurité").

**What the code looks like today (checked 2026-12-31):**

- `questionsOf("quoi")` also returns `outcomes`, whose first view is "ou". The index must keep only those with `views[0] === view`, or that question appears twice.
- `Questions.tsx` draws `question.visual` for every entry, and puts `FEATURED` first. The new index has no drawings (spec 6.5). The five questions with `page: "line"` and `procurement_competition` then have a `visual` that nothing draws: remove it, with its tests, and let the type ask for one of the two.
- Each entry loads its own KPI (`useKpiView`), so one failure leaves the others alone. Keep it.
- `KpiCard`: `BADGES` goes. The verdict is `verdictOf(questionForKpi(view.slug)!, view)`, from Task 8; the areas are that question's `streams`.
- `/questions` and `/indicateurs` have no level: cream page, no lens, no scale.
- Tests to update, besides those named in Step 3: `Overview.test.tsx` ("10 KPI cards" in its title, 18 in its body; the teaser link goes to "/"), `Questions.test.tsx` (counts drawings, expects the debt first), `KpiCard.test.tsx`. The page title "Les questions" becomes "Toutes les questions".

- [x] **Step 1: Write the failing tests**

```ts
// Questions: h1 "Toutes les questions"; h2 are the four view labels then "Et près de chez moi ?"; every question appears once,
// under its first view; each line shows its bold lead; one failure leaves the others, with "Réessayer"
// Overview: visible h1 "Tous les indicateurs"; its three h2 of today, "Efficacité administrative" first; one card per REGISTRY entry (18 now); the debt card has the dot of
// "Intérêts de la dette" and its yardstick sentence; the tax card has no dot; the existing failure tests still pass
```

- [x] **Step 2: Run** — expected: FAIL.
- [x] **Step 3: Implement** spec 6.5 and 6.6. The order of `/questions` is that of `questionsOf`, first view only, and `FEATURED` leaves `questions.ts`. The dashboard keeps `theme` and `THEMES` of `registry.ts` (owner, 2026-12-31). The verdict on a card replaces the "vs UE à 27" badge. Keep the "efficacité" wording of the dashboard introduction as it is (owner's decision). The line "Où vont 1 000 € de dépense publique ?" now links to `/depenses`, where the year can still be chosen. Update `App.test.tsx` (its dashboard test is named "without any verdict").
- [x] **Step 4: Run** `npx vitest run && npm run build` — expected: PASS.
- [x] **Step 5: Commit** `feat: index of questions by view, restyled dashboard`

**Owner review 4** (spec step 4). Pages to look at, and to give the owner: `/questions`; `/questions/combien-coute-la-dette?poste=dette` and the same without `?poste=` (navy); `/questions/l-etat-atteint-il-ses-propres-objectifs` (a drawing, not a line); `/questions/d-ou-vient-le-deficit` (no yardstick); `/kpi/debt_service?poste=dette`; `/kpi/debt_service?vue=habitant`; `/kpi/procurement_competition` (tables); `/indicateurs`.

### Task 10: The two education questions

**Files:** Modify `src/data/adapters.ts`, `registry.ts`, `questions.ts`, `types.ts`, `useData.ts`, `src/components/questions/VisualFigure.tsx`, `src/pages/KpiDetail.tsx`, `src/styles/questions.css`; Test the matching test files, `src/App.test.tsx`

**Interfaces — Produces:**

```ts
export function adaptEducationEffort(raw: SpendingBreakdownData, b: AdaptBase): KpiView; // unit "percent", GF09 in % of GDP
export function adaptEducationLevels(raw: SpendingBreakdownData, b: AdaptBase): KpiView; // no series; one table; latest = secondary level
// types.ts, Visual gains
| { kind: "pairs"; rows: { label: string; france: number; average?: number; warning?: string }[] }
```

Slugs: `education_effort`, `education_levels`; both have `apiId: "spending_breakdown"`. `useKpiView` must read `bySlug(slug).apiId` instead of building it (`Overview.tsx` already does). The helper `e()` of `registry.ts` also builds it: spread its result and replace `apiId`.

**The code today** (checked on 2026-12-31, after step 4):

- The payload is `SpendingBreakdownData` (`types.ts`): `years[year][FRA | EU27_AVG].values[code]` is `[Md€, whole euros per 1 000 €]`. Use the first. A code with a zero amount is **absent** (`GF0907` for France in 2024): read it as 0. It has its own `source` and `methodology`, so `meta(raw)` works. `EU27_AVG` starts in 2010.
- `streamEffort(education, y)` in `streams.ts` already gives the effort in % of GDP, or null. Reuse it.
- `education_levels` has `series: []`. These read `series[0]` and would crash or draw nothing useful: `read()` and `referencesOf` in `questions.ts`, `yardstick()` in `verdict.ts` (so this question needs its own `yardstick`), and in `KpiDetail` the main `Chart` and `ValuesTable`. `KpiCard` already copes.
- `Question.yardstick` is typed `((view) => string) | null`. This question's returns `undefined` without Europe: widen the type.
- `VisualFigure` puts every drawing inside `role="img"`: assistive tech reads only `alt`. So the warning about higher education must be in `alt` as well as visible.
- `chartTitle` is a fixed text, so it cannot hold the year. The year goes in the drawing's `note`.
- `PairBars` (area pages) draws its own `figure` and title: do not nest it in the question's `figure`.

**Existing tests that change:** `registry.test.ts` (18 entries, `apiId` with the `kpi_` prefix); `App.test.tsx` (18 cards); in `questions.test.ts`, `viewOf` (it loads `kpi_<slug>.json`: use the entry's `apiId`), the count per view (`[6, 5, 4, 3]` becomes `[8, 5, 4, 3]`), the order of `questionsOf("ou")`, "every area but education", and the first question of `education`.

- [x] **Step 1: Write the failing tests**

```ts
expect(say("education_effort")).toBe("Oui, en part de la richesse produite : 5,1 % du PIB en 2024, contre 5,8 % en 1995. En euros courants, la dépense est pourtant passée de 70 à 149 milliards.");
expect(verdict("education_effort")).toBe("Au-dessus de la moyenne de l’UE à 27 : 5,1 % contre 4,7 % en 2024.");
expect(say("education_levels")).toBe("Surtout au collège et au lycée : 43 € sur 100 € d’éducation. La maternelle et le primaire en reçoivent 28 €.");
expect(verdict("education_levels")).toBe("Plus qu’en Europe pour le collège et le lycée (43 € contre 36 €), moins pour la maternelle et le primaire (28 € contre 35 €), en 2024.");
expect(pairs).toEqual([["Collège et lycée", 43, 36], ["Maternelle et primaire", 28, 35], ["Services annexes (cantines, transports…)", 13, 7], ["Enseignement supérieur", 8, 16], ["Autres", 7, 6]]);
expect(verdict("education_levels")).not.toMatch(/supérieur/i);
expect(warningOf("Enseignement supérieur")).toBe("À comparer avec prudence : la recherche universitaire n’est pas toujours comptée ici.");
it("reverses its answer if the share rises above 1995", ...);  // starts "Non, en part de la richesse produite :", no "pourtant"
it("changes its words if another level comes first", ...);     // GF0901 made the largest: starts "Surtout à la maternelle et au primaire :"
it("answers without Europe when it is missing", ...);          // EU27_AVG removed: verdict undefined, no "NaN" in the answer or the bars
it("reads a missing code as zero", ...);                       // GF0907 is absent for France in 2024: "Autres" is 7, not NaN
// KpiDetail: /kpi/education_levels shows its table in the lens, no chart, no "Toutes les valeurs", no error
// registry: 20 entries; dashboard: 20 cards; every area now has a question
```

- [x] **Step 2: Run** — expected: FAIL.
- [x] **Step 3: Data.** Both adapters take the latest year of `data.years`.
  - Effort: `GF09` amount ÷ `total_eur_bn` × `pct_gdp`, France from 1995, `EU27_AVG` as `comparison` from 2010. Context: `fmtContext` with the change over ten years.
  - Levels: `GF0902`, `GF0901`, `GF0906`, `GF0904`, then `GF0903 + GF0905 + GF0907 + GF0908`, each as a share of `GF09` computed from Md€ and rounded to the whole euro. `series: []`, the payload in `raw`, `latest` = the secondary level in "percent". Context: "Maternelle et primaire : {n} %."
  - `referencesOf` returns early when a question lists no reference. When `series` is empty, `KpiDetail` puts the table in the lens and leaves `ValuesTable` out. Its columns: level, France, "Moyenne UE à 27", in the latest year, "n.d." without Europe. The registry test accepts these two `apiId`.
  - `latest` of the levels has no `yoy`. It is the exact share, so the card and the KPI page show 42,91 % where the question says 43 €.
  - France's points for provisional years carry `note: "provisoire"`: the area page says so for the same figures. *(proposed)*
- [x] **Step 4: Registry copy.** Both in the theme `depenses`, right after `outcomes` *(proposed)*.
  - `education_effort`: unit "percent", label "% du PIB", title "Dépenses d’éducation (% du PIB)". Explainer: "Dépense publique d’enseignement, de la maternelle à l’université, rapportée à la richesse produite dans l’année (fonction 09 de la nomenclature internationale COFOG). Cette part dépend aussi de la croissance du PIB : elle peut baisser quand le budget augmente."
  - `education_levels`: unit "percent", label "% de la dépense d’éducation, collège et lycée", title "Dépenses d’éducation par niveau". Explainer: "Répartition de la dépense publique d’enseignement entre les niveaux de la nomenclature COFOG. Les services annexes regroupent notamment les cantines et les transports scolaires."
- [x] **Step 5: Questions.** Both have view `["ou"]` and stream `["education"]`, come right after `pension_investment`, and have the source "Source : Eurostat." Remove the pending question about schools.
  - "Dépense-t-on moins qu’avant pour l’éducation ?", slug `depense-t-on-moins-qu-avant-pour-l-education`, chart title "Dépense publique d’éducation, en % du PIB", unit "percent" with `figure: (v) => fmtAxis(v, "percent")` (one decimal, as `outcomes` does), `of` "du PIB", references ten years earlier and average, `visual: "line"`, no `yardstick` (the general rule gives the sentence of Step 1). If both shares read the same, the answer is "Non, en part de la richesse produite : {n} % du PIB en {année}, comme en {première année}." *(proposed)*. Limits: "Une part qui baisse n’est pas un budget qui baisse : le PIB a augmenté plus vite. Ce chiffre ne tient pas compte du nombre d’élèves, et ne dit rien de leurs résultats."
  - "À quel niveau va l’argent de l’éducation ?", slug `a-quel-niveau-va-l-argent-de-l-education`, chart title "Répartition de 100 € de dépense publique d’éducation", no reference, visual "pairs", with the note "En {année}." and, when rounded shares do not add up to 100, "Parts arrondies : leur total est de {n} €." (France: 99 today; `performance` has the same kind of note). Limits: "Les pays ne découpent pas tous la scolarité aux mêmes âges. L’enseignement supérieur se compare mal : la recherche universitaire n’est pas toujours comptée dans l’éducation."
  - The answer about levels names the largest level, then the second. Forms: "au collège et au lycée" / "Le collège et le lycée en reçoivent"; "à la maternelle et au primaire" / "La maternelle et le primaire en reçoivent"; "dans les services annexes" / "Les services annexes en reçoivent"; "dans l’enseignement supérieur" / "L’enseignement supérieur en reçoit". "Autres" is never named.
  - The verdict about levels compares only the secondary and the primary level, with `side(…, fmtEurHab)`, in the year of the answer. Order: plus, then moins, then comparable. Forms: "Plus qu’en Europe pour … ({n} € contre {n} €)", "moins pour … (…)", "comparable pour … (…)", then ", en {année}." The first word takes a capital and "qu’en Europe" or "à l’Europe" goes with it: "Comparable à l’Europe pour …" *(proposed, only the first two occur today)*.
- [x] **Step 6: Run** `npx vitest run` — expected: PASS.
- [x] **Step 7: Commit** `feat: two questions about education`

**Review hardest:** no crash with `series: []` on the question, its KPI page, `/questions` and `/indicateurs`; the ten bars and the warning fit in the lens at 1 280 × 720 without scrolling, and at 360 px.

**Owner review 5** (spec step 5). Pages to look at, and to give the owner: `/postes/education` (it now lists two questions); `/questions/depense-t-on-moins-qu-avant-pour-l-education?poste=education`; `/questions/a-quel-niveau-va-l-argent-de-l-education?poste=education`, and the same without `?poste=`; `/kpi/education_effort?poste=education`; `/kpi/education_levels?poste=education`; `/questions` and `/indicateurs` (20 entries each). List the choices marked *(proposed)* so that the owner can change them.

### Task 11: Près de chez vous

**Files:** Create `src/data/local.ts`; Modify `src/pages/LocalFinances.tsx`, `src/components/AppShell.tsx`, `src/data/views.ts` (export its colours), `src/styles/global.css`, `lens.css`, `e2e/smoke.spec.ts`; Test `src/data/local.test.ts`, `src/pages/LocalFinances.test.tsx`

**Interfaces — Produces:**

```ts
export function localScene(e: LocalEntity): Scene | null;               // 1000 dots: staff, capex, the rest; null if one is missing
export function debtMedian(entities: LocalEntity[], year: number): number | null;
export function localVerdict(e: LocalEntity, entities: LocalEntity[], level: "departement" | "region"): string | undefined;
export function localFinding(entities: LocalEntity[], level: "departement" | "region"): string;
```

**The code today** (checked on 2026-12-31, after step 5):

- `LocalFinances.tsx` is still the page of before the redesign: one column, `h1` "Finances locales", a `<select>`, a `Headline`, then nine charts from `localBlocks(data, entity)` (`adapters.ts`; keep it). It loads its data by hand, and an error stays until the page is reloaded. Use `usePayload<LocalFinancesKpi>(level.file)` instead: it gives `{ data, error, retry }`.
- Payloads: `local_departements` (97 entities) and `local_regions` (17). An entity has `code`, `name`, `note?`, `series` (€ per inhabitant, by year: `staff`, `capex`, `total_spending` and five more) and `debt_years` (`{ year, value, negative_savings? }`, `value` null when savings are negative). Every series ends in 2025 today.
- **The same code means two places:** 75 is Paris and Nouvelle-Aquitaine, 11, 84 and others too. Guadeloupe and La Réunion are the name of a département and of a région. `Lens` redraws only when `scene.key` changes, so the key needs both the code and the name.
- **Width:** `where("/finances-locales")` has no level, so `AppShell` does not give `main` the class `is-wide`, and the two columns of `LensPage` would be squeezed. Add the class for this address in `AppShell`. Keep `where` as it is: its test expects no level and the cream colour, and the page has neither area nor scale.
- `LensPage` accepts `scale={null}`: no scale. `scene={null}` without a plate shows the grey waiting dots: right before a choice, while loading and after a failure.
- Colours: `NAVY`, `CORAL` and `SAND` are private constants of `views.ts`. Export them; do not copy them.
- A group under 10 % of the scene (Gironde's equipment: 60) loses its name in a narrow lens. `GroupList` in `below` lists the groups there, as on area pages. It is hidden on wide screens.
- `below`: `.lens-page__more` goes under the text on wide screens and after the lens on narrow ones; `.lens-page__sheet` is the block for charts. The sheet is cream and so is this page: check that it does not look like an empty frame.
- `.perf-controls` styles its `select`, not an `input`, and `/performance` uses it too: add the input to the rule, keep the select. `.local-page*` in `global.css` is used by this page only: remove what is no longer used.
- `side(value, yardstick, show)` in `verdict.ts` gives 1, 0 or -1, with the 6 % rule. Show years with `fmtYears`.
- **`<datalist>` in the tests:** the field keeps the role `combobox`, but `getAllByRole("option")` finds nothing: use `{ hidden: true }`, or `document.querySelectorAll("datalist option")`.
- **The field:** `defaultValue` is the label of the current place, and `key` is the level alone. With the code in the key, the field would be replaced while the reader types, and lose the focus. Browsers only suggest what matches the text already there, so select it all on focus.
- No place has negative savings in 2025: that case is only visible with a modified copy of a fixture.

- [x] **Step 1: Write the failing tests**

```ts
expect(counts(localScene(gironde))).toEqual([185, 60, 755]);
expect(debtMedian(departements, 2025)).toBe(4.9); expect(debtMedian(regions, 2025)).toBe(6.3);
expect(debtMedian(departements, 2022)).toBe(2.55);  // 96 values, an even number: the middle of the two
expect(localVerdict(gironde, departements, "departement")).toBe("Plus long que la moitié des départements : 106,7 ans pour rembourser la dette, contre 4,9 ans pour la médiane, en 2025.");
// Cantal (15), 5,0: "Comparable à la médiane des départements : 5,0 ans pour rembourser la dette, contre 4,9 ans, en 2025."
// Ariège (09), 0,0: "Moins long que la moitié des départements : 0,0 ans …"; Martinique (region 02), 27,2 against 6,3: "… la moitié des régions …"
expect(localFinding(departements, "departement")).toBe("En 2025, la moitié des départements pourraient rembourser leur dette en 4,9 ans ou moins. Le plus long : Gironde, 106,7 ans.");
expect(localFinding(regions, "region")).toBe("En 2025, la moitié des régions pourraient rembourser leur dette en 6,3 ans ou moins. Le plus long : Martinique, 27,2 ans.");
it("gives each place its own scene", ...);  // 114 different keys over both files; the counts of each add up to 1 000
it("gives no scene when a series is missing", ...);  // copy of Gironde without capex in 2025: null
it("gives no verdict when savings are negative", ...); // copy of Gironde with value null for 2025: localVerdict undefined, and the median counts 96 values
// page:
// - typing "33 — Gironde" in the field writes ?niveau=departement&code=33; a text that matches no place changes nothing
// - ?code=33: h1 "Près de chez vous", h2 "Gironde", the verdict, "En 2022 : 4,5 ans.", the nine charts, no scale (no navigation "Grossissement")
// - the page says why this is not a deeper zoom, before and after a choice
// - a failure shows "Réessayer", which loads the data
// - the four existing tests keep their meaning: 97 options, "01 — Ain" first; note of Corse; 17 régions in alphabetical order; changing level clears the choice and the field
```

- [x] **Step 2: Run** — expected: FAIL.
- [x] **Step 3: Data** (`local.ts`), pure functions.
  - The year is the last one of the entity's `total_spending` for the scene, of its `debt_years` for the verdict. The median is taken in that same year, without the null values.
  - Scene: staff and equipment ÷ total × 1 000, rounded; the rest is what is left to reach 1 000. Labels "Personnel" (navy), "Équipement" (coral), "Autres dépenses" (sand). Our source does not detail that last group: do not list what it holds.
  - Verdict: the three forms of Step 1, "régions" at the other level.
- [x] **Step 4: Page**, spec 6.7.
  - `usePageTitle("Près de chez vous")` and `h1` "Près de chez vous", then the level, the field, and the text. The "← Tous les indicateurs" link goes: the header has it *(proposed)*.
  - Before a choice: the finding of the level as the lead sentence, then "Choisir un département pour afficher ses comptes." (or "une région"), and the grey dots.
  - After a choice: `h2` with the name, the verdict as the lead sentence (`.lens-page__lead`), then the past level: "En {year} : {n} ans.", the last earlier year that has a value (Gironde: 2022). Then the note of the entity when there is one. `Headline` goes; keep its two explanations: how the duration is calculated, and the sentence shown when savings are negative. In that case there is no verdict, and the past level stays.
  - One sentence says what a dot is: "Chaque point est un euro sur 1 000 € dépensés en {year}." *(proposed)*. It is also the title of `GroupList`, shortened to "Sur 1 000 € dépensés en {year}".
  - Copy: "Les comptes locaux sont publiés par type de dépense, pas par poste : on change de lame, on ne zoome pas." Keep the explanation of each level (`LEVELS`), and the warning that the two levels do not compare.
  - The nine charts go in the sheet under the `h2` "Les données", each with an `h3` *(proposed; `h2` today)*, then the method. Add the title style for `h3` in the sheet.
  - The finding says "En 2025" and "4,9 ans ou moins" *(proposed)*: a figure needs its year, and with 97 départements only 48 are strictly under the median.
- [x] **Step 5: Browser test:** add `/finances-locales` without a choice to the 360 px list of `e2e/smoke.spec.ts`; Gironde is already there.
- [x] **Step 6: Run** `npx vitest run` — expected: PASS. Then `bash scripts/check.sh` from the root.
- [x] **Step 7: Commit** `feat: local finances through the lens`

**Review hardest:** going from Paris to Nouvelle-Aquitaine (same code) redraws the dots; typing, choosing and changing level never lose the focus or leave an old name in the field; the page is readable at 1 280 × 720 and at 360 px, with the longest names (Provence-Alpes-Côte d'Azur).

**Owner review 6** (spec step 6). Pages to look at, and to give the owner: `/finances-locales`; the same with `?niveau=departement&code=33` (far above the median, two years without a value), `&code=15` (comparable), `&code=09` (almost no debt), `&code=75` (Paris, with its note); `?niveau=region`; `?niveau=region&code=94` (Corse, with its note) and `&code=02` (Martinique). List the choices marked *(proposed)* so that the owner can change them.

### Task 12: Other pages, checks and documentation

**Files:** Modify `src/pages/Methodology.tsx`, `SpendingBreakdown.tsx`, `PerformanceDetail.tsx`, `NotFound.tsx`, `e2e/smoke.spec.ts`, `index.html`, `public/og-image.png`, `README.md`, `DESIGN.md`, `PRODUCT.md`, `CLAUDE.md`, `docs/roadmap.md`, `docs/runtime-discoveries.md`; Test `src/pages/SpendingBreakdown.test.tsx`, `PerformanceDetail.test.tsx`, and a new `Methodology.test.tsx`

**The code today** (checked on 2026-12-31, after step 6):

- **The browser tests of Step 1 already pass** when run as a script: the path from the dots to the data and back, reduced motion, and 26 addresses at 360, 768 and 1 280 px (right width, one `h1`). Write them anyway, to keep it so; a failure is a regression.
- In the lens, look for the text in `.lens__label`: `.lens__groups` has no height, and Playwright calls it hidden. The groups of the lens and `GroupList` have the same links: hence `.first()`.
- A Playwright test stops after 30 seconds. Three widths and some 28 addresses do not fit in one: make one test per width.
- **A false sentence since step 6:** `/methodologie`, "Finances locales", ends with "Chaque territoire est présenté seul, sans classement ni comparaison." The page now compares each place with the median and names the longest duration.
- `/methodologie` is one long static page and has no test. Each section is an `h2`, then its text. Its introduction keeps the word "efficacité" (owner).
- Yardsticks, in the order of `verdict.ts`: the average (OECD, EU 27 or six countries) in the last year both have, else ten years earlier, else the start of the series. The State's own targets or forecasts for `performance` and `forecast_errors`; the median for places. No verdict for `monthly_execution`, `deficit_subsector` and `tax_expenditure`. "Comparable": a gap under `COMPARABLE` (0.06), or two figures equal as displayed.
- **`/depenses` and `/performance` load by hand:** a failure lasts until the page is reloaded, and on `/performance` it replaces the whole page, `h1` included. Use `usePayload` there too (`{ data, error, retry }`), with the "Réessayer" of the other pages (spec 11). `/performance` needs two payloads: `kpi_performance` for the years, then `performance_detail_<year>`.
- The four pages of this task already have the new fonts and colours, through the shared styles, and stay in one column (`main` without `is-wide`).
- **Share image:** `public/og-image.png` is 2 400 × 1 260, already 1 200 × 630 at 2×: same size, so the `og:image:width` and `height` do not change. Its `alt`, twice in `index.html`, still speaks of "l'efficacité de l'administration publique française, en chiffres". No script makes this image. The labels of the lens hold figures: hide them for the capture, and wait for the fonts and for the dots to rest.
- **The live API refuses `localhost`** (`ALLOWED_ORIGINS`), so `VITE_API_BASE=… npm run dev` shows only errors in an ordinary browser. For Step 6, start `VITE_API_BASE=https://fisc.159-69-91-118.sslip.io npx vite --port 5199 --strictPort` from `frontend/`, and open it in Playwright with `chromium.launch({ args: ["--disable-web-security"] })`: tested, it reads the live data. Not on port 5173: the browser tests reuse the server they find there. Do not change the API's settings for this.
- **Contrasts already known to be low:** the border of the fields and menus (`--rule-strong`, `.perf-controls__year` in `global.css`) is at 1.45:1 on cream; 3:1 is needed. `--rule-strong` also draws lines and shapes that may stay light: give the fields their own colour rather than changing it. Coral on cream is at 2.9:1: look where it is the only sign of something.
- Not tested anywhere: Safari, Firefox, a real phone. Only Chromium is installed. Tell the owner, who can try "Près de chez vous" and the lens on their phone before the release.
- **Documentation that is out of date:**
  - `README.md`: the introduction ("without someone explaining first why they're good or bad"), the KPI table (18 rows, without the two education questions), the three paragraphs after it ("Le trajet", 18 questions, "Finances locales … one territory at a time"), and the first paragraph of "Methodology notes", which also speaks of coloured arrows that no longer exist.
  - `PRODUCT.md`: "Skeptics" in Users, all of "Brand Personality" (it names Lora and Inter), principle 3 "Impartial by construction". The sceptics stay the main test: a verdict always shows its yardstick.
  - `DESIGN.md`: everything, its YAML header included (colours and fonts). `.impeccable/design.json` is committed and is made from it: refresh it at the same time (`/impeccable document`).
  - `CLAUDE.md`: "Current status" (add the redesign, Session R), "Where each piece of KPI text comes from" (verdicts are in `data/verdict.ts`, `local.ts`, `views.ts`), and "Exception, the lens redesign" in Workflow, which ends with the release.
  - `docs/roadmap.md`: the status at the top, guiding principle 2 "Neutral facts, not verdicts" (keep: nothing about parties or people), Part 4.5 (a new KPI also needs its view, its areas and its yardstick), and "next: Session R" at the end of Part 3, which becomes S. The briefs of finished items are history: leave them.

- [ ] **Step 1: Write the end-to-end tests**, and the failing unit tests: `/depenses` and `/performance` keep their `h1` and offer "Réessayer" after a failure; `/methodologie` has "Comment Fiscoscope compare" with "6 %", and no longer says "sans classement ni comparaison".

```ts
test("zoom from the money to its source, and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Intérêts de la dette, 35 €" }).first().click();
  await expect(page).toHaveURL("/postes/dette");
  await page.getByRole("link", { name: /Combien coûte la dette/ }).click();
  await page.getByRole("link", { name: "Voir les données et la méthode" }).click();
  await expect(page).toHaveURL("/kpi/debt_service?poste=dette");
  await page.goBack(); await page.goBack();
  await expect(page).toHaveURL("/postes/dette");
});
test("works with reduced motion", ...);   // page.emulateMedia({ reducedMotion: "reduce" }): on "/", the text "89 €" is visible in the lens at once
// "no page scrolls sideways": widths 360, 768 and 1280; add /?vue=dou, /?vue=qui, /?vue=quoi, the ten /postes/:id,
// both education questions, /questions/combien-coute-la-dette?poste=dette; exactly one h1 each
```

- [ ] **Step 2: Run** `npx playwright test` — expected: PASS; and `npx vitest run` — expected: the new unit tests FAIL. Then fix the two pages.
- [ ] **Step 3: Methodology.** Add "Comment Fiscoscope compare": the yardsticks (areas always get two, the share and the effort), the 6 % rule read from `COMPARABLE`, no verdict without a fair yardstick, and that a verdict never says whether spending more is right. Correct the end of "Finances locales".
- [ ] **Step 4: Share image.** A 1 200 × 630 capture of the lens at 2×, no figure in it that could go out of date; update its `alt` texts.
- [ ] **Step 5: Accessibility pass** at 1 280, 768 and 360 px on every address: contrast on the ten area colours, keyboard path, visible focus, 200 % zoom.
- [ ] **Step 6: Read** the 20 answers, 10 area verdicts, 4 views and 3 territories against the live API (how: "The code today"). List any sentence that is false or awkward.
- [ ] **Step 7: Documentation.** Rewrite `DESIGN.md` from the shipped CSS. In `README.md`, replace the "Le trajet" homepage with the lens, and the paragraph saying the project does not judge a number with spec section 8. In `PRODUCT.md`, replace the no-verdict position with spec section 8. Update status, page list and copy locations in `CLAUDE.md`, the roadmap, and add Session R to `runtime-discoveries.md`.
- [ ] **Step 8: Run** `npx vitest run && npm run build && npx eslint . && npx playwright test` — expected: all pass.
- [ ] **Step 9: Commit** `docs: lens redesign, accessibility pass and share image`

**Review hardest:** no document still says that Fiscoscope gives no verdict, or names "Le trajet", Lora or Inter as current; the method page says exactly what `verdict.ts` does; every sentence read against the live data is true.

**Owner review 7** (spec step 7). Pages to look at, and to give the owner: `/methodologie`, `/depenses`, `/performance`, `/inconnue` (the 404 page), the share image, and the list of sentences found false or awkward. Publishing to `main` waits for the owner's explicit request; the steps are in `docs/roadmap.md` 4.6. The backend needs nothing: every payload is already served.

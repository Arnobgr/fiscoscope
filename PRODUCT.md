# Product

## Register

product

## Users

Fiscoscope serves a public, non-specialist-to-specialist audience reading French
public-finance data, primarily three groups:

- **Engaged citizens** — taxpayers and voters who want to understand whether
  public money is spent efficiently. They arrive with curiosity, not training,
  and need plain-language framing plus visible sourcing to trust what they see.
- **Journalists & analysts** — people who will cite specific figures, drill into
  the "Méthodologie & sources" disclosure, and compare years and peer countries.
  They need the numbers to be quotable and the methodology to be defensible.
- **Skeptics** — readers who distrust efficiency claims about government from any
  direction. They are the main test of every verdict: it names its yardstick and
  shows both figures, so they can redo the comparison. Any whiff of spin loses them.

Context of use: mostly desktop and mobile web, read in short sessions ("what's
the deficit trend?", "how does France compare to Germany?"), not all-day tools.
The primary task on any screen is *reading and trusting a ratio over time*, with
peer benchmarking and methodology one click away.

## Product Purpose

Fiscoscope is an open-source dashboard that measures the productivity and
efficiency of the French public administration using only publicly available
fiscal data (INSEE, OECD, GTED, URSSAF, France Travail). It is ratio-focused
(efficiency per euro, not raw accounting totals), longitudinal (1995–present),
and peer-benchmarked (France vs. DE, GB, IT, ES, NL, SE, OECD average). The whole
pipeline is automated: cron → static JSON → FastAPI → frontend.

It exists because the raw data is public but illegible — scattered across SDMX
APIs and accounting tables that no ordinary reader can assemble into a trend.
Success is when a non-expert can look at a KPI, grasp what it means and where it's
heading, and trust the number enough to repeat it — with the methodology always
within reach to back it up.

## Brand Personality

**An examiner: plain, rigorous, fair.** Fiscoscope compares, says the result plainly, and
shows the yardstick beside it. It never says whether spending more is right, and it takes
no political side. The voice is direct, never promotional and never outraged. Every claim
is sourced; uncertainty and structural breaks are disclosed rather than smoothed over.

The rules of a verdict:

1. It names its yardstick and shows both figures. Allowed yardsticks: a European or OECD
   average, the series' own past, the State's own targets or forecasts, the median of
   départements or régions.
2. Spending areas get two yardsticks, the share and the effort (% of GDP), because they
   can disagree.
3. "Comparable" means a gap under 6 %, or two figures equal once rounded as displayed.
4. Two countries or territories are compared in the same year. Projections are never used.
5. The words are plus, moins, comparable, au-dessus, en dessous. Never bon, mauvais, trop,
   seulement, dérapage, or an exclamation mark.
6. A deficit is worded as a deficit, not as a negative number.
7. No fair yardstick, no verdict: the figure is only described.

This is expressed visually by one object, the lens: 1 000 dots for 1 000 €, on a cream page.
Ten colours identify the ten spending areas and nothing else. No colour means good or bad.
Titles and figures are in Gloock, the rest in Albert Sans. Details: `DESIGN.md`.

## Anti-references

- **Government portal.** Not the dated, cluttered, low-trust official-administration
  look (service-public.fr era). Density without hierarchy reads as bureaucracy.
- **Partisan / activist.** No political coloring, no editorializing chrome, no
  outrage framing or "shocking" callouts, no red for "too much".
- **Generic SaaS dashboard.** No hero-metric template (big number / tiny label /
  gradient accent), no endless identical icon-card grids, no gradient text.
- **Crypto / fintech flash.** No dark-neon, no animated tickers, no hype motion.
  Flashiness here actively destroys the credibility the product depends on.

## Design Principles

1. **The data is the protagonist.** Chrome recedes; the series, the trend, and the
   comparison are what the eye lands on. Color and weight are spent on meaning.
2. **Earn trust by showing your work.** Every figure carries its source and method
   within one interaction. Disclose breaks, gaps, and assumptions instead of
   hiding them — skeptics are a primary audience, not an edge case.
3. **A verdict always shows its yardstick.** Say plainly whether a figure is more, less or
   comparable, against something the reader can check. Without a fair yardstick, describe
   and stop there. Whether to spend more or less is the reader's conclusion, never ours.
4. **Legible to a non-expert, rigorous for an analyst.** Plain-language framing on
   the surface, full methodology a click deeper. Don't make the citizen read like
   an economist, and don't make the analyst distrust the simplification.
5. **Restraint as credibility.** When in doubt, remove. A quiet interface signals
   confidence; a loud one signals persuasion.

## Accessibility & Inclusion

Target **WCAG 2.1 AA**, already reflected in the codebase: the text colours
(`--ink`, `--ink-soft`, `--fg` on each area's colour) are tuned for AA contrast, focus-visible outlines are present, and all motion has a
`prefers-reduced-motion` path. Because color carries data meaning, encodings must
not rely on hue alone — pair color with a name, an amount and line style (averages are dashed),
labels, and direction so the charts remain readable for color-vision deficiency.
Maintain tabular numerals for scannable figures and keep body line length within a
readable measure (`--measure: 64ch`).

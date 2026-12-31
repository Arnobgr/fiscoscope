# Roadmap — Fiscoscope for citizens: transparency & accountability

Written 2026-10-26, last updated 2026-12-31. This is the forward plan;
`known-gaps.md` stays the reference for what is blocked and
`runtime-discoveries.md` for why existing KPIs are built the way they are.

**Status (2026-12-18).** Phase 0, Phase 1, 3.1 (State performance
scorecard + drill-down page), 2.1 (€ per inhabitant in constant euros on
7 KPIs, Session J) and 2.4 (automatic context sentence on 14 cards,
Session K; Part 6) are done and live: 16 KPIs on the site. **Phase 4**
(local finances, brief: Part 7) is under way: 4.0–4.3 (raw-cache pruning,
départements and régions, page "Finances locales", Session L) are done
and live since 2026-11-29. Communes (4.4–4.5, Part 7.8) are postponed
(owner, 2026-11-29). 3.2 (forecasts vs outturn, Part 8, Session M) is
built (2026-12-15): 17 KPIs. 5.1 (competition in public procurement,
Part 9, Session N) is done and live since 2026-12-18: 18 KPIs. Communes
are postponed again (owner, 2026-12-18: too hard data-wise for now). 2.2
("Où vont 1 000 €", Part 10, Session O) is done and live since
2026-12-29. A first front-end redesign (Session Q) is live since 2026-12-30.
The lens redesign that replaces it (Session R, 2026-12-31: one lens from the
whole budget to the data, verdicts against a yardstick, two education
questions, 20 KPIs) is built on `dev` and waits for its release; its spec is
`docs/superpowers/specs/2026-12-30-lens-redesign-design.md`. **The next items, easiest first, are 5.2, 2.5 and 2.3** (Part 3); 6.1 (CSV
download) is a nice-to-have, kept for the very end.

**Start here (new session).**
1. Read this file top to bottom, then `known-gaps.md`. No other context is
   needed: Part 4 holds the repo conventions, environments and shipping steps,
   Part 5 the 3.1 brief (kept as the model brief and the reference for the
   performance datasets), Part 6 the decisions behind 2.4 (context
   sentences), Part 7 the Phase 4 brief (4.0–4.3 done; its 7.8 prepares
   the postponed communes).
2. Take the next unchecked item from Part 3 (today: 5.2, procurement
   buyer lookup, brief: Part 11, decisions settled).
3. Before writing code, re-run that source's queries (Part 7.9 for OFGL;
   Part 5.8 for the performance datasets; Part 8.8 for EDP; Part 9.8
   for 5.1; Part 11.8 for 5.2): dataset
   IDs, URLs and columns drift (Part 4.1).
4. Settle the open decisions with the owner before building (Part 5.5 shows
   the format used for 3.1, Part 6.4 the one used for 2.4; Phase 4's are
   settled in Part 7.5).
5. When done, follow "After each item" at the end of Part 3.

Figures quoted in Parts 1–2 are as of 2026-10-26 unless dated otherwise; Part 5
was re-verified on 2026-11-08.

**Goal.** Give French citizens the clearest possible, independently computed view
of how public money is raised, spent and managed — surfacing what is published
but buried (in annexes, PDFs, sub-sector tables, other portals), and comparing
what the State *promised* with what it *delivered*.

**How every data source below was vetted.** Each one was queried live on
2026-10-26 and a sample was downloaded and decoded (exact queries in the
appendix). Status legend:

- ✅ **Verified** — API/file reachable, sample decoded, coverage and fields
  confirmed, usable as an automated pipeline input.
- ⚠️ **Usable with caveats** — works, but a stated limitation shapes how it may
  be used.
- ❌ **Rejected / deferred** — unreachable, stale, or not machine-readable.

---

## Guiding principles

1. **Credibility before reach.** One misleading label lets critics dismiss the
   whole site. Every number must survive a hostile fact-check; Phase 0 exists
   for that reason.
2. **Verdicts only against a yardstick.** Say plainly whether a figure is more,
   less or comparable, name the yardstick and show both figures (rules: section 8
   of the lens redesign spec, and `/methodologie`). Never say whether spending
   more is right, and never editorialise about parties or people. Replaces
   "Neutral facts, not verdicts" (owner, 2026-12-30).
3. **Official primary sources first.** Third-party compilations (GTED, the DECP
   consolidation) are allowed only when labelled as such on screen.
4. **Automated, with one declared exception.** Everything is fetched by the
   pipeline. The only manual input allowed is a one-time backfill of archival
   files that cannot be scripted (see 3.2), committed with their source URLs.
5. **Ratios *and* euros per person.** Ratios for comparison; € per inhabitant
   (constant euros) so a citizen can relate to the number.

---

## Part 1 — Data-source verification results

### 1.1 Summary

| # | Source | Status | Unlocks |
|---|--------|--------|---------|
| S1 | Eurostat `gov_10a_exp` — COFOG level 2 × transaction | ✅ | True overhead KPI, pension isolation (GF1002), investment by function, peers, data to 2024 |
| S2 | Eurostat `gov_10a_main` — sub-sector accounts | ✅ | Deficit split State / local / social security, 1995–2025 |
| S3 | Eurostat `gov_10a_taxag` — tax burden | ✅ | Prélèvements obligatoires vs EU peers |
| S4 | Eurostat `gov_10dd_ggd` — debt structure | ⚠️ | Who holds French debt (non-residents, Banque de France) — France only from 2020 |
| S5 | OECD Revenue Statistics `DF_RSOECD` | ✅ | Tax-to-GDP 1965–2024 incl. UK and OECD average |
| S6 | OECD GaaG `DF_GOV_EMPPS_REP_2025` | ✅ | Public employment share vs peers, 2007–2023 |
| S7 | data.economie.gouv.fr — PAP/RAP performance indicators | ✅ | The State's own targets vs results, per programme |
| S8 | Eurostat EDP notification tables (PDF) | ⚠️ | Government's *planned* deficit/interest vs outturn |
| S9 | OFGL `data.ofgl.fr` — local-authority accounts | ✅ | "Ma commune / mon département / ma région" |
| S10 | DECP consolidated (data.gouv.fr) — public procurement | ⚠️ | Single-bid rate, no-competition procedures, supplier concentration — **not** amounts |
| S11 | OpenFisca-France | ✅ | "Where do *my* taxes go" archetype households |
| S12 | HATVP — lobbying register & declarations | ⚠️ | Lobbying activity targeting finance bills |
| S13 | Jaune "effort financier en faveur des associations" | ⚠️ | Per-recipient State subsidies to associations |
| S14 | AFA / SSMSI probity offences | ⚠️ | Context only: recorded corruption-type offences |
| S15 | PLF credits by destination (mission/programme/action) | ⚠️ | Voted credits — latest vintage on the portal is PLF 2025 |
| — | Rejected: Cour des comptes recommendations, DGAFP headcount, AFT, PLRG, ONDAM tabular | ❌ | See 1.3 |

### 1.2 Source details

#### S1 — Eurostat `gov_10a_exp` (government expenditure by function) ✅
- **Endpoint:** `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp`
  (JSON-stat 2.0, no key). Dataset updated 2026-10-21.
- **Coverage verified:** France 1995–2024, COFOG level 2 (e.g. `GF0103`,
  `GF0901`, `GF1002`), by transaction: `TE` total expenditure, `D1` compensation
  of employees, `P51G` investment. Peers DE/IT/ES/NL/SE + `EU27_2020` average.
  **No UK** (post-Brexit) — keep OECD for UK where needed.
- **Sample (France 2024, € bn):** total expenditure 1,671.8; compensation of
  employees 362.1; GF01 compensation 47.6; GF1002 old-age expenditure 392.0
  (23.4 % of all public spending).
- **Key finding for Phase 0:** of the 362 bn public wage bill, education is
  28.7 %, health 19.3 %, general public services only 13.1 % (public order 10.1 %,
  social protection 8.9 %, defence 5.9 %). The current "Coût administratif" KPI
  (= total D1 / total spending, 21.5 %) therefore counts teachers and nurses as
  overhead. *(Fixed in 0.1: renamed "Part de la masse salariale publique".)*
- **Unblocks** (`known-gaps.md`): pension isolation (GF1002 vs all of GF10);
  investment peers (P51G is present for all peers); COFOG past 2023 without the
  INSEE→OECD stitch; finer functional detail for all KPIs.

#### S2 — Eurostat `gov_10a_main` (main aggregates by sub-sector) ✅
- Same API. `sector` = `S13` (all), `S1311` (central government), `S1313`
  (local), `S1314` (social security); `na_item` = `B9` (balance), `TE`, `TR`,
  `D41PAY` (interest payable — verified: FR 2.2 % GDP vs DE 1.1 % in 2025,
  1995–2025, peers available → also gives `debt_service` the peers that
  `known-gaps.md` B lists as unconfirmed).
- **Coverage verified:** 1995–2025.
- **Sample (2025, € bn):** general government −151.6 = central government
  −130.3, local −15.6, social security −5.8. The deficit is overwhelmingly the
  State's — a fact rarely shown.

#### S3 — Eurostat `gov_10a_taxag` (tax burden) ✅
- `sector=S13_S212`, `unit=PC_GDP`, `na_item=D2_D5_D91_D61_M_D995`
  (taxes + net social contributions).
- **Sample 2024:** FR 45.3 %, DE 40.9 %, IT 42.3 %.
- Note: higher than OECD's figure (S5) because definitions differ (imputed
  contributions, EU taxes). Pick one per chart and say which.

#### S4 — Eurostat `gov_10dd_ggd` (structure of government debt) ⚠️
- Debt by holder (`sector2`: `S2` rest of world, `S121` central bank, …), by
  maturity, by instrument.
- **Sample 2025, % GDP:** total 115.6, held by non-residents 62.8, by the
  Banque de France 19.1. Germany: 63.5 / 32.6 / 12.4.
- **Caveat:** France's holder breakdown starts only in **2020** (DE from 1995).
  Fine for a "who owns the debt" snapshot, not for a long series.
- Does **not** give the inflation-indexed share (that is AFT-only, see 1.3).

#### S5 — OECD Revenue Statistics ✅
- `https://sdmx.oecd.org/public/rest/data/OECD.CTP.TPS,DSD_REV_COMP_OECD@DF_RSOECD,/{AREAS}.TAX_REV.S13._T._T.PT_B1GQ.A`
  (7 dims: REF_AREA.MEASURE.SECTOR.STANDARD_REVENUE.CTRY_SPECIFIC_REVENUE.UNIT_MEASURE.FREQ).
- **Coverage verified:** 1965–2024, all 7 peers **including GBR** + `OECD_REP`
  average. Also splits by sub-sector and by tax type (`STANDARD_REVENUE`).
- **Sample 2024 tax-to-GDP:** FRA 43.5, DEU 38.0, ITA 42.8, SWE 41.4,
  NLD 38.5, ESP 36.7, GBR 34.4, OECD 34.1.
- Same host/rate limit as the existing `fetchers/oecd.py`.

#### S6 — OECD Government at a Glance: public employment ✅
- `OECD.GOV.GIP,DSD_GOV@DF_GOV_EMPPS_REP_2025`, `MEASURE=EMPG`,
  `UNIT_MEASURE=PT_EMP` (share of total employment).
- **Coverage verified:** 2007–2023, all peers.
- **Sample 2023:** FRA 20.7 %, DEU 11.5, NLD 12.3, ITA 13.7, ESP 15.3,
  GBR 17.1, SWE 28.2.
- The same dataflow family also lists `DF_GOV_PPROC_2025` (procurement as % of
  GDP) and `DF_GOV_INT_2025` — not sampled; check before use.

#### S7 — State performance indicators (PAP / RAP) ✅
The single most direct accountability source: every budget programme publishes
objectives, indicators, a **target** and the **result**.
- Portal: `https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/…`
  (OpenDataSoft, Licence Ouverte v2.0).
- Datasets verified:
  - `performance-atteinte-de-la-cible-generale-du-budget-de-l-etat-depuis-2007`
    — 18 rows, one per year 2007–2024: share of indicators with target met /
    improved / not improved / not reported.
    **Sample:** target met 41.8 % (2007), peak 46.3 % (2019), **38 % (2024)**;
    *not reported* 20–29 % every year.
  - `performance-execution-et-atteinte-de-la-cible-du-budget-de-l-etat-jusqu-au-niveau-sous-indicateur`
    — 6,338 rows, 2022–2024, per sub-indicator: mission, programme, objective,
    indicator, unit, `cible`, `execution`, `atteinte_de_la_cible`.
  - `performance-de-la-depense-rap-2025` (updated 2026-06-04) — 2,140 rows with
    `exec_2023`, `exec_2024`, `2025_cible`, `exec_2025`, `atteinte_de_la_cible_2025`,
    `2026_cible`. **Sample:** 684 target met, 338 improved, 623 no improvement,
    292 not reported, 139 not retained, 64 blank.
  - `plf-2025-performance` (PAP: 2022–2023 results, 2024–2027 targets).
- **Caveats:** dataset IDs and column names change every vintage (e.g.
  `exec_2025`) → discover via catalog search and normalise per vintage. Don't
  compare the RAP 2025 share (684/2140 = 32 %) with the 2007–2024 series until
  the denominator is computed the same way.
- Example row (Justice, P166): "Nombre d'affaires traitées par magistrat",
  target 1,040, result *non renseigné* — the gaps are themselves informative.
- **Re-verified 2026-11-08 — see Part 5.2.** Corrections to the list above:
  `performance-de-la-depense` (no year in its id) is the **RAP 2024**; the
  summary series still stops at 2024; the denominator question is solved
  (Part 5.3).

#### S8 — Eurostat EDP notification tables ⚠️
Twice a year (April, October) the government reports its deficit and debt to
Eurostat **including its own plan for the current year**.
- Current files are linked from
  `https://ec.europa.eu/eurostat/web/government-finance-statistics/excessive-deficit-procedure/edp-notification-tables`
  (per-country PDF, e.g. `FR-2026-10.pdf`, 12 pages; URL contains a file id →
  scrape the page for the link).
- **Sample, Table 1 (October 2026, € bn):** deficit 2022–2025 actual
  −125.9 / −151.9 / −169.1 / −151.6; **2026 planned −153.7**; interest (D41)
  65.7 in 2025 → **78.3 planned 2026**; debt 3,460.1 → 3,623.7 planned. Same
  table gives the sub-sector split and GFCF. Text extracts cleanly with
  `pdfplumber` (fixed template).
- **Caveat:** older notifications are on CircaBC, whose API returned
  **401 (auth required)**. Going forward the pipeline can capture each new
  notification automatically; backfilling history needs a one-time manual
  download via the CircaBC web UI, committed to the repo with source URLs
  (principle 4). *2026-12-13: the Wayback Machine holds copies of nearly
  all French PDFs since 2008, and many planned columns are empty — see
  Part 8.2.*
- **Why it matters:** "planned in April vs. final outturn" is a sourced,
  structured measure of forecast reliability — no hand-typed numbers.

#### S9 — OFGL local-authority finances ✅
- `https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/{id}` (OpenDataSoft,
  Licence Ouverte v2.0, updated 2026-07-28).
- Datasets: `ofgl-base-communes` / `-consolidee` (2018–2025),
  `ofgl-base-departements` and `ofgl-base-regions` (2012–2025), `ofgl-base-gfp`
  (intercommunalités, 2018–2025), plus dotations, fiscalité (`rei`).
- Fields include `agregat` (≈50 aggregates: encours de dette, frais de
  personnel, dépenses d'équipement, épargne brute, impôts locaux…), `montant`,
  **`euros_par_habitant`**, `ptot`, and peer-grouping fields
  (`tranche_population`, `rural`, `montagne`, `touristique`, `qpv`) — like-for-like
  comparison is built in.
- **Volume test:** CSV export of 4 aggregates × every commune for 2024 =
  139,728 rows, 10.5 MB, 14 s (`/exports/csv` with `select` + `where`). The full
  base is ~2.6 M rows/year — always filter server-side.
- **Sample (Lyon, consolidated, 2025):** debt 730 €/hab, staff costs 808 €/hab,
  capital spending 308 €/hab, gross savings 166 €/hab.

#### S10 — DECP public procurement (consolidated) ⚠️
- data.gouv.fr dataset `608c055b35eb4e6ee20eb325` "DECP consolidées (format
  tabulaire)" — community consolidation (code: `ColinMaudry/decp-processing`),
  refreshed daily, Licence Ouverte v2.0. `decp.parquet` 250 MB (CSV 2.6 GB).
- **Verified:** 3.32 M rows (1.85 M distinct `uid` — rows include contract
  modifications; filter `donneesActuelles`), contracts 2018–2026, 67 columns
  incl. `offresRecues`, `procedure`, `acheteur_*`, `titulaire_*`, `codeCPV`,
  `montant`, anomaly flags.
- **Bid count fill rate:** < 1 % (2018–19), 14–20 % (2020–23), **79 % (2024),
  82 % (2025)**. Among filled: single-bid share **24.7 % (2024), 23.7 % (2025)**.
- **Hard caveat — amounts:** summing `montant_rationalise` gives ~685 bn € for
  2025, several times total French procurement: amounts are framework
  *ceilings*, not spend. 101 k rows flagged `suspect`, 33 k `aberrant`.
  ⇒ Use for **rates and counts** (single-bid, no-competition procedures, buyer
  categories), **never** for euro totals.
- Third-party consolidation of official data → label it on screen.

#### S11 — OpenFisca-France ✅
- Public API `https://api.fr.openfisca.org/latest/` (running openfisca-france
  175.0.45; PyPI has 176.1.6). 2,777 variables.
- **Sample:** single person, `salaire_de_base` 36,000 € (2025) →
  `impot_revenu_restant_a_payer` = −1,495 € (income tax due).
- **Caveats:** variable names change between versions (`irpp` no longer
  exists) and some are monthly-only (`salaire_net`) → pin a version. Don't call
  the public API from the browser; pre-compute archetype households in the
  pipeline with the pinned package. Check the package licence before bundling
  (not verified this session).

#### S12 — HATVP open data ⚠️
- `https://www.hatvp.fr/livraison/opendata/liste.csv` — 13,065 published
  declarations (interests/assets) of elected officials and senior officials.
- `https://www.hatvp.fr/agora/opendata/agora_repertoire_opendata.json` —
  139 MB lobbying register, 4,105 organisations, per-year spend bands and
  declared actions (`objet`, `decisionsConcernees`, `reponsablesPublics`).
- **Sample:** 8,468 declared lobbying actions mentioning a finance bill
  (PLF/PLFSS) since 2019, by 1,060 organisations, ~1,000–1,500 per year.
- **Caveats:** matching actions to specific tax measures is free-text; spend is
  in bands. Licence not confirmed this session. Declarations of individuals are
  out of scope for a fiscal dashboard (privacy and neutrality); use the lobbying
  register in aggregate only.

#### S13 — State subsidies to associations (jaune budgétaire) ⚠️
- `plf25-donnees-de-l-annexe-jaune-effort-financier-de-l-etat-en-faveur-des-associations`
  — per recipient: programme, SIREN, name, amount, purpose, commune.
- Older vintages exist (PLF 2020–2023). Dataset IDs differ per year; SIREN is
  sometimes `NR CHORUS`. Good for a searchable "who receives what" table.

#### S14 — AFA / SSMSI probity offences ⚠️
- `atteintes-a-la-probite-dans-les-decisions-de-justice-donnees-nationales-agregees-2021-2025`
  (355 rows) and `ssmsi-afa-atteintes-a-la-probite0` (by département: corruption,
  embezzlement of public funds, prise illégale d'intérêts, favouritism…).
- Small counts, many masked (`<5`). Context panel only, not a KPI.

#### S15 — Voted credits by destination ⚠️
- `plf25-depenses-2025-selon-destination` (2,404 rows: ministry, mission,
  programme, action, AE, CP), with earlier vintages back to 2020.
- **Caveat:** no PLF/LFI 2026 credits dataset on the portal as of 2026-10-26
  (only "budget vert"). Voted-vs-executed by mission is therefore not reliably
  automatable yet; the existing monthly execution covers totals only.

### 1.3 Rejected or deferred

| Source | Result of check | Decision |
|--------|-----------------|----------|
| Cour des comptes — recommendations follow-up | data.gouv dataset covers 2015 – May 2018 only; the annual follow-up report is PDF | ❌ Not automatable. Possible later as a small curated table. |
| DGAFP headcount series (data.gouv) | Last updated 2018–2019 | ❌ Use OECD S6 instead |
| AFT (aft.gouv.fr) — indexed debt share, avg. maturity, issuance rates | Site returns 403 to automated requests; not verified | ❌ Deferred. Eurostat S4 covers holders/maturity buckets. |
| PLRG (final execution by mission) | `plrg-2024`, `…-plrg-2025` still contain only a PDF notice | ❌ Confirms `known-gaps.md` |
| ONDAM voted vs realised | No tabular source found | ❌ Use S2 (`S1314`) + COFOG GF07 instead |
| Jaune "personnels des cabinets ministériels" | Only 2015–2018 vintages on the portal | ❌ Stale |
| Past PLF macro forecasts | Only in PDFs (Rapport économique, social et financier) | Replaced by S8 (EDP planned figures) |

---

## Part 2 — Phased plan

Effort: **S** ≤ 1 session, **M** 2–3 sessions, **L** 4+ sessions. Each item lists
acceptance criteria; per `CLAUDE.md`, methodology/source text changes need the
processor **and** a regenerated `backend/data/output/*.json` on the VPS.

### Phase 0 — Credibility fixes (S, do first)

| # | Item | Files | Done when |
|---|------|-------|-----------|
| 0.1 | Rename "Coût administratif" → "Part de la masse salariale publique"; rewrite explainer to say it includes teachers, health staff, police (Eurostat split above). Replaced by a real overhead KPI in 1.2. | `frontend/src/data/registry.ts`, `backend/processors/kpi_overhead.py` (kpi_name/methodology) | No on-screen text calls total D1 "administrative" ✅ 2026-11-04 |
| 0.2 | "Dépenses productives": state the value judgement in the explainer (education & health excluded by convention), or rename "Part des dépenses d'infrastructure et d'affaires économiques" | `registry.ts`, `processors/kpi_allocation.py` | Explainer names what is excluded and why ✅ 2026-11-04 — then renamed "Affaires économiques, environnement et logement" (the COFOG function names), polarity neutral |
| 0.3 | Fix overview intro: "depuis 1995 … comparés à la moyenne de l'OCDE" is true for 3/10 KPIs → "lorsque c'est possible" | `frontend/src/pages/Overview.tsx` | Intro claim matches data ✅ 2026-11-04 |
| 0.4 | Show the country peers already computed (DEU, ESP, GBR, ITA, NLD, SWE), not only OECD avg; France highlighted, peers muted, toggle per country | `frontend/src/data/adapters.ts` (`oecdSeries` keeps only `OECD_AVG`), `components/TimeSeriesChart.tsx` | Overhead, productive, deficit, debt charts can show each peer ✅ 2026-11-04 |
| 0.5 | Methodology page lists all sources behind displayed KPIs — today it names only INSEE, OECD, GTED; add Urssaf (`wage_ratio`) and data.economie.gouv.fr (`monthly_execution`). France Travail is fetched but unused (orphaned, see `known-gaps.md` A) — don't list it | `frontend/src/pages/Methodology.tsx` | Every source feeding a visible KPI is named ✅ 2026-11-04 |
| 0.6 | Chart tooltips/axes formatted with units (%, Md€, ×) in fr-FR | `TimeSeriesChart.tsx`, `data/format.ts` | No raw unformatted floats in tooltips ✅ 2026-11-04 |

### Phase 1 — Eurostat & OECD foundation (M)

| # | Item | Data | Done when |
|---|------|------|-----------|
| 1.1 | New `fetchers/eurostat.py` (JSON-stat decoder, cache raw per PRD §12.3) for S1–S4; peers DE/IT/ES/NL/SE + EU27 (`EU27_AVG`, label "Moyenne UE à 27"; see 4.2 on averages) | S1–S4 | Raw cached; `meta.json` shows step `ok` ✅ 2026-11-08 (raw verified locally; S3 not fetched — 1.5 uses S5, so it would be an orphaned input) |
| 1.2 | **True overhead KPI**: compensation in GF01 (general public services) ÷ total expenditure, France vs peers, 1995–2024; optionally "wage bill by function" stacked view | S1 | New `kpi_admin_overhead.json` with peers; keep `overhead_rate` (already "Part de la masse salariale publique" since 0.1) ✅ 2026-11-08 — "Masse salariale des services généraux"; optional stacked view not built |
| 1.3 | **Pensions isolated**: GF1002 (old age) as % of spending and % GDP vs peers; re-base "Protection sociale vs investissement" on P51G from Eurostat with peers | S1 | Closes known-gaps B "pension/investment peers ❌" ✅ 2026-11-08 — new `kpi_pensions.json`; `pension_investment` re-based on Eurostat GF10 / P51G for France and peers |
| 1.4 | **Who runs the deficit**: balance by sub-sector (State / local / social security), € bn and % GDP, 1995–2025 | S2 | New KPI under Soutenabilité ✅ 2026-11-08 — `kpi_deficit_subsector.json` |
| 1.5 | **Tax burden** (prélèvements obligatoires) vs peers + OECD avg (`OECD_REP` is a true OECD aggregate — the only series that may be labelled "Moyenne OCDE"; give it its own key, not `OECD_AVG`), 1965–2024 | S5 (or S3) | New KPI, one definition, named on chart ✅ 2026-11-08 — verified on the VPS; `kpi_tax_burden.json`, OECD definition named in explainer and methodology |
| 1.6 | **Who holds the debt**: non-residents / Banque de France / domestic, 2020–2025 | S4 | Detail panel on the debt KPI ✅ 2026-11-08 — `debt_holders` block in `kpi_sustainability.json`, France only |
| 1.7 | **Public employment** share vs peers, 2007–2023 | S6 | New KPI under Efficacité ✅ 2026-11-08 — verified on the VPS; `kpi_public_employment.json`; the dataflow publishes no OECD aggregate, so no average line |
| 1.8 | Peers for `debt_service` (interest payable, % GDP) | S2 `D41PAY` | Closes known-gaps B "debt_service ⚠️ unconfirmed" ✅ 2026-11-08 — KPI kept as interest / revenue: peers = D41PAY / TR |
| 1.9 | Decide fate of the INSEE+OECD COFOG stitch once Eurostat is wired (Eurostat runs 1995–2024 on one basis) | S1 | `runtime-discoveries.md` entry recording the decision ✅ 2026-11-08 — stitch retired: all COFOG KPIs on Eurostat for France and peers (Session H) |

### Phase 2 — Citizen framing (M)

| # | Item | Done when |
|---|------|-----------|
| 2.1 | **€ per inhabitant, constant euros** on every euro-denominated KPI: wire the orphaned `cpi` (monthly → annual average) and an INSEE population series (resolve via the idBank resolver) | Toggle "% du PIB / € par habitant (euros 2025)" on detail pages ✅ 2026-11-12 — 7 KPIs (deficit + debt, deficit by sub-sector, debt interest, pensions, health spending, tax burden, tax expenditure), France only, from 1996; `per_capita` block in each payload, `?vue=habitant`; live on the VPS the same day |
| 2.2 | **"Où vont 1 000 € de dépense publique"** — COFOG level-1/2 breakdown of 1,000 € (S1), with year selector and peer comparison | New page; numbers reconcile to S1 totals ✅ 2026-12-29 |
| 2.3 | **"Mes impôts"** — 6–10 archetype households (single minimum wage, median couple with 2 children, retiree, high earner…) computed with pinned OpenFisca in the pipeline; each household's direct taxes split by COFOG shares | Static JSON, no runtime call to the public API; archetypes and assumptions documented |
| 2.4 | **Data-driven context sentences** per KPI: historical rank ("plus haut depuis 1996"), peer rank ("1er sur 7"), 10-year change — generated by processors, not hand-written | Every KPI card shows one auto sentence ✅ 2026-11-14 — 14 of 16 cards (not performance, monthly_execution), also under the detail headline in the ratio view; facts in a `context` block of each payload, worded in `format.ts` (Part 6) |
| 2.5 | **Interest vs ministries**: debt interest (S2 `D41PAY`, S8 planned) next to the voted credits of the largest missions (S15). Interest per inhabitant already exists (2.1: `per_capita` in `kpi_debt_service.json`) | Chart with source per bar; 2026 marked "prévision du gouvernement" |

### Phase 3 — Accountability: promises vs results (M–L)

| # | Item | Data | Done when |
|---|------|------|-----------|
| 3.1 | **Tableau de bord de la performance de l'État** (brief in Part 5): share of targets met per year since 2007 (incl. "non renseigné"); drill-down by mission → programme → indicator with target vs result; filter "objectifs manqués", "non renseignés" | S7 | Fetcher discovers yearly vintages via catalog search; per-vintage column normalisation tested; consistent denominator documented ✅ 2026-11-09 — `kpi_performance.json` (official series only, 2007–2024) + `performance_detail_YYYY.json` 2022–2025, page `/performance` |
| 3.2 | **Prévisions vs réalité**: for each year, the deficit/interest/debt the government planned (April EDP notification) vs final outturn; forecast error in pp of GDP | S8 | Auto-capture new notifications; one-time archive backfill committed with URLs; parser tests on ≥ 3 vintages ✅ 2026-12-15 — `kpi_forecast_errors.json`, errors 2008–2023 (April plan, else October; none published for 2024–2025), archive `backend/data/archive/edp_fr.json` (35 notifications), Session M |
| 3.3 | **Factual timeline bands** on long series: crises (2008, 2020), governments and finance ministers with dates — same treatment for every government | Static, sourced list (Légifrance/gouvernement.fr dates) | Bands toggleable; no colour coding by party |
| 3.4 | Monthly execution: add same-month-last-year line and, when the LFI credits dataset exists for the year, the voted annual total | existing + S15 | Shows "à fin mars, X % des dépenses votées" when data allows |

### Phase 4 — Local finances: départements, régions, then "Ma commune" (L)

Reordered 2026-11-29 (brief and decisions: Part 7). Départements and régions
ship first; communes are a second delivery. No comparison between
territories in either (moved to "Later" below).

| # | Item | Done when |
|---|------|-----------|
| 4.0 | Raw-cache pruning: `save_raw` keeps the last 3 dated files per source | Older copies deleted on write; undated files untouched; VPS cleaned once ✅ 2026-11-29 (VPS raw 123 → 105 MB) |
| 4.1 | Fetcher for the OFGL **consolidated** départements and régions bases — 8 aggregates, all years, one export each | Raw cached; `meta.json` shows the step `ok` ✅ 2026-11-29 |
| 4.2 | Processor: one JSON per level, 8 series in € per inhabitant plus "durée de désendettement" (debt ÷ gross savings); each series starts when the entity exists in its current form (Part 7.3) | Every département 2012–2025 and région 2016–2025, breaks and special entities noted ✅ 2026-11-29 (97 + 17 entities) |
| 4.3 | Page "Finances locales": pick a département or a région, see its series with the debt-repayment period as the headline | Mobile-friendly; OFGL named on Methodology and in the footer ✅ 2026-11-29 |
| 4.4 | Communes: fetcher (OFGL communes consolidée, CSV gzipped) + postcode base; processor sharded by département + search index | Raw < 100 MB; one file per département |
| 4.5 | Search-by-commune page (name or postcode), 2018–2025 series, same template as 4.3 | Works for any of ~35 k communes; mobile-friendly |

### Phase 5 — Procurement & integrity (M)

| # | Item | Data | Done when |
|---|------|------|-----------|
| 5.1 | **Concurrence dans la commande publique**: single-bid share and "sans publicité ni mise en concurrence" share by year (2024+ only, where `offresRecues` ≥ ~80 % filled), by buyer category and by département | S10 (DuckDB over the parquet, weekly) | Counts only; fill rate displayed next to every rate; no euro totals ✅ 2026-12-18 |
| 5.2 | Buyer lookup: a named buyer's single-bid share next to similar buyers (min. contract threshold to avoid noise; no ranking, owner 2026-12-29). Brief: Part 11 | S10 | Methodology explains thresholds and the third-party consolidation |
| 5.3 | **Lobbying on finance bills**: declared actions targeting PLF/PLFSS per year, by organisation category | S12 | Aggregate only; licence confirmed first |
| 5.4 | Searchable table of State subsidies to associations | S13 | Per-recipient, per-programme |
| 5.5 | Probity context panel (offences by département, 2021–2025) | S14 | Clearly labelled as context, not performance |

### Phase 6 — Reach & reuse (S–M, can run in parallel)

| # | Item | Done when |
|---|------|-----------|
| 6.1 | CSV download for every chart + stable permalinks per KPI/territory | Download button on each detail page |
| 6.2 | Per-KPI Open Graph image (latest value + sparkline) | Sharing a KPI link shows its own card |
| 6.3 | Prerender routes at build time (SPA is otherwise near-invisible to search engines) | `curl` of a KPI URL returns its title and figure in HTML |
| 6.4 | "Quoi de neuf" changelog generated from `meta.json` diffs + RSS feed | Feed updates when the cron publishes new data |
| 6.5 | Embeddable chart iframe for journalists | `/embed/kpi/<slug>` route |
| 6.6 | Accessible data table under each chart | Screen-reader users can read every value |

### Later — ideas for once Phases 0–6 are done

Not scheduled. Each was deliberately left out of an earlier item; the
reason and the data needed are kept here so it can be picked up later.

| # | Idea | Why deferred / what it needs |
|---|------|------------------------------|
| L.1 | **Compare a commune with similar communes**: median of its population band (OFGL `tranche_population`, 11 bands), optionally filtered by `rural` / `montagne` / `touristique` with a minimum group size (e.g. 30) | Owner, 2026-11-29: not needed for the first delivery. Medians must be computed by the processor (OFGL does not publish them); band 10 has only 42 communes. Principle 2: medians, never a ranking |
| L.2 | **Compare a département** with the median of its population band (`dep_tranche_population`, 5 bands) or of its `dep_status` (rural / urbain) | Same decision. ~95 départements: groups of 15–30 |
| L.3 | **Special cases inside comparisons**: Paris (commune + département since 2019), Métropole de Lyon, the three CTUs (Corse, Guyane, Martinique), Mayotte, overseas communes (129, own tax system) — exclude from medians, keep their page with a note | Only matters once L.1/L.2 exist |
| L.4 | **Link merged communes to their predecessors** (communes nouvelles) with INSEE's commune history (COG), so a 2019 merger shows 2018 too | 589 codes disappeared 2018→2025; 4.4 starts each series at the commune's creation |
| L.5 | **Régions 2012–2015 on today's map** by summing the predecessors (OFGL already files them under the new code, Part 7.3) | Owner, 2026-11-29: régions start in 2016 |

---

## Part 3 — Suggested order

1. ~~**Phase 0** in full (one session) — protects everything else.~~ ✅ 2026-11-04
2. ~~**1.1–1.4** — one Eurostat fetcher closes most of `known-gaps.md` and gives
   the honest overhead KPI.~~ ✅ 2026-11-08, with the rest of Phase 1.
3. ~~**3.1** (performance scorecard) — highest accountability value per
   effort; data is clean and official. Brief: Part 5.~~ ✅ 2026-11-09
4. ~~**2.1**~~ ✅ 2026-11-12. ~~**2.4**~~ ✅ 2026-11-14.
5. ~~**Phase 4, départements and régions** (4.0 → 4.3)~~ ✅ 2026-11-29,
   Session L.
6. ~~**3.2** (forecasts vs outturn, brief: Part 8)~~ ✅ 2026-12-15, Session M.
   ~~**5.1** (competition in public procurement, brief: Part 9)~~ ✅
   2026-12-18, Session N.
7. The owner's priorities (2026-12-18), easiest first. Each needs a brief
   (format of Parts 8–9) and the owner's decisions before building.
   1. ~~**2.2** ("Où vont 1 000 € de dépense publique", brief: Part 10)~~ ✅
      2026-12-29, Session O.
   2. ▶ **NEXT — 5.2** (procurement buyer lookup, S–M, brief: Part 11). DECP
      is already fetched (5.1); the aggregate gains a per-buyer count.
      Every decision is settled (11.5); one of them also changes 5.1.
   3. **2.5** (debt interest vs the largest missions' credits, M). Needs
      S15, whose latest vintage was PLF 2025 on 2026-10-26 (re-check
      whether 2026 credits are out), and the planned interest from S8.
   4. **2.3** ("Mes impôts", L). OpenFisca pinned in the pipeline,
      archetype households; reuses 2.2's breakdown of spending by
      function, so it comes after 2.2.
8. **Communes** (4.4 → 4.5, brief: Part 7.8) — postponed by the owner on
   2026-11-29, and again on 2026-12-18 (hard data problem); re-run 7.9
   before starting.
9. The rest of Phases 2, 5 and 6.
10. **6.1** (CSV download for every chart, S) — a nice-to-have, kept for
    the very end (owner, 2026-12-18). Frontend only: every chart already
    has its data in the page. Permalinks mostly exist (`/kpi/<slug>`,
    `?vue=habitant`, the territory picker on "Finances locales"): check
    what is missing.

Phases group work by theme; this list sets the order. Phase 2 cannot be done in
one block yet: 2.5 needs S8 (the source of 3.2) and S15 (latest vintage PLF
2025), and 2.3 needs OpenFisca (heavy). 2.2 and 2.4 are self-contained.

After each item: tick it in this file (append "✅ YYYY-MM-DD" to its "Done
when" cell), update `known-gaps.md` (remove closed gaps, add new ones), append
a session entry to `runtime-discoveries.md` (Session J, K, … — Session H was
Phase 1, Session I item 3.1, Session J item 2.1, Session K item 2.4,
Session L items 4.0–4.3, Session M item 3.2, Session N item 5.1,
Session O item 2.2, Session P the monthly revenue fix, Session Q the
front-end redesign, Session R the lens redesign; next: Session S), update the README's KPI table if a KPI was added, and move the
"▶ NEXT" marker above.

---

## Part 4 — Implementation guide

### 4.1 Re-verify before building
Each source was checked once, on 2026-10-26. Before implementing an item, re-run
its appendix query and confirm: HTTP 200, the same dimensions/columns, and a
recent last period. Known drift points:
- data.economie.gouv.fr publishes a **new dataset ID per budget vintage**
  (`plf-2025-performance`, `performance-de-la-depense-rap-2025`, …) with
  year-stamped column names (`exec_2025`, `2026_cible`). Discover the newest
  vintage via the catalog search
  (`…/api/explore/v2.1/catalog/datasets?where=search("performance")&limit=100&select=dataset_id`)
  and normalise columns per vintage.
- OECD dataflow IDs carry an edition suffix (`…_2025`); update when the next
  Government at a Glance edition ships (PRD §12 constraint 2).
- INSEE revises recent years at each release (2026-11-12: deficit 2024
  −5.79 → −5.76 % of GDP, 2025 added). Refreshing a fixture can therefore
  break a frontend test that hard-codes a value (`adapters.test.ts` does for
  the 2024 deficit): update the expected value and note the revision in the
  session entry; it is not a bug.
- If a source fails re-verification, record it in `known-gaps.md` §C and skip
  the item rather than working around it.

### 4.2 Backend conventions (follow existing code)
- **Fetchers** (`backend/fetchers/*.py`): `requests.get(..., headers=DEFAULT_HEADERS, timeout=...)`
  using `DEFAULT_HEADERS` from `fetchers/__init__.py`; call
  `save_raw("<source>", data)` **before** any processing (writes
  `data/raw/<source>_<YYYY-MM-DD>.json`, PRD §12 constraint 3, and deletes
  older copies of that source beyond the newest `RAW_KEEP` = 3). For
  OpenDataSoft portals (data.economie.gouv.fr, data.ofgl.fr) reuse
  `fetch_ods_records(base, dataset_id)` for small datasets; the records endpoint
  pages 100 rows at a time and does not suit large pulls (OFGL communes: millions of rows) — use
  `/exports/csv` (or `/exports/json`) with server-side `select`/`where`
  instead. For OECD reuse `_fetch_oecd_csv` in `fetchers/oecd.py` (20 req/min
  limit is already handled there).
- **Processors** (`backend/processors/*.py`): read only cached raw via
  `latest_raw("<source>")`, never re-fetch; deterministic. Write with
  `write_output("kpi_<id>.json", payload)`. Standard payload shape (see
  `frontend/src/data/types.ts` → `StdSeriesKpi`): `kpi_id`, `kpi_name`,
  `description`, `unit`, `source`, `methodology`, `last_updated` (`now_iso()`),
  `france: [{year, value, source?}]`, `peers: {ISO3: [...], OECD_AVG: [...]}`,
  `latest` (`build_latest(france)`). `source` and `methodology` strings are
  shown to users → write them in French.
- **Orchestration** (`backend/run_pipeline.py`): register each fetcher and
  processor with `_run_step("<name>", fn, sources)` in `run_annual` or
  `run_monthly`. `_run_step` is fail-soft; raise `NotImplementedError` to mark a
  step `skipped`.
- **Shared processor helpers** (`processors/__init__.py`): INSEE
  `load_insee_series`, `annual_values`, `year_end_value`; OECD
  `load_oecd_long`, `peer_series`; Eurostat `load_eurostat_long`, `pick`,
  `ratio`, `series_by_country`, `france_and_peers`, `EUROSTAT_PEER_NOTE`;
  € per inhabitant (2.1) `per_capita_block` (amounts in current euros →
  `{base_year, series}` in constant euros of the latest full CPI year),
  `cpi_annual`, `france_values`, `PER_CAPITA_SOURCE`, `per_capita_note`;
  context sentence (2.4) `build_context(france, peers)` → the payload's
  `context` block (call it for every new yearly KPI, beside `build_latest`);
  INSEE units: CNT flows (B9NF, D41, OTE…) and CNA GDP in **M€**, the
  Maastricht debt level (`public_debt_eur`) in **Md€**, population in
  persons, CPI monthly with 2025 = 100 (from 1996);
  output `build_latest`, `write_output`, `now_iso`. Fetchers:
  `fetchers/__init__.py` (`DEFAULT_HEADERS`, `save_raw`, `fetch_ods_records`),
  `fetchers/eurostat.py` (`decode_jsonstat`).
- **Peers naming (implemented, Phase 1):** peers are keyed by ISO3 (`DEU`,
  `GBR`…) plus **at most one average key** per series:
  `OECD_AVG` = unweighted mean of the 6 peers computed by `peer_series`, shown
  as "Moyenne des 6 pays" — **never** label it an OECD average; `EU27_AVG` =
  Eurostat's EU27 aggregate ("Moyenne UE à 27"); `OECD_REP` = OECD Revenue
  Statistics average ("Moyenne OCDE"). Eurostat-based KPIs have 5 peers (no UK)
  and must not store a 5-country mean under `OECD_AVG`. Frontend: key → label
  in `AVERAGES` (`frontend/src/data/adapters.ts`), key → card badge in
  `BADGES` (`components/KpiCard.tsx`) — add both for any new average.
  `KpiView.comparison` is still a single slot; the first KPI needing two
  averages must turn it into a list.
- **Tests:** backend — `cd backend && .venv/bin/python -m pytest -q` (files:
  `test_api.py`, `test_phase1.py`, `test_insee_resolver.py`,
  `test_performance.py`, `test_per_capita.py`; pytest/httpx come
  from `requirements-dev.txt`). For processor tests, copy the `raw_dir` fixture
  in `test_phase1.py` (monkeypatches `processors.RAW_DATA_DIR` /
  `OUTPUT_DATA_DIR` to a temp dir and writes small raw files); processors
  reading INSEE series use the `insee_raw` fixture in `tests/conftest.py`
  (built on the module's `raw_dir`). Frontend — in
  `frontend/`: `npm test` (vitest), `npx tsc -b`, `npm run build`,
  `npm run lint`. **Lint has 11 pre-existing errors** (`no-explicit-any` in
  tests and adapters, `set-state-in-effect` in `Overview.tsx`): don't add any.
- **Dependencies:** pin exact versions in `backend/requirements.txt`.
  New ones implied by this roadmap: `duckdb` (DECP, 5.1), `pdfplumber` (EDP,
  3.2), `openfisca-france` (2.3 — heavy; consider a separate script/venv).

### 4.3 Eurostat JSON-stat decoding (no extra dependency)
The API returns JSON-stat 2.0: `id` (ordered dimension names), `size`
(dimension lengths), `dimension[d].category.index` (code → position) and a
sparse `value` object keyed by the flat row-major index. Decode with:

```python
def decode_jsonstat(d: dict) -> dict[tuple, float]:
    dims, sizes = d["id"], d["size"]
    codes = [sorted(d["dimension"][k]["category"]["index"].items(), key=lambda x: x[1]) for k in dims]
    out = {}
    for flat, v in d["value"].items():
        i, pos = int(flat), []
        for s in reversed(sizes):
            pos.append(i % s); i //= s
        pos.reverse()
        out[tuple(codes[j][p][0] for j, p in enumerate(pos))] = v
    return out  # keys ordered as d["id"], e.g. ('A','MIO_EUR','S13','GF01','D1','FR','2024')
```
Filters are repeated query params (`geo=FR&geo=DE`); `sinceTimePeriod=1995`.

### 4.4 Large / special sources
- **DECP (5.1):** download `decp.parquet` (~250 MB; resolve the current URL from
  the dataset API, it changes daily) weekly at most; query with DuckDB; keep only
  rows with `donneesActuelles = true`; save the computed aggregates (not the
  parquet) as the raw JSON. Report the `offresRecues` fill rate alongside every
  rate; never sum `montant`.
- **EDP (3.2):** scrape the Eurostat EDP page for the `FR-YYYY-MM.pdf` link,
  extract Table 1 (page 2) with `pdfplumber`; numbers use `.` as thousands
  separator (`-153.715` = −153,715 M€). Commit backfilled archive PDFs' extracted
  values (not the PDFs) with their source URLs.
- **OpenFisca (2.3):** variables are versioned; some are monthly-only
  (`salaire_net` must be requested per month). Pin the package version and
  record it in the output's `methodology`.

### 4.5 Frontend wiring for a new KPI
1. Add an entry in `frontend/src/data/registry.ts` (`slug`, theme, unit,
   `unitLabel` saying what the figure is a share of, French title + explainer,
   adapter). Name the KPI after what it measures, not a judgement
   ("productive", "administrative" were both removed in Phase 0). There is no
   good/bad colour: arrows show the direction only (Session Q).
   Then add its question in `frontend/src/data/questions.ts` (sentence,
   visual, limits), every figure and comparison word computed from the data,
   with its **views** (`views`, the first is its home), its **areas**
   (`streams`, empty for the whole budget) and its **yardstick**: leave
   `yardstick` out for the general rule of `data/verdict.ts` (average, else ten
   years earlier), give a function for another one, or `null` when none is fair,
   as for amounts in current euros. A new kind of yardstick must be explained
   on `pages/Methodology.tsx`.
2. Nothing to add in `frontend/src/data/api.ts`: payloads are fetched by name.
3. Put a real pipeline output copy in `frontend/src/fixtures/kpi_<id>.json`
   (used in dev/tests when `VITE_API_BASE` is empty).
4. Non-standard payload → add an adapter in `adapters.ts` and types in
   `types.ts`. Patterns that exist: `KpiView.series` may hold several lines
   (the first, role `france`, drives the card value and sparkline);
   `secondary` is a second chart; `panels` are further charts; any
   `SecondaryBlock` may carry a `note` shown under its title. Give every line
   id of a multi-series chart a colour in `SERIES_COLORS`
   (`components/TimeSeriesChart.tsx`). Examples: `adaptPensions`,
   `adaptDeficitSubsector`, `adaptSustainability` (debt-holders panel).
   A KPI in euros or % of GDP should also get the "€ par habitant" view:
   a `per_capita` block from `per_capita_block` in the processor, then
   `perCapitaView` in its adapter (or `withPerCapita(adaptStandard, …)` in the
   registry); `KpiDetail` shows the toggle when `KpiView.perCapita` is set.
   Set `context: fmtContext(raw.context, unit)` in a custom adapter
   (`adaptStandard` already does); pass `{ value }` for a public balance
   so its extremes read as deficits.
5. Update the KPI counts in `src/data/registry.test.ts` and
   `src/pages/Overview.test.tsx` (20 today).
6. New page → route in `frontend/src/App.tsx` (routes today: `/`,
   `/postes/:id`, `/questions`, `/questions/:slug`, `/indicateurs`, `/kpi/:slug`,
   `/finances-locales`, `/depenses`, `/methodologie`, `/performance`), its
   path in the page-width tests (`e2e/smoke.spec.ts`), and a link to it (header nav
   in `components/AppShell.tsx`, or from a KPI page via `KpiView.drilldown`).
   The only table is the performance drill-down (`pages/PerformanceDetail.tsx`:
   semantic table, stacked cards under 620 px); reuse its pattern. Any new
   source must be named on `pages/Methodology.tsx` and in the footer line of
   `AppShell.tsx`. Fixtures are lazy-loaded (`import.meta.glob` without
   `eager`), so large fixtures don't weigh on the bundle.
7. Fixtures must be real pipeline output. If an input can only be fetched on
   the production server, copy its raw file from the server's
   `backend/data/raw/` into the local `backend/data/raw/` and run the
   processor locally. With `scp`, give each glob as its own source
   (`'host:…/raw/oecd_debt_*.json' 'host:…/raw/oecd_deficit_*.json' …`):
   recent `scp` goes through SFTP, which expands `*` but not `{a,b}`. As of
   2026-11-12 the Mac has every raw input except the monthly ones
   (budget execution, Urssaf, France Travail); INSEE can be refreshed
   locally (`python -m fetchers.insee_idbank_resolver` then
   `python -m fetchers.insee_bdm`).

### 4.6 Environments and shipping
- **Development** happens on the owner's Mac: backend venv `backend/.venv`,
  frontend `npm` in `frontend/`. Eurostat, INSEE and
  data.economie.gouv.fr are reachable from it; **`sdmx.oecd.org` is not**
  (Cloudflare challenge). Do not try to get around it (spoofed user agents
  etc. are refused as bot-check circumvention): fetch or verify OECD data on
  the VPS.
- **Production** is a VPS. How to reach it is deliberately not written in
  this public repo: ask the owner (Claude Code keeps it in its private local
  memory). The commands below run from the repo root on the server.
- **`git pull` on the server:** the server account has no GitHub key. The
  owner pulls themselves, or, when they ask Claude Code to do the server
  steps, `git pull --ff-only https://github.com/Arnobgr/fiscoscope.git main`
  works there (public repo, no key). First check that GitHub really has the
  commits (`git ls-remote origin`): on 2026-11-29 a push believed done had
  not reached it.
- **Backend runs in Docker Compose** (`docker-compose.yml`): service `api`
  (uvicorn on `127.0.0.1:8077` behind nginx → `https://fisc.159-69-91-118.sslip.io`)
  and the one-shot service `pipeline`. The code is baked into the image, so
  after every pull: `docker compose up -d --build api` (rebuilds the image both
  services share). Run the pipeline with
  `docker compose run --rm pipeline --mode annual|monthly|full`, or a single
  step with `docker compose run --rm --entrypoint python pipeline -m processors.<module>`.
  Data lives in `backend/data/` (mounted volume). The API reads the JSON fresh
  per request: no restart after a pipeline run. Check step statuses in
  `backend/data/output/meta.json`. After adding an INSEE resolver rule, run
  `--mode annual` (the resolver only runs there, before the INSEE fetch).
- **Claude Code and the VPS:** its permission classifier blocks SSH to the
  server unless the owner has asked for server steps in the conversation.
  When the owner says to go ahead, it can run the Docker and `curl` steps
  itself; otherwise it gives the owner the commands (prefixed with `!` so they
  run from the Claude Code prompt).
- **Cron** (on the server, not in the repo): monthly `0 3 5 * *`; annual
  `0 4 1 2,6,11 *` (1 Feb, 1 Jun, 1 Nov). Check a new source's release dates
  against this: EDP notifications late April / late October, RAP early June
  (performance summary series updated in July in 2025), OFGL mid-year.
- **Git flow when the owner asks to ship:** commit on `dev` → push `dev` →
  fast-forward `main` to `dev` → push `main` → `git checkout dev`. "Commit"
  alone means commit only. The GitHub repo is now `Arnobgr/fiscoscope`; the
  local `origin` points there since 2026-11-12 (the old URL still redirects).
- **Frontend:** Cloudflare Pages **auto-deploys `main`**
  (`https://fiscoscope.pages.dev`, built with `VITE_API_BASE` pointing at the
  VPS). A frontend that requests a new output file must therefore reach `main`
  only after the VPS has produced that file, or its card shows "Données
  momentanément indisponibles". Safe order for a new KPI: push `dev` → owner
  pulls on the VPS → rebuild, run the step, check with
  `curl https://fisc.159-69-91-118.sslip.io/api/kpi/<name>` → push `main`.

---

## Part 5 — Brief: 3.1 Tableau de bord de la performance de l'État (done)

**Status:** ✅ done and live 2026-11-09 (Session I in `runtime-discoveries.md`, which
records the decisions taken on 5.5 and the answers to 5.6). Kept as the
reference for the performance datasets and as a model brief.

### 5.1 Goal
Every State budget programme publishes objectives and indicators, each with a
**target** set by the administration and a **result**. Show, per year since
2007, the share of indicators whose target was met, missed but improved, missed
without improvement, or not reported — and let a citizen drill down
mission → programme → indicator to see target vs result. Principle 2 applies:
the State's own targets next to the State's own results, no adjectives, no
ranking of ministries.

### 5.2 Data — data.economie.gouv.fr (OpenDataSoft, Licence Ouverte v2.0)
API base: `https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets`.
The attainment category values are identical in all detail datasets:
`cible atteinte`, `amélioration`, `absence amélioration`,
`donnée non renseignée`, `donnée non retenue`, and blank.

| Key | Dataset id | Content (checked 2026-11-08) |
|-----|------------|------------------------------|
| **A** — summary | `performance-atteinte-de-la-cible-generale-du-budget-de-l-etat-depuis-2007` | 18 rows, one per RAP year 2007–2024. Fields `rap` (year as float), `cible_atteinte`, `amelioration`, `absence_amelioration`, `donnees_non_renseignees` — fractions 0–1 summing to ~1. 2024: 0.38 / 0.15 / 0.27 / 0.20. Last modified 2025-07-02: **no 2025 row yet**. |
| **B** — detail 2022–2024 | `performance-execution-et-atteinte-de-la-cible-du-budget-de-l-etat-jusqu-au-niveau-sous-indicateur` | 6,338 rows: `annee` 2022 (2,012), 2023 (2,149), 2024 (2,177). Fields `annee`, `type_de_secteur` (Mission / Programme), `mission`, `code_programme`, `programme`, `code_externe_objectif`, `libelle_objectif`, `ordre_ind`, `code_externe_indicateur`, `libelle_indicateur`, `facteur_de_performance`, `code_interne_sous_indicateur`, `libelle_sous_indicateur`, `cotation`, `unite`, `cible`, `execution`, `atteinte_de_la_cible`, `commentaire`. |
| **C** — detail 2025 | `performance-de-la-depense-rap-2025` | 2,140 rows (Mission 320, Programme 1,820), modified 2026-06-04. Year-stamped columns: `exec_2023`, `exec_2024`, `2025_cible`, `exec_2025`, `atteinte_de_la_cible_2025`, `2026_cible`, plus `abs*` flag columns, `contexte`, `evolution`, and two unnamed `column_30`, `column_31` (inspect before use). Indicator/objective fields as in B, but `ordre_ssi` instead of `code_interne_sous_indicateur` and no `commentaire`. |
| D — RAP 2024 | `performance-de-la-depense` | Despite the generic id, this is the **RAP 2024** (2,177 rows; `exec_2022`, `exec_2023`, `2024_cible`, `exec_2024`, `atteinte_de_la_cible_2024`, `2025_cible`). Same 2024 rows as B: use one or the other, never both. |

Not needed: `performance-execution-cible-n-1-du-budget-de-l-etat-jusqu-au-niveau-sous-indicateur`
(results + next-year targets, publication 2025 only), `plf-2025-performance`
(PAP: targets, no attainment), and the 2015–2019 PLF/PLR performance datasets
(different formats).

**Vintage drift:** each RAP vintage is a new dataset with an unpredictable id
(`performance-de-la-depense` = 2024, `performance-de-la-depense-rap-2025`) and
year-stamped columns. Discover vintages with the catalog search (5.8, query 1)
and identify the year from the `atteinte_de_la_cible_YYYY` field name, not from
the id.

### 5.3 The denominator (solved — reuse this rule)
Count **rows at sub-indicator level, Mission and Programme rows together**,
exclude `donnée non retenue` and blank, and take the share of each of the four
remaining categories. This reproduces the published summary (A) within ~1 pt:

| Year | Computed (met / improved / no improvement / not reported, %) | Published in A (%) |
|------|-------------------------------------------------------------|--------------------|
| 2022 (B) | 38.6 / 12.2 / 27.4 / 21.8 | 39 / 12 / 26.5 / 22 |
| 2023 (B) | 39.3 / 13.5 / 27.0 / 20.3 | 39 / 13 / 27 / 21 |
| 2024 (B) | 37.8 / 14.6 / 27.7 / 19.9 | 38 / 15 / 27 / 20 |
| 2025 (C) | 35.3 / 17.4 / 32.2 / 15.1 (n = 1,937) | not published yet |

Programme rows alone give 38.8 / 15.4 / 27.7 / 18.1 for 2024, a worse match, so
keep Mission rows in. Recommended headline series: A for 2007–2024, plus the
2025 value computed from C under this rule, flagged as computed by Fiscoscope;
prefer A's figure for a year once A publishes it. Add a test asserting the
computed 2022–2024 shares stay within 1.5 pt of A (guards against drift).

### 5.4 Deliverables
**Backend**
- `fetchers/performance.py`: fetch A by fixed id (`fetch_ods_records`, 18
  rows); B and the discovered RAP vintages (C, and future ones) via
  `/exports/json` (one request each instead of 20–60 pages of 100). Save raw
  before processing, one source per dataset (e.g. `performance_summary`,
  `performance_detail_2022_2024`, `performance_rap_2025`). Fail loudly if
  discovery finds no RAP vintage.
- `processors/kpi_performance.py`: normalise each vintage to one schema
  (`year, sector, mission, programme_code, programme, objective, indicator_code,
  indicator, sub_indicator, unit, target, result, status, comment`). Outputs:
  - `kpi_performance.json` — standard payload (`france` = share of targets met
    per year 2007–2025, `source` per point: published vs computed) plus a
    `breakdown` block with the four shares and `n` per year;
  - a drill-down file (e.g. `performance_detail.json`). `api.py` serves any
    `[a-z0-9_]+` name at `/api/kpi/<name>`, so no API change is needed.
    Measure the size: ~2,000 rows × ~14 fields per year is around 1 MB
    uncompressed; latest year only, or one file per year, may be needed.
- Register fetch and processor steps in `run_annual` (`run_pipeline.py`). The
  RAP lands in early June and the summary updated in July last time, so the
  1 June run may be early; the 1 November run will catch it.
- Tests: per-vintage normalisation with small fixtures, the denominator rule,
  and the 1.5-pt guard above.

**Frontend**
- Registry entry (suggested theme "Dépenses & résultats") and an adapter:
  headline line = share of targets met; a `secondary` block with the four
  categories as lines.
- New drill-down page (route in `App.tsx`, link from the KPI page): mission →
  programme → indicator rows showing target, result, unit, status and comment,
  with filters "objectifs manqués" and "non renseignés". First table in the
  app: make it accessible (roadmap 6.6).
- Name the source on `Methodology.tsx`; data.economie.gouv.fr is already
  listed there and in the footer.
- Fixtures from real output (Part 4.5, step 7).

### 5.5 Decisions to settle with the owner before building
1. **Page shape:** KPI card plus dedicated drill-down page (recommended) or
   card only.
2. **Drill-down years:** latest year only, or 2022–2025 with a year selector
   (file size trade-off).
3. **Per-mission view:** showing each mission's four category counts is
   useful but invites ranking ministries. Recommended: counts per mission,
   sorted alphabetically, never ranked or coloured.
4. **Polarity of the headline:** recommended `neutral` — the administration
   sets and revises its own targets, so a higher share met is not
   self-evidently better performance.
5. **2025 value:** confirm showing the computed 2025 share next to the
   published 2007–2024 series, flagged "calculé par Fiscoscope".

### 5.6 Caveats for the explainer and methodology
- Targets are set by the administration itself and can be revised; the
  indicator set changes every year (~2,000 sub-indicators), so the share is
  not a like-for-like series.
- `donnée non renseignée` means no result was reported: show it, it is
  information.
- Check the official definition of `amélioration` (presumably target missed
  but result better than the previous year) on the dataset page before
  writing copy — not verified.
- Check whether Mission-level indicators repeat Programme-level ones before
  showing both in the drill-down (counting both is what reproduces A).

### 5.7 Done when
The roadmap row's criterion ("Fetcher discovers yearly vintages via catalog
search; per-vintage column normalisation tested; consistent denominator
documented"), plus: KPI card and drill-down page live, tests and lint clean
(no new lint errors), docs updated per "After each item" (Part 3).

### 5.8 Re-verification queries (run before coding)
URL-encode the parameters (`curl -G --data-urlencode` does it).
```text
# 1. Vintage discovery: list performance datasets with modified date and row count
GET {base}?where=search("performance")&limit=100
    → results[].dataset_id, results[].metas.default.modified, .records_count

# 2. Fields of a dataset (look for atteinte_de_la_cible_YYYY)
GET {base}/performance-de-la-depense-rap-2025

# 3. Summary series (does it have a 2025 row yet?)
GET {base}/performance-atteinte-de-la-cible-generale-du-budget-de-l-etat-depuis-2007/records?limit=30&order_by=rap

# 4. Category counts for the denominator check (repeat per year / dataset)
GET {base}/performance-execution-et-atteinte-de-la-cible-du-budget-de-l-etat-jusqu-au-niveau-sous-indicateur/records
    ?select=atteinte_de_la_cible as k, count(*) as n&group_by=atteinte_de_la_cible&where=annee=2024
GET {base}/performance-de-la-depense-rap-2025/records
    ?select=atteinte_de_la_cible_2025 as k, count(*) as n&group_by=atteinte_de_la_cible_2025
```

---

## Part 6 — 2.4 context sentences (done)

**Status:** ✅ live 2026-11-14 (Session K in `runtime-discoveries.md`).
6.1–6.3 are the starting point as written on 2026-11-12; 6.4 records the
owner's answers and 6.5 what was built.

### 6.1 Goal (from Part 2)
One automatic sentence per KPI card: historical position ("plus haut depuis
1996"), position among the compared countries ("1er sur 7"), change over
10 years. The sentence must be generated by the processors, not hand-written.
Principle 2 applies: state a fact, never a verdict.

### 6.2 What exists
- **No new data:** 2.4 reads the outputs already produced. The France
  series is `france` (for `sustainability`, the deficit; for `outcomes`,
  `health.spend_pct_gdp`; for `tax_expenditure`, rows with
  `total_cost_eur_bn` and `projection`). Peers are `peers`
  (`peers.deficit` / `peers.debt` for `sustainability`, `pct_gdp.peers` for
  pensions' second chart). The €/hab series are `per_capita`.
- **The card:** `frontend/src/components/KpiCard.tsx` shows the title, the
  latest value, the YoY arrow, a sparkline, "données jusqu'à {year}" and the
  average badge, all from the adapter's `KpiView`. The detail page's headline
  is `components/StatCallout.tsx`.
- **The backend hook:** every processor builds a payload and calls
  `write_output`; the standard ones also call `build_latest(france)`. A
  helper beside it in `processors/__init__.py` that takes `france` and
  `peers` would cover the standard payloads in one place; the non-standard
  ones (`sustainability`, `outcomes`, `tax_expenditure`, `performance`,
  `monthly_execution`) need their own call.
- **Series and peers per KPI** (fixtures, 2026-11-12):

| KPI | France | Peers (first–last year) |
|-----|--------|-------------------------|
| overhead_rate | 1995–2025 | 6 OECD (DEU ESP GBR ITA NLD SWE) + `OECD_AVG`, 2007–2024 |
| sustainability (deficit) | 1995–2025 | 6 OECD + `OECD_AVG`, 2007–2024 |
| admin_overhead, friction_ratio, productive_spend, pension_investment | 1995–2024 | 5 Eurostat (DEU ITA ESP NLD SWE) 1995–2024 + `EU27_AVG` 2010–2024 |
| pensions | 1995–2024 | 5 Eurostat (DEU from 2000, ITA and SWE from 2001) + `EU27_AVG` 2010–2024 |
| debt_service | 1995–2025 | 5 Eurostat + `EU27_AVG`, 1995–2025 |
| tax_burden | 1965–2024 | 6 OECD + `OECD_REP`, 1965–2024 |
| public_employment | 2007–2023 | 6 OECD, 2007–2023, no average |
| wage_ratio | 1997–2025 | none |
| deficit_subsector | 1995–2025 | none |
| outcomes (health spending) | 1995–2024 | none |
| tax_expenditure | 1999–2026, 2025–2026 are GTED projections | none |
| performance | 2007–2024 (official series) | none |
| monthly_execution | current year, cumulative by month | none |

### 6.3 Pitfalls already visible
- **Latest years differ:** France ends in 2025 but its peers in 2024 for
  overhead_rate and sustainability. A peer comparison must use the latest
  year every compared country has, and say which year.
- **Count countries, never averages:** the 5 Eurostat peers plus France
  make "sur 6"; the 6 OECD peers plus France make "sur 7". `EU27_AVG`,
  `OECD_AVG` and `OECD_REP` are aggregates, never ranks. Peer coverage starts
  late for some (OECD GIP 2007, EU27 2010, pensions DEU/ITA/SWE 2000–01).
- **Negative values:** the deficit series is negative, so "plus haut" is
  ambiguous there. The wording must follow the sign, e.g. "déficit le plus
  faible depuis…".
- **Projections:** tax_expenditure's last two years are forecasts. Either
  exclude them from "depuis" sentences or say "prévision".
- **Non-comparable sets:** the indicator set behind `performance` changes
  every year (Part 5.6), so "le plus haut depuis 2007" would compare unlike
  sets. `monthly_execution` has no yearly history: at most a sentence from
  its `yoy` block.
- **Neutral polarity:** most KPIs are `neutral`. An ordinal rank ("1er")
  reads as a ranking of countries; "la valeur la plus élevée des 7 pays"
  states the same fact without a podium.
- **Rounding:** outputs are rounded to 2 decimals, so equal values can tie
  a "plus haut depuis" test.
- **Revisions:** a sentence can change when INSEE or Eurostat revise a past
  year (see 4.1). Generating it at each run handles this.

### 6.4 Decisions (owner, 2026-11-14)
1. **Notable first.** History when it is a record (series ≥ 10 years) or
   reaches back ≥ 5 years; else France at an extreme of the compared
   countries; else the 10-year change. A literal "highest since" is mostly
   trivial (overhead_rate 2025 was "the highest since 2024"), hence the
   thresholds.
2. **Extremes only**: "la plus élevée / basse des N pays comparés en Y",
   never an ordinal rank; no peer sentence for middle positions.
3. and 4. **Card + detail headline**, ratio view only (the €/hab view keeps
   its headline without a sentence).
5. Defaults stated to the owner: no sentence for performance (indicator set
   changes yearly) or monthly_execution (no yearly history);
   tax_expenditure computed on outturn years only.
6. **Facts in the backend, words in the frontend**: wording fixes ship with
   Cloudflare Pages, no VPS regeneration.

### 6.5 What was built
- `build_context(france, peers)` in `processors/__init__.py` →
  `context: {history?: {direction, since, record}, peers?: {year, position,
  of}, change_10y?: {from_year, change}}`, each fact present only when it
  passes the rules above. Peer countries are the ISO3 keys of `OECD_PEERS`
  (Eurostat peers are a subset), so no average is ever counted; the
  comparison year is the latest one France and every peer have. Ties count
  as reached (values are rounded to 2 decimals). Called by the 14
  yearly processors; sustainability on the deficit and its deficit peers,
  outcomes on health spending, tax_expenditure without projections.
- `fmtContext(facts, unit, balance?)` in `frontend/src/data/format.ts`
  picks the first fact and words it: "Plus haut niveau depuis 2013.",
  "Plus bas niveau depuis le début de la série (1995).", "Valeur la plus
  élevée des 7 pays comparés en 2024.", "−1,0 point en dix ans
  (2015–2025)." (Md€ or × for those units). Public balances (sustainability,
  deficit_subsector) are worded as deficits when negative: "Déficit le plus
  faible depuis 2019.", "Déficit plus élevé de 1,2 point qu’en 2015."
- `KpiView.context` (string) on the card (`kpi-card__context`, under the
  figure) and in `StatCallout`; Methodology page section "Phrases de
  contexte".

---

## Part 7 — Brief: Phase 4 "Finances locales" (4.0–4.3 done; communes postponed)

**Status:** brief written 2026-11-29 from the source re-checked that day
(everything below is as of 2026-11-29 unless dated otherwise). The owner's
decisions are in 7.5. 4.0 → 4.3 (départements and régions) are ✅ done and
live since 2026-11-29 (Session L in `runtime-discoveries.md`); 7.1–7.7
describe what was built. Communes (4.4–4.5, prepared in 7.8) are
postponed until after 3.2 and 5.1 (Part 3); re-run 7.9 before starting
them, the figures in 7.8 date from 2026-11-29.

### 7.1 Goal
Let a citizen pick their département or région and see its finances in
€ per inhabitant: debt, staff costs, capital spending, gross savings, tax
revenue, operating revenue, total spending, debt annuity. The headline is
the **durée de désendettement** (debt ÷ gross savings, in years): how many
years of savings it would take to repay the debt. Départements 2012–2025,
régions 2016–2025. Then the same for communes (2018–2025). No comparison
between territories in this phase (owner, 7.5): each page shows one
territory's own series. Principle 2 still applies: no ranking, no
adjectives.

### 7.2 Data — data.ofgl.fr (OpenDataSoft, Licence Ouverte v2.0 Etalab)
API base: `https://data.ofgl.fr/api/explore/v2.1/catalog/datasets`. No key.

| Dataset id | Modified | Rows | Years | Use |
|------------|----------|------|-------|-----|
| `ofgl-base-departements-consolidee` | 2026-07-17 | 88,417 | 2012–2025 | **4.1** |
| `ofgl-base-regions-consolidee` | 2026-07-17 | 14,547 | 2012–2025 | **4.1** (2016+) |
| `ofgl-base-communes-consolidee` | 2026-07-28 | 13.5 M | 2018–2025 | 4.4 (7.8) |
| `ofgl-base-departements`, `ofgl-base-regions` | 2026-08-05, 2026-07-17 | 319 k, 24.5 k | 2012–2025 | **Don't use**: main and annex budgets are separate rows, not consolidated |

"Consolidée" = main budget + annex budgets, with the flows between them
neutralised (`montant` = `montant_bp` + `montant_ba` − `montant_flux`).

- **Fields** (départements consolidée): `exer` (date; `exer=date'2025'` in
  `where`), `dep_code`, `dep_name`, `categ` (`DEPT`, `ML` = Métropole de
  Lyon, `PARIS`), `siren`, `lbudg` (entity name), `reg_code`, `reg_name`,
  `outre_mer`, `dep_status`, `dep_tranche_population`, `agregat`,
  `montant` (€), `ptot` (total INSEE population on 1 Jan of the year),
  `euros_par_habitant` (on `ptot`), `pmun`, `euros_par_habitant_pmun`,
  `montant_bp`/`_ba`/`_flux`, `ordre_analyse*`. Régions consolidée: the
  same with `reg_code`, `reg_name`, `categ` (`REG`, `CTU`), `reg_is_ctu`,
  and no `dep_*`.
- **The 8 aggregates** (exact names, present every year 2012–2025 in both
  bases): `Encours de dette`, `Frais de personnel`, `Dépenses d'équipement`,
  `Epargne brute`, `Impôts et taxes`, `Recettes de fonctionnement`,
  `Dépenses totales`, `Annuité de la dette`. 67 aggregates exist in 2025
  (départements), 66 (régions).
- **Not `Impôts locaux`** for these two levels: in 2021 départements and
  régions lost most of their own taxes and received a share of VAT instead.
  Median per inhabitant, départements: `Impôts locaux` 332 € (2020) → 99 €
  (2021), `TVA` 0 → 239 €, `Impôts et taxes` 745 → 790 € (continuous).
  Régions: `Impôts locaux` 129 → 10 € (−1 € in 2022). `Impôts et taxes`
  includes the VAT share, so it is the continuous series (mention the reform
  in the explainer).
- **Size:** the 8 aggregates, all years, all columns: 2.5 MB (départements,
  11,072 rows, 7.6 s) + 0.45 MB (régions, 2,192 rows, 2.6 s). Normal JSON
  raw caching is fine.
- **Completeness:** no empty `montant` in either export. Negative gross
  savings are rare at this level: 0–2 départements a year.
- **Sample (2025, départements, `categ = DEPT`):** median debt 523 €/hab,
  median gross savings 117 €/hab (190 in 2022, 93 in 2024), so a median
  repayment period of ~4.5 years. Paris 5,383 €/hab of debt, Métropole de
  Lyon 1,417, Rhône 729.

### 7.3 Entities and breaks (solved — the series rule)
OFGL files a merged entity's predecessors **under the successor's code**:
Bas-Rhin and Haut-Rhin appear as two rows coded `67A` ("Alsace") every year
2012–2020, and the pre-2016 régions as several rows under the new région
code (2012–2015, codes 27, 28, 32, 44, 75, 76, 84). `siren` tells them
apart. No other (year, code) has more than one row.

**Rule: a series starts in the first year the entity exists in its current
form** (owner, 7.5: régions on the 2016 map; the same rule for départements
is a stated default). One series per current code; skip earlier years.

| Entity | Code | Series | Why |
|--------|------|--------|-----|
| 92 départements | `01`…`95`, `971`, `974` (except those below) | 2012–2025 | unchanged |
| Mayotte | `976` | 2012–2025 | département that also holds regional powers; not in the régions base |
| Alsace (Collectivité européenne d'Alsace) | `67A` | 2021–2025 | Bas-Rhin + Haut-Rhin merged in 2021 (two rows per year before) |
| Rhône | `69` | 2015–2025 | lost the Lyon area to the Métropole in 2015 |
| Métropole de Lyon | `691`, `categ = ML` | 2015–2025 | holds département powers on its territory since 2015 |
| Paris | `75`, `categ = PARIS` | 2019–2025 | commune + département in one since 2019; the 2012–2018 rows (`categ = DEPT`) are the département alone |
| Corse-du-Sud, Haute-Corse, Martinique, Guyane | `2A`, `2B`, `972`, `973` | not shown | ended 2017 (Corse) / 2015 (Martinique, Guyane); now CTUs in the régions base |
| 14 régions (`REG`) | `01`, `04`, `11`…`93` | 2016–2025 | 2016 regional map |
| Martinique, Guyane (`CTU`) | `02`, `03` | 2016–2025 | single territorial authorities: région + département |
| Corse (`CTU`) | `94` | 2018–2025 | CTU since 2018; the 2016–2017 `REG` rows are the région alone |

**As implemented (4.2):** a series keeps only the years of the entity's
current SIREN (the one of the latest year). Mergers and changes of status
all bring a new SIREN, so this one rule gives Alsace 2021, Paris 2019,
Corse 2018, the CTUs and merged régions 2016, Métropole de Lyon 2015. Two
breaks keep their SIREN and are floors in the code: Rhône 2015, every
région 2016.

In 2025: 97 entities in the départements base (95 `DEPT` + `ML` +
`PARIS`) and 17 in the régions base (14 `REG` + 3 `CTU`). Count them from
the data, don't hard-code. Test the rule on the codes above; a new merger
shows up as a second row per year under one code.

### 7.4 Deliverables
**4.0 — Raw-cache pruning (do first, small)**
- `save_raw` (`fetchers/__init__.py`) deletes older copies of the same
  source after writing, keeping the **3 most recent** (about one year of
  annual runs; the monthly sources keep 3 months). Match the exact name
  `{source}_YYYY-MM-DD.json` (regex, not a bare glob) so pruning
  `oecd_debt` never touches another source sharing the prefix. Undated
  files (`insee_idbanks.json`, `insee_idbank_mapping.csv/.zip`) are never
  touched. Processors only read the newest file (`latest_raw`), so nothing
  else changes.
- Tests: keeps 3, deletes the rest, leaves another source with the same
  prefix and undated files alone.
- Update PRD §12 constraint 3's wording in `docs/PRD.md` ("audit trail":
  last 3 runs) and Part 4.2 of this file.
- After the VPS pull: run one fetcher (or a one-line cleanup) so the
  existing backlog is pruned; check `backend/data/raw/` size before/after.

**4.1 — Fetcher** `fetchers/ofgl.py`
- One `/exports/json` request per base with server-side `select`
  (`exer, <code>, <name>, categ, siren, ptot, agregat, montant,
  euros_par_habitant`) and `where agregat in (…8 names…)`; double-quote
  the names in ODSQL (`"Dépenses d'équipement"` breaks with single quotes).
  Not `fetch_ods_records` (110 pages of 100).
- `save_raw("ofgl_departements", …)`, `save_raw("ofgl_regions", …)` before
  processing. Fail loudly if an aggregate returns no rows (names drift).
- Register in `run_annual` (`run_pipeline.py`). OFGL publishes mid-year
  (July), so the 1 November run picks up a new year; 1 February and 1 June
  re-fetch the same vintage.

**4.2 — Processor** `processors/local_finances.py`
- Applies 7.3, then per entity and year: the 8 aggregates in € per
  inhabitant **in constant euros of the latest full CPI year** (as 2.1:
  deflate OFGL's current-euro `montant` with `cpi_annual`, divide by OFGL's
  `ptot`, not the INSEE national population), plus `debt_years` =
  `Encours de dette` ÷ `Epargne brute` (from `montant`; unaffected by
  inflation). Gross savings ≤ 0 → `debt_years: null` with
  `negative_savings: true` (the page says "épargne brute négative", never a
  negative number of years). Zero debt → 0 years.
- Outputs `local_departements.json` and `local_regions.json` (served at
  `/api/kpi/<name>`, no API change): `level`, `kpi_name`, `source`,
  `methodology` (French), `last_updated`, `base_year`, `aggregates`
  (`[{id, label}]`), `entities: [{code, name, categ, first_year, note?,
  series: {<aggregate_id>: [{year, value}]}, debt_years: [{year, value,
  negative_savings?}]}]`. Codes lower case if ever used in a file name
  (`2A` → `2a`, Part 7.8). Expected size: ~100 entities × 14 years × 9
  values, a few hundred KB.
- `note` for Paris, Métropole de Lyon, Rhône, Alsace, Mayotte and the
  three CTUs (what the entity covers, why the series starts when it does).
- Tests (`raw_dir` fixture, Part 4.2): the series rule (two rows under one
  code before a merger → series starts at the merger year), negative
  savings, constant-euro conversion, `Impôts et taxes` used (not
  `Impôts locaux`).

**4.3 — Frontend**
- New page "Finances locales" (route `/finances-locales`, link in the
  header nav of `AppShell.tsx`): a level toggle (Départements / Régions),
  a select listing the entities (départements by code, régions by name),
  then the headline debt-repayment period (`StatCallout`) and one chart
  per aggregate (`TimeSeriesChart`, € per inhabitant, "euros 2025"). The
  entity's `note` under the headline. Selection in the URL
  (`?niveau=departement&code=33`) for permalinks.
- Adapter and types in `data/adapters.ts` / `data/types.ts`; fixtures
  `frontend/src/fixtures/local_departements.json` and
  `local_regions.json` from real output (Part 4.5, step 7; lazy-loaded).
- Name OFGL on `Methodology.tsx` (with the series rule, the 2021 tax
  reform and the consolidation) and in the footer of `AppShell.tsx`.
- Not a KPI card on the overview (it is a territory explorer, not a
  national ratio), so the 16-KPI counts in the tests don't change.

### 7.5 Decisions (owner, 2026-11-29)
1. **Order:** départements and régions first (4.0–4.3), communes second
   (4.4–4.5). Smaller job, cleaner data, meaningful without comparisons.
2. **Aggregates:** the five of the original plan plus operating revenue,
   total spending and debt annuity (8), and the debt-repayment period;
   `Impôts et taxes` instead of `Impôts locaux` for départements and
   régions (7.2).
3. **Comparisons** (stratum medians, rural/mountain/tourist filters):
   deferred to "Later" (L.1, L.2), with their special cases (L.3).
4. **Postcode search:** yes, with the communes (4.4–4.5).
5. **Commune output:** one JSON per département + a search index.
6. **Paris, Lyon:** a note on their page; comparison handling deferred (L.3).
7. **Raw caching:** communes — gzipped CSV as received, a documented
   exception to `save_raw` (4.4); départements/régions — normal JSON.
   Plus 4.0: keep the last 3 raw files per source. Régions start on the
   2016 map (7.3; earlier years: L.5).
8. **Defaults confirmed (2026-11-29):** constant euros of the latest CPI
   year (consistency with 2.1); Alsace from 2021 rather than summing
   Bas-Rhin + Haut-Rhin (same rule as the régions).

### 7.6 Caveats for the explainer and methodology
- **Not comparable across levels or with each other without care:**
  départements mostly fund social benefits (RSA, APA, PCH), régions
  transport, high schools and economic aid; CTUs, Paris and Mayotte combine
  several levels. Say what each level does in the explainer.
- **The 2021 tax reform** moved départements and régions from own taxes to
  a VAT share: `Impôts et taxes` stays continuous, but less of it is set
  locally.
- **Per inhabitant** uses OFGL's `ptot` (INSEE total population on 1 Jan of
  each year), so a growing population lowers per-head values on its own.
- **Gross savings** = operating revenue − operating spending; it funds
  investment and debt repayment. The repayment period is a standard
  solvency indicator for local authorities (no threshold is set by law for
  départements and régions — check before quoting one).
- **Accounts are the DGFiP balances** published by OFGL; a year can be
  revised when OFGL republishes the base.

### 7.7 Done when
The rows of 4.0–4.3 in Part 2, plus: page live in production, tests and
lint clean (no new lint errors), docs updated per "After each item"
(Part 3; session entry = Session L).

### 7.8 Second delivery: communes (4.4–4.5)
Kept from the 2026-11-14 notes and re-checked 2026-11-29.

- **Base:** `ofgl-base-communes-consolidee`. Fields as above plus `insee` /
  `com_code`, `com_name`, `epci_code`, `epci_name`, `tranche_population`
  (2025 band, 0 = < 100 hab … 7 = 10,000–19,999, 8 = 20,000–49,999, 9 =
  50,000–99,999, 10 = ≥ 100,000), `rural`, `montagne`, `touristique`, `qpv`,
  `presence_budget` (main budget available for **2025**, on every year's
  rows). `categ`: `Commune` or `PARIS` (one row). 53 aggregates in 2025;
  use `Impôts locaux` for communes (their own taxes were not replaced).
- **Coverage:** every commune 2018–2024 (35,356 in 2018 → 34,932 in 2024).
  2025: 34,778; the **97 communes without 2025 accounts have no 2025 rows**
  (34,778 + 97 = 34,875) and will be added late December (picked up by the
  1 February run). 6 villages destroyed in 1916 near Verdun have `ptot` 0:
  no per-head values.
- **Codes follow each year's map:** 589 codes disappeared between 2018 and
  2025 (mergers into communes nouvelles), 11 appeared. A commune's series
  starts at its creation (linking predecessors: L.4).
- **Hard to read on their own** (why comparisons matter later):
  ski resorts (Vaujany, 354 inhabitants, 136,125 € of debt per inhabitant;
  Aragnouet, Les Angles, Risoul), nuclear-plant communes with negative
  `Impôts locaux` (Paluel −19,514 €/hab, Chooz, Golfech, Flamanville —
  presumably a national levy netted against receipts, check OFGL's
  methodology before writing copy), 1,512 communes with no debt.
  **Gross savings < 0** in 2,268 communes in 2025 (6.5 %; 1,296 in 2023),
  96 % of them under 2,000 inhabitants: the repayment period is undefined
  for them.
- **Volume:** one aggregate-year, all six columns 2.09 MB (0.67 MB
  gzipped); `insee` + `euros_par_habitant` only: 0.85 MB (0.38 MB gzipped,
  2.2 s). 8 aggregates × 8 years with the two-column export ≈ 54 MB, about
  25 MB gzipped: fits "< 100 MB". Store commune attributes (name,
  département, band, labels) once from one export, not on every row.
  Constant-euro conversion as in 4.2 needs `montant` and `ptot` too (or
  deflate `euros_par_habitant` directly — same result).
- **Raw caching:** save the CSV as received, gzipped
  (`ofgl_communes_<aggregate>_<date>.csv.gz` or one archive per run), and
  document the exception to `save_raw`; 4.0's pruning must cover the
  `.csv.gz` names.
- **Postcodes are not in OFGL:** fetch a postcode base at pipeline time
  (La Poste's base on data.gouv.fr or geo.api.gouv.fr — not re-checked;
  verify licence and format first), never a runtime third-party call. One
  postcode → several communes and the reverse (Paris, Lyon, Marseille have
  one per arrondissement): the search returns a list.
- **Output:** one file per département (`local_communes_<dep>`, lower
  case: `2a`, `2b`; ≤ 887 communes × 8 years × 9 values) + one search
  index (~35 k entries: name, INSEE code, département, postcodes; ~1.5 MB,
  ~0.4 MB gzipped, loaded only on the search page).
- **Paris** (`75056`, `categ = PARIS`): page with a note (commune +
  département). Lyon's own accounts are an ordinary commune's (the
  Métropole is in the GFP base).

### 7.9 Re-verification queries (run before coding)
URL-encode the parameters (`curl -G --data-urlencode` does it). Base
`B=https://data.ofgl.fr/api/explore/v2.1/catalog/datasets`. In ODSQL,
quote strings containing an apostrophe with double quotes.
```text
# 1. Vintage: modified date, row count and fields of each base
GET {B}/ofgl-base-departements-consolidee   (and -regions-consolidee, -communes-consolidee)
    → metas.default.modified, metas.default.records_count, fields[].name

# 2. Entities per year and category (spot new mergers or statuses)
GET {B}/ofgl-base-departements-consolidee/records?select=exer, categ, count(*) as n&group_by=exer, categ&where=agregat='Encours de dette'&limit=100

# 3. The 8 aggregates exist for the first and last year
GET …/records?select=exer, count(distinct agregat) as n&group_by=exer&where=agregat in ("Encours de dette","Frais de personnel","Dépenses d'équipement","Epargne brute","Impôts et taxes","Recettes de fonctionnement","Dépenses totales","Annuité de la dette") and (exer=date'2012' or exer=date'2025')

# 4. Full export (size and duration)
GET {B}/ofgl-base-departements-consolidee/exports/csv?where=agregat in (…8 names…)

# 5. Communes (4.4): rows per year, aggregate names, one aggregate-year export
GET {B}/ofgl-base-communes-consolidee/records?select=exer, count(*) as n&group_by=exer
GET {B}/ofgl-base-communes-consolidee/records?select=agregat, count(*) as n&group_by=agregat&where=exer=date'2025'&limit=100
GET {B}/ofgl-base-communes-consolidee/exports/csv?select=insee,euros_par_habitant&where=exer=date'2025' and agregat='Encours de dette'
```

---

## Part 8 — Brief: 3.2 Prévisions vs réalité (done)

**Status:** ✅ built 2026-12-15 (Session M in `runtime-discoveries.md`).
Brief written 2026-12-13 from the source re-checked that day (everything
below is as of 2026-12-13 unless dated otherwise). The owner's decisions
are in 8.5: April plan, else October; first outturn; deficit only; the
2022 first outturn from INSEE (CircaBC is closed, 8.2). Built with the
defaults 8.5.6–7 (France only, neutral polarity).
The prototype parser and the 35 PDFs used for 8.3 were in a scratch
directory, not in the repo.

### 8.1 Goal
In each April notification, France reports to Eurostat its deficit, debt
and interest for the last four years **and its plan for the current
year**. The notification of the following April gives the first outturn
for that year. Show, per year, the deficit the government planned against
the one it then reported, and the gap in points of GDP. Principle 2: the
government's own figures against its own figures, from the same official
table; no adjectives, no names of governments (3.3 will add dated bands to
every long series alike).

### 8.2 Data — Eurostat EDP notification tables (S8)

**Current files.** The page
`https://ec.europa.eu/eurostat/web/government-finance-statistics/excessive-deficit-procedure/edp-notification-tables`
(HTTP 200, no key) links **only the two latest notifications**, today
April and October 2026: one PDF per country,
`/eurostat/documents/1015035/<folderId>/FR-YYYY-MM.pdf/<uuid>?t=…`. The
folder id changes each time (2026-04: `23085083`, 2026-10: `24347494`);
the URL also works without the `/<uuid>?t=…` tail. Scrape the page for
`href` matching `/FR-\d{4}-(04|10)\.pdf`.

**Eurostat deletes old files.** The 20 older French links found in
archived copies of the page (2014-10 → 2024-04) all return **404** on
Eurostat. A notification not captured while online is gone from Eurostat:
the fetcher must carry forward what it has captured (8.4).

**History.**
- **CircaBC** (the page's "Access previous notification tables") needs a
  login: its API answers 401. **2026-12-15: both S-CIRCABC links on the
  Eurostat page return 404** (headless Chrome, anonymous) and the owner
  could not reach them either: S-CIRCABC is the restricted, institutional
  instance. Treat the old notifications as unavailable outside the
  Wayback Machine.
- **The Wayback Machine holds byte copies of the Eurostat PDFs.**
  Downloaded and parsed on 2026-12-13 (CDX query in 8.8): 2008-04/10,
  2009-04/10, 2010-04, 2011-04/10, 2012-04, 2013-04/10, 2014-04/10,
  2015–2022 April and October, 2023-10, 2024-04/10, 2025-04/10 — with
  2026-04/10 from Eurostat, **35 notifications**.
- **Not in the Wayback Machine:** 2023-04 (no capture at all), 2010-10 and
  2012-10 (capture empty or absent). CircaBC is closed (above); two
  Common Crawl indexes (2023-40, 2024-10) have no capture of 2023-04, the
  others timed out. Only 2023-04 matters (8.5.2).
- **2022 first outturn without 2023-04:** INSEE's release of 28 March
  2023 (Informations Rapides n° 75, sourced "notification de mars 2023")
  gives the figures France notified that spring:
  `https://www.insee.fr/fr/statistiques/fichier/7232553/IR75_complements.xlsx`
  (sheet `T_3106_Source_Prod_Euros_2`): S13 −124.867 Md€, GDP
  2,644.039 Md€, **−4.72 % of GDP** (October 2023 notification: −4.8).
- The archive rate-limits: after ~20 quick downloads it refused
  connections for ~15 minutes. The backfill script must pause between
  requests (≥ 10 s) and retry.

**Not a substitute:** `gov_10dd_edpt1` (EDP table 1 as a Eurostat dataset,
updated 2026-10-21) holds actuals only, to 2025: no planned year, no
vintages.

**Table 1 is on page 2** of a 12-page PDF; `pdfplumber` reads it in every
vintage. Rows used (match the start of the line):

| Row label | Item |
|---|---|
| `General government S.13` | Deficit (B.9), M€ |
| `- Central government S.1311`, `- Local government S.1313`, `- Social security funds S.1314` | Sub-sectors (kept in the archive, not needed for the KPI) |
| `Level at nominal value outstanding at end of year` | Maastricht debt, M€ |
| `Interest (consolidated) D.41 (uses)` | Interest, M€. Until 2014-04 the table also has `Interest (consolidated) EDP D.41` (incl. swaps): always take the `D.41 (uses)` line (`p.m.:` prefix then) |
| `Gross domestic product at current market prices B.1*g` | GDP, M€: the % of GDP denominator, from the same table |

**Format drift — parse by column position, not by splitting text.**
- Thousands separator: none (2008–2010, `-59576`), comma (2011–2018,
  2025-04: `-104,961`), dot (2019–2020, 2025-10, 2026: `-125.896`),
  **space** (2021–2024: `-67 962`; one 2012 cell too). Space-separated numbers cannot be split
  reliably from the text: the prototype assigns each word
  (`page.extract_words()`) to the nearest year column by its x-position
  under the header years, then joins and parses the cell. That handled
  all 35 vintages.
- The header line `ESA 2010` contains a year-like token: skip a number
  preceded by `ESA`.
- In 2025-04, 2025-10 and 2026-10 the header cells for the planned year
  (`2025`/`2026`, `planned`, status `4`) wrap onto separate lines: collect
  header years from the first ~12 lines.
- Accounting basis: ESA 95 until 2014-04, ESA 2010 from 2014-10. National
  accounts base 2014 → 2020 between the April and October 2024
  notifications (GDP 2022: 2,639,092 M€ in 2024-04, 2,655,435 in 2024-10).
- Cells may be `L` (not available), `M` (not applicable) or blank.

**The planned column is often empty — a property of the source, not of
the parser** (checked in the extracted text):

| Notification | Planned year | What France reported |
|---|---|---|
| 2008-04 | 2008 | blank |
| 2016-04 | 2016 | deficit, interest, GDP; **debt blank** |
| 2019-10 | 2019 | deficit, debt; interest and GDP `L` |
| 2020-04 | 2020 | blank |
| 2021-04 | 2021 | deficit, debt; interest and GDP `L` (no % of GDP) |
| 2022-04 | 2022 | `L` |
| 2024-04, 2024-10 | 2024 | `L` |
| 2025-04 | 2025 | deficit `L`, rest blank |
| 2025-10 | 2025 | blank |

So the **April plan exists for 2009–2019 and 2026** only (2023-04
unknown: file missing). The October plan fills 2020–2023. **No
notification carries a plan for 2024 or 2025.**

### 8.3 What the data says (prototype, 2026-12-13)
Deficit, % of GDP of the same table. First outturn = April notification
of N+1 (October N+1 where April is missing). Error = outturn − plan
(negative: deficit larger than planned).

| Year | April plan | October plan | First outturn | Error vs April, pp | Error vs October, pp |
|---|---|---|---|---|---|
| 2009 | −5.6 | −8.2 | −7.5 | −1.9 | +0.6 |
| 2010 | −8.0 | — | −7.0 | +1.0 | — |
| 2011 | −5.7 | −5.7 | −5.2 | +0.5 | +0.5 |
| 2012 | −4.4 | — | −4.8 | −0.5 | — |
| 2013 | −3.7 | −4.1 | −4.3 | −0.5 | −0.1 |
| 2014 | −3.8 | −4.4 | −4.0 | −0.2 | +0.4 |
| 2015 | −3.8 | −3.8 | −3.5 | +0.2 | +0.2 |
| 2016 | −3.3 | −3.3 | −3.4 | −0.1 | −0.1 |
| 2017 | −2.8 | −2.9 | −2.6 | +0.2 | +0.3 |
| 2018 | −2.3 | −2.6 | −2.5 | −0.2 | +0.0 |
| 2019 | −3.1 | — | −3.0 | +0.1 | — |
| 2020 | — | −10.2 | −9.2 | — | +1.0 |
| 2021 | — | −8.4 | −6.5 | — | +1.9 |
| 2022 | — | −5.0 | −4.8 (Oct 2023); −4.72 INSEE, used (8.5.2) | — | +0.2 (+0.24 with INSEE) |
| 2023 | — | −4.9 | −5.5 | — | −0.6 |
| 2024 | — | — | −5.8 | — | — |
| 2025 | — | — | −5.1 | — | — |
| 2026 | −5.0 | −5.0 | (April 2027) | — | — |

Reading: apart from 2009–2010, the April plan lands within ±0.5 pt; the
October plan, made with nine months of the year known, is close to a
nowcast. The years a citizen is most likely to ask about (2024, 2025)
have no plan in this source. The 2014 pair crosses ESA 95 → ESA 2010, the
2024 pair would cross base 2014 → 2020.

### 8.4 Deliverables
**Backend**
- `backend/data/archive/edp_fr.json` (committed; `raw/` and `output/` are
  gitignored): one entry per notification (`2008-04` … `2026-10`) with the
  Table 1 values in M€ (years, statuses, deficit, sub-sectors, debt,
  interest, GDP; `L`/`M`/blank kept as `null` plus a `flag`), the Eurostat
  URL, the Wayback URL when the copy came from there, the PDF's sha256 and
  the extraction date. Values only, never the PDFs (4.4).
- `backend/scripts/edp_backfill.py` (run once, by hand): Wayback CDX →
  download each French PDF with pauses → same parser as the fetcher →
  write the archive. Principle 4's declared exception. 2023-04 (and the
  two missing Octobers) added from CircaBC if the owner supplies them.
- `fetchers/edp.py`: scrape the Eurostat page, download the French PDFs,
  parse Table 1 (x-position parser, 8.2), and `save_raw("edp_notifications", …)`
  = **union of the committed archive, the previous raw copy and what is
  online now**, so a vintage captured on the VPS survives both the 3-copy
  pruning and Eurostat's deletion. The PDF is not kept (documented
  exception to "raw as received", like OFGL communes in 7.5.7; the sha256
  is). Fail loudly if the page lists no French PDF or Table 1 does not
  parse.
- A notification captured on the VPS but not yet in the committed archive
  must be copied into it at the next session; add the reminder to
  `known-gaps.md`. Otherwise a lost VPS disk loses it.
- `processors/kpi_forecasts.py` → `kpi_forecast_errors.json`: standard
  payload, `france` = **deficit forecast error, pp of GDP** per year, each
  point with `source` and `plan` (`avril` / `octobre`); a `secondary` block
  with the planned and outturn deficit (% GDP) series; the current year's
  plan (2026: −5.0 %) as pending; missing plans listed explicitly with
  their reason (8.2 table), not dropped silently. Debt and interest stay in
  the archive for 2.5.
- Register `edp` (fetch) and `kpi_forecast_errors` in `run_annual`. The
  1 June run catches the April notification (published ~22 April), the
  1 November run the October one (~21 October).
- `pdfplumber` pinned in `requirements.txt` (MIT).
- Tests from **text/word fixtures**, not PDFs: 2008-04 (no separator,
  blank planned), 2012-04 (commas), 2021-04 (spaces, `L` GDP), 2026-10
  (dots, wrapped header, `ESA 2010`); the plan/outturn pairing incl. the
  October fallbacks; the carry-forward union.

**Frontend**
- Registry entry (theme "Soutenabilité", next to the deficit) and adapter:
  headline = error bars with sign; bars from an October plan visibly
  distinguished (pattern or lighter tone + legend); secondary chart =
  planned vs outturn lines; "non publié" years shown as gaps with a note.
- The 2026 plan labelled "prévision du gouvernement, avril 2026" (the
  wording 2.5 will reuse).
- `Methodology.tsx`: Eurostat is listed; add the EDP notifications and the
  Wayback Machine copies (principle 3: archived copy of an official
  file). Fixtures from real output (Part 4.5, step 7).

### 8.5 Decisions (owner, 2026-12-13)
1. **Scope, given the empty planned columns (8.2): B, decided.**
   - **A — as specified:** April plan only → errors for 2009–2019, then
     nothing until April 2027 (2026). Honest but thin and stale.
   - **B — April, else October (chosen):** errors for 2009–2023, each
     bar labelled with the plan used; 2024–2025 shown as "pas de prévision
     publiée dans la notification". Mixes two forecast horizons; the label
     makes it explicit.
   - **C — B plus the stability programme / PSMT tables** for 2024–2025
     (PDFs, typed by hand): covers the salient years but breaks principle 4
     (a recurring manual input) and principle 3's single source.
   - **D — postpone 3.2** and take 5.1 next.
2. **CircaBC: closed (2026-12-15).** The S-CIRCABC links return 404 and
   the owner could not reach the archive (8.2). FR-2023-04 is therefore
   unavailable: 2023 uses the October plan. **The 2022 first outturn
   comes from INSEE's March 2023 release** (−4.72 %, the figures notified
   that spring; 8.2), decided 2026-12-15: one archived value, recorded in
   `edp_fr.json` with its INSEE URL and labelled with its source, in
   place of the October 2023 fallback (−4.8 %).
3. **Backfill from the Wayback Machine** (follows from 1): one-time script,
   each entry recorded with Eurostat URL, Wayback URL and sha256 —
   rather than a manual CircaBC download of all ~35 files.
4. **Which outturn: first outturn, decided** (April N+1, same table,
   mostly the same accounting basis): it isolates forecast error from
   later statistical revisions.
5. **Items: deficit only, decided;** debt and interest kept in the
   archive for 2.5.
6. **Peers (default, to confirm):** every EU country files the same
   table; France only now (the backfill would grow five-fold).
7. **Polarity (default, to confirm):** `neutral`, as for 3.1: the sign
   shows the direction; no red/green.

### 8.6 Caveats for the explainer and methodology
- **The April plan is a short-horizon forecast,** made at the end of March
  of the year itself; the October plan is close to a nowcast. Neither is
  the budget law's target (voted the previous December), which is not in
  these tables. Say "prévision d'avril/d'octobre", never "objectif du
  budget".
- **Each ratio uses its own table's GDP:** an error in pp mixes a deficit
  miss and a GDP miss.
- **Accounting breaks inside a pair:** 2014 (plan ESA 95, outturn ESA
  2010); 2024 if it ever gets a plan (base 2014 → 2020). Flag in the
  payload.
- **The first outturn is itself provisional** (`estimated` /
  `half-finalized` in the table) and is revised later.
- **Missing plans are information:** show them as "non publié", never as
  zero, and do not speculate on why in the copy.
- **2009 and 2020–2021** (crises) carry the largest errors; shown as they
  are, without comment.

### 8.7 Done when
The roadmap row's criterion ("Auto-capture new notifications; one-time
archive backfill committed with URLs; parser tests on ≥ 3 vintages"),
plus: KPI card and detail page live in production, tests and lint clean
(no new lint errors), docs updated per "After each item" (Part 3; session
entry = Session M).

### 8.8 Re-verification queries (run before coding)
```text
# 1. Current files: French PDF links on the Eurostat page
GET https://ec.europa.eu/eurostat/web/government-finance-statistics/excessive-deficit-procedure/edp-notification-tables
    → grep href for /FR-\d{4}-(04|10)\.pdf

# 2. Eurostat deletes old files (expect 404)
GET https://ec.europa.eu/eurostat/documents/1015035/18953640/FR-2024-04.pdf

# 3. Wayback captures of the French PDFs (pause between requests)
GET https://web.archive.org/cdx/search/cdx?url=ec.europa.eu/eurostat/documents/1015035/<folderId>/FR-YYYY-MM.pdf*&fl=timestamp,statuscode,mimetype,original
# raw bytes of one capture: https://web.archive.org/web/<timestamp>id_/<original>
# folder ids per vintage: from archived copies of the page in query 1
#   (https://web.archive.org/web/<timestamp>id_/<page URL>), or a broad
#   CDX prefix query on ec.europa.eu/eurostat/documents/1015035/* (slow)

# 4. Table 1 text of a PDF
python -c "import pdfplumber,sys; print(pdfplumber.open(sys.argv[1]).pages[1].extract_text())" FR-2026-10.pdf

# 5. Actuals-only dataset (confirms no planned year)
GET https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10dd_edpt1?geo=FR&sector=S13&sinceTimePeriod=2018
```

---

## Part 9 — Brief: 5.1 Concurrence dans la commande publique

**Status:** ✅ done and live 2026-12-18 (Session N in
`runtime-discoveries.md`). Brief written 2026-12-18 from
the source re-checked that day (everything below is as of 2026-12-18
unless dated otherwise). The owner settled every decision in 9.5 on
2026-12-18. The queries
behind 9.3 ran with DuckDB 2.0.1 in a scratch venv over the downloaded
parquet; neither is in the repo.

### 9.1 Goal
Every public buyer must publish the "données essentielles" of the contracts
it awards (DECP), including the procedure used and the number of bids
received. From those, show per year how often a public contract drew **a
single bid**, and how often it was awarded **without advertising or
competition** ("sans publicité ni mise en concurrence préalable"). Show both
nationally, by buyer category and by département. These two rates are the
usual competition indicators (the European Commission's Single Market
Scoreboard tracks both for contracts above the EU thresholds). Principle 2:
counts and shares only, the fill rate next to every rate, no adjectives, no
named buyers (5.2 is a separate item). Principle 3: the consolidation is a
third party's work and is labelled as such on screen.

### 9.2 Data — DECP consolidées (S10)

**Dataset.** data.gouv.fr `608c055b35eb4e6ee20eb325`, "Données essentielles
de la commande publique consolidées (format tabulaire)", Licence Ouverte
v2.0 (`lov2`), frequency `daily`, last modified 2026-12-18 03:08 UTC. It is
published by an individual (organisation "Colmo"; code
`github.com/ColinMaudry/decp-processing`), not by the State. It
consolidates **73 sources** (`statistiques-marches.json` → `sources`): the
ministry's PES feed, AIFE/DUME, purchasing platforms (Atexo, Maximilien,
Megalis, marches-publics.info…), scraped portals and a few large buyers.
The description says it is more complete than the ministry's own DECP
files.

**Resources** (resolve URLs from the dataset API each time: the path
carries the publication timestamp and changes daily):

| Title | Size | Use |
|---|---|---|
| `decp.parquet` | 279 MB (278,667,224 B) | The input |
| `decp.csv.gz` | 444 MB | Not needed |
| `schema.json` | 24 KB | Column definitions |
| `statistiques-marches.json` | 7 KB | Row count, source list, column list |
| `statistiques-sources.csv` | 12 KB | Per source: organisation, data.gouv URL, contracts, buyers |

Download from the Mac took ~6 s.

**Shape.** 3,400,907 rows, **1,900,596 distinct `uid`**, 67 columns
(`uid`, `procedure`, `techniques`, `offresRecues` SMALLINT,
`dateNotification` DATE, `acheteur_id`, `acheteur_categorie`,
`acheteur_departement_code`, `type`, `nature`, `montant`,
`modification_id`, `donneesActuelles`, `sourceDataset`, …). Up from 3.32 M
rows / 1.85 M uid on 2026-10-26.

**Counting a contract.** `uid` = buyer SIRET + internal id + CPV code. One
contract has several rows when it has several holders (`titulaire_*`) or
modifications (`modification_id` > 0). Per the dataset's description, a
modification can change only the holders, `montant` and `dureeMois`, so
**procedure and bid count belong to the initial award**: count one row per
`uid` with `modification_id = 0` (1,890,576 uid have one; the ~10 k
without one are dropped). This differs from 4.4's
"`donneesActuelles = true`", which picks the latest modification: either
works for procedure and bids, but `modification_id = 0` is the
definition. 6,956 uid have more than one distinct value of `offresRecues`
or `procedure` across their rows (multiple holders entered differently):
take one value (DuckDB `any_value`, or the min for determinism).

**Year** = year of `dateNotification`. There are no future dates (max =
today) and no nulls, but there are junk years (1–31, 200–1999: a few
hundred rows); the 2024+ filter removes them.

**`offresRecues` quality.**
- **99 is a placeholder:** 6,790 contracts, 6,778 of them from source `edf`,
  where every contract has 99. Treat as unknown.
- **0** (1,544 contracts in 2024, mostly `scrap_marches-publics.info`) and
  **> 200** (~550–1,400 a year) are implausible: treat as unknown.
- **Fill rate depends on the source:** ~100 % for most platforms, but the
  ministry's PES feed (`pes_marche_2024`, the largest source: 257 k contracts
  since 2024) is 65 %, AIFE/DUME 5 % and `scrap_marches-securises.fr`
  0.1 %. Among filled rows, single-bid shares also differ by source (PES
  28.8 %, most others 18–24 %). The national rate therefore moves with the
  source mix (9.6).

**`procedure` values (2024+).** Main values: `Procédure adaptée` (414 k),
`Appel d'offres ouvert` (255 k), `Marché passé sans publicité ni mise en
concurrence préalable` (49.5 k), `Procédure avec négociation` (18 k),
`Appel d'offres restreint` (14 k), null (5.2 k), `Dialogue compétitif`.
Spelling variants exist (`Appel d’offres ouvert` with a curly apostrophe,
`Marché négocié sans publicité…`, `Marché public négocié sans publicité…`):
classify "no competition" by matching `sans publicité` (case- and
accent-insensitive), not by exact value.

**Frameworks.** `nature` is almost always `Marché`. Frameworks are marked in
`techniques` (`Accord-cadre`: 37 % of 2025 contracts); `idAccordCadre` is
filled for ~17 %. The single-bid share is the same with or without
frameworks (2025, excluding no-competition procedures: 20.5 % for both).

**Buyer category** (`acheteur_categorie`, added by the consolidation):
`Commune`, `Groupement de communes`, `EPIC`, `Département`,
`Établissement hospitalier`, `Syndicat mixte`, `État`, `Région`,
`Département outre-mer`, and **null for 21 % of 2024+ contracts** (156 k,
nearly all with a valid 14-digit SIRET, so the gap comes from the
consolidation's enrichment, not from bad identifiers). `État` has only
~7 k contracts a year: State buyers are probably spread over null and
`EPIC`. Not verified.

**Département** (`acheteur_departement_code`, the buyer's location): 107
codes in 2024+ (the 96 metropolitan départements, 971–978, 986–988), 5.6 k
null.

**Publication lag.** Monthly counts in 2026 fall from ~20 k (Jan–Jul) to
12.7 k (Oct), 8 k (Nov) and 4.3 k (Dec, partial month), against 21–31 k in
the same months of 2025. Contracts keep arriving months after
notification, so **the current year is incomplete**. `ajoute_le` cannot
measure the lag: every 2024 contract has `ajoute_le` after 2025-06-30
(apparently a reprocessing date).

**Legal break, 1 April 2026.** Décret n° 2025-1386 of 29 December 2025
raised the threshold under which a buyer may award **supplies and
services** without advertising or competition from 40 k€ to **60 k€ HT**,
from 1 April 2026. For **works**, the 100 k€ threshold was made permanent
from 1 January 2026. The data shows the break: for contracts of
40–60 k€, the no-competition share went from 7.0 % (Q2–Q4 2025) to
**12.6 %** (Q2–Q4 2026). A web source also mentions a law n° 2026-403 of
26 May 2026 raising the works threshold again: **not verified, check on
Légifrance** before writing the methodology note.

### 9.3 What the data says (2026-12-18)
One contract = one `uid`, initial award. Bid count unknown when null, 0,
99 or > 200. Single-bid share = contracts with 1 bid ÷ contracts with a
known bid count, **excluding no-competition procedures** (decision 9.5.1).

| Year | Contracts | No competition | Bid count filled (excl. no competition) | Single bid (excl. no competition) | Single bid, all procedures (S10 definition) |
|---|---|---|---|---|---|
| 2019 | 132,368 | 2.2 % | 1.6 %¹ | 19.3 % | 13.0 % |
| 2020 | 180,260 | 2.7 % | 17.5 %¹ | 7.6 % | 11.6 % |
| 2021 | 250,830 | 2.7 % | 17.3 %¹ | 10.7 % | 13.2 % |
| 2022 | 273,884 | 3.3 % | 19.3 %¹ | 16.5 % | 17.2 % |
| 2023 | 275,860 | 3.6 % | 26.8 %¹ | 21.5 % | 21.5 % |
| **2024** | 291,366 | 6.1 % | 82.3 % | **22.0 %** | 25.4 % |
| **2025** | 276,276 | 6.5 % | 84.9 % | **20.5 %** | 24.6 % |
| 2026 (partial) | 189,440 | 7.6 % | 82.1 % | 18.6 % | 23.7 % |

¹ Fill rate over all procedures. Before 2024 the bid count is too sparse:
the single-bid series jumps 19 → 8 → 21 % with no real-world cause.

Reading:
- **Excluding no-competition procedures matters.** Contracts awarded
  without competition have one bid 84 % of the time, by design. Counting
  them inflates the single-bid share by ~4 points (24.6 % → 20.5 % in
  2025). The S10 figures (24.7 % / 23.7 %, 2026-10-26) used every
  procedure.
- **The figures drift between downloads.** On 2026-10-26 the 2024 fill rate
  was 79 % and the single-bid share 24.7 %; today they are 83.5 % and 25.4 %
  (same definition), as sources are added and backfilled. 2024 and 2025 are
  not final either.
- **By buyer category (2025, excl. no competition):** single bid ranges from
  15.4 % (EPIC, hospitals) to 28.7 % (régions) and 31.5 % (overseas
  départements, 870 contracts, fill 62 %). No competition: 3.5 %
  (syndicats mixtes) to 11–12 % (hospitals, overseas départements).
- **By département (2025):** 101 départements have ≥ 300 contracts with a
  known bid count (excl. no competition). Their single-bid share runs from
  10.5 % to 37.2 % (median 20.3 %, 10th–90th percentile 15.2–26.7 %).
  Below 300: 986 (1 contract), 975 (20), 988 (26), 987 (28), 978 (115),
  977 (165) and **Creuse (23): 180**.
- **By type (2025):** works 15.1 %, services 22.9 %, supplies 25.2 %.

### 9.4 Deliverables
**Backend**
- `fetchers/decp.py`: resolve the `decp.parquet` URL from
  `https://www.data.gouv.fr/api/1/datasets/608c055b35eb4e6ee20eb325/`
  (resource with `title == "decp.parquet"`), stream it to a temp file,
  aggregate with DuckDB, delete the parquet, then
  `save_raw("decp_aggregates", …)`. The raw file holds **counts, not
  rates**, so every threshold stays in the processor (principle 4,
  reproducible). Per year (2024 → current) × scope (national, each
  `acheteur_categorie` incl. null, each département incl. null): contracts,
  no-competition contracts, and among the others: known bid count, single
  bid. Also store the dataset's `last_modified`, the resource URL and size,
  and the total rows and uid. This is a documented exception to "raw as
  received", like OFGL communes (7.5.7) and EDP (8.4). Fail loudly if the
  resource is missing or a used column is gone.
- Memory: open DuckDB with `memory_limit='512MB'` and `threads=2`. The VPS
  (checked 2026-12-18) has 3.8 GB RAM, of which ~2.3 GB is available
  (shared with six other services' containers), 0.9 of 2 GB swap already
  in use, 2 vCPUs, and 14 GB free on `/`. The pipeline container has no
  memory limit. Measured on the Mac with those settings, the full
  aggregate (2024+, by year, category and département) peaks at **~330 MB
  RSS** and takes under a second; a full-file `count(DISTINCT uid)` peaks
  at ~315 MB. With `memory_limit='256MB'` both still finish (~260–290 MB
  RSS). The 279 MB parquet sits in a temp file during the step: stream the
  download (no 279 MB `response.content` in memory) and delete the file in
  a `finally`.
- `processors/kpi_procurement.py` → `kpi_procurement_competition.json`:
  standard payload. `france` = single-bid share (excl. no competition) per
  year, each point with `fill_rate` and `n`. A `secondary` block holds the
  no-competition share, with the 1 April 2026 break flagged. `by_category`
  and `by_departement` blocks give the latest complete year (both rates,
  fill rate, n), with département values under the minimum sample
  (9.5.6) set to `null` and the reason given, not dropped. The current
  year (9.5.3 C) goes in `france` with `provisional: true`; `build_latest`,
  `build_context` and the category and département blocks use the last
  complete year only. `source` names the third-party
  consolidation (9.6). Call `build_latest` and `build_context` on the
  national series' complete years. No `per_capita` block: these are shares.
- Register `decp` (fetch) and `kpi_procurement_competition` in the run
  chosen in 9.5.7.
- Pin `duckdb` in `requirements.txt` (MIT licence). Check the Docker image
  still builds on the VPS.
- Tests: build a tiny parquet in the test with DuckDB itself (no binary
  fixture). Cover: one contract with several holder rows and a
  modification counted once; 99 / 0 / > 200 treated as unknown;
  no-competition matched across spelling variants and excluded from the
  single-bid share; a junk year ignored; the minimum sample turning a
  département to `null`.

**Frontend**
- Registry entry: theme `efficacite` unless the owner says otherwise
  (9.5.9). Title such as "Concurrence dans la commande publique", card value
  = single-bid share. The explainer says what a single bid is, why
  no-competition contracts are excluded, and that this is the
  consolidation's coverage, not every contract. Fill rate shown next to the
  headline value and in the tooltip.
- Detail page: national series 2024 →, the current year drawn as a hollow
  or dashed point labelled "année en cours, données incomplètes" (9.5.3).
  The card value already follows the payload's `latest` when present
  (`latestFrom` in `adapters.ts`); keep the provisional point out of the
  card's sparkline too. The no-competition share comes as a
  second chart (break marker at April 2026), then the buyer-category and
  département views (9.5.5) on the same page. No new route unless 9.5.5
  chooses a separate page.
- `Methodology.tsx` and the `AppShell.tsx` footer: name the DECP
  consolidation, its author and licence, and data.gouv.fr. Update the KPI
  counts in `registry.test.ts` and `Overview.test.tsx` (17 → 18).
  Fixtures from real output (Part 4.5, step 7).

### 9.5 Decisions (owner, 2026-12-18)
1. **Single-bid definition: exclude no-competition procedures, decided.**
   Contracts awarded without competition have one bid by design; this is
   how the Single Market Scoreboard reads it. Counting every procedure (the
   S10 figures) would add ~4 points.
2. **Frameworks: keep, decided.** They are 37 % of contracts and the rate
   is the same with or without them.
3. **Current year: C, decided.** The data arrives months late (9.2).
   What showing it would do, measured on 2026-12-18:
   - **It would read as a fall that is partly an artefact.** 2026 so far:
     18.6 %, against 20.5 % (2025) and 22.0 % (2024). Q4 has the highest
     single-bid share every year (2024: 23.1 % vs 21.2–21.7 % in Q1–Q3;
     2025: 21.7 % vs 19.1–20.7 %), and Q4 2026 is barely in (25 k
     contracts vs 76 k in Q4 2025). Jan–Sep 2025 alone gives 20.0 %
     against 20.5 % for the full year. The source mix differs too: the
     consolidator's own collection (`decp_colmo`) is 7 % of 2026
     contracts against 19 % of 2025, so its contracts land late. How much
     of the 2-point gap is real cannot be told until the year fills in.
   - **Complete years move as well:** between 2026-10-26 and 2026-12-18
     the 2024 rate (all procedures) went 24.7 → 25.4 % and 2025's
     23.7 → 24.6 %. A partial year moves more.
   - **Side effects:** if it is the latest point, the card value, the
     year-on-year arrow and the automatic context sentence (2.4,
     `build_context`) would be computed on it (e.g. a "plus bas" sentence
     on a provisional value). 94 départements reach the 300-contract
     minimum in 2026 so far, against 101 in 2025. The no-competition share
     for 2026 also carries the 1 April threshold break.
   - **Options.**
     - **A — complete years only.** Add year N at the first run after
       30 June N+1. Simplest; the latest point is ~6–18 months old.
     - **B — current year as the latest point,** labelled "provisoire"
       on the chart, card and context sentence. Most current; the card
       would show the artefact above.
     - **C — current year on the chart only** (hollow or dashed point,
       "année en cours, données incomplètes"). The card value, arrow,
       context sentence and the category and département tables stay on
       the last complete year. Current information without making the
       headline depend on it. One more field in the payload
       (`provisional`) and a point style in the adapter. **Chosen.**
       Added while building (owner, 2026-12-18): year N stays provisional
       until 30 June N+1, so the January run does not make the barely
       filled previous year the headline.
4. **1 April 2026 threshold change: marked break and a one-line note
   naming the decree, decided.** No ≥ 100 k€ comparison series
   (`montant` is unreliable, S10).
5. **Département view: a table sorted by département code, decided.**
   The national value is shown as reference; no ranking, no map.
6. **Minimum sample per département: 300 contracts with a known bid
   count, decided.** In 2025 this leaves out 986, 975, 988, 987, 978, 977
   and Creuse.
7. **Refresh: the existing monthly cron (5th of the month), decided.** No
   new cron line.
8. **Peers: France only, decided.** An EU comparison would need TED /
   Single Market Scoreboard data (not verified) and covers only contracts
   above the EU thresholds.
9. **Polarity `neutral`, theme `efficacite`: decided for now;** the owner
   may revisit them later.
10. **Buyer categories: the consolidation's categories as they are, with
    "Catégorie non renseignée" (21 %) as its own row, decided.** Deriving
    them from the SIRENE legal category stays a possible later
    improvement.

### 9.6 Caveats for the explainer and methodology
- **Third-party consolidation:** the data is official (each buyer's own
  published data), but the consolidation, deduplication and buyer
  categories are the work of an independent project. Name it on screen
  (principle 3).
- **Coverage is not exhaustive** and changes over time: buyers that do not
  publish are missing, and sources are added retroactively, so past rates
  move between downloads (2024: +0.7 pt since October).
- **The fill rate differs by source,** and the ministry's PES feed, the
  largest, is the least complete (65 %). A rate is computed only over
  contracts with a known bid count, so it reflects the sources that report
  one.
- **One bid is not misconduct.** It can reflect a narrow market, a small
  lot or a remote location. Say "une seule offre reçue", never "absence de
  concurrence" for this rate. The no-competition share is a procedure
  choice the law allows below thresholds and in listed cases.
- **Thresholds move:** 1 April 2026 for supplies and services (9.2), so
  2026 and 2025 no-competition shares are not comparable without the note.
- **Before 2024 the bid count is too sparse** to use. The series starts in
  2024 by design, not because older contracts don't exist.
- **Never euro totals:** `montant` holds framework ceilings (S10).

### 9.7 Done when
The roadmap row's criterion ("Counts only; fill rate displayed next to
every rate; no euro totals"), plus: the fetcher runs in the chosen cron
on the VPS (`meta.json` step `ok`), the KPI card and detail page are live
in production, tests and lint are clean (no new lint errors), and the docs
are updated per "After each item" (Part 3; session entry = Session N).

### 9.9 Shipping (done 2026-12-18)
Steps used: push `dev`,
fast-forward `main`, push `main`; on the VPS pull, `docker compose up -d
--build api` (new dependency `duckdb`, so the image must be rebuilt), then
`docker compose run --rm --entrypoint python pipeline -m fetchers.decp`
and `-m processors.kpi_procurement`, and check
`/api/kpi/kpi_procurement_competition`. The VPS memory check above holds:
the step peaks at ~425 MB RSS. The VPS pulled `dev` from the public repo
first, so the file was served before `main` was pushed (no gap).

### 9.8 Re-verification queries (run before coding)
```text
# 1. Dataset metadata and current resource URLs (licence, last_modified, sizes)
GET https://www.data.gouv.fr/api/1/datasets/608c055b35eb4e6ee20eb325/
    → resources[title == "decp.parquet"].url

# 2. Columns and row count without the parquet
GET <statistiques-marches.json url from query 1>   → nb_lignes, colonnes_triees, sources

# 3. Per-year contracts, fill, single bid (DuckDB, after downloading decp.parquet)
WITH m AS (SELECT uid, min(offresRecues) o, min(procedure) p, min(dateNotification) dn
           FROM 'decp.parquet' WHERE modification_id = 0 GROUP BY uid)
SELECT year(dn) y, count(*) n,
       avg((p ILIKE '%sans publicit%')::int) nopub,
       count(*) FILTER (WHERE o = 1 AND p NOT ILIKE '%sans publicit%')
     / count(*) FILTER (WHERE o BETWEEN 1 AND 200 AND o <> 99 AND p NOT ILIKE '%sans publicit%') single
FROM m WHERE year(dn) >= 2024 GROUP BY y ORDER BY y;

# 4. Placeholders and categories still as described
SELECT sourceDataset, count(*) FILTER (WHERE offresRecues = 99) FROM 'decp.parquet' GROUP BY 1 ORDER BY 2 DESC LIMIT 3;
SELECT acheteur_categorie, count(DISTINCT uid) FROM 'decp.parquet' GROUP BY 1;

# 5. Threshold law (works threshold after law n° 2026-403?)
https://www.legifrance.gouv.fr → Code de la commande publique, art. R2122-8
```

---

## Part 10 — Brief: 2.2 Où vont 1 000 € de dépense publique

**Status:** brief written 2026-12-18 from the source re-checked that day
(everything below is as of 2026-12-18). The owner settled 10.5.1–4 on
2026-12-18 and confirmed the defaults of 10.5.5–8 on 2026-12-29. Built
2026-12-29 (Session O in `runtime-discoveries.md`, which corrects the
reconciliation gaps given in 10.3); live the same day. The checks behind 10.3 ran
in a scratch directory with the repo's own `decode_jsonstat`; nothing
was added to the repo.

### 10.1 Goal
Turn total public spending into a figure anyone can hold: of every
1 000 € spent by the general government (State, local authorities, social
security), how many euros go to pensions, hospitals, schools, debt
interest, defence… France, any year since 1995, the 10 COFOG functions
with their sub-functions, next to a peer country or the EU27. Principle 2:
amounts only, the COFOG function names, no "useful / wasteful" framing.
Acceptance (Part 2): new page; numbers reconcile to S1 totals.

### 10.2 Data — Eurostat `gov_10a_exp` (S1)
- Same endpoint and decoder as Phase 1
  (`fetchers/eurostat.py`, `decode_jsonstat`). Dataset updated
  2026-10-21. Licence: Eurostat re-use policy (free re-use, cite the
  source), already credited on the Methodology page.
- **Slice needed:** `sector=S13`, `unit=MIO_EUR`, `na_item=TE`, **all
  80 `cofog99` codes** (TOTAL, 10 level-1, 69 level-2), geos FR DE IT
  ES NL SE EU27_2020, from 1995: **220 KB** of JSON. Today's
  `eurostat_exp` fetch takes only TOTAL, GF01–GF10 and GF1002 (but for
  2 units × 3 transactions, 281 KB); adding all level-2 codes to it
  would make it ~1.9 MB, mostly cells nobody reads. Proposed: a second
  small fetch in the same module, `save_raw("eurostat_cofog2", …)`,
  leaving `eurostat_exp` and its six processors untouched.
- **French labels exist upstream:** `lang=fr` returns the official
  French COFOG ("CFAP") names, e.g. GF0107 "Opérations concernant la
  dette publique", GF1007 "Exclusion sociale n.c.a.". Fetch the slice
  with `lang=fr` and use those names (some need light shortening for
  display, see 10.5.6), instead of translating 79 labels by hand.
- **Coverage (cells present, level 1 / level 2):**

  | Geo | Level 1 | Level 2 |
  |---|---|---|
  | FR, ES, NL | 1995–2024 | 1995–2024 |
  | DE | 1995–2024 | 2000–2024 |
  | IT, SE | 1995–2024 | 2001–2024 |
  | EU27_2020 | 2010–2024 | 2010–2024 |

  No 2025 yet (the 2025 COFOG release is expected around February 2027;
  the annual run of 1 February or 1 June picks it up). 2023–2024 are
  flagged provisional (`p`) for FR, DE 2022–2024 and ES 2024. No UK
  (post-Brexit, as for every Eurostat KPI).
- **Refresh:** the annual run, beside the existing Eurostat fetches.

### 10.3 What the data says (France 2024)
Total expenditure 1 671.8 Md€. Reconciliation: the 10 level-1 functions
sum to TOTAL within 0.2 M€, and each function's level-2 children sum to
the function within 0.2 M€, for every geo and year checked (2001, 2010,
2024). Gaps are rounding; the processor should assert them (tolerance
e.g. 1 M€ or 0.01 %).

| Function (COFOG) | € per 1 000 € | Largest sub-functions (€) |
|---|---|---|
| GF10 Protection sociale | 414.5 | old age 234.5, sickness & disability 50.2, family 39.9, unemployment 29.0, survivors 24.3, social exclusion 21.8 |
| GF07 Santé | 156.2 | hospital 65.4, outpatient 54.9, medical products 26.1 |
| GF01 Services généraux | 108.3 | **debt interest 35.2**, general services 32.2, executive & legislative 25.6, basic research 11.9 |
| GF04 Affaires économiques | 99.3 | transport 36.3, general economic & labour 27.1, R&D 12.8 |
| GF09 Enseignement | 88.9 | secondary 38.1, pre-primary & primary 25.2, tertiary 7.4 |
| GF02 Défense | 32.4 | military defence 28.5 |
| GF03 Ordre et sécurité publics | 31.2 | police 17.3, law courts 5.0, fire 4.7, prisons 3.1 |
| GF08 Loisirs, culture et culte | 25.8 | cultural services 11.3, sport 9.3 |
| GF06 Logement et équipements collectifs | 25.2 | community development 16.3, housing 5.0 |
| GF05 Protection de l'environnement | 18.1 | waste 9.5, waste water 3.1 |

Peers, level 1, 2024 (€ per 1 000 €): social protection FR 415, DE 413,
IT 422, ES 410, NL 373, SE 380, EU27 400; health FR 156, EU27 150;
general public services FR 108, IT 154, EU27 124; education FR 89,
SE 144, NL 115, EU27 97. The shares are close; the gap between countries
is mostly in total spending relative to GDP, which this page does not
show (10.5.4).

Other points:
- **About 101 € of every 1 000 € was borrowed in 2024**: deficit (B9)
  169.1 Md€ ÷ total expenditure 1 672.7 Md€ in `gov_10a_main`
  (`eurostat_main`, already fetched). That TE differs from the COFOG
  TOTAL by 0.9 Md€ (0.05 %); use each figure only with its own
  dataset.
- 5 negative level-2 cells out of 11 k (EU27 GF0108, NL 1996 GF0406, SE
  GF0806 / GF1009 in old years), none for France. Display them as they
  are; they do not affect any sum.
- Many level-2 cells are 0 (553), e.g. FR GF0105 or GF0108 (transfers
  between levels of government cancel out in the consolidated S13
  total). Hide zero rows.

### 10.4 Deliverables
**Backend**
- `fetchers/eurostat.py`: `fetch_eurostat_cofog2()` (slice above,
  `lang=fr`), registered in `run_annual` next to the other Eurostat
  fetches.
- `processors/spending_breakdown.py` → `spending_breakdown.json` (not a
  `kpi_*` file: it is a page, like `local_*.json`). Per geo and year:
  TOTAL in Md€, and for each function and sub-function its amount (Md€)
  and euros per 1 000 €. Plus the French labels, the provisional flags,
  the "borrowed" figure if 10.5.3 keeps it, `source`, `methodology`
  (French), `last_updated`. Assert the reconciliation (10.3); fail the
  step, not the page, if it breaks. Deterministic, reads only the raw.
  Rounding rule in 10.5.5.
- Tests (copy the `raw_dir` fixture of `test_phase1.py`): a tiny
  JSON-stat with 2 functions × 2 sub-functions; the per-1 000 € values;
  the rounding rule (rounded values sum to 1 000 and children to their
  parent); a broken reconciliation raising; a missing peer year giving
  no entry rather than zeros.

**Frontend**
- New page (route in 10.5.7), link in the header nav (`AppShell.tsx`).
  Year selector (France's years, 1995–2024), comparison selector (peers
  available that year, 10.2), the breakdown as a sorted horizontal bar
  list (one row per function: name, euros, bar), expandable into its
  sub-functions (10.5.1). No pie or treemap: bars read amounts best and
  stay legible on mobile and for screen readers. A "€ par habitant"
  view is out of scope (2.1 covers amounts per head on the KPI pages).
- Fixture `frontend/src/fixtures/spending_breakdown.json` from real
  output; getter like the local-finances page's.
- `Methodology.tsx`: describe the page (COFOG, consolidated general
  government, provisional years). The footer already names Eurostat.
- KPI counts in the tests do not change (no new KPI).

### 10.5 Decisions (owner, 2026-12-18: 1–4; 2026-12-29: 5–8 as proposed)
1. **Depth.** A: **level 1, each function expandable into its
   sub-functions** (69 rows, zeros hidden). B: level 1 only (simpler,
   but hides the most telling detail: pensions 235 € and debt interest
   35 € sit inside broader functions). **A decided.**
2. **Comparison.** A: **France and one comparator side by side on each
   row** (default EU27, else any peer; level 1 and level 2 alike when
   the comparator has them). B: switch the whole breakdown to another
   country (no side-by-side reading). C: France only. **Decided: France
   only unless the data is really there for the other country, then A.**
   It is (10.2: every peer at level 1 from 1995 and level 2 from
   2000–01, EU27 from 2010, all reconciled), so A, with the comparator
   shown only for the years and levels it has (10.5.8).
3. **"Dont X € empruntés".** A: **one line above the breakdown: "En
   2024, environ 101 € de ces 1 000 € ont été financés par l'emprunt"**
   (B9 ÷ TE, France and comparator, from data already fetched).
   B: leave it out (the deficit KPIs already show it). **A decided.**
4. **Spending relative to GDP.** The breakdown says where money goes,
   not how much is spent. A: **one sentence giving total spending in
   Md€ and % of GDP for the year** (S1 `PC_GDP`, already fetched for
   TOTAL). B: none. **A decided.**
5. **Rounding.** **Whole euros, largest-remainder so the 10 functions
   sum to exactly 1 000 € and each function's sub-functions to their
   function;** values under 0.5 € shown as "< 1 €". Alternative: one
   decimal everywhere (no forced sums).
6. **Labels.** **Eurostat's French COFOG names, with a short display
   name for the longest** (e.g. GF0101 "Organes exécutifs et
   législatifs, affaires financières et fiscales, affaires étrangères"),
   full name in a tooltip or the methodology.
7. **Route and entry points.** **`/depenses` ("Où vont 1 000 €"),
   header nav link, and a one-line teaser on the Overview** linking to
   it. Alternative: header link only.
8. **Years shown.** **All of France's years (1995–2024), the
   comparator only where it has data** (EU27 from 2010, DE level 2 from
   2000, IT/SE from 2001). Alternative: 2010+ only, so the EU27 is
   always available.

### 10.6 Caveats for the explainer and methodology
- **Consolidated general government**: State, local authorities and
  social security together, transfers between them removed. It is not
  the State budget (the "1 000 €" are not the 1 000 € of a tax bill;
  2.3 "Mes impôts" will make that link).
- **COFOG classifies by purpose, not by ministry**: debt interest is a
  sub-function of general public services (GF0107), pensions of social
  protection (GF1002), the Health insurance's reimbursements of health
  (GF07).
- **Shares are not levels**: two countries can spend the same share on
  health with very different euros per head or % of GDP (10.5.4).
- **Provisional years** (FR 2023–2024) are revised at the next release.
- **Social contributions and transfers count as spending**: a pension
  paid is spending, even though it is income for the retiree.

### 10.7 Done when
The roadmap row's criterion (new page, numbers reconcile to S1 totals,
checked by the processor's assertion), plus: the fetch and processor are
`ok` in `meta.json` on the VPS, the page is live, tests and lint clean
(no new lint errors), docs updated per "After each item" (Part 3;
session entry = Session O).

### 10.8 Re-verification queries (run before coding)
```text
# 1. Slice: all COFOG codes, French labels, France + peers + EU27
GET https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp
    ?format=JSON&lang=fr&sector=S13&unit=MIO_EUR&na_item=TE&sinceTimePeriod=1995
    &geo=FR&geo=DE&geo=IT&geo=ES&geo=NL&geo=SE&geo=EU27_2020
    → `updated`, 80 cofog99 codes, latest year, `status` flags

# 2. Reconciliation: decode, then per geo/year compare sum(level 1) to TOTAL
#    and sum(children) to each function (expect ≤ 0.2 M€)

# 3. Borrowed share (if 10.5.3 A)
GET …/gov_10a_main?format=JSON&geo=FR&sector=S13&unit=MIO_EUR&na_item=B9&na_item=TE&time=2024
```

---

## Part 11 — Brief: 5.2 Marchés publics, acheteur par acheteur

**Status:** brief written 2026-12-29 from the DECP file published that day
(everything below is as of 2026-12-29). The owner settled every decision
in 11.5 the same day; 11.5.4 also changes the live 5.1 figures. The queries behind 11.2–11.3 ran in a
scratch directory with the repo's DuckDB; nothing was added to the repo.

### 11.1 Goal
Let anyone look up a public buyer (their city, hospital, région) and see how
often its contracts drew a single bid, next to similar buyers. It is a
**lookup, not a ranking**: the original row said "top buyers by single-bid
share", and 11.2 shows why that list would not survive a hostile fact-check
(principle 1). Principle 2: a named institution, a count and a share, no
adjective. Principle 3: same third-party consolidation as 5.1, named on
screen.

### 11.2 Data — DECP consolidées (S10), per buyer
Same file, contract definition and unknown bid counts as 5.1 (9.2, 9.3).
Buyer = `acheteur_id` (14-digit SIRET), with `acheteur_nom`,
`acheteur_categorie` and `acheteur_departement_code`. In 2025: 15,236
buyers, 12,757 of them with at least one known bid count (excl. no
competition).

Problems that only show at buyer level:
- **Some buyers have "1 bid" on every contract in one source.** In the
  ministry's PES feed (`pes_marche_2024`), 12 buyers in 2025 (584
  contracts) and 12 in 2024 (395) have ≥ 20 known bid counts, all equal
  to 1. No other source has a single such case. Probably a default value,
  not verified with the source. Toulon: 104 contracts at 100 % in PES,
  against 26–28 % in its two other sources; that alone moves it from 26.5 %
  (2024) to 57.4 % (2025). La Hague (73.9 %, 35.4 % without the PES
  contracts) and Ugine (46.8 %, 13.2 %) are the two others above the
  minimum sample. Rule in 11.5.4.
- **A software vendor appears as a buyer.** Atexo (SIREN 440909562), which
  runs purchasing platforms, has 216 known bid counts in 2025 and a 71.8 %
  share. Many titles are software tests or training exercises ("test -
  LOT1", "Travaux de restructuration de l’école (stagiaire 3)", "Formation
  Maximilien"). Effect on the 5.1 national share: 0.05 point.
- **Names are SIRET labels.** Nearly all of the city of Marseille's
  contracts sit under "Commune de Marseille (Direction Ressources
  Humaines)" (2,268 of them), although their subjects cover the whole city.
  Of the 357 buyers in 11.3, 128 have a bracketed suffix, often "(Mairie)";
  3 have no name (SIRET 13000190200373, 13000190200274, 64552016400000);
  two fire services share the name "SCE Départemental Incendie et Secours".
- **Category is null for 68 of the 357** (social landlords, universities,
  purchasing bodies…), as in 5.1.
- **High shares can be real and ordinary.** Val de Seine Aménagement
  (95.2 %, 105 contracts) and Vierzon (63.0 %) list many contracts whose
  titles start with "MS", probably follow-on contracts under a framework
  (not verified). The Resah, a hospital purchasing body, went from 47.5 %
  to 67.6 %, all from one platform. The page cannot explain each case; the
  caveats must (11.6).

### 11.3 What the data says (2025, excl. no competition)

| Minimum known bid counts | Buyers | Share of known-bid contracts covered | Median change 2024 → 2025¹ |
|---|---|---|---|
| 50 | 1,010 | 57 % | 5.8 pts |
| **100** | **394** | **38 %** | **5.0 pts** |
| 200 | 113 | 20 % | 3.0 pts |
| 300 | 53 | 14 % | not measured |

¹ Among buyers above the minimum in both years.

- **With the fill rule (≥ 80 %, 11.5.2): 357 buyers**, 35 % of the
  known-bid contracts. 37 buyers are left out by the fill rule alone (e.g.
  Valenciennes hospital, 37 % filled).
- **With 11.5.4 and 11.5.5 as well: 353 buyers.** Atexo is excluded;
  Toulon, La Hague and Ugine drop out because their fill rate or sample
  becomes too low. Median 18.1 %, 10th–90th percentile 6.8–32.8 %.
  213 of the 353 also pass the same rules in 2024.
- **Margin of error:** at 100 contracts and a 20 % share, about ±8 points
  (95 %). Show the count next to every share.
- **Median by category (the 353):** communes 21.0 % (75 buyers),
  groupements de communes 16.1 % (58), départements 20.7 % (56), EPIC
  15.4 % (41), hospitals 10.4 % (24), État 19.0 % (11), syndicats mixtes
  18.9 % (11), régions 23.0 % (9), overseas département 29.7 % (1); no
  category 16.7 % (67).

### 11.4 Deliverables
**Backend**
- `fetchers/decp.py`: add a per-buyer block to the raw
  `decp_aggregates` file: year × `acheteur_id` with name, category,
  département and the same four counts as today, after 11.5.4. Keep buyers with ≥ 50 known bid counts in the year
  (~1,000 a year) so the file stays small; the real thresholds stay in the
  processor. No new download, step or dependency. Re-measure the peak
  memory (9.4: ~425 MB on the VPS).
- 5.1 (11.5.4): the all-"1" rule goes in the fetcher's shared `known` /
  `single` flags, so the national, category and département counts follow
  it too. Add the rule to `kpi_procurement.py`'s methodology text and
  refresh the 5.1 fixture.
- `processors/procurement_buyers.py` → `procurement_buyers.json` (a page
  file, not a `kpi_*`). Year = the last complete year, by 5.1's 30 June
  rule: reuse it, don't copy it. Per buyer: SIRET, display name,
  département, category, and for that year and the one before: share,
  known bid count, fill rate. A previous year that fails 11.5.2 is `null`
  with its reason. Plus the category medians, the national share, the
  thresholds, the exclusions, `source`, `methodology` (French),
  `last_updated`. Buyers sorted by name, accents ignored.
- Register the step after `kpi_procurement_competition` in the monthly run.
- Tests (extend `test_procurement.py`, which builds its parquet with
  DuckDB): a buyer at 99 and one at 100 known bid counts; a fill rate just
  under and at 80 %; an all-"1" source treated as unknown at 20 contracts
  and kept at 19; an excluded SIREN; a category with too few buyers getting
  no median; alphabetical order.

**Frontend**
- New page (11.5.7): a search field over the alphabetical list of names
  (with département), then the chosen buyer: share, number of contracts,
  fill rate, previous year, category median, national share. The list
  shows names only, no shares, so it cannot be read as a ranking. The buyer
  is in the URL (`?acheteur=<siret>`), like `?code=` on "Finances locales".
- No match: say that buyers with fewer than 100 known bid counts, or under
  80 % filled, are not shown, and that some buyers do not publish.
- No sorting by share, no red/green, no "best / worst", no map.
- Link from the 5.1 detail page; `Methodology.tsx` section; fixture from
  real output. KPI counts in the tests do not change (no new KPI).

### 11.5 Decisions (owner, 2026-12-29)
1. **Name buyers: yes, as a lookup, decided.** Official data about
   institutions. No top list (11.2).
2. **Minimum sample: 100 contracts with a known bid count and a fill rate
   ≥ 80 %, on the last complete year, decided.** Pooling 2024 and 2025
   would give ~1,000 buyers at 100 (before the fill rule), but the figures
   would not match 5.1's 2025 tables.
3. **Order and wording: decided.** Alphabetical. "Part des marchés ayant
   reçu une seule offre", with 5.1's caveat that one bid is not an
   irregularity. Compared with the median of the same category; buyers
   without a category get the national share.
4. **All-"1" sources: treat the bid count as unknown, decided,** when a
   buyer has ≥ 20 known bid counts in one source and year and all are 1.
   **Apply it to 5.1 too**, so both pages agree: the national share would
   go from 20.5 to 20.3 % in 2025 and from 21.9 to 21.8 % in 2024.
   Alternative: 5.2 only, 5.1 untouched, with the difference stated.
5. **Exclusions: a short list in the code, by SIREN, published in the
   methodology, decided.** Atexo to start with. Review the ~353 names once
   before launch, and log any buyer that is new to the list at each run.
   Alternative: no exclusions, which would show Atexo as a buyer.
6. **Names: drop "(Mairie)" by rule and correct a few names by hand,
   decided** (Marseille, the 3 unnamed) in a small SIRET → name table. A buyer
   still without a name is not shown. Other suffixes stay: some tell State
   services apart.
7. **Route and entry point: `/marches-publics`, linked from the 5.1 detail
   page only, decided.** Alternative: also a header link (the header
   already has four).
8. **Category median: only with ≥ 5 buyers shown in the category,
   decided;** otherwise the national share. Today this affects only the
   overseas département.

### 11.6 Caveats for the explainer and methodology
- All of 9.6 applies (third-party consolidation, coverage, drift between
  downloads, one bid is not misconduct, no euro totals).
- **A share describes published contracts with a known bid count**, not
  everything the buyer purchased.
- **Small samples move:** half of the buyers shown in both years changed by
  about 5 points or more. Don't read a one-year change as a trend.
- **What a buyer purchases matters:** supplies draw a single bid more often
  than works (25.2 % against 15.1 % in 2025, 9.3), and follow-on contracts
  under a framework may count one by one.
- **Absent does not mean good or bad:** most buyers are too small to show,
  and Toulon would be absent because of its data.
- **Purchasing bodies** (Resah…) buy for others: their share is not that of
  their members.

### 11.7 Done when
A named buyer can be found and read on mobile; the methodology explains the
thresholds, the exclusions, the all-"1" rule and the third-party
consolidation; the name review (11.5.5) is done; the step is `ok` in
`meta.json` on the VPS; the page is live; tests and lint clean (no new lint
errors); docs updated per "After each item" (Part 3; session entry =
Session P).

### 11.8 Re-verification queries (run before coding)
```text
# 0. Download decp.parquet as in 9.8, then in DuckDB:
CREATE TABLE c AS
WITH m AS (SELECT uid, min(offresRecues) o, min(procedure) p, min(dateNotification) dn,
                  min(acheteur_id) id, min(acheteur_nom) nom, min(acheteur_categorie) cat,
                  min(sourceDataset) src
           FROM 'decp.parquet' WHERE modification_id = 0 GROUP BY uid)
SELECT *, year(dn) y, coalesce(p ILIKE '%sans publicit%', false) nc,
       coalesce(o BETWEEN 1 AND 200 AND o <> 99, false) known
FROM m WHERE dn >= DATE '2024-01-01' AND dn <= current_date;

# 1. Buyers that pass 11.5.2 (357 on 2026-12-29, before 11.5.4–5)
SELECT id, min(nom), count(*) FILTER (WHERE NOT nc AND known) k,
       count(*) FILTER (WHERE NOT nc AND o = 1) / k AS single
FROM c WHERE y = 2025 GROUP BY id
HAVING k >= 100 AND k >= 0.8 * count(*) FILTER (WHERE NOT nc);

# 2. All-"1" sources (12 buyers in 2025, all in pes_marche_2024)
SELECT src, id, min(nom), count(*) k FROM c WHERE y = 2025 AND NOT nc AND known
GROUP BY src, id HAVING k >= 20 AND count(*) FILTER (WHERE o = 1) = k;

# 3. Atexo still listed as a buyer
SELECT y, count(*) FROM c WHERE id LIKE '440909562%' GROUP BY y;
```

---

## Appendix — Reproducible sample queries (2026-10-26)

URL-encode query strings (quotes, spaces, accents) when running these with a
script; they are shown decoded for readability.

```text
# S1 Eurostat COFOG × transaction, France
https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_exp?format=JSON&geo=FR&sector=S13&unit=MIO_EUR&na_item=D1&na_item=TE&cofog99=GF01&cofog99=GF1002&cofog99=TOTAL

# S2 Eurostat sub-sector balances
https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_main?format=JSON&geo=FR&unit=MIO_EUR&na_item=B9&sector=S1311&sector=S1313&sector=S1314&sector=S13

# S3 Eurostat tax burden
https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10a_taxag?format=JSON&geo=FR&geo=DE&sector=S13_S212&unit=PC_GDP&na_item=D2_D5_D91_D61_M_D995

# S4 Eurostat debt by holder
https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/gov_10dd_ggd?format=JSON&geo=FR&sector=S13&na_item=GD&maturity=TOTAL&unit=PC_GDP&sector2=S2&sector2=S121&sector2=S1_S2

# S5 OECD tax-to-GDP
https://sdmx.oecd.org/public/rest/data/OECD.CTP.TPS,DSD_REV_COMP_OECD@DF_RSOECD,/FRA+DEU+GBR+SWE+ITA+ESP+NLD+OECD_REP.TAX_REV.S13._T._T.PT_B1GQ.A?format=csv

# S6 OECD public employment
https://sdmx.oecd.org/public/rest/data/OECD.GOV.GIP,DSD_GOV@DF_GOV_EMPPS_REP_2025,/A.FRA+DEU+ITA+ESP+NLD+SWE+GBR+OECD......?format=csvfilewithlabels

# S7 Performance (target attainment since 2007)
https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/performance-atteinte-de-la-cible-generale-du-budget-de-l-etat-depuis-2007/records?limit=30

# S9 OFGL filtered export (4 aggregates, all communes, 2024)
https://data.ofgl.fr/api/explore/v2.1/catalog/datasets/ofgl-base-communes-consolidee/exports/csv?select=exer,insee,com_name,ptot,agregat,montant,euros_par_habitant&where=exer=date'2024' and agregat in ("Encours de dette","Frais de personnel","Dépenses d'équipement","Epargne brute")

# S10 DECP consolidated (resource list)
https://www.data.gouv.fr/api/1/datasets/608c055b35eb4e6ee20eb325/

# S11 OpenFisca
POST https://api.fr.openfisca.org/latest/calculate
{"individus":{"p1":{"salaire_de_base":{"2025":36000},"date_naissance":{"ETERNITY":"1990-01-01"}}},
 "foyers_fiscaux":{"f1":{"declarants":["p1"],"impot_revenu_restant_a_payer":{"2025":null}}},
 "menages":{"m1":{"personne_de_reference":["p1"]}},"familles":{"fa1":{"parents":["p1"]}}}
```

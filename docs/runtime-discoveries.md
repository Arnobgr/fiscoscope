# Runtime discoveries — Fiscoscope

Session-by-session build log, moved out of `CLAUDE.md` (2026-05-22) so the
session-start file stays short. These notes persist across sessions; append a
new entry here (not in `CLAUDE.md`) when ending a session. Durable methodology
lives in these entries; the blocked-work reference is in `known-gaps.md`.

---

## Session implementation plan

Work one session per row. Always start by reading this file and the relevant PRD
sections. Always end by updating the status column and the Runtime discoveries
section below, then commit.

| # | Scope | Key files | Status |
|---|-------|-----------|--------|
| 1 | Scaffolding — structure, config, stubs, CLAUDE.md | `config.py`, `requirements.txt`, `.gitignore`, all stubs | ✅ done |
| 2 | INSEE idBank resolver | `fetchers/insee_idbank_resolver.py` | ✅ done |
| 3 | All fetchers | `insee_bdm.py`, `budget_execution.py`, `oecd.py`, `urssaf.py`, `france_travail.py` | ✅ done |
| 4 | Allocation & overhead KPIs | `processors/cofog.py`, `kpi_overhead.py`, `kpi_allocation.py` | ✅ done |
| 5 | Remaining KPIs | `kpi_friction.py`, `kpi_monthly.py`, `kpi_sustainability.py`, `kpi_outcomes.py` | ✅ done |
| 6 | Orchestration + publisher | `run_pipeline.py`, `publishers/r2_upload.py` | ✅ done |
| 7 | Integration test | Full `python run_pipeline.py --mode full`, fix any API surprises | ✅ done |

---

## Runtime discoveries

> Fill this in as sessions progress. These notes persist across sessions.
> Per-session task briefs for the completed Sessions 1–7 were removed once
> their work shipped; the durable outcomes are recorded below. Original briefs
> remain in git history if ever needed.

- **Sessions 2–3 — datacenter IP block (OBSOLETE).** INSEE/OECD/data.gouv.fr/
  data.economie.gouv.fr/open.urssaf.fr originally `403`'d from this VPS. The block
  was lifted before Session 7 (see Session 7 prep); ignore unless 403s return.

- **Session 4 — processor helpers (still current).** `processors/__init__.py` holds the
  shared helpers: `load_insee_series()` (rebuilds logical_name → DataFrame from the latest
  `data/raw/insee_bdm_*.json` + `insee_idbanks.json`), plus `annual_values`, `build_latest`,
  `write_output`, `now_iso`, `to_year`, `latest_raw`. `cofog.py` holds the COFOG bucketing
  (its API changed in Session 8 — see there). Processors read the raw cache only, never
  re-fetch, and are deterministic. `requirements.txt` lists `pandas` (runtime dep).

- **Session 5 — Friction Ratio denominator decision (still the live methodology).** PRD §5.3
  names "total taxes collected" but no tax-revenue series is resolved, so total revenue is
  derived as `total_apu_expenditure + fiscal_balance (B9)`; friction spend is the
  administrative COFOG bucket (GF01+GF02+GF03), debt interest left inside GF01 (not added
  again). France-only. (Other Session 5 notes — tax-expenditure, kpi_monthly, outcomes,
  sustainability — are superseded by Sessions 7d/8/9/10.)

- **Session 6 — orchestrator is fail-soft (still current).** Every fetcher/processor runs
  inside `_run_step`, which records `status: ok | skipped | error` (with the exception
  message) into `meta.json.sources` and never re-raises — one outage can't abort the run,
  and `NotImplementedError` lands as `skipped`. `run_pipeline.py` calls `load_dotenv()` from the repo-root `.env` *before* importing `config`. (The `--no-upload` flag and the R2 publisher were removed in Session E — output is now served by `api.py`, not uploaded.)

---

- **Session 7 prep (2026-05-15) — IP block lifted; durable prep work.** The datacenter
  `403`s are gone from every host. Four upstream breakages found here were all fixed in
  Sessions 7a–7d (INSEE ZIP/positional schema → 7a; OECD 8-dim DSDs → 7b; France Travail
  XLSX → 7c; INSEE BDM XML + budget/monthly → 7d). Still-live prep: a generic Firefox UA
  in `fetchers/__init__.py` (`DEFAULT_HEADERS`) threaded through every `requests.get`;
  `requirements.txt` pinned to exact versions (`requests==2.33.1`, `pandas==2.3.3`,
  `boto3==1.43.6`, `python-dotenv==1.2.2`). Plan for 7a–7d:
  `docs/superpowers/plans/2026-05-15-upstream-data-source-fixes.md`.

---

- **Session 7a — INSEE resolver ported to the new ZIP / positional schema (still current).**
  The mapping CSV has only 4 columns (`famille`, `idbank`, `list_mod`, `list_var`); every
  dimension is decoded by zipping `list_var.split('.')` with `list_mod.split('.')` per row.
  `download_mapping()` scrapes `https://www.insee.fr/fr/information/2862759` for the latest
  `*_correspondance_idbank_dimension.zip` link and extracts the CSV. Dimension names
  changed from the old flat CSV (`FREQ`→`PERIODICITE`, `SECT_INST`→`SECT-INST`,
  `COFOG`→`FONCTION`). Two resolver rules set here are **still live** (the rest — the APU
  aggregates D1/OTE/P5K2/D62/B9NF/D41 — were re-pointed to CNT-2020-CSI in Session 8):
    - `gdp_nominal`: `famille=CNA-2020-PIB`, `PRIX_REF=VAL`, `NATURE=VALEUR_ABSOLUE`,
      `UNITE=EUROS_COURANTS` (CNA-2014-PIB is `SERIE_ARRETEE=TRUE`).
    - `cpi`: `famille=IPC-2025`, no `OPERATION` dim — match `INDICATEUR=IPC`,
      `COICOP2018=00`, `PRIX_CONSO=00`, `NATURE=INDICE`, `MENAGES_IPC=ENSEMBLE`,
      `ZONE_GEO=FE`, `CORRECTION=BRUT`, `PERIODICITE=M`.
  COFOG `cofog_gf01..gf10` stay on `CNA-2014-DEP-APU` (`FONCTION=FON01..FON10`,
  `OPERATION=OTE`, `SECT-INST=S13`) — frozen at 2020, stitched with OECD in Session 8.

---

- **Session 7b — OECD 2025-edition DSDs use 8 dimensions; "% of GDP" code renamed.**
  Both Government-at-a-Glance 2025 dataflows now expose 8 key dimensions (was 5) in
  this order, confirmed live against the SDMX structure endpoint
  (`/public/rest/dataflow/OECD.GOV.GIP/<dsd>/latest?references=descendants`):
    - `DSD_GOV_COFOG`:       `FREQ . REF_AREA . MEASURE . UNIT_MEASURE . SECTOR . EXPENDITURE . EDITION . CATEGORY`
    - `DSD_GOV_TRANSACTION`: `FREQ . REF_AREA . MEASURE . UNIT_MEASURE . SECTOR . TRANSACTION . EDITION . CATEGORY`
  Filter strings now use 7 dots (`A.{peers}..PT_B1GQ....`). The plan's `PT_GDP` value
  was wrong: the actual SDMX `UNIT_MEASURE` code for "% of GDP" is **`PT_B1GQ`**
  (B1GQ is the SDMX concept for GDP at market prices). Other UNIT_MEASURE values
  available are `PT_OTE_S13*` (% of expenditure), `PT_PCOS_S13`, `PT_TAX_REV`,
  `USD_PPP`, etc. — switch as needed for non-ratio KPIs. Both fetchers verified
  live: COFOG → 4025 rows × 32 columns, fiscal → 1764 rows × 32 columns; raw cached
  at `data/raw/oecd_{cofog,fiscal}_2026-05-16.json`. When the 2027 edition ships,
  re-run the structure-discovery probe — dimension order is not guaranteed stable
  between editions.

---

- **Session 7c — France Travail fetcher: switched to XLSX reader.** Dataset
  `561fa8bbc751df54a1cdbb48` ("Allocataires de l'assurance chômage") is now
  XLSX-only and its title no longer contains the old keyword, so the
  prior search-based resolver returns nothing. Resolver now hits the data.gouv.fr dataset endpoint
  directly and picks the national XLSX resource (`format=excel`, URL
  contains `indem`, title without `region`). The published URL
  (`https://statistiques.francetravail.org/indem/teleindemalloc`) redirects
  cleanly 302→301→200 to a `pr-rooms.com` CDN — no cookies, no anti-bot,
  `DEFAULT_HEADERS` alone is enough; no `Referer` needed beyond what
  `data.gouv.fr` already provides via the resource record. The XLSX
  (`backend/data/raw/france_travail_indemnisation.xlsx`, ~630 KB) has 12
  sheets. The PRD-relevant one is **"Brut France"** (France métropolitaine
  + Dom, données brutes — the CVS variants are seasonally adjusted; "Brut
  France métropolitaine" excludes the Dom). Header layout is unusual: row 3
  carries top-level groupings (AC / ETAT / FORMATION / PRE RETRAITE /
  ASSURANCE CHOMAGE / ETAT / AUTRES), row 4 is blank, **row 5 carries the
  48 individual allocation columns** (header offset = 5, 0-indexed). Data
  starts row 6 and runs monthly from 2006-01 through the most recent month
  (verified: 240 rows × 49 cols). The sheet exposes **`indemnisés` per
  allocation**, not `allocataires` in the strict sense; it includes
  a final **`Total (1+2+3)`** column that aggregates all allocations and
  is the right column to read for the headline national indemnisés count.
  The fetcher returns the full wide DataFrame (no aggregation) so future
  KPIs can slice by allocation type if needed. `openpyxl==3.1.5` pinned
  (released 2024-06-28; PyPI's `pip index` confirms it's the latest stable
  and 22 months old, well past the project's ≥1-week pinning rule).

---

- **Session 7d — full-pipeline integration; three upstream changes patched.**
  Every step now reports `status: ok` except the two by-design `skipped`
  entries (`kpi_tax_expenditure`, `budget_plrg`). Final fixes:
    1. **INSEE BDM dropped JSON entirely.** `api.insee.fr/series/BDM/V1/data/...`
       no longer honours the `?format=sdmx-json` query param (returns `400
       "Unknown query parameter 'format'"`) and ignores `Accept:
       application/...+json` content negotiation, always serving SDMX 2.1
       `StructureSpecificData` XML. Rewrote `fetchers/insee_bdm.py` to drop the
       `format` param, parse the XML with `xml.etree.ElementTree`, and save
       pre-parsed `[{idbank, date, value}]` records (instead of the raw API
       blob). Key XML quirk: the root element declares prefixed namespaces only
       (`xmlns:message`, `xmlns:ss`, …) with no default xmlns, so the
       `<Series>` and `<Obs>` elements live in the **empty namespace** — use
       `root.iter("Series")` / `series.iter("Obs")`, *not*
       `iter("{<ss-uri>}Series")`. `_parse_sdmx_json` kept as a one-line
       `pd.DataFrame(cached_list)` shim so `processors/__init__.py::
       load_insee_series()` doesn't need to change.
    2. **`budget_plrg` is PDF-only now.** The slug varies year-to-year
       (`plrg-2024`, `projet-de-loi-relatif-aux-resultats-de-la-gestion-...-plrg-2025`)
       but every recent PLRG dataset on data.economie.gouv.fr exposes a single
       PDF "notice explicative" — the tabular CSV/Excel export of
       mission/program/title spending was discontinued. No KPI processor
       consumes PLRG, so `fetch_plrg_execution()` now raises
       `NotImplementedError` with a clear message; the orchestrator's existing
       `NotImplementedError → skipped` branch surfaces it cleanly (same
       pattern as `compute_tax_expenditure`).
    3. **`kpi_monthly` ODS dataset is wide-format.**
       `situations-mensuelles-budgetaires-series-longues` no longer exposes a
       long `(date, label, value)` shape. It's now one row per
       **`ligne_d_information`** label (26 rows) with one column per month-end
       named **`DD_MM_YYYY`** (e.g. `31_01_2024`, `29_02_2024`, …, `31_03_2026`).
       Other id columns: `niveau_hierarchique`, `niveau_hierarchique_de_la_ligne`,
       `categorie`, `sous_categorie`. Replaced the `DATE_FIELDS` / `LABEL_FIELDS`
       / `VALUE_FIELDS` resolver with: detect date columns via
       `re.compile(r"^\d{2}_\d{2}_\d{4}$")`, melt them, and parse `DD_MM_YYYY`
       → `YYYY-MM`. Updated `LABEL_FIELD = "ligne_d_information"` and the
       classifier substrings to match the dataset's actual line labels —
       `REVENUE_TOTAL_KEYS = ["total recettes nettes du budget général"]` and
       `SPENDING_TOTAL_KEYS = ["total dépenses nettes du budget général"]`
       (was previously a list of variant spellings; only the exact label
       appears in the data). Dropped `"tva"` from the TVA category keys because
       the dataset uses the spelled-out form `"Taxe sur la valeur ajoutée"`
       and `"tva"` would match nothing while inviting accidental false
       positives if a future row mentions e.g. `"sous-TVA"`. Run verified end
       to end: revenue / spending / balance series populate, YoY %s computed.
    4. **`meta.json` now carries `latest_year` / `latest_month`.** New
       `_extract_latest_period(output_path)` helper in `run_pipeline.py`
       best-effort reads `data/output/<step_name>.json`, peeks at
       `france[-1]["year"]` (and the payload-root `last_month` for the
       monthly KPI), and merges those keys into the per-step status dict
       inside `_run_step`. Wrapped in `try/except Exception: return {}` so
       fetcher steps (no output JSON) and any malformed file leave the
       existing `status` untouched — fail-soft contract preserved.
  (The 7d "base-2014 stops at 2020" data gap was resolved in Session 8.)

---

- **Session 8 — killed the 2020 ceiling. `CNA-2020-DEP-APU` does not exist;
  used CNT-2020-CSI + OECD stitch instead.** Per-user goal: no KPI may stop at
  2020. The Session 7d follow-up assumed a `CNA-2020-DEP-APU` family — **it is
  not in the INSEE mapping.** The only base-2020 APU families are
  `CNA-2020-PIB` (GDP, already used) and `CNA-2020-CSI` (5 rows of *ratios*,
  useless). Two-part fix:
    1. **APU aggregates → `CNT-2020-CSI` (quarterly, base 2020).** This family
       carries D1, OTE, B9NF, D41, D62, P5K2 for `SECT-INST=S13` with
       `NATURE=VALEUR_ABSOLUE`, `UNITE=EUROS`, and — critically — data from
       **1949-Q1 (OTE: 1980) through 2025-Q4**, so it fully *replaces* the
       frozen `CNA-2014-DEP-APU`/`CNA-2014-CSI` aggregates with no stitch
       needed. Repointed `wage_bill_apu`, `total_apu_expenditure`,
       `public_investment`, `social_benefits`, `fiscal_balance`,
       `debt_interest` in `SERIES_SEARCH_RULES`. Disambiguators:
       `COMPTE=E` (emplois/uses) for the flows, `COMPTE=SO` for the B9NF
       balance line. No `FONCTION` dimension here (it's sector accounts, not
       DEP-APU). **`wage_bill_central` (S13111) deleted** — CNT-2020-CSI has
       no central-state breakdown and no KPI consumed it.
    2. **Quarterly→annual in `annual_values()`.** It now detects period format:
       `YYYY` passes through; `YYYY-QN` is summed across the 4 quarters with
       **incomplete years dropped** (so a partial 2026 won't appear until
       Q4 lands); monthly `YYYY-MM` raises (CPI is loaded but no processor
       aggregates it, so this never fires in practice).
    3. **COFOG has no base-2020 home → stitch INSEE+OECD in `cofog.py`.** No
       INSEE family carries the FON01..FON10 functional breakdown past 2020
       (CNT-2020 families have no FONCTION dim). So `cofog_gf01..gf10` stay on
       `CNA-2014-DEP-APU` (frozen at 2020) and `processors/cofog.py` now
       *stitches* OECD GIP 2025 COFOG for France (already cached, 2007–2023,
       `MEASURE=GE`, `UNIT_MEASURE=PT_B1GQ` = % of GDP) for years after the
       last INSEE year. OECD %-of-GDP is converted to EUR via `gdp_nominal`
       so every downstream ratio stays in EUR/EUR and methodology-consistent.
       New API: `bucket_cofog(series, gdp_by_year)` (was `bucket_cofog(series)`)
       returns a DataFrame with a `total` column and a per-row `source`
       tag (`"INSEE"|"OECD"`); `function_eur_stitched(gf, series, gdp)` returns
       a single function's stitched EUR series (used by pension/investment for
       GF10). `base_break_note()` was **removed** — the per-datapoint `source`
       tag in each KPI JSON now self-documents the seam. **Seam quality:** at
       the 2020 overlap INSEE vs OECD agree within ±0.44pp of GDP per bucket
       (productive bucket: INSEE 14.28% vs OECD 14.72%). The visible jump at
       2020→2021 in productive_spend (14.28→15.49) is mostly the real
       post-COVID GF04 (economic-affairs) surge, ~0.44pp of it is the seam.
  **Result (verified via `--mode annual --no-upload`):** every KPI advances —
  `kpi_overhead_rate` → 2025, `kpi_sustainability` → 2024 (GDP-limited),
  `kpi_friction_ratio` / `kpi_productive_spend` / `kpi_pension_investment` →
  2023 (OECD COFOG limit). The new upstream ceiling is OECD's 2023, not 2020.
  **Each KPI now carries a `"source"` field per France datapoint.** Peer
  benchmarking remains deferred per the user (Phase 1.5); OECD COFOG is used
  here only as France's own post-2020 COFOG source, not for peer overlays.

---

- **Session 9 — PLF "dépenses fiscales" fetcher abandoned (no costed tabular
  data). `kpi_tax_expenditure` stays `skipped`.** Per-user decision after a
  full catalog probe: option 1 (skip cleanly), with options 2 & 3 documented
  below as future paths. **What exists** on data.gouv.fr / data.economie.gouv.fr:
    - `plf-2024-vm-tome-2_depenses-fiscales` — 468 rows, the most recent full
      list, but **uncosted**: only `(impôt, sous-catégorie, type, code numérique,
      description, finalité)`. No montant, no year columns. (data.gouv.fr id
      `655d451f3950fa796da6435b`; mirror ODS dataset same name.)
    - `top-8-depenses-fiscales-ir2021dlf-bces` — **8 rows only**, but costed:
      `cout_2021/2022/2023_en_millions_d_euros`, `nombre_beneficiaires_2021`.
      A one-off top-IR snapshot, not the full list.
    - `plf2023_voies_et_moyens_t2_liste_des_depenses_fiscales` and the
      `plf-201x-recettes-fiscales-nettes` sets — **0 records** (deprecated).
  KPI 5.8 needs count + total cost + ratio-to-revenue + YoY; 3 of 4 need cost,
  which is **PDF-only** (PLF *Voies et Moyens, Tome II*). So no usable fetcher.
  `compute_tax_expenditure()` keeps raising `NotImplementedError` (message
  updated to state the real reason), surfaced by the orchestrator as `skipped`
  — same pattern as `budget_plrg`. No fetcher file was created (a stub that
  only raises would be dead code; the existing processor skip is enough).
  **Fallback option 2 — parse the Tome II PDF (if this KPI becomes a priority):**
  The full costed table (one row per dépense fiscale, with chiffrage for years
  N-2 executed / N-1 estimated / N forecast) is published annually as a PDF
  on the Bercy/budget site (~September–October, alongside the PLF). Process:
  (a) resolve the latest "Voies et Moyens Tome II" PDF URL — slug varies
  year-to-year, search the data.gouv.fr/budget catalog; (b) extract tables
  with `pdfplumber` or `camelot` (pin a version per the ≥1-week rule); (c) the
  layout shifts between editions, so detect the chiffrage columns by header
  text ("Chiffrage pour 20NN") rather than position; (d) cache raw extracted
  rows to `data/raw/plf_depenses_fiscales_*.json`. This is a brittle, sizeable
  fetcher — give it its own session and budget for yearly maintenance.
  **Fallback option 3 — headline aggregate only (cheaper, lower fidelity):**
  France publishes a single national total dépenses-fiscales figure (~€80–90Bn/yr)
  in the budget documents. Track just `total_cost_eur_bn` and
  `ratio_to_revenue_pct` (revenue denominator already available from
  CNT-2020-CSI). Drop the per-expenditure breakdown and count. Caveat: the
  total is still PDF/text-sourced, so this needs either a small PDF scrape of
  the summary line or a documented manual-update step — which bumps against the
  project's "no hardcoded data" constraint, so treat it as a stopgap only.

---

- **Session 10 — Outcomes KPI shipped HEALTH-ONLY as dual time series.**
  Per-user decisions: (a) ship health only — **PISA is not in OECD's SDMX API**
  (the dataflow catalog has enrolment, per-student expenditure `DSD_EAG_UOE_FIN`,
  instruction time, and TALIS, but no student-performance scores; PISA ships via
  separate downloads/the PISA explorer), so the education side is a documented
  gap; (b) **dual time series**, not "indexed to OECD average" — peer
  benchmarking is deferred, so the KPI emits France health spend and life
  expectancy as two parallel series and lets the reader judge whether outcomes
  track spend. Implementation:
    - **New fetcher `fetch_oecd_life_expectancy()`** in `fetchers/oecd.py`.
      Dataset `OECD.ELS.HD,DSD_HEALTH_STAT@DF_LE`. The DSD has **13 dimensions**
      in order `REF_AREA.FREQ.MEASURE.UNIT_MEASURE.AGE.SEX.SOCIO_ECON_STATUS.
      DEATH_CAUSE.CALC_METHODOLOGY.GESTATION_THRESHOLD.HEALTH_STATUS.DISEASE.
      CANCER_SITE`, so the France key is `FRA.A.LFEXP.Y.Y0._T.......` (12 dots,
      7 trailing wildcards). `MEASURE=LFEXP`, `AGE=Y0` (at birth), `SEX=_T`
      (total), `UNIT_MEASURE=Y` (years). Defaulted `start_year=INSEE_START_YEAR`
      (1995, not OECD's 2000) so it spans the same range as the health-spend
      series. Verified live: France 1995→2023, 29 annual points (78.1y→83.0y).
    - **`compute_outcomes()` rewritten** (`processors/kpi_outcomes.py`): health
      spend = GF07 COFOG `function_eur_stitched("GF07", …)` / nominal GDP × 100
      (so it reuses the Session 8 INSEE+OECD stitch and inherits `source` tags);
      life expectancy read from the cached `oecd_life_expectancy` raw filtered to
      `LFEXP/Y0/_T`. Output schema changed from the old `france/peers/latest`
      placeholder to `{health: {spend_pct_gdp[], life_expectancy_years[]},
      education: null, peers: {}, latest: {...}}`. Registered
      `oecd_life_expectancy` in `run_pipeline.run_annual()`.
  Verified end to end: both series 1995–2023 (29 pts). Note the intended signal
  is already visible — 2015→2020 spend +0.86pp of GDP while life expectancy was
  flat (82.4→82.3y). **Education gap reopen path:** if PISA becomes a priority,
  source it from the OECD PISA explorer bulk download or a data.gouv.fr mirror
  (not SDMX), interpolate the triennial surveys linearly per PRD §5.9, and add
  an `education` block mirroring `health`. `write_output` still logs "0 France
  data points" for this KPI because the payload has no `france` key — cosmetic,
  left as-is.

---

- **Session A (2026-05-20) — peer benchmarking wired for overhead, friction,
  productive spend (plan `docs/superpowers/plans/2026-05-20-backend-kpi-expansion.md`).**
  Three KPIs now carry a populated `peers` block; no new fetches (OECD COFOG +
  fiscal raw already cached). Shared helpers added to `processors/__init__.py`:
  `OECD_PEERS = [DEU,GBR,ITA,ESP,NLD,SWE]` (FRA excluded), `OECD_AVG_KEY`,
  `load_oecd_long(source)` (latest `data/raw/{source}_*.json` → long DF with
  `country/year/value` + lower-cased `transaction/expenditure/measure/unit_measure`),
  and `peer_series(df)` → `{country: [{year,value}], OECD_AVG: [...]}` where
  **OECD_AVG is the unweighted per-year mean across the 6 peers present**.
    - `kpi_overhead`: peers = D1 / total-expenditure (both % of GDP), level-comparable
      to France's D1/OTE.
    - `kpi_productive_spend`: peers = productive bucket (GF04+GF05+GF06) / total COFOG.
    - `kpi_friction_ratio`: peers = admin bucket (GF01+GF02+GF03) / total COFOG.
      **Trend-comparable only, not level-comparable** — France's denominator is
      revenue (expenditure+balance) but the peer denominator is total expenditure.
    The COFOG-bucket construction is a single helper `_cofog_bucket_peers(codes)`
    in `kpi_allocation.py`, imported by `kpi_friction.py`.
  - **Peer floor is 2007** (OECD GIP limit) vs. France's 1995/1998 — upstream, not a bug.
  - **Pension/investment peers stay deferred** — OECD fiscal raw has no P51
    (gross fixed capital formation) and PRD §5.5 names no peer source.
  - **PLAN DEVIATION (user-approved) — the A2 `_T` total-expenditure code does not
    exist under `MEASURE=GE` in the cached `oecd_fiscal`.** The plan assumed
    `tot = ge[ge['transaction']=='_T']`; in the cache, `MEASURE=GE` carries only
    component transactions (`D1,D3,D4,D6M,KE,P2,_O_CE`) and `_T` appears only under
    `MEASURE=OUT`/`PRCO` (neither is total expenditure — they give nonsensical
    ratios of 109%/44%). Total general-government expenditure is the **sum of the
    GE component transactions** (all % of GDP): ΣGE = 55.35% for FRA 2019, matching
    the real ~55%-of-GDP figure, and D1/ΣGE = 22.33% matches France's own KPI
    value 22.32%. So `kpi_overhead` uses
    `ge.groupby(["country","year"])["value"].sum()` as the denominator, not `_T`.
    The COFOG-bucket peers (A3) were unaffected — they already sum GF01..GF10.
  - **Verified** via each module's `__main__` + `--mode annual --no-upload`: all
    three KPIs `status: ok`, each `peers` has the 6 codes + `OECD_AVG` (FRA absent),
    France series unchanged (overhead 1995–2025, friction/productive 1995–2023).

---

- **Session B (2026-05-20) — sustainability gains France Maastricht debt + OECD
  deficit/debt peers** (same plan as Session A).
  - **France debt series — `DETTE-TRIM-APU-2020` (quarterly, base 2020).** New
    `public_debt_ratio` resolver rule. **PLAN DEVIATION (data-verified):** the
    plan's `DETTE_MAASTRICHT_INTRUMENTS=TOT` finds nothing — for the S13 Maastricht
    debt %-of-GDP series the instrument code is **`F`** (total financial
    liabilities); `TOT` never co-occurs with `NATURE=PROPORTION`/`UNITE=POURCENT`.
    Resolves uniquely to idbank `010777608`. Debt is a **STOCK** → annual figure is
    the year-end Q4 quarter (2024-Q4 = 112.6%), via new `year_end_value()` in
    `processors/__init__.py` (mirrors `annual_values` but takes Q4, not the sum;
    annual 'YYYY' input passes through).
  - **Peer deficit + debt — one GIP dataflow, NOT the plan's two.** **PLAN
    DEVIATION (data-verified):** the plan's `DSD_GOV_FIN_INSTR` debt dataflow has
    **no % of GDP** unit (only `PT_FD4_S13` = % of total debt, and `USD_PPP`), and
    the `SDD.NAD,DSD_NASEC10_IDC@DF_TABLE12_IDC` deficit set is a 135 MB unfiltered
    pull. Both peer series come instead from **`OECD.GOV.GIP,DSD_GOV@DF_GOV_PF_2025`**
    ("Public finance main indicators"), dims
    `FREQ.REF_AREA.MEASURE.UNIT_MEASURE.SECTOR.EDITION.CATEGORY` (7 → 6 dots).
    Keys: deficit `A.{countries}.GNLB.PT_B1GQ.S13..` (GNLB = net lending/borrowing),
    debt `A.{countries}.GGDM.PT_B1GQ.S13..` (**GGDM = Maastricht** gross debt —
    matches France's INSEE Maastricht line, e.g. FRA 2023 GGDM 109.9% vs INSEE
    109.5%; the alternative `GGD` SNA gross debt runs ~12pp higher and is NOT
    level-comparable). Both verified live: 7 countries, 2007–2024, 126 rows.
    `fetch_oecd_deficit()` / `fetch_oecd_debt()` cache `oecd_deficit_*` /
    `oecd_debt_*`; each key pins a single MEASURE+UNIT so `load_oecd_long` +
    `peer_series` need no extra filtering. Registered both in `run_annual()`.
  - **Payload shape grew:** `kpi_sustainability.json` now carries
    `"debt": {"france": [...]}` and a two-part `"peers": {"deficit": {...},
    "debt": {...}}` (each = 6 peers + `OECD_AVG`). France deficit series unchanged.
  - **Verified** via `--mode annual --no-upload`: no errors; `oecd_deficit`/
    `oecd_debt` `ok`, `kpi_sustainability` `ok` → 2024; France debt 31 pts
    (1995–2025), 2024 = 112.6%; peer blocks FRA-absent; DEU 2023 deficit −2.48%.

---

- **Session C (2026-05-20) — tax-expenditure source spike: DECISION = BUILD (GTED
  via Zenodo).** A spike, not a build — no fetcher/KPI written this session. Session 9
  deferred `kpi_tax_expenditure` because no costed, multi-year, full-list tabular source
  was known; this session re-checked every candidate and **found one**, so the decision
  flips to *build* (scheduled as Task C2 in the plan, gated on user go-ahead). Every
  source checked, with format / multi-year-costed availability / licence:
  - **data.gouv.fr catalog sweep** (the plan's hyper-specific multi-term queries all
    returned **0 results** — data.gouv's search needs broad terms; `q="depenses fiscales"`
    returns the real 6-dataset catalog). Confirms Session 9 at field level:
    - `plf-2024-vm-tome-2-depenses-fiscales` — CSV/JSON, licence **notspecified**, 468
      rows, columns = impôt / catégorie / type / **code numérique** / description /
      finalité. **UNCOSTED** (no montant, no year cols). Full list, no cost.
    - `plf2023-voies-et-moyens-t2-liste-des-depenses-fiscales` — CSV/XLSX/JSON, lov2;
      the ODS export now returns only record-metadata columns → **0 real records**
      (deprecated/empty).
    - `top-8-depenses-fiscales-ir2021dlf-bces` — CSV/JSON, licence **lov2** (Licence
      Ouverte 2.0, redistribution OK). **COSTED** (`Coût 2021/2022/2023 en M€`, nombre
      bénéficiaires 2021) but only **8 rows, impôt-sur-le-revenu subset**, a one-off
      (last modified 2023-03-10). Partial, not the full list.
    - `liste-des-8-depenses-fiscales-les-plus-couteuses-...-ir` — same shape, 8-row IR
      snapshot (2018), lov2.
    - Two Cour-des-comptes-style "efficience / gestion des dépenses fiscales" reports
      (2017/2019, odc-odbl) — thematic/narrative, not a full costed table.
    - `plf-201x-recettes-fiscales-nettes` sets — tax **revenue**, not tax expenditures.
    → data.gouv.fr verdict unchanged from Session 9: no full-list, costed, multi-year
    tabular source. Best costed = the 8-row IR snapshot.
  - **GTED — Global Tax Expenditures Database (the lead, CC-BY).** The website
    (`gted.net` → `gted.taxexpenditures.org`) sits behind a **Cloudflare JS challenge**
    ("Just a moment…", `server: cloudflare`) — `requests` + `DEFAULT_HEADERS` get `403`
    on every path, so the site itself is NOT scrapable without a headless browser. **But
    the full database is mirrored on Zenodo**, reachable via the Zenodo REST API with
    `DEFAULT_HEADERS` (no Cloudflare): concept record `12585656`; latest **v1.3.2 =
    record `17312217`** (published 2025-10-10), a single **18.57 MB XLSX**
    (`GTED_FullDatabase_20251010.xlsx`), download verified HTTP 200. Licence
    **CC-BY-4.0** (Zenodo metadata + GTED site agree) → redistribution permitted with
    attribution (cite Redonda, von Haldenwang & Aliu; DIE/CEP). Sheets: `Information,
    TEProvisions, RevenueForgone, NumberofBeneficiaries, Background_data, Source Tables`.
    The **`RevenueForgone`** sheet is the costed long table (150,705 rows total): columns
    `Country, ProvisionID, Year, RF (LCU), Projection/Estimate, Note, RF (USD),
    RF % of GDP, RF % of Tax`. **France (`Country=="FRA"`): 10,896 rows, 869 distinct
    provisions, years 1999–2025, every row costed** (`RF (LCU)` = EUR; ~400 provisions
    reported per year). Annual ΣRF (LCU) matches France's published dépenses-fiscales
    headline (2024 ≈ €79.8 Bn, 2018 ≈ €96.5 Bn — the real ~€80–90 Bn/yr). This is a
    **clean, costed, multi-year, redistribution-OK tabular source** → satisfies KPI 5.8's
    needs (count + total cost + ratio + YoY).
  - **Eurostat** `gov_10a_taxag` — tax **revenue** aggregates (ESA 2010 detailed
    receipts), **no** France tax-expenditure / niches-fiscales dataset. Not applicable.
  - **performance.gouv.fr / forge.dgfip, Cour des comptes / Assemblée nationale** — the
    official full costed list (Voies et Moyens *Tome II*) remains **PDF-only** in these
    channels; no tabular open-data mirror beyond what data.gouv.fr already carries. GTED
    supersedes the need to parse these.
  **Build caveats to honour in Task C2 (do not lose these):** (1) fetch from **Zenodo,
  not gted.net** — resolve the latest version from the concept record `12585656`
  (`/api/records/12585656` → follow to the newest version) so the fetcher tracks new
  releases without a hardcoded record id; (2) **CC-BY-4.0 requires attribution** — emit
  the GTED citation/DOI in the KPI JSON `source` and surface it in the frontend; (3) GTED
  is a **third-party academic compilation** of France's own PLF data, not a primary
  statistical-agency feed like the rest of the pipeline — its provision count (~400/yr)
  and Revenue-Forgone definition differ slightly from France's PLF (~468 lines), so state
  the methodology/source clearly; (4) data is an **annual XLSX snapshot** (one big file),
  read it with the pinned `openpyxl==3.1.5`. **Session 9's option-2 (PDF parse of Tome II)
  and option-3 (headline aggregate) are now FALLBACKS ONLY** — preferred path is GTED.
  - **BUILT (Task C2, same day, user-approved) — `kpi_tax_expenditure` is now `ok`, no
    longer `skipped`.** New `fetchers/tax_expenditure.py`: resolves the newest GTED release
    via the Zenodo **concept** record (conceptrecid **`5940165`**, concept DOI
    `10.5281/zenodo.5940165`) at `…/records/5940165/versions/latest` — **no version id
    hardcoded** (the earlier `12585656` is the v1.3.0 version record, *not* the concept).
    Downloads the XLSX from Zenodo (gted.net is Cloudflare-blocked; Zenodo is not), reads
    sheet `RevenueForgone`, filters `Country=="FRA"`, caches the 6 KPI columns
    (`ProvisionID, Year, RF (LCU), Projection/Estimate, RF % of GDP, RF % of Tax`) to
    `data/raw/tax_expenditure_*.json`. `compute_tax_expenditure()` (in `kpi_outcomes.py`,
    rewritten from the `NotImplementedError` stub) emits France `[{year,
    total_cost_eur_bn, count, projection, ratio_to_revenue_pct, yoy_change_pct}]`,
    `peers: {}`, 1999–2025 (27 pts). Decisions/gotchas:
      - **UNIT MISMATCH (the one real trap):** GTED `RF (LCU)` is in **absolute EUR**
        (e.g. 5.295e10), but INSEE CNT-2020-CSI revenue is in **millions of EUR**
        (2023 revenue = 1,456,129 = €1,456 Bn). The ratio scales revenue ×1e6:
        `total_eur / (revenue × 1e6) × 100`. Forgetting this gives ~7,000,000%.
      - `count` = provisions **reported** that year (~405–409; **includes ~300/yr costed
        at zero** — a zero-cost niche still exists). `FRA0000` is a real €1 Bn provision,
        not an aggregate/total row — nothing to exclude. No duplicate provision-year rows.
      - The **two most recent years (2024, 2025) are GTED `Projection`** (forecasts) →
        `"projection": true`; all earlier years are `Estimate` → `false`. The frontend
        must not present projected years as actuals.
      - Revenue denominator = `total_apu_expenditure (OTE) + fiscal_balance (B9NF)` (same
        as friction/debt-service), emitted only for years with INSEE revenue.
      - **No new dependency** (openpyxl/pandas/requests already pinned). Registered as the
        `tax_expenditure` fetch step in `run_annual()` (before the KPI block).
    **Verified** via `--mode annual --no-upload`: `tax_expenditure` + `kpi_tax_expenditure`
    both `ok`; series 1999→2025; 2018 peak €96.5 Bn / 7.58% of revenue, 2023 €81.7 Bn /
    5.61%, 2025 (projection) €75.6 Bn / 4.84%. All other KPIs unchanged; `budget_plrg`
    remains the only by-design `skipped` step.

---

- **Session D (2026-05-21) — orphaned-source KPI evaluation (plan
  `docs/superpowers/plans/2026-05-20-backend-kpi-expansion.md`).** Four orphaned
  inputs evaluated; two built (#1, #2), two deferred (#3, #4).
  - **D1 decision = BUILD #1 + #2, DEFER #3 + #4.** Sanity-checked the Urssaf
    annualization and ratio scale against the cached raw before building.
    - **Urssaf raw** (`data/raw/urssaf_2026-05-16.json`, 116 rows): every year
      **1997–2025 has all 4 quarters** (none dropped by the "complete-year"
      filter — the unsorted file made early rows *look* sparse, but `groupby`
      confirms 29 complete years). `ms_t_60j_cvs` is the seasonally-adjusted
      quarterly private wage bill in **absolute EUR** (1998 ≈ €78.5 Bn/quarter).
    - **UNIT MISMATCH (the trap the plan's D1 step exists to catch).** INSEE
      `wage_bill_apu` (D1_S13, CNT-2020-CSI) is in **millions of EUR**
      (2023 = 346,293 = €346.3 Bn), but Urssaf `ms_t_60j_cvs` is **absolute EUR**
      (2023 ΣQ = 703,264,232,755 = €703.3 Bn). The plan's literal D2 ratio
      `public / private × 100` is therefore **off by exactly 1e6** (yields
      ~5e-5%). **Fix (data-verified, documented CNT-2020-CSI convention from
      Session C): scale public ×1e6** → `public × 1e6 / private × 100`. Corrected
      ratio is **49–57%, trending down** (1997 ≈ 57% → 2023–25 ≈ 49–50%; public
      payroll grows slower than the private wage bill, with a real 2020 COVID blip
      to 54.8% as the private bill dipped) — squarely in the plan's expected
      40–55% band, so the build proceeds.
    - **#3 France Travail — DEFERRED (no efficiency ratio possible yet).** The
      cached `france_travail_*` table gives an indemnisés *count* (`Total (1+2+3)`),
      a level not a ratio. The natural efficiency metric — **benefit € per
      recipient** — needs a benefit-**spend** series the France-Travail file does
      not carry. To build it later, add one of: the COFOG **GF10.5 unemployment
      sub-function** (EUR spend, sliceable from the OECD GIP COFOG raw or an INSEE
      functional series) as numerator over the count, or a France-Travail
      *expenditure* (allocations versées, € montant) file. Until then it stays
      orphaned.
    - **#4 CPI deflation — DEFERRED (utility, not a KPI).** `cpi` is a
      transformation (constant-euro reframing), not a standalone metric. Build it
      only when a KPI wants constant-euro framing; `cpi` remains loaded but
      unconsumed.
  - **D2 BUILT — `kpi_wage_ratio` (`processors/kpi_wage_ratio.py`, new).** Formula:
    `wage_bill_apu (D1_S13, millions) × 1e6 / private wage bill (Σ4 Urssaf
    ms_t_60j_cvs quarters, absolute EUR) × 100`. The `× 1e6` is the unit
    correction above — **a deliberate deviation from the plan's literal
    `public / private × 100`**, which was off by 1e6. Private side hand-rolls the
    4-quarter sum (Urssaf isn't an INSEE BDM series, so `annual_values` can't read
    it; the standard helpers — `annual_values`, `build_latest`, `latest_raw`,
    `load_insee_series`, `now_iso`, `write_output` — are reused everywhere else).
    France-only (no peer source). Registered in **`run_monthly()`** after the
    `urssaf` fetch. Verified: 29 pts 1997–2025, 2025 = 49.77%.
  - **D3 BUILT — `kpi_debt_service` (`processors/kpi_debt_service.py`, new).**
    Formula: `debt_interest (D41_S13) / [total_apu_expenditure (OTE) +
    fiscal_balance (B9NF)] × 100` — the same revenue denominator as
    friction/tax-expenditure. All three legs are CNT-2020-CSI (millions), so units
    cancel — **no scaling needed** (unlike D2). France-only. Registered in
    **`run_annual()`** after `kpi_sustainability`. Verified: 31 pts 1995–2025,
    range 2.43–6.94% (1995 = 6.79% → 2020-era ZIRP trough → 2025 = 4.15%).
  - **Orphan status now:** `debt_interest` (D41) and **Urssaf are no longer
    orphaned** (consumed by D3 and D2 respectively). **`cpi`, `social_benefits`
    (D62), and France Travail remain unused** (corrected 2026-05-21 — an earlier
    version of this line omitted D62). France Travail would become a KPI only with
    a benefit-**spend** series (COFOG GF10.5 unemployment sub-function in EUR, or a
    France-Travail expenditure/montant file) to pair with its indemnisés count as
    € per recipient. See the consolidated "Known gaps & blocked attempts" section
    below for all orphaned inputs, peer-coverage feasibility, and upstream blocks.
  - **Verified** via `python run_pipeline.py --mode full --no-upload`:
    `kpi_wage_ratio` and `kpi_debt_service` both `status: ok` in `meta.json`
    (latest_year 2025). `budget_plrg` remains the only by-design `skipped`.
  - **WATCH ITEM TRIGGERED — `open.urssaf.fr` TLS still expired (2026-05-21).** The
    `urssaf` fetch step reported `status: error`
    (`CERTIFICATE_VERIFY_FAILED ... certificate has expired`), failing soft as
    designed — **`verify=False` was NOT added** (per the plan's standing
    instruction). `kpi_wage_ratio` still computed `ok` from the cached
    `data/raw/urssaf_2026-05-16.json`, so the wage-ratio output is **current as of
    that cache, not a fresh fetch** — it will go stale until the cert is renewed.

---

- **Session E (2026-05-21) — R2 retired; output now served by a FastAPI app.**
  Decision (user): drop the Cloudflare R2 upload entirely and serve the ~80 KB
  `data/output/*.json` directly from a small always-on FastAPI app on the VPS.
  This reverses the PRD's original "no backend API / static JSON from R2" design.
    - **New `backend/api.py`** (FastAPI + uvicorn): read-only endpoints
      `/healthz`, `/api/meta`, `/api/kpis`, `/api/kpi/{name}`, reading
      `OUTPUT_DATA_DIR`. CORS allowlist (`config.ALLOWED_ORIGINS`) + global
      `slowapi` rate limit (`config.RATE_LIMIT`, default `60/minute`). KPI names
      are regex-guarded (`^[a-z0-9_]+$`) against path traversal. `OUTPUT_DIR` is
      module-level so tests monkeypatch it. Tests in `backend/tests/test_api.py`
      (pytest + FastAPI TestClient).
    - **Removed:** `publishers/r2_upload.py` (+ the now-empty `publishers/`),
      its `run_pipeline.py` import / `--no-upload` flag / upload block, the
      `R2_*` vars in `config.py`, and `boto3` from `requirements.txt`. Added
      `fastapi`, `uvicorn[standard]`, `slowapi` (runtime) and a
      `requirements-dev.txt` with `pytest`, `httpx`.
    - **Deploy model (not in this repo):** Cloudflare Pages frontend →
      `<ip>.sslip.io` (Let's Encrypt) → uvicorn, with `ufw` (only 80/443+SSH)
      and rate limiting. "Only the frontend can call the API" is *not* a goal —
      impossible for a public SPA + public API, and unneeded for public data;
      CORS only enables the frontend, rate-limit + firewall bound abuse.
    - The first live deployment + the frontend (Phase 2) remain to be built.

---

- **Session F (2026-06-23) — pre-launch KPI review: one display bug + framing
  fixes so every on-screen claim is defensible.** Driven by a full review of all
  10 live KPIs before public communication. User-approved decisions:
    - **`pension_investment` display bug (frontend).** Backend emits
      `unit: "ratio"` (e.g. `5.39` = 5.39×) but the registry hard-coded
      `unit: "percent"`, so the value rendered as "5,39 %". Added a `"ratio"`
      `Unit` + `fmtRatio` (→ `5,4×`) and made `fmtYoy` unit-aware (no "%" for
      ratios); wired into `KpiCard`/`StatCallout`; flipped the registry unit.
    - **`pension_investment` relabel.** GF10 is *all* social protection, not
      pensions. Renamed "Retraites/Pension → Investment" to "Protection sociale /
      Social Protection / Investment" across `registry.ts` (title+explainer) and
      `kpi_allocation.py` (`kpi_name`, description, methodology). Kept GF10 — we
      did **not** isolate GF1002 (old-age); the resolver/OECD raw only carry
      top-level GF codes, so true-pension isolation stays a data-fetch gap.
    - **`friction_ratio` — peers removed + reframed.** Dropped the OECD peer
      overlay (`peers: {}`, removed the `_cofog_bucket_peers` import) because
      France's denominator is revenue while peers' is expenditure — not
      level-comparable, and trends-only is too easily misread on a public chart
      (supersedes the Session A wiring; see known-gaps §B). Reworded copy so
      GF01–03 reads as "core support/sovereign functions… not a measure of
      waste" rather than administrative overhead (esp. defence).
    - **`outcomes` (health) reframed neutral.** Removed the "widening gap →
      declining efficiency" verdict (life expectancy actually rose ~5 yrs in the
      data); now two parallel series + a caveat that life expectancy reflects the
      whole health system and non-health factors, not GF07 spend alone.
    - **`tax_expenditure` source clarity.** Frontend explainer now flags the
      figure as the **GTED estimate**, with the higher official PLF *Voies et
      Moyens* total (~80–90 Md€) as context. No data change.
    - **Per-card "données jusqu'à {year}"** label added to `KpiCard` for the
      mixed recency (COFOG KPIs stop ~2023; others reach 2025/2026).
    - **`wage_ratio` 2025 = 50.0 verified genuine** — 4 complete quarters on
      both INSEE and Urssaf sides; the round value is coincidental rounding of
      49.996, not a partial-data artifact. No code change.
    - **Deploy note:** backend copy changes (friction/pension/outcomes) only
      reach production after re-running those processors on the VPS to regenerate
      `data/output/*.json`; the FastAPI app reads JSON fresh per request.
      Commit `ab62e1f` on `dev`.

- **Session G (2026-11-04) — roadmap Phase 0 (credibility fixes).** All six
  items of `roadmap.md` Phase 0 done:
    - **0.1 `overhead_rate` renamed "Part de la masse salariale publique"**
      (backend `kpi_name` "Public Wage Bill Share"). Explainer and methodology now
      say total D1 covers teachers, health staff, police and soldiers, with the
      Eurostat 2024 split (education 28.7 %, health 19.3 %, general public
      services 13.1 %), hard-coded with its year. `kpi_id`/slug unchanged
      (URL stability). **Polarity changed `higher_bad` → `neutral`**: once the
      ratio is not overhead, colouring a rise red would still imply waste.
    - **0.2 `productive_spend`**: title kept; explainer and methodology state
      that "productive" is a Fiscoscope convention and that education/health are
      excluded by convention (classed redistributive by dominant component).
    - **0.3** Overview intro now says "depuis 1995 pour la plupart" and
      "lorsque c'est possible, comparaison avec d'autres pays" (tax_expenditure
      starts 1999, wage_ratio 1997; peers exist on 4 charts only).
    - **0.4** Adapters expose the 6 peer countries (`KpiView.peers`,
      `SecondaryBlock.peers`, role `"peer"`, fixed order DEU/ESP/ITA/NLD/GBR/SWE,
      French labels). The chart shows one checkbox per comparison (all off by
      default); peers draw thin and muted beneath France.
    - **0.5** Methodology page lists Urssaf and data.economie.gouv.fr; France
      Travail deliberately not listed (orphaned).
    - **0.6** `fmtValue`/`fmtAxis` in `format.ts` format tooltips and Y ticks by
      unit (`eur` series → Md€). Fixed a latent bug on the way: KpiDetail's
      secondary chart inherited the primary unit (life expectancy was formatted
      as %); it now passes `secondary.unit`.
    - **Found:** the `OECD_AVG` series is the unweighted mean of the 6 peers but
      was labelled "Moyenne OCDE" on screen — relabelled in the follow-up below.
    - **Deploy note:** the overhead/productive copy reaches production only after
      re-running `kpi_overhead` and `kpi_allocation` on the VPS. Fixture copies
      were updated to match processor output (verified by running the processors
      with stubbed inputs).
    - **Follow-up (same day):** `productive_spend` renamed **"Affaires
      économiques, environnement et logement"** (backend `kpi_name` "Economic
      Affairs, Environment & Housing Share") — the three COFOG function names
      (GF04/05/06), so no convention needs explaining; polarity → `neutral`
      (more economic-affairs spending is not self-evidently better). Methodology
      no longer appends `CLASSIFICATION_CAVEAT` (import removed; constant left in
      `cofog.py`). Slug/`kpi_id` unchanged.
    - **"Moyenne OCDE" relabelled "Moyenne des 6 pays"** (chart toggle/legend,
      card badge "vs 6 pays", Methodology page now says it is not the OECD
      average). Processor methodology strings (overhead, productive,
      sustainability) say the same; the `OECD_AVG` JSON key is unchanged so the
      API contract holds.
    - Backend tests now run locally from `backend/.venv` (requirements +
      `pytest==9.2.0`, `httpx==0.28.1`); pytest/httpx are **not** in
      `requirements.txt`.
    - Moved `productive_spend` from the "Efficacité administrative" theme to
      "Dépenses & résultats": it measures how spending is allocated, not
      efficiency.

- **Session H (2026-11-08) — roadmap Phase 1 (Eurostat & OECD foundation).**
  Done: 1.1–1.4, 1.6, 1.8, 1.9. Code written but **not yet live**: 1.5, 1.7.
    - **Re-verification (roadmap 4.1).** Eurostat S1/S2/S4 answered 200 with the
      same dimensions; FR tax burden 2024 (S3) moved 45.3 → 45.1 (revision). OECD
      S5/S6 could not be re-checked: `sdmx.oecd.org` served a Cloudflare challenge
      to the dev machine (a Mac, not the VPS), so 1.5/1.7 are coded to the
      2026-10-26 spec and wait for a VPS run (known-gaps §C).
    - **`fetchers/eurostat.py`**: three steps, raw JSON-stat saved untouched —
      `eurostat_exp` (gov_10a_exp: TOTAL, GF01–GF10, GF1002 × TE/D1/P51G ×
      MIO_EUR/PC_GDP), `eurostat_main` (gov_10a_main: S13/S1311/S1313/S1314 ×
      B9/TR/D41PAY), `eurostat_debt` (gov_10dd_ggd, France only — the holder
      split starts in 2020). S3 is not fetched (1.5 uses OECD S5; nothing would
      consume it). `processors.load_eurostat_long` decodes and maps ISO2 → ISO3,
      `EU27_2020` → `EU27_AVG`. Ratios use MIO_EUR; % of GDP uses Eurostat's
      **published** `PC_GDP` (1 decimal) rather than dividing by a separately
      revised GDP series (nama_10_gdp has a different release calendar).
    - **New KPIs**: `admin_overhead` (D1 in GF01 / TE; France 2.85 % in 2024 =
      EU27 2.85 %, below DE 3.35 %), `pensions` (GF1002 / TE, 23.45 % in 2024,
      plus % of GDP; survivors' pensions GF1003 excluded), `deficit_subsector`
      (2025: State −130.3 Md€ of −151.6 Md€; headline = central government % of
      GDP; explainer states balances are after inter-government transfers),
      debt holders panel on `sustainability` (2025: non-residents 62.8, Banque de
      France 19.1, other residents 33.7 % of GDP, by difference).
    - **1.8 `debt_service` peers**: KPI kept as interest / revenue; peers =
      Eurostat D41PAY / TR. France stays INSEE: the Eurostat equivalent differs
      by ≤ 0.06 pt over 1995–2025, stated in the methodology.
    - **1.9 decision — the INSEE+OECD COFOG stitch is retired** (chosen by the
      user: "Eurostat for all"). `productive_spend`, `friction_ratio`,
      `outcomes` (health spend) and `pension_investment` now read Eurostat for
      France *and* peers: one basis 1995–2024, no 2020 break, a year more recent
      than OECD COFOG (2023). Trade-off accepted: **no UK** on these charts, EU27
      average only from 2010. `friction_ratio` regains peers (denominator is now
      Eurostat TR for every country, which removes the 2026-06 objection) and
      loses its "revenue = expenditure + balance" approximation. Levels shift a
      little (e.g. pension/investment 2023: 5.37 → 5.50, because P51G replaces
      INSEE P5K2). Removed as now unused: `processors/cofog.py`,
      `config.COFOG_*`, `fetch_oecd_cofog` and its pipeline step, and the INSEE
      idBank rules `cofog_gf01..10` and `public_investment`. Nothing emits
      per-point `source` any more, so the frontend "Rupture de série 2020" note
      (`hasBreak2020`, `detectBreak`, `.chart__note` styles) was removed as dead.
    - **Frontend**: `adapters.AVERAGES` maps each average key to its label
      (`OECD_AVG` "Moyenne des 6 pays", `EU27_AVG` "Moyenne UE à 27",
      `OECD_REP`/`OECD` "Moyenne OCDE"); `comparison.id` is now that key and the
      card badge follows it ("vs UE à 27"…). Still a single `comparison` slot —
      no KPI carries two averages yet (roadmap 4.2). New `KpiView.panels`
      (extra charts, used for debt holders), `SecondaryBlock.note`, adapters
      `adaptPensions` / `adaptDeficitSubsector`, and per-id line colours
      (`SERIES_COLORS`) for multi-series charts. Footer and Methodology page
      name Eurostat.
    - **Fixtures**: the six Eurostat-only KPIs are real pipeline output (Eurostat
      fetched 2026-11-08). `outcomes`, `debt_service` and `sustainability` were
      regenerated by running the real processors with only their OECD/INSEE
      inputs stubbed from the previous fixtures.
    - **Tests**: `backend/tests/test_phase1.py` (JSON-stat decoder, admin
      overhead, debt holders, OECD tax/employment parsers incl. duplicate-row
      guard); frontend adapter tests for EU27 labelling, pensions, sub-sectors
      and the debt-holders panel.
    - **Deploy**: on the VPS, pull and run `python run_pipeline.py --mode annual`
      (new steps `eurostat_*`, `oecd_tax_revenue`, `oecd_public_employment`;
      `oecd_cofog` disappears from `meta.json`), then redeploy the frontend.
      The frontend asks for the three new KPI files, so it must not ship before
      the backend has produced them. Then check the two OECD raws and wire
      1.5/1.7 into the registry.
    - **VPS run, same day (OECD verified, 1.5/1.7 shipped).** Annual pipeline on
      the VPS: every Phase 1 step `ok`. S5 matches the roadmap (FRA 43.46 % in
      2024, 1965–2024, `OECD_REP` = "OECD average country"). S6: the dataflow
      also carries representation indicators (filtered out by MEASURE/UNIT) and
      returns **no `OECD` aggregate**, so `public_employment` has 6 peers and no
      average; the `OECD` key was dropped from the fetch key, processor and
      frontend `AVERAGES`. Both KPIs are in the registry (tax burden under
      Soutenabilité, public employment under Efficacité); fixtures were built
      from the VPS raw files. Unrelated breakage found on the same run:
      `insee_idbanks` errors because INSEE changed its mapping page (known-gaps
      §C); the pipeline carries on with the cached idBanks.
    - **INSEE idBank resolver fixed (same day).** INSEE now links the mapping
      ZIP as `/en/statistiques/fichier/2868055/202610_correspondance_idbank_dimension.zip`
      (language prefix and file id both changed from `/fr/…/2862759/`).
      `ZIP_FILENAME_RE` accepts either language and any file id; the newest
      file is picked by its YYYYMM vintage (`latest_mapping_zip_url`, tested)
      instead of sorting whole paths. Verified with a forced refresh: all 8
      series resolve, with idBanks identical to the VPS cache; the retired
      COFOG/P5K2 entries drop out of `insee_idbanks.json`.
    - **Annual run schedule (roadmap 4.6) and README.** The VPS crontab ran the
      annual pipeline on 1 Feb and 1 Jun only, so Eurostat's late-October
      refresh of the government accounts (after the October EDP notification)
      waited until February. Changed `0 4 1 2,6 *` → `0 4 1 2,6,11 *` on the
      server (previous crontab backed up there). The crontab is not in the
      repo. README brought up to date: all 15 KPIs,
      Eurostat and OECD sources, cron schedule, no more references to the
      retired COFOG bucketing or `cofog.py`, and the clone URL now uses the
      repo's new name (`Arnobgr/fiscoscope`).
- **Session I (2026-11-09) — roadmap 3.1 (State performance scorecard).**
    - **Re-verification (Part 5.8).** Every query matched the brief: summary
      18 rows 2007–2024 (no 2025 yet), detail 2022–2024 = 6,338 rows with the
      same category counts, RAP 2025 = 2,140 rows. `performance-de-la-depense`
      (RAP 2024) was re-modified 2026-06-09 but its fields are unchanged. The
      catalog search returns each dataset's `fields`, so vintages are
      discovered from the `atteinte_de_la_cible_YYYY` field directly.
      `column_30`/`column_31` of the RAP 2025 are empty in all rows.
    - **Owner's decisions (Part 5.5).** KPI card + drill-down page; drill-down
      2022–2025 with a year selector, one file per year; per-mission counts,
      alphabetical, uncoloured, never ranked; polarity `neutral`; **headline =
      official series only** — no Fiscoscope-computed 2025 point (it shows up
      when the ministry publishes it).
    - **Caveats answered (Part 5.6).** "amélioration": not defined on the
      dataset pages; on the RAP 2025, 141 of 174 numerically comparable rows
      are "target missed, result better than the previous year", so the copy
      keeps the ministry's wording and makes no further claim. Mission vs
      programme: ~half of the Mission rows repeat a Programme indicator, but
      neither the `(Indicateur du Pxxx)` tag nor the labels match reliably, so
      both levels are shown and counted, as in the official series (said on
      the page and in the methodology). B's `commentaire` and the RAP's
      `abs_exec_YYYY` both give the reason a result is missing ("Non
      déterminé", "Sans objet"…): both map to `comment`.
    - **`fetchers/performance.py`** — step `performance`: summary
      (`fetch_ods_records`), 2022–2024 detail and each later RAP vintage
      (`/exports/json`, one request each). Raw sources `performance_summary`,
      `performance_detail`, `performance_rap_YYYY` (wrapped with its
      `dataset_id`). Vintages whose year the detail dataset already covers are
      skipped (today the RAP 2024); no vintage found, or two datasets for one
      year, raises.
    - **`processors/kpi_performance.py`** — step `kpi_performance`: one schema
      for every vintage (column aliases: `code_externe_indicateur` /
      `code_indicateur`, `ordre_ssi` / `code_interne_sous_indicateur` /
      `code_sous_indicateur`); an unknown attainment category raises. Values
      are kept as published (the RAP 2025 stores them as strings such as
      "26 500 000"; whole floats from the detail dataset become ints). Counting
      rule from Part 5.3; a recount drifting > 1.5 pt from the published share
      on a year present in both raises (the drill-down counts would be
      inconsistent with the headline). Outputs: `kpi_performance.json` (france
      = published share met, `categories` = the four published shares,
      `detail_years`) and `performance_detail_YYYY.json`, nested mission →
      programme (mission-level indicators first) → objective → indicator,
      missions sorted accent-insensitively. The detail files are written
      compact (`write_output(..., compact=True)`, new option): ~560 KB each
      instead of ~1.1 MB indented — the API does not gzip.
    - **Frontend**: registry entry `performance` ("Part des cibles de
      performance atteintes", theme Dépenses & résultats, neutral);
      `adaptPerformance` (secondary chart of the four categories,
      `PERFORMANCE_STATUS` labels shared with the page); new
      `KpiView.drilldown` link rendered under the chart; page
      `pages/PerformanceDetail.tsx` at `/performance?annee=YYYY` — the app's
      first table: one `<table>` per programme labelled by its heading, row and
      column headers, objective and multi-row indicator group rows; filters
      "Objectifs manqués" (improved + not improved) and "Résultats non
      renseignés"; stacked cards under 620 px. `api.ts` now lazy-loads
      fixtures (`import.meta.glob` without `eager`): each fixture is its own
      chunk, so the four ~0.5 MB drill-down fixtures never reach the main
      bundle. Methodology page names the performance data.
    - **Tests**: `backend/tests/test_performance.py` (both vintage schemas plus
      the RAP 2024 aliases, ambiguous vintage, unknown category, counting rule,
      1.5-pt drift guard, end-to-end incl. a stale RAP raw being ignored);
      `PerformanceDetail.test.tsx` (latest-year default, `?annee=`,
      alphabetical missions, filter = 292 not-reported rows in 2025, link from
      the KPI page). Lint unchanged at the 11 pre-existing errors.
    - **Deploy**: VPS pull → `docker compose up -d --build api` →
      `docker compose run --rm --entrypoint python pipeline -m fetchers.performance`
      then `… -m processors.kpi_performance` (or the annual run) → check
      `/api/kpi/kpi_performance` and `/api/kpi/performance_detail_2025` → push
      `main`.
- **Session J (2026-11-12) — roadmap 2.1 (€ per inhabitant, constant euros).**
    - **Decisions (owner, 2026-11-12).** Seven KPIs get the view: deficit +
      debt, deficit by sub-sector, debt interest (€/hab of interest, next to
      the % of revenue), pensions, health spending, tax burden, tax
      expenditure. Shares of spending (wage bill, overhead, friction…) and the
      in-year monthly execution don't. **France only** in €/hab mode — euros
      per head across countries would need PPS; peers stay on the ratios
      (principle 5). Taxes in euros = **OECD rate × INSEE nominal GDP** (the
      OECD raw only holds % of GDP; said in the methodology). Series start in
      **1996** (first year of the CPI below), no splice with older CPI bases.
    - **Inputs.** Two new resolver rules: `population` =
      POPULATION-STRUCTURE, annual `POPULATION_MOYENNE`, `ZONE_GEO=FE`
      (France incl. overseas, idBank 001641584 on 2026-11-12, 1990–2025;
      `FM` is metropolitan France); `public_debt_eur` = DETTE-TRIM-APU-2020
      Maastricht debt `VALEUR_ABSOLUE`/`EUROS` (010777616, quarterly, **in
      Md€** — the CNT flows and CNA GDP are in M€). The orphaned `cpi`
      (IPC-2025, monthly, 2025 = 100) starts January 1996.
    - **Rule.** `per_capita_block`: current euros / average population of the
      year × CPI[base] / CPI[year], CPI = mean of 12 months (incomplete years
      dropped), base = latest complete CPI year (2025 today; the label follows
      automatically next year), values rounded to the euro. The debt, a
      year-end stock, uses the same average population and annual CPI (said
      in the methodology). Euro sources: INSEE B9NF and D41 (M€), INSEE
      Maastricht debt (Md€), Eurostat `MIO_EUR` for B9 by sub-sector, GF1002
      and GF07, GTED RF (euros). Checks: total deficit 2025 −151.6 Md€ /
      68.97 M = −2,198 €; interest 2025 65.7 Md€ → 953 €; old age 2024
      392 Md€ → 5,766 € of 2025.
    - **Payload.** Each of the 7 outputs gains `per_capita: {base_year,
      series: {key: [{year, value}]}}` (keys: `deficit`/`debt`; the four
      sub-sectors; `france` elsewhere), `source` gains the INSEE inputs and
      `methodology` a shared sentence (`per_capita_note`).
    - **Frontend.** Unit `eur_hab` (`1 234 €`, axis `52 k€`, YoY in euros);
      `KpiView.perCapita` (`label`, `ratioLabel`, `blocks`, `latest`);
      `KpiDetail` shows an "Afficher" radio switch when set, kept in the URL
      as `?vue=habitant`; in €/hab mode the ratio charts and panels give way
      to the €/hab blocks (France only, with a note saying why), except the
      life-expectancy chart, which stays next to health spending. Overview
      cards are unchanged. Methodology page has a "Euros par habitant"
      section.
    - **GTED** published a newer vintage (now to 2026, 2024 no longer a
      projection): the tax-expenditure fixture picked it up. The INSEE
      refetch also brought a revision: deficit 2024 −5.79 → −5.76 % of GDP,
      2025 added (−5.07 %), debt 2025 115.6 → 115.7 %; the sustainability
      fixture and its adapter test follow.
    - **Tests**: `backend/tests/test_per_capita.py` (CPI annualisation, the
      rule, deficit by sub-sector end-to-end), tax-burden test extended,
      `insee_raw` fixture in `tests/conftest.py`; frontend adapters, format
      and `KpiDetail` (switch, `?vue=habitant`, no switch on ratio KPIs).
      Lint unchanged at the 11 pre-existing errors.
    - **Deploy**: VPS pull → `docker compose up -d --build api` → annual run
      (the resolver must pick up the two new series before the INSEE fetch:
      `docker compose run --rm pipeline --mode annual`) → check `per_capita`
      in `/api/kpi/kpi_sustainability` → push `main`. The frontend copes with
      outputs that lack `per_capita` (no switch), so the order is not critical.
      Done 2026-11-12 (commit `8ba1cf2`): annual run all `ok` but the
      by-design `budget_plrg` skip; live values match the local run (debt
      50,170 €/hab, deficit −2,198 €/hab in 2025).
- **Session K (2026-11-14) — roadmap 2.4 (automatic context sentences).**
    - **Decisions (owner, 2026-11-14)** — recorded in `roadmap.md` Part 6.4:
      one sentence per card, "notable first" (history ≥ 5 years back or a
      record → France at an extreme of the compared countries → 10-year
      change); peers worded as extremes only, never an ordinal rank; card
      and detail headline, ratio view only; facts computed by the
      processors, French wording in the frontend.
    - **Why the thresholds.** A first pass on the fixtures showed that a
      literal "highest/lowest since" is trivial most years (overhead_rate
      2025: highest since 2024). With a 5-year floor, 9 of the 14 cards
      get a history sentence (friction and debt interest highest since
      2013, tax burden lowest since 2011, admin overhead and public
      employment lowest on record…) and 5 fall back to the 10-year change
      (overhead_rate, wage_ratio, deficit, health spending, tax
      expenditure). The only peer extreme today, tax burden "highest of
      the 7 countries in 2024", is outranked by its history sentence.
    - **Payload.** `context: {history?, peers?, change_10y?}` beside
      `latest` (`build_context`). Peers counted are `OECD_PEERS` keys only,
      so `OECD_AVG`/`EU27_AVG`/`OECD_REP` never count as a country; France
      must be strictly the highest or lowest in the latest year France and
      every peer have (2024 for the OECD-based KPIs whose France series ends
      in 2025). Ties at the rounded 2 decimals count as "reached".
    - **Wording** (`fmtContext`, `format.ts`). Percent changes are in
      "point(s)" (plural from 2,0), not "%". Public balances (deficit,
      deficit by sub-sector) are worded as deficits while negative, so
      "highest" never reads as "largest deficit": "Déficit le plus faible
      depuis 2019", "Déficit plus élevé de 1,2 point qu’en 2015" (the plain
      signed change is kept if the earlier year was a surplus).
    - **Tax expenditure** card headline is the GTED 2026 forecast while its
      sentence is computed on outturn years (2014–2024): the sentence names
      its years.
    - **Fixtures.** 12 regenerated locally (data identical to the previous
      fixtures, only `context` added). `overhead_rate` (OECD raw, VPS only)
      and `wage_ratio` (Urssaf raw not on the Mac) got `context` from
      `build_context` applied to their fixture series, which is what the
      processor computes from the same data.
    - **Tests**: `backend/tests/test_context.py` (5-year floor, ties,
      record length, negative series, peers in the common year with
      averages ignored, strict extremes, 10-year change); frontend
      `fmtContext` wording cases in `format.test.ts`, and a registry test
      that every fixture-backed KPI but performance and monthly has a
      sentence. Lint unchanged at the 11 pre-existing errors.
    - **Deploy**: the frontend shows nothing when `context` is missing, so
      the order is not critical. VPS pull → `docker compose up -d --build
      api` → `docker compose run --rm pipeline --mode annual` → check
      `context` in `/api/kpi/kpi_tax_burden` → push `main`.
      Done 2026-11-14 (commit `d754927`): annual run all `ok` but the
      by-design `budget_plrg` skip; `wage_ratio` runs in the **monthly**
      pipeline, so its step was run on its own
      (`docker compose run --rm --entrypoint python pipeline -m
      processors.kpi_wage_ratio`). Live data had been revised since the
      fixtures: overhead_rate 2025 21.45 → 21.58 % (10-year change −1.0 →
      −0.9 pt), wage_ratio −4.4 → −4.2 pts; fixtures not refreshed.
- **Session L (2026-11-29) — roadmap 4.0–4.3 (raw-cache pruning, local
  finances of départements and régions).** Brief and decisions: roadmap
  Part 7 (7.5).
    - **4.0.** `save_raw` calls `prune_raw(source)`: keeps the 3 newest
      `{source}_YYYY-MM-DD.json` (exact-name regex, so `oecd_debt` never
      touches `oecd_debt_holders`; undated files untouched). The local
      backlog only had 2 extra copies of 3 OECD sources; the 50 MB is mostly
      `insee_idbank_mapping.csv` (37 MB, undated, kept).
    - **4.1.** `fetchers/ofgl.py`: one `/exports/json` per consolidated base
      (`select` 9 fields, `where agregat in ("…")`, double quotes because of
      `Dépenses d'équipement`), ~7 s for both: 11,072 + 2,192 rows, no
      empty `montant` or `ptot`. Fails if an aggregate returns no rows.
      Steps `ofgl` and `local_finances` in `run_annual`.
    - **4.2.** `processors/local_finances.py`. Series rule: keep the years
      of the entity's **current SIREN**; floors Rhône 2015 and régions 2016
      (same SIREN across the break); entities absent from the latest year
      dropped (2A, 2B, 972, 973). €/hab = `montant` / OFGL `ptot` × CPI[base]
      / CPI[year], rounded to the euro; `debt_years` = debt ÷ gross savings
      (current euros, 1 decimal), `null` + `negative_savings` when savings
      ≤ 0, 0 when debt is 0. Output compact JSON: 337 KB + 45 KB. Checks
      against 7.2: median 2025 debt 523 €/hab (`DEPT`), Paris 5,383,
      Métropole de Lyon 1,417, Rhône 729. Negative savings: Gironde 2023–24,
      Hérault 2024, Paris 2020, Mayotte 2015 and 2022, Guyane 2017.
      Gironde 2025 is 106.7 years (savings close to zero): shown as is.
      Mayotte's `ptot` stays flat for years (217,091 in 2013–2017, 262,895
      since 2018): its note says per-head values move in steps.
    - **4.3.** Route `/finances-locales` (`pages/LocalFinances.tsx`),
      `?niveau=departement|region&code=…`; header nav (new) and footer link
      OFGL; Methodology section. Headline = latest debt-repayment period
      (or "Épargne brute négative"), then 9 charts (`localBlocks` in
      `adapters.ts`). `ViewPoint.y` may now be `null`: a series with nulls
      draws gaps and dots (`TimeSeriesChart`), every other series is
      unchanged. Fixtures = the real output (lazy chunks). Not a KPI card,
      so the 16-KPI counts are unchanged. Tests: backend
      `test_raw_cache.py`, `test_local_finances.py`; frontend
      `LocalFinances.test.tsx`, `localBlocks` in `adapters.test.ts`, nav
      link in `AppShell.test.tsx`. Lint unchanged at the 11 pre-existing
      errors.
    - **Deploy** (done 2026-11-29, commit `07750e6`): VPS pull → `du -sh backend/data/raw` →
      `docker compose up -d --build api` (new code in the image) → `docker
      compose run --rm pipeline --mode annual` (fetches OFGL, writes
      `local_*.json`, prunes each source it re-fetches; for sources only the
      monthly run writes, run `--mode monthly` too or a one-off
      `prune_raw`) → `du -sh` again → check `/api/kpi/local_departements`
      and `/api/kpi/local_regions` → push `main` (Cloudflare Pages build).
      Results: annual and monthly runs with no error; OFGL rows and entity
      counts identical to the local run; raw cache 123 MB / 109 files →
      105 MB / 63 files. What remains is the undated INSEE mapping (37 MB),
      3 copies of `performance_detail` (5.6 MB each) and 5 copies of
      `oecd_cofog` (21 MB, May 2026): a retired source that no code writes
      or reads any more, so pruning never reaches it; deleted by hand
      (owner's OK, 2026-11-29) → raw cache 84 MB. The VPS repo was
      updated with `git pull --ff-only https://github.com/Arnobgr/fiscoscope.git
      main` (public repo, no key needed under `arnobgr`). Note: a monthly
      run rewrites `meta.json` with only the monthly steps.
- **Session M (2026-12-13 → 2026-12-15) — roadmap 3.2 (planned vs actual
  deficit).** Brief and decisions: roadmap Part 8 (8.5).
    - **Source.** Eurostat links only the two latest EDP notification PDFs
      and deletes the rest (404); the S-CIRCABC archive it points to
      returns 404 to the public since 2026-12. History = Wayback Machine
      byte copies of the Eurostat files (33 notifications 2008-04 →
      2025-10; missing 2010-10, 2012-10, 2023-04). The Wayback Machine
      throttles by IP (connection refused after ~20 downloads on
      2026-12-13, HTTP 429 on every request on 2026-12-15): the backfill
      therefore takes an optional folder of copies already downloaded
      from the same URLs (`python -m fetchers.edp_backfill <dir>`).
    - **Parser** (`fetchers/edp.py`, `parse_table1`): Table 1 is page 2.
      Thousands separators change across vintages (none, comma, dot,
      space) and space-separated numbers cannot be split from the text,
      so each word is assigned to the nearest header-year column by
      x-position and the cell is joined, then parsed. `ESA 2010` in the
      header is skipped; the planned year's header cell may wrap onto a
      later line (2025-04, 2025-10, 2026-10). `L`/`M`/blank → `null`.
      All 35 vintages parse.
    - **France often left the planned column empty** (blank or `L`):
      2008-04, 2020-04, 2022-04, 2024-04/10, 2025-04/10; 2021-04 has a
      planned deficit but no planned GDP; 2016-04 no planned debt. Hence
      the owner's rule: April plan, else October. Result: errors
      2008–2023 (2008 and 2020–2023 on an October plan), no plan for
      2024–2025, 2026 plan pending (−5.04 % of GDP).
    - **First outturn** = April notification of N+1; 2022 from INSEE's
      28 March 2023 release (IR n° 75, "notification de mars 2023":
      −124,867 M€ / 2,644,039 M€ = −4.72 %; October 2023 gave −4.8 %),
      owner 2026-12-15; else October N+1. Each ratio uses its own table's
      GDP; rounding only at the end (2022 error +0.24, not +0.25).
    - **Base change detected from the PDFs:** GDP 2022 is 2,639,092 M€ in
      2024-04 and 2,655,435 M€ in 2024-10 — INSEE's base 2014 → 2020
      switch fell between the two notifications.
    - **Archive and raw.** `backend/data/archive/edp_fr.json` (committed;
      `data/` is the mounted volume, so a VPS `git pull` updates it) holds
      the 35 notifications' values, Eurostat and Wayback URLs, sha256 and
      the INSEE 2022 figure. `fetch_edp` saves archive ∪ previous raw ∪
      online (first capture wins) and warns about vintages not in the
      archive: copy them in after each notification (`known-gaps.md` E).
    - **Frontend.** Unit `pp` (signed "pt", `fmtPp`), adapter
      `adaptForecastErrors`: headline line = error for every year, a
      second line marks the October-plan years; detail chart = planned vs
      constaté with gaps for years without a plan, and a note naming them.
      No context sentence (a rank of forecast errors reads as a verdict),
      no YoY. 17 KPI cards. Tests: backend `test_edp.py` (4 real vintages
      from word fixtures `tests/edp_table1_words.json`, the pairing
      rules); frontend counts. Lint unchanged at 11 pre-existing errors.
    - **Deploy** (done 2026-12-15, commit `06246f2`): VPS pull →
      `docker compose up -d --build api` (new dependency `pdfplumber`,
      image rebuild) → `docker compose run --rm --entrypoint python
      pipeline -m fetchers.edp` (35 notifications) then
      `-m processors.kpi_forecasts` (16 points, identical to the local run
      and the fixture) → `/api/kpi/kpi_forecast_errors` checked; `main`
      had been pushed first, so the card was briefly unavailable. Single
      steps do not update `meta.json`; the 1 February annual run will.
- **Session N (2026-12-18) — roadmap 5.1 (competition in public
  procurement).** Brief and decisions: roadmap Part 9 (9.5).
    - **Fetcher** (`fetchers/decp.py`): resolves `decp.parquet` from the
      data.gouv.fr dataset API by title, streams it to a temp file
      (deleted in a `finally`), aggregates with DuckDB
      (`memory_limit='512MB'`, `threads=2`) and saves counts, not rates,
      per year × scope (France, buyer category, département; null kept)
      as `decp_aggregates`. One `GROUPING SETS` query over one row per
      `uid` (initial award, `min()` of each column across holder rows).
      **Filtering on `dateNotification` before the `GROUP BY uid`** cut
      the peak from ~610 MB to ~425 MB RSS (whole step, incl. the
      `count(DISTINCT uid)`), same counts; 0.7 s on the Mac, 7 s with the
      download. The consolidation carries `acheteur_departement_nom`, so
      no département name table is needed.
    - **Definitions as built:** bid count unknown when null, 0, 99 or
      > 200; no competition = `procedure ILIKE '%sans publicit%'`; a null
      procedure counts as competitive (2024: 21.9 % single bid, the brief's
      query gave 22.0 % because it dropped those rows). 2025: 20.48 %
      (fill 84.9 %, n = 219,340); no competition 6.5 %; 101 of 108
      département rows reach 300 known bid counts.
    - **Provisional years:** year N is `provisional` while the fetch date
      is ≤ 30 June N+1 (owner, 2026-12-18, on top of 9.5.3 C): the
      5 January 2027 run keeps 2025 as the headline and draws 2026 and
      2027 as hollow points. The date comes from the raw's `fetched_on`,
      so the processor stays deterministic.
    - **Frontend.** `adaptProcurement`: main line = complete years (also
      the card's sparkline), a `provisional` series of lone hollow points;
      fill rate in the context sentence and in the chart tooltip (new
      `ViewPoint.note`); second chart = no-competition share with a
      `ReferenceLine` break marker ("avril 2026 : seuil relevé", new
      `breaks` field) and the decree in the note; category and
      département tables (new `TableBlock`, `perf-table` styles) headed
      by "France entière", `—` under the minimum sample. 18 KPI cards.
      Tests: backend `test_procurement.py` (tiny parquet built with DuckDB
      in the test); frontend adapter test and counts. Lint unchanged at
      11 pre-existing errors.
    - **Review fixes** (`a2c2823`): départements under the minimum get
      all three shares blanked; categories sorted ignoring accents;
      methodology names the fill-rate sentence; unused `coverage` dropped.
    - **Deploy** (done 2026-12-18): VPS `git pull --ff-only <public repo>
      dev` (VPS was at `06246f2`) → `docker compose up -d --build api`
      (new dependency `duckdb` 2.0.1) → `docker compose run --rm
      --entrypoint python pipeline -m fetchers.decp` then
      `-m processors.kpi_procurement`: same figures as the Mac, API file
      identical to the fixture (bar `last_updated`), no parquet left in
      `/tmp`. Then `main` pushed; Cloudflare live within ~30 s, 18 cards,
      no page errors. Single steps do not update `meta.json`; the
      1 January monthly run will. Still open from the brief: law n° 2026-403 (works threshold) not checked
      on Légifrance; where State buyers sit among the categories not
      checked.
- **Session O (2026-12-29) — roadmap 2.2 ("Où vont 1 000 €").** Brief and
  decisions: roadmap Part 10 (10.5.5–8 confirmed as proposed).
    - **Fetch.** `fetch_eurostat_cofog2` (`gov_10a_exp`, TE, M€, all 80
      codes by leaving `cofog99` unfiltered, `lang=fr`). **The brief was
      wrong on one point:** `eurostat_main` did not hold `TE`, needed for
      the borrowed share; it was added to `fetch_eurostat_main` (its three
      processors all filter on `na_item`). A raw file older than this
      change gives `borrowed: null` and the page drops the sentence.
    - **Processor** (`processors/spending_breakdown.py`): cells are
      `[Md€, whole euros]`, zero amounts omitted (277 KB, 66 KB gzipped).
      Largest remainder over the 10 functions, then within each function:
      defence 2024 is 32.4 and shows 33 €. A gap over 1 M€ or 0.01 % of the
      total (the larger) fails the step and keeps the previous file.
      1995–2024 all reconcile; the largest gaps are 1.0 M€ (DE health
      2012–2014, EU27 health 2013), not the 0.2 M€ of the brief. Eleven long
      labels are shortened; the methodology lists the official names.
    - **Frontend.** `/depenses` (`?annee=2010&comparaison=DEU`), bars on
      one scale for functions and sub-functions, a sub-function shown
      when either side spends on it. Nav link and Overview teaser. Tests:
      `test_spending_breakdown.py`, `SpendingBreakdown.test.tsx`.
    - **Deploy** (done 2026-12-29, commit `fd86a84`): `main` pushed, VPS
      pull → `docker compose up -d --build api` → `-m fetchers.eurostat`
      then `-m processors.spending_breakdown`: API file identical to the
      fixture (bar `last_updated`), live page checked in a browser. Single
      steps do not update `meta.json`; the 1 February annual run will.
- **Session P (2026-12-30) — monthly State revenue corrected.**
    - **Upstream error.** In `situations-mensuelles-budgetaires-series-longues`
      (file of 2026-12-09), "Total recettes nettes du budget général" for
      September 2026 is 219.137 Md€, but "Total recettes fiscales" (250.469)
      and "Total recettes non fiscales" (19.529) sum to 269.998. The official
      "Solde budgétaire" also implies 269.998. The other 33 months published
      (January 2024 – October 2026) match. The site showed a cumulative gap of
      −129.1 Md€ instead of −78.2.
    - **Fix.** `kpi_monthly.py` sums the two lines and ignores the published
      total, except to list the months where the two differ by more than 1 M€
      (`discrepancies`), which the KPI page shows as a visible note (owner's
      decision). The note goes away if the ministry corrects its file.
    - **Fail-safe.** A renamed line or an empty cell in the current year now
      fails the step and keeps the previous file, instead of counting as 0.
    - The payload also gains `source` and `methodology`, missing until then.
    - **Deploy** (done 2026-12-30, with Session Q): VPS first (rebuild,
      `--mode monthly`), then `main`. The API now gives −78.2 Md€ for
      September.
- **Session Q (2026-12-30) — front-end redesign.** From the owner's brief
  (kept out of the repo).
    - **Pages.** `/` is "Le trajet" (follow 1 000 € through ten streams,
      `?flux=sante`), `/questions` lists 18 questions by theme, one per KPI,
      `/questions/:slug` answers one, `/indicateurs` is the former homepage.
      KPI URLs are unchanged. `/depenses` stays, linked from Le trajet as
      "Données et méthode", out of the header. Unknown routes show a 404 page.
    - **Ten streams, not the 10 COFOG functions** (owner). Each is a sum of
      published whole-euro cells (`data/streams.ts`): pensions (GF1002) and
      debt interest (GF0107) are taken out of their functions, and the small
      functions are grouped. They total 1 000 € in every year. Survivors'
      pensions (GF1003) are in "Autres aides sociales". Defence (GF02) was
      first grouped with police and justice (GF03); split the same day, because
      the group (64 €) hid that debt interest (35 €) exceeds defence (33 €).
      Bercy's infographic "Que financent 1 000 euros d'impôts ?" (2024 data)
      has 35 € and 32 €: defence is 32.42 €, raised to 33 by the rounding to
      1 000. Its health (202 €) adds GF1001 and leaves out health R&D.
    - **What a stream contains** (`streamParts`): its five largest
      sub-functions, then "Autres", which also takes the "n.c.a." rests, so the
      lines add up to the stream. Pensions and debt interest are one
      sub-function each: no list. Health and pensions say what is counted
      elsewhere (GF1001, GF1003). COFOG does not split sickness from
      disability; ESSPROS (Eurostat `spr_exp_fsi`, `spr_exp_fdi`) does, on
      another scope.
    - **No judgement.** Good/bad colours and "évolution favorable" are gone,
      with the `polarity` field; "Ratio de friction" is now "Poids du socle
      de l'État"; every card and headline says what its figure is a share of.
      The API `description` (English, some judgements) is not displayed.
    - **Sentences** (`data/questions.ts`, `data/sentences.ts`) are computed.
      Two values are compared after rounding, as displayed, so a sentence
      never says "plus" between two equal figures. Only the retirement
      answer uses fixed years (1995 and 2015).
    - **Tax expenditure:** the comparison with the official total was removed
      from the explainer (outdated, owner's decision).
    - **Dropped as overengineering** (owner): per-question social images,
      prerendering, a Cloudflare deploy hook.
    - **Accessibility pass** on all 48 addresses at 1280, 768 and 360 px:
      `--ink-faint` (3.3:1 on cream) was removed in favour of `--ink-soft`;
      the `/finances-locales` select no longer widens the page on phones.
    - **CSS trap:** `global.css` loads after the page styles and wins ties in
      specificity; a page rule that must beat it needs a more specific
      selector.
    - **Deploy** (done 2026-12-30): after the Session P fix ran on the VPS,
      the 18 answers were read against the live API, then `main` was pushed.
- **Session R (2026-12-30 and 31) — the lens redesign.** Replaces Session Q's look, its
      structure and its "No judgement" rule. Spec and plan:
      `docs/superpowers/specs/2026-12-30-lens-redesign-design.md` and
      `docs/superpowers/plans/2026-12-30-lens-redesign.md` ("Where things stand" lists every
      choice made while building). Frontend only.
    - **One path.** `/` (four views of the same 1 000 €), `/postes/:id` (ten areas),
      `/questions/:slug`, `/kpi/:slug`. `?poste=` remembers the area. `/?flux=<id>` redirects.
    - **Verdicts** (`data/verdict.ts`): the average in the last year both have, else ten years
      earlier, else the start of the series. Under 6 %, or equal once displayed: "comparable",
      never "la même part" (owner). The gap is measured on the values before display rounding,
      except the share of the areas, which adds up whole euros (`streamValues`).
      Areas compare a share and an effort. The rules are explained on `/methodologie`.
    - **No verdict on tax expenditure:** it is in current euros, so "plus qu'en 2014" was
      inflation. Same for the monthly execution and the deficit by sub-sector (no fair yardstick).
    - **Two education KPIs** read `spending_breakdown`, without a payload of their own. Higher
      education is never in a verdict: university research is not always counted in GF09.
    - **Local verdict:** debt-repayment years against the median, which leaves out negative savings.
    - **Accessibility pass** (1 280, 768, 360, and 640 and 320 px for 200 % and 400 % zoom): text
      contrast is at 4.5:1 on the ten colours; fields now have a border over 3:1; on area pages the
      fixed bar hid links that took the focus (`scroll-padding-bottom`). The faded step of the
      magnification scale stays under 4.5:1 on some colours: it is inactive, which WCAG exempts.
    - **Share image:** the lens without its labels, so that no figure in it goes out of date.
    - **Efforts that match Eurostat.** `/postes/sante` showed 9.0 % of GDP and the health question
      8.9 % (published): the effort is amount ÷ total × `pct_gdp`, and Eurostat rounds that last
      share to one decimal (57.3 gives 8.951). `total_pct_gdp` now takes the middle of the GDPs that
      fit every published share of the year (57.271 for France 2024). No GDP series is fetched: it
      could be of another vintage. 60 of 2,323 shares differed from the published ones before; 2 do
      now, for NLD and SWE, because the browser reads amounts already rounded.
    - **One decimal** (`percent1`) for shares published with one: health, deficit by sub-sector, old
      age in % of GDP, debt holders.
    - **The average is given by the verdict only**, not by the answer; each homepage text ends with
      the year of its figures.
    - **Two years for the State's targets.** The 38 % is for 2024, the last year of the ministry's
      summary, while the 2025 report is already published (35 % when counted by the same rule).
      `/performance` opens on the year of the summary, and 2025 is in its menu.
    - **Read against the live API** on 2026-12-31: 20 answers, 10 areas, 4 views, 3 territories and
      the two lists of places. Not tested: Safari, Firefox, a real phone.
    - **Deploy** (2026-12-31): `main` pushed. Frontend only: no new output file, no pipeline run. The
      fixes above came the same day; they need the image rebuilt and `spending_breakdown.json`
      recomputed on the VPS.

# CLAUDE.md — Fiscoscope

This file is read at the start of every session. It holds only what's needed to
start work. The build history and the blocked-work reference live in `docs/`:

- **What is done and what is next:** `STATUS.md`. Read it at the start of each session.
- **Session-by-session runtime discoveries** (methodology decisions behind every
  KPI; append new session notes here, not in this file): `docs/runtime-discoveries.md`
- **Known gaps & blocked attempts** (don't re-attempt without new upstream data):
  `docs/known-gaps.md`
- **Full specification:** `docs/PRD.md`
- **Forward plan** (verified new data sources, phased work items, implementation
  guide — start here for new feature work): `docs/roadmap.md`

---

## Behavioral guidelines (Karpathy)

These four principles apply to every session, every file, every change.

### 1. Think before coding
Surface assumptions and confusion upfront — don't assume, don't hide confusion,
surface trade-offs. When a task has multiple plausible interpretations, name them
and ask which is intended rather than choosing silently.

### 2. Simplicity first
Write minimal code that solves exactly what was asked. No features beyond scope.
No abstractions for single-use code. If 200 lines could be 50, rewrite it. Avoid
speculative error handling for scenarios that cannot happen.

### 3. Surgical changes
When editing existing code, modify only what is necessary. Do not improve adjacent
code, comments, or formatting unless that is the task. Match the existing style.
Remove only imports/variables that your changes made unused — not pre-existing dead
code unless explicitly asked.

### 4. Goal-driven execution
Transform every task into a verifiable objective with clear success criteria. For
multi-step work, state a brief plan upfront with explicit verification points for
each step. Bias toward caution over speed.

---

## Rules that are easy to break

- **Pushing `main` publishes the site.** Finished work goes to `dev`. `main` moves only when the user
  asks to ship (`docs/roadmap.md` Part 4.6).
- **Stage files by path**, never `git add -A` or `git add .`. `frontend-redesign/`, `.superpowers/`,
  `.claude/` and `.impeccable/critique/` must not be committed.
- **This repo is public.** No server access, private paths or email addresses in it.
- **Fixtures are real pipeline output.** Copy them from `backend/data/output/`; don't edit values.

---

## Workflow

One milestone at a time, each on its own branch from `dev`. A milestone is a roadmap item or a step
of a plan. These rules override the superpowers skills:

- **Exception, the lens redesign:** its plan says to build directly on `dev`, with a review by the
  owner after each step. That plan wins until the redesign is released; remove this line then.
- **Read the spec before writing code:** the item's brief in `docs/roadmap.md`, or the spec that
  `STATUS.md` names. Decisions that change it go in it, with the reason.
- **No spec yet, or an idea it doesn't cover:** use `superpowers:brainstorming`, and write the result
  as a brief in `docs/roadmap.md` (format of Parts 8–11), or in `docs/superpowers/specs/` for a
  redesign. For an item that already has one, skip brainstorming.
- **Plan first** with `superpowers:writing-plans`. Name the decisions the spec leaves open, the known
  traps, and what to review hardest. Wait for the user to approve the plan.
- **Use a plain branch, not a worktree**, named like `5.2-buyer-lookup`.
- **Build in this session** with `superpowers:executing-plans`, not a subagent per task.
- **Keep every plan and change small** with `ponytail:ponytail`. Superpowers sets the steps; ponytail
  sets how much to build. `finish` runs `ponytail:ponytail-review` at the end.
- **Test-first for logic.** Keep logic apart from the UI, so it can be tested alone.
- **Check UI by running it and looking at it.** Use `impeccable` for design work.
- **Bugs:** find the cause with `superpowers:systematic-debugging` before changing code.
- **Test risky assumptions in real conditions**, not only inside one test process.
- **End with the `finish` skill**, in place of superpowers' final whole-branch review and
  `finishing-a-development-branch`.
- **Never merge into `dev` or `main`, or push, without the user's yes.** Never push when
  `scripts/check.sh` fails. Never force a push or a branch delete.
- **Never edit generated files by hand** (`backend/data/raw/`, `backend/data/output/`,
  `frontend/src/fixtures/`, `frontend/dist/`). Change their source and regenerate.

A small fix that needs no plan still gets a branch, the checks, and the user's yes.

`.claude/settings.json` (on the owner's machine, not committed) enforces some of these rules. If one blocks you, don't work around it; tell
the user.

---

## Project overview

**Fiscoscope** — an open-source dashboard measuring the productivity and
efficiency of the French public administration using publicly available fiscal data.

> **Naming rule (non-negotiable):** the project is always written **Fiscoscope**
> (single word, capital F) in prose, titles, and Python docstrings. Lowercase
> `fiscoscope` is acceptable only in identifier contexts (URLs, package names,
> image tags, systemd units, env files, directory names). Never `fisc-o-scope`,
> `fisoscope`, or any other variant — those were earlier working names and must
> not reappear anywhere.

- Ratio-focused (efficiency per euro, not raw accounting figures)
- Longitudinal (1995–present time series)
- Peer-benchmarked (France vs. DE, GB, IT, ES, NL, SE, OECD average)
- Fully automated (cron pipeline → static JSON → FastAPI → frontend)
- Backend API: a small FastAPI app on the VPS serves pre-computed static JSON
  over read-only HTTP; the frontend (Cloudflare Pages) fetches it. HTTPS via an
  `<ip>.sslip.io` Let's Encrypt cert (no custom domain).

---

## Current status

Backend is **feature-complete**: all 8 PRD KPIs (§5.2–5.9) plus 2 extra (wage
ratio, debt service) compute `status: ok`, and roadmap Phase 1 (Eurostat/OECD
foundation, 2026-11-08) added 5 more, roadmap 3.1 (2026-11-09) the State
performance scorecard, roadmap 2.1 (2026-11-12) a € per inhabitant view on 7
KPIs, roadmap 2.4 (2026-11-14) an automatic context sentence on 14 KPI cards —
roadmap 4.0–4.3 (2026-11-29) a "Finances locales" page for départements and régions (OFGL) and raw-cache pruning (last 3 files per source) —
roadmap 3.2 (2026-12-15) a planned vs actual deficit KPI from Eurostat's EDP notifications —
roadmap 5.1 (2026-12-18) a public procurement competition KPI from the DECP consolidation —
roadmap 2.2 (2026-12-29) a "Où vont 1 000 €" page, spending by COFOG function and sub-function —
front-end redesign (2026-12-30, Session Q) plain questions, dashboard moved to `/indicateurs` —
lens redesign (2026-12-31, Session R, on `dev`, not released yet) one lens of 1 000 dots from the whole budget to an area (`/postes/:id`), a question and its data, verdicts against a yardstick, two education questions (20 in all) —
see `docs/roadmap.md` (next items, easiest first: 5.2, 2.5, 2.3; communes 4.4–4.5 postponed; CSV download 6.1 last); the France Travail and PLRG fetchers are kept but
not run (`docs/known-gaps.md` §A). Output is served by `backend/api.py` (FastAPI; the old R2 upload
was retired in Session E).

**Both tiers are LIVE in production.** Claude Code sessions run on the owner's
Mac, not on the VPS. How to reach the VPS is kept out of this public repo (ask
the owner); environments, Docker commands and the shipping flow are in
`docs/roadmap.md` Part 4.6.
- **Backend** — the FastAPI app runs in Docker Compose on the VPS and is served
  publicly at `https://fisc.159-69-91-118.sslip.io` (read-only `/api/meta`,
  `/api/kpi/<id>`). It serves the files in `backend/data/output/`, which a
  **cron job** refreshes by running the pipeline. Re-running the pipeline / a processor on the VPS updates
  the live API immediately — the app reads the JSON fresh per request, no restart.
- **Frontend** — deployed on Cloudflare Pages at `https://fiscoscope.pages.dev`,
  built with `VITE_API_BASE=https://fisc.159-69-91-118.sslip.io`, so in production
  it **fetches live data from the VPS API** — it does *not* use the bundled
  `frontend/src/fixtures/*.json` (those are the empty-`VITE_API_BASE` dev/test
  fallback only).

**Where each piece of KPI text comes from at runtime** (matters when editing
user-facing copy): the KPI **title** and **description/explainer** are hard-coded
in `frontend/src/data/registry.ts` (already French); the **questions** and the
sentences that answer them are in `frontend/src/data/questions.ts`; the
**verdicts** are in `data/verdict.ts` (rules and wording), `data/local.ts` (départements
and régions) and `data/views.ts` (the homepage), and `pages/Methodology.tsx` explains
them, so change both together. Every figure is computed from the payload. The **methodology** and
**source** strings shown in the "Méthodologie & sources" disclosure come from the
**API payload** (i.e. from `backend/data/output/*.json`, generated by the
processors). So changing methodology/source copy requires editing the processors
**and** regenerating the output JSON on the VPS — a frontend edit alone is
invisible in production.

For the asterisks on "complete" (orphaned inputs, peer-benchmarking limits,
upstream blocks) see `docs/known-gaps.md`. For why each KPI is built the way it
is, see `docs/runtime-discoveries.md`.

---

## Repository layout

```
french-efficiency-dashboard/
├── backend/
│   ├── fetchers/
│   │   ├── insee_idbank_resolver.py   # Step 0 of pipeline — resolves idBanks
│   │   ├── insee_bdm.py               # INSEE BDM SDMX API
│   │   ├── budget_execution.py        # data.economie.gouv.fr monthly execution
│   │   ├── oecd.py                    # OECD Data Explorer SDMX API
│   │   ├── eurostat.py                # Eurostat JSON-stat API (COFOG, sub-sectors, debt holders)
│   │   ├── performance.py             # data.economie.gouv.fr State performance indicators (PAP/RAP)
│   │   ├── ofgl.py                    # data.ofgl.fr départements & régions consolidated accounts
│   │   ├── edp.py                     # Eurostat EDP notification PDFs (+ edp_backfill.py, one-time)
│   │   ├── decp.py                    # data.gouv.fr DECP consolidated contracts (DuckDB counts)
│   │   ├── urssaf.py                  # open.urssaf.fr private wage bill
│   │   └── france_travail.py          # data.gouv.fr France Travail unemployment (unused, not run)
│   ├── processors/
│   │   ├── kpi_overhead.py            # Public wage bill share + general public services wage share
│   │   ├── kpi_friction.py            # Friction Ratio
│   │   ├── kpi_allocation.py          # Econ. affairs/env./housing share, Social Protection/Investment, old age
│   │   ├── kpi_outcomes.py            # Spend vs. Outcome + Tax Expenditure
│   │   ├── kpi_sustainability.py      # Fiscal Deficit Trend (+ debt holders) + deficit by sub-sector
│   │   ├── kpi_tax_burden.py          # Tax-to-GDP (OECD Revenue Statistics)
│   │   ├── kpi_public_employment.py   # Public employment share (OECD GaaG)
│   │   ├── kpi_performance.py         # State performance targets met + per-year drill-down files
│   │   ├── kpi_forecasts.py           # Planned vs actual deficit (EDP notifications)
│   │   ├── kpi_procurement.py         # Single-bid and no-competition shares (DECP)
│   │   ├── kpi_monthly.py             # Monthly Budget Execution
│   │   ├── local_finances.py          # Départements & régions finances (local_*.json)
│   │   └── spending_breakdown.py      # Où vont 1 000 € (spending_breakdown.json)
│   ├── api.py                         # FastAPI read-only server for data/output/*.json
│   ├── data/
│   │   ├── archive/                   # Committed one-time backfills (edp_fr.json)
│   │   ├── raw/                       # Cached API responses (not committed)
│   │   └── output/                    # Final JSON files served by api.py (not committed)
│   ├── config.py                      # All constants and environment variables
│   └── run_pipeline.py                # Main entry point (--mode monthly|annual|full)
├── frontend/                          # Vite + React + Recharts (LIVE on Cloudflare Pages)
├── .env                               # Environment settings (ALLOWED_ORIGINS, RATE_LIMIT) — never commit
├── docs/PRD.md
├── README.md
├── CONTRIBUTING.md
├── LICENSE                            # MIT
└── CLAUDE.md                          # ← this file
```

---

## Key constraints (from PRD §12)

1. **idBank resolution is runtime-only** — never hardcode idBanks; always load
   from `data/raw/insee_idbanks.json`.
2. **OECD dataset IDs** reference the 2025 edition — update when 2027 ships.
3. **Raw data must be cached** — every fetcher saves its response before processing
   (`save_raw` keeps the last 3 dated copies per source).
4. **Reproducibility** — processors are deterministic; same raw → same output.
5. **COFOG base change 2020** — detect and flag structural breaks in output metadata.
6. **No secrets in git** — `.env` is gitignored; all credentials via env vars.

---

## Checks and frontend commands

```bash
bash scripts/check.sh                 # everything that must pass before merging
npm --prefix frontend run dev         # the site on http://localhost:5173, with fixture data
# First time only:
backend/.venv/bin/pip install -r backend/requirements-dev.txt
npm --prefix frontend ci && (cd frontend && npx playwright install chromium)
```

---

## Running the pipeline locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# No secrets needed — all data sources are public. The API reads optional
# ALLOWED_ORIGINS / RATE_LIMIT from the environment.

# Validate idBank resolution first (Session 2+):
python -m fetchers.insee_idbank_resolver

# Full pipeline run (Session 6+):
python run_pipeline.py --mode full

# Serve the output over HTTP (separate always-on process):
ALLOWED_ORIGINS="https://your-frontend.pages.dev" \
    uvicorn api:app --host 127.0.0.1 --port 8000 --proxy-headers
```

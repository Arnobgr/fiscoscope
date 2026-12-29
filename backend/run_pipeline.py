"""Fiscoscope pipeline entry point — see PRD §6.

Modes:
  monthly  — budget execution + Urssaf, then the monthly KPIs;
             DECP public contracts, then the procurement competition KPI.
  annual   — INSEE idBank resolver, all INSEE/OECD/Eurostat fetches, then every
             annual KPI processor.
  full     — annual then monthly. Used for initial setup.

Each fetcher and processor runs inside _run_step, which records its outcome
in the meta.json sources block but never aborts the pipeline — one source
outage should not block the others. A step that raises NotImplementedError
(a known gap, see docs/known-gaps.md) is recorded as status: skipped.

Unused fetchers, kept for later (docs/known-gaps.md §A): France Travail
(fetchers.france_travail) and PLRG (fetchers.budget_execution.fetch_plrg_execution).
"""

import argparse
import json
import logging
from datetime import datetime, timezone
from pathlib import Path

from config import OUTPUT_DATA_DIR
from fetchers.budget_execution import fetch_monthly_execution
from fetchers.insee_bdm import fetch_all_insee_series
from fetchers.insee_idbank_resolver import run_idbank_resolver
from fetchers.eurostat import (
    fetch_eurostat_cofog2,
    fetch_eurostat_debt,
    fetch_eurostat_expenditure,
    fetch_eurostat_main,
)
from fetchers.decp import fetch_decp
from fetchers.edp import fetch_edp
from fetchers.ofgl import fetch_ofgl
from fetchers.performance import fetch_performance
from fetchers.oecd import (
    fetch_oecd_debt,
    fetch_oecd_deficit,
    fetch_oecd_fiscal,
    fetch_oecd_life_expectancy,
    fetch_oecd_public_employment,
    fetch_oecd_tax_revenue,
)
from fetchers.tax_expenditure import fetch_tax_expenditure
from fetchers.urssaf import fetch_urssaf_wage_bill
from processors.kpi_allocation import (
    compute_pension_investment,
    compute_pensions,
    compute_productive_spend,
)
from processors.kpi_friction import compute_friction_ratio
from processors.kpi_monthly import compute_monthly_execution
from processors.kpi_outcomes import compute_outcomes, compute_tax_expenditure
from processors.kpi_overhead import compute_admin_overhead, compute_overhead_rate
from processors.kpi_debt_service import compute_debt_service
from processors.kpi_forecasts import compute_forecast_errors
from processors.kpi_performance import compute_performance
from processors.kpi_procurement import compute_procurement_competition
from processors.kpi_public_employment import compute_public_employment
from processors.kpi_sustainability import (
    compute_deficit_subsector,
    compute_fiscal_sustainability,
)
from processors.kpi_tax_burden import compute_tax_burden
from processors.kpi_wage_ratio import compute_wage_ratio
from processors import write_output
from processors.local_finances import compute_local_finances
from processors.spending_breakdown import compute_spending_breakdown

PIPELINE_VERSION = "1.0.0"

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger(__name__)


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _extract_latest_period(output_path: Path) -> dict:
    """Best-effort: read the output JSON and pull the most recent year/month."""
    try:
        data = json.loads(output_path.read_text())
        france = data.get("france") or data.get("data") or []
        out = {}
        if france:
            last = france[-1]
            if "year" in last:
                out["latest_year"] = last["year"]
            if "month" in last:
                out["latest_month"] = last["month"]
        # Monthly KPI carries last_month at the payload root, not in france[].
        if "last_month" in data:
            out["latest_month"] = data["last_month"]
        if "year" in data and "latest_year" not in out:
            out["latest_year"] = data["year"]
        return out
    except Exception:
        return {}


def _run_step(name: str, fn, sources: dict, *args, **kwargs) -> None:
    """Run one fetcher/processor and record its outcome in `sources`."""
    log.info(f"→ {name}")
    try:
        fn(*args, **kwargs)
        status = {"last_fetched": _now(), "status": "ok"}
        status.update(_extract_latest_period(Path(OUTPUT_DATA_DIR) / f"{name}.json"))
        sources[name] = status
    except NotImplementedError as e:
        log.warning(f"{name} skipped: {e}")
        sources[name] = {"last_fetched": _now(), "status": "skipped", "error": str(e)}
    except Exception as e:
        log.exception(f"{name} failed")
        sources[name] = {"last_fetched": _now(), "status": "error", "error": str(e)}


def write_meta(mode: str, sources: dict) -> Path:
    """Write data/output/meta.json — see PRD §9.

    Steps this run did not execute keep their status from the previous meta.json,
    so a monthly run does not erase the last annual run's statuses.
    """
    out_dir = Path(OUTPUT_DATA_DIR)
    path = out_dir / "meta.json"
    previous = json.loads(path.read_text()).get("sources", {}) if path.is_file() else {}
    files = sorted(p.name for p in out_dir.glob("*.json") if p.name != "meta.json")
    meta = {
        "last_run": _now(),
        "pipeline_version": PIPELINE_VERSION,
        "mode": mode,
        "sources": {**previous, **sources},
        "output_files": ["meta.json", *files],
    }
    write_output("meta.json", meta)
    log.info(f"meta.json lists {len(files) + 1} output files")
    return path


def run_monthly(sources: dict) -> None:
    log.info("=== monthly pipeline ===")
    _run_step("budget_execution", fetch_monthly_execution, sources)
    _run_step("urssaf", fetch_urssaf_wage_bill, sources)
    _run_step("kpi_wage_ratio", compute_wage_ratio, sources)
    _run_step("kpi_monthly_execution", compute_monthly_execution, sources)
    _run_step("decp", fetch_decp, sources)
    _run_step("kpi_procurement_competition", compute_procurement_competition, sources)


def run_annual(sources: dict) -> None:
    log.info("=== annual pipeline ===")
    # Step 0: resolve INSEE idBanks before any INSEE fetch (see PRD §3.1.1).
    _run_step("insee_idbanks", run_idbank_resolver, sources)
    _run_step("insee_bdm", fetch_all_insee_series, sources)
    _run_step("oecd_fiscal", fetch_oecd_fiscal, sources)
    _run_step("oecd_life_expectancy", fetch_oecd_life_expectancy, sources)
    _run_step("oecd_deficit", fetch_oecd_deficit, sources)
    _run_step("oecd_debt", fetch_oecd_debt, sources)
    _run_step("oecd_tax_revenue", fetch_oecd_tax_revenue, sources)
    _run_step("oecd_public_employment", fetch_oecd_public_employment, sources)
    _run_step("eurostat_exp", fetch_eurostat_expenditure, sources)
    _run_step("eurostat_cofog2", fetch_eurostat_cofog2, sources)
    _run_step("eurostat_main", fetch_eurostat_main, sources)
    _run_step("eurostat_debt", fetch_eurostat_debt, sources)
    _run_step("tax_expenditure", fetch_tax_expenditure, sources)
    _run_step("performance", fetch_performance, sources)
    _run_step("ofgl", fetch_ofgl, sources)
    _run_step("edp", fetch_edp, sources)
    _run_step("kpi_overhead_rate", compute_overhead_rate, sources)
    _run_step("kpi_admin_overhead", compute_admin_overhead, sources)
    _run_step("kpi_friction_ratio", compute_friction_ratio, sources)
    _run_step("kpi_productive_spend", compute_productive_spend, sources)
    _run_step("kpi_pension_investment", compute_pension_investment, sources)
    _run_step("kpi_pensions", compute_pensions, sources)
    _run_step("kpi_sustainability", compute_fiscal_sustainability, sources)
    _run_step("kpi_deficit_subsector", compute_deficit_subsector, sources)
    _run_step("kpi_tax_burden", compute_tax_burden, sources)
    _run_step("kpi_public_employment", compute_public_employment, sources)
    _run_step("kpi_debt_service", compute_debt_service, sources)
    _run_step("kpi_outcomes", compute_outcomes, sources)
    _run_step("kpi_tax_expenditure", compute_tax_expenditure, sources)
    _run_step("kpi_performance", compute_performance, sources)
    _run_step("local_finances", compute_local_finances, sources)
    _run_step("spending_breakdown", compute_spending_breakdown, sources)
    _run_step("kpi_forecast_errors", compute_forecast_errors, sources)


def main() -> None:
    parser = argparse.ArgumentParser(description="Fiscoscope pipeline")
    parser.add_argument(
        "--mode", choices=["monthly", "annual", "full"], default="full"
    )
    args = parser.parse_args()

    sources: dict = {}
    if args.mode in ("annual", "full"):
        run_annual(sources)
    if args.mode in ("monthly", "full"):
        run_monthly(sources)

    write_meta(args.mode, sources)

    log.info("Pipeline complete")


if __name__ == "__main__":
    main()

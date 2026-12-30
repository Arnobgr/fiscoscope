"""
KPI: Monthly Budget Execution — see PRD §5.6.

Reshapes the cached data.economie.gouv.fr "situations mensuelles budgétaires —
séries longues" dataset into cumulative monthly revenue / spending / balance
series for the most recent year, plus a year-on-year comparison.

The values in that dataset are already cumulated from January 1 (PRD §5.6), so
this processor only normalises and reshapes — it does not re-cumulate.

The dataset is wide: one row per `ligne_d_information` (label), one column per
month-end formatted `DD_MM_YYYY` (e.g. `31_01_2024`). We melt these into a
long (month, label, value) frame before classification.
"""

import json
import logging
import re

import pandas as pd

from processors import latest_raw, now_iso, write_output

log = logging.getLogger(__name__)

LABEL_FIELD = "ligne_d_information"
_DATE_COL_RE = re.compile(r"^(\d{2})_(\d{2})_(\d{4})$")

# Label substrings (case-insensitive) used to classify each row.
REVENUE_CATEGORIES = {
    "TVA": ["valeur ajout"],
    "IR": ["impot sur le revenu", "impôt sur le revenu"],
    "IS": ["impot sur les societes", "impôt sur les sociétés"],
}
# The revenue total is the sum of these two lines, not the published total: the
# September 2026 one was 50.9 Md€ short of its own lines (docs/runtime-discoveries.md).
REVENUE_TOTAL_KEYS = ["total recettes fiscales", "total recettes non fiscales"]
PUBLISHED_REVENUE_KEYS = ["total recettes nettes du budget général"]
SPENDING_TOTAL_KEYS = ["total dépenses nettes du budget général"]
DISCREPANCY_MIN_EUR = 1_000_000  # smaller gaps are rounding

SOURCE = (
    "Ministère de l'Économie et des Finances, situations mensuelles budgétaires "
    "de l'État (data.economie.gouv.fr)"
)
METHODOLOGY = (
    "Budget général de l'État, montants cumulés depuis le 1er janvier. Les recettes "
    "sont la somme des recettes fiscales, nettes des remboursements et dégrèvements, "
    "et des recettes non fiscales. Cette somme est recalculée à partir des lignes "
    "publiées ; si le total publié par le ministère s'en écarte, la page le signale. "
    "Les prélèvements sur recettes au profit des collectivités territoriales et de "
    "l'Union européenne, les fonds de concours et les comptes spéciaux ne sont pas "
    "compris : l'écart entre recettes et dépenses n'est donc pas le solde budgétaire "
    "officiel de l'État, ni le déficit public, qui couvre aussi les collectivités "
    "locales et la sécurité sociale."
)


def _matches(label, keys: list[str]) -> bool:
    low = str(label).lower()
    return any(k in low for k in keys)


def _monthly_series(frame: pd.DataFrame, months: list[str], keys: list[str]) -> list[float]:
    """Cumulative value per month for rows whose label matches `keys`."""
    sel = frame[frame["label"].apply(lambda l: _matches(l, keys))]
    if sel.empty:  # a renamed label would otherwise publish zeros
        raise ValueError(f"Monthly execution: no row label matches {keys}")
    by_month = sel.groupby("month")["value"].sum()
    empty = [m for m in months if m not in by_month.index]
    if empty:  # counted as 0, an empty cell would publish a wrong total
        raise ValueError(f"Monthly execution: no value for {keys} in {empty}")
    return [round(float(by_month[m]), 2) for m in months]


def _discrepancies(frame: pd.DataFrame, months: list[str], computed: list[float]) -> list[dict]:
    """Months whose published revenue total is not the sum of its own lines."""
    sel = frame[frame["label"].apply(lambda l: _matches(l, PUBLISHED_REVENUE_KEYS))]
    published = sel.groupby("month")["value"].sum()
    return [
        {"month": m, "published": round(float(published[m]), 2), "computed": c}
        for m, c in zip(months, computed)
        if m in published.index and abs(published[m] - c) > DISCREPANCY_MIN_EUR
    ]


def compute_monthly_execution() -> dict:
    """Compute the Monthly Budget Execution KPI and write kpi_monthly_execution.json."""
    raw_path = latest_raw("budget_execution")
    if raw_path is None:
        raise FileNotFoundError(
            "No data/raw/budget_execution_*.json found — run the budget "
            "execution fetcher first."
        )
    records = json.loads(raw_path.read_text())
    df = pd.DataFrame(records)
    if df.empty:
        raise ValueError(f"{raw_path} contains no records")
    if LABEL_FIELD not in df.columns:
        raise RuntimeError(
            f"Monthly execution: expected label column '{LABEL_FIELD}'; "
            f"available columns: {sorted(df.columns)}."
        )

    date_cols = [c for c in df.columns if _DATE_COL_RE.match(c)]
    if not date_cols:
        raise RuntimeError(
            "Monthly execution: no DD_MM_YYYY date columns found; "
            f"available columns: {sorted(df.columns)}."
        )

    long = df[[LABEL_FIELD, *date_cols]].melt(
        id_vars=[LABEL_FIELD], var_name="raw_date", value_name="value"
    )
    long.columns = ["label", "raw_date", "value"]
    parsed = long["raw_date"].str.extract(_DATE_COL_RE)
    long["month"] = parsed[2] + "-" + parsed[1]  # YYYY-MM
    long["value"] = pd.to_numeric(long["value"], errors="coerce")
    df = long.dropna(subset=["value"]).copy()
    df["year"] = df["month"].str.slice(0, 4).astype(int)

    latest_year = int(df["year"].max())
    current = df[df["year"] == latest_year]
    previous = df[df["year"] == latest_year - 1]
    months = sorted(current["month"].unique())
    if not months:
        raise ValueError(f"No monthly rows for {latest_year} in {raw_path}")
    last_month = months[-1]
    prev_same_month = f"{latest_year - 1}-{last_month[5:]}"

    revenues = {"months": months}
    for key, terms in REVENUE_CATEGORIES.items():
        revenues[key] = _monthly_series(current, months, terms)
    # One call per line, so that each must be found.
    lines = [_monthly_series(current, months, [key]) for key in REVENUE_TOTAL_KEYS]
    revenues["total"] = [round(sum(values), 2) for values in zip(*lines)]

    spending_total = _monthly_series(current, months, SPENDING_TOTAL_KEYS)
    balance_cumulative = [
        round(rev - spend, 2) for rev, spend in zip(revenues["total"], spending_total)
    ]

    def _total_at(frame, month, keys):
        sel = frame[
            (frame["month"] == month) & frame["label"].apply(lambda l: _matches(l, keys))
        ]
        return float(sel["value"].sum())

    def _yoy(keys):
        prev_val = _total_at(previous, prev_same_month, keys)
        cur_val = _total_at(current, last_month, keys)
        if not prev_val:
            return None
        return round((cur_val - prev_val) / prev_val * 100, 2)

    payload = {
        "kpi_id": "monthly_execution",
        "year": latest_year,
        "last_month": last_month,
        "source": SOURCE,
        "methodology": METHODOLOGY,
        "last_updated": now_iso(),
        "revenues": revenues,
        "spending": {"months": months, "total": spending_total},
        "balance": {"months": months, "cumulative": balance_cumulative},
        "yoy": {
            "revenue_change_pct": _yoy(REVENUE_TOTAL_KEYS),
            "spending_change_pct": _yoy(SPENDING_TOTAL_KEYS),
        },
        "discrepancies": _discrepancies(current, months, revenues["total"]),
    }
    write_output("kpi_monthly_execution.json", payload)
    return payload


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    result = compute_monthly_execution()
    print(
        f"\nMonthly execution: year {result['year']}, "
        f"{len(result['revenues']['months'])} months through {result['last_month']}"
    )

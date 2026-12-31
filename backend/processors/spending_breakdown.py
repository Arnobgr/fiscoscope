"""
"Où vont 1 000 €" (roadmap 2.2): general-government expenditure by COFOG
function and sub-function, per 1,000 € spent, for France, 5 peers and the EU27.

Amounts come from eurostat_cofog2 (gov_10a_exp). Total spending in % of GDP
comes from eurostat_exp (see total_pct_gdp), and the borrowed share (deficit ÷ expenditure) from
eurostat_main, whose TE differs slightly from the COFOG total: each figure is
used only with its own dataset.
"""

import json
import logging
import math

from processors import _EUROSTAT_GEO, latest_raw, load_eurostat_long, now_iso, pick, write_output

log = logging.getLogger(__name__)

FUNCTIONS = [f"GF{i:02d}" for i in range(1, 11)]
# Published gaps are rounding, up to 1.0 M€ on large functions (DE and EU27 health):
# allow 1 M€ or 0.01 % of the total, whichever is larger.
TOLERANCE_MEUR = 1
TOLERANCE_SHARE = 1e-4

# Display names for the longest official labels; the methodology lists both.
SHORT_LABELS = {
    "GF0101": "Exécutif, législatif, finances et affaires étrangères",
    "GF0105": "R & D concernant des services généraux",
    "GF0106": "Services généraux n.c.a.",
    "GF0108": "Transferts généraux entre administrations",
    "GF0401": "Économie générale, échanges et emploi",
    "GF0404": "Industrie, mines et construction",
    "GF0504": "Biodiversité et protection de la nature",
    "GF0505": "R & D concernant l'environnement",
    "GF0605": "R & D concernant le logement et les équipements",
    "GF0803": "Radio, télévision et édition",
    "GF0805": "R & D concernant les loisirs, la culture et le culte",
}

SOURCE = "Eurostat, dépenses des administrations publiques par fonction (gov_10a_exp) et principaux agrégats (gov_10a_main)"

METHODOLOGY = (
    "Dépenses totales des administrations publiques (État, collectivités locales et "
    "sécurité sociale réunis, sans les transferts entre elles), réparties selon la "
    "nomenclature internationale COFOG et ramenées à 1 000 €. Ce n'est pas le seul budget "
    "de l'État, ni l'emploi de 1 000 € d'impôts. La COFOG classe les dépenses par "
    "objectif, pas par ministère : les intérêts de la dette sont dans les services "
    "généraux (« Opérations concernant la dette publique »), les pensions de retraite dans "
    "la protection sociale (« Vieillesse »), les remboursements de l'assurance maladie "
    "dans la santé. Les prestations versées, comme les pensions, comptent comme des "
    "dépenses. Les montants sont arrondis à l'euro de sorte que les dix fonctions "
    "totalisent exactement 1 000 € et que les sous-fonctions totalisent leur fonction (méthode "
    "du plus fort reste) ; un montant peut donc s'écarter de moins d'un euro de sa valeur "
    "exacte. La part financée par l'emprunt est le déficit public rapporté aux dépenses "
    "totales. À parts égales, deux pays peuvent dépenser des montants très différents "
    "par habitant ou en part du PIB. Eurostat arrondit les parts du PIB à une décimale ; "
    "la part des dépenses totales est recalculée à partir des montants, de façon à "
    "retrouver chacune des parts publiées. Les années provisoires sont révisées par Eurostat. "
    "« n.c.a. » : non classé ailleurs ; « R & D » : recherche et développement. "
    "Intitulés abrégés sur cette page : "
)


def round_to_sum(values: dict[str, float], target: int) -> dict[str, int]:
    """Round to integers that sum to `target` (largest remainder; ties by key order)."""
    out = {k: math.floor(v) for k, v in values.items()}
    by_remainder = sorted(values, key=lambda k: (out[k] - values[k], k))
    for k in by_remainder[: target - sum(out.values())]:
        out[k] += 1
    return out


def _check_sum(parts: dict[str, float], whole: float, where: str) -> None:
    gap = sum(parts.values()) - whole
    if abs(gap) > max(TOLERANCE_MEUR, abs(whole) * TOLERANCE_SHARE):
        raise ValueError(f"COFOG does not reconcile for {where}: gap of {gap:.1f} M€")


def breakdown(amounts: dict[str, float], where: str) -> dict[str, list] | None:
    """
    {cofog code: [Md€, euros per 1,000 €]} from {cofog code: M€}, zero amounts
    left out. None when the total or one of the 10 functions is missing.
    """
    if not all(code in amounts for code in ("TOTAL", *FUNCTIONS)):
        return None
    total = amounts["TOTAL"]
    level1 = {f: amounts[f] for f in FUNCTIONS}
    _check_sum(level1, total, where)
    euros = round_to_sum({f: v / total * 1000 for f, v in level1.items()}, 1000)
    for f in FUNCTIONS:
        children = {c: v for c, v in amounts.items() if len(c) == 6 and c.startswith(f)}
        if children:
            _check_sum(children, level1[f], f"{where} {f}")
            euros |= round_to_sum({c: v / total * 1000 for c, v in children.items()}, euros[f])
    return {c: [round(amounts[c] / 1000, 2), euros[c]] for c in sorted(euros) if amounts[c]}


def _by_country_year(df) -> dict[tuple[str, int], float]:
    return {(r.country, int(r.year)): r.value for r in df.itertuples()}


def total_pct_gdp(exp) -> dict[tuple[str, int], float]:
    """
    Total spending in % of GDP, finer than the one decimal Eurostat publishes: a share
    computed from the rounded total can differ from the published one (health, 9.0 for 8.9).
    Uses the middle of the GDPs that fit every published share of the country and year.
    """
    rows = exp[exp["na_item"] == "TE"].pivot(index=["country", "year", "cofog99"], columns="unit", values="value")
    out = {}
    for key, g in rows.dropna().groupby(["country", "year"]):
        total = g.loc[(*key, "TOTAL")]
        g = g[g["PC_GDP"] > 0.05]  # a share of 0.0 says nothing about the GDP
        low = (g["MIO_EUR"] / (g["PC_GDP"] + 0.05)).max()  # M€ per 1 % of GDP
        high = (g["MIO_EUR"] / (g["PC_GDP"] - 0.05)).min()
        out[key] = round(total["MIO_EUR"] / ((low + high) / 2), 3) if low <= high else total["PC_GDP"]
    return out


def _provisional(raw: dict) -> set[tuple[str, int]]:
    """(country, year) pairs whose total is flagged provisional."""
    from fetchers.eurostat import decode_jsonstat

    flags = decode_jsonstat({**raw, "value": raw.get("status", {})})
    dims = raw["id"]
    out = set()
    for key, flag in flags.items():
        cell = dict(zip(dims, key))
        if cell["cofog99"] == "TOTAL" and "p" in flag:
            out.add((_EUROSTAT_GEO.get(cell["geo"]), int(cell["time"])))
    return out


def compute_spending_breakdown() -> dict:
    cofog = load_eurostat_long("eurostat_cofog2")
    raw = json.loads(latest_raw("eurostat_cofog2").read_text())
    provisional = _provisional(raw)

    pct_gdp = total_pct_gdp(load_eurostat_long("eurostat_exp"))
    main = load_eurostat_long("eurostat_main")
    main = main[(main["unit"] == "MIO_EUR") & (main["sector"] == "S13")]
    balance = _by_country_year(pick(main, na_item="B9"))
    spending = _by_country_year(pick(main, na_item="TE"))

    years: dict[str, dict] = {}
    for (country, year), rows in cofog.groupby(["country", "year"]):
        key = (country, int(year))
        amounts = dict(zip(rows["cofog99"], rows["value"]))
        values = breakdown(amounts, f"{country} {year}")
        if values is None:
            continue
        borrowed = None
        if key in balance and spending.get(key):
            borrowed = max(0, round(-balance[key] / spending[key] * 1000))
        years.setdefault(str(year), {})[country] = {
            "total_eur_bn": round(amounts["TOTAL"] / 1000, 1),
            "pct_gdp": pct_gdp.get(key),
            "borrowed": borrowed,  # per 1,000 €; 0 = balanced or surplus
            "provisional": key in provisional,
            "values": values,
        }
    years = {y: c for y, c in sorted(years.items()) if "FRA" in c}
    if not years:
        raise ValueError("eurostat_cofog2: no complete year for France")

    official = raw["dimension"]["cofog99"]["category"]["label"]
    labels = {c: SHORT_LABELS.get(c, name).replace("'", "’") for c, name in official.items() if c != "TOTAL"}
    shortened = " ; ".join(f"{s} = {official[c]}" for c, s in SHORT_LABELS.items() if c in official)
    payload = {
        "source": SOURCE,
        "methodology": f"{METHODOLOGY}{shortened}.",
        "last_updated": now_iso(),
        "labels": labels,
        "years": years,
    }
    write_output("spending_breakdown.json", payload, compact=True)
    return payload


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    compute_spending_breakdown()

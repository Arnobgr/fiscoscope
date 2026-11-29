"""
Local finances (roadmap 4.2): départements and régions, from the OFGL
consolidated bases (fetchers/ofgl.py). One file per level, one entry per
current entity: 8 aggregates in € per inhabitant (constant euros of the
latest complete CPI year) and the debt-repayment period (durée de
désendettement = debt ÷ gross savings, in years).

Series rule (roadmap Part 7.3): a series starts in the first year the entity
exists in its current form. OFGL files a merged entity's predecessors under
the successor's code with their own SIREN, and a change of status (Paris
2019, Corse 2018, the CTUs 2016) also brings a new SIREN, so a series keeps
only the years of the entity's current SIREN (the one of the latest year).
Two breaks keep the SIREN and are set by hand in FIRST_YEAR_FLOOR: Rhône
(lost the Lyon area in 2015) and the régions (2016 map for all of them).
Entities absent from the latest year (Corse-du-Sud, Haute-Corse, the former
Martinique and Guyane départements) are left out.
"""

import json
import logging
from collections import defaultdict

from processors import cpi_annual, latest_raw, load_insee_series, now_iso, write_output

log = logging.getLogger(__name__)

# (id, OFGL aggregate name, label shown to users)
AGGREGATES = [
    ("debt", "Encours de dette", "Encours de dette"),
    ("staff", "Frais de personnel", "Frais de personnel"),
    ("capex", "Dépenses d'équipement", "Dépenses d'équipement"),
    ("gross_savings", "Epargne brute", "Épargne brute"),
    ("taxes", "Impôts et taxes", "Impôts et taxes"),
    ("operating_revenue", "Recettes de fonctionnement", "Recettes de fonctionnement"),
    ("total_spending", "Dépenses totales", "Dépenses totales"),
    ("debt_annuity", "Annuité de la dette", "Annuité de la dette"),
]
AGGREGATE_ID = {name: aid for aid, name, _ in AGGREGATES}

NOTE_CTU_ANTILLES_GUYANE = (
    "Collectivité territoriale unique depuis 2016 : elle exerce à la fois les "
    "compétences de la région et du département. La série commence en 2016."
)

# level → OFGL source, code/name fields, per-code start floors, notes
LEVELS = {
    "departements": {
        "source": "ofgl_departements",
        "dataset": "ofgl-base-departements-consolidee",
        "code": "dep_code",
        "name": "dep_name",
        "label": "départements",
        "floor": {"*": None, "69": 2015},
        "notes": {
            "75": (
                "Depuis 2019, la Ville de Paris exerce à la fois les compétences "
                "de la commune et du département : ses comptes regroupent les deux. "
                "La série commence en 2019 ; avant, seul le département était compté."
            ),
            "691": (
                "La Métropole de Lyon exerce depuis 2015 les compétences du "
                "département sur son territoire (Lyon et les communes voisines), "
                "en plus de celles d'une métropole. La série commence en 2015."
            ),
            "69": (
                "Depuis 2015, le département du Rhône ne couvre plus le territoire "
                "de la Métropole de Lyon, qui regroupait environ les trois quarts "
                "de sa population. La série commence en 2015."
            ),
            "67A": (
                "La Collectivité européenne d'Alsace réunit le Bas-Rhin et le "
                "Haut-Rhin depuis 2021. La série commence en 2021."
            ),
            "976": (
                "Mayotte est un département qui exerce aussi les compétences d'une "
                "région ; elle ne figure pas parmi les régions. La population "
                "retenue reste identique plusieurs années de suite : les montants "
                "par habitant varient par paliers."
            ),
        },
    },
    "regions": {
        "source": "ofgl_regions",
        "dataset": "ofgl-base-regions-consolidee",
        "code": "reg_code",
        "name": "reg_name",
        "label": "régions",
        "floor": {"*": 2016},
        "notes": {
            "02": NOTE_CTU_ANTILLES_GUYANE,
            "03": NOTE_CTU_ANTILLES_GUYANE,
            "94": (
                "La Collectivité de Corse réunit depuis 2018 la région et les deux "
                "départements (Corse-du-Sud, Haute-Corse). La série commence en "
                "2018 ; en 2016 et 2017, seule la région était comptée."
            ),
        },
    },
}


def _load_rows(source: str) -> list[dict]:
    path = latest_raw(source)
    if path is None:
        raise FileNotFoundError(
            f"No data/raw/{source}_*.json — run the OFGL fetcher (fetchers.ofgl) first."
        )
    return json.loads(path.read_text())


def _debt_years(debt: float, savings: float) -> dict:
    """Debt ÷ gross savings in years; undefined (flagged) when savings ≤ 0."""
    if debt == 0:
        return {"value": 0.0}
    if savings <= 0:
        return {"value": None, "negative_savings": True}
    return {"value": round(debt / savings, 1)}


def build_entities(rows: list[dict], cfg: dict, cpi: dict[int, float]) -> list[dict]:
    """Apply the series rule and compute each current entity's series."""
    code_f, name_f = cfg["code"], cfg["name"]
    latest_year = max(int(r["exer"]) for r in rows)
    base = max(cpi)

    by_code: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        by_code[r[code_f]].append(r)

    entities = []
    for code in sorted(by_code):
        code_rows = by_code[code]
        current = [r for r in code_rows if int(r["exer"]) == latest_year]
        if not current:
            continue  # entity no longer exists
        sirens = {r["siren"] for r in current}
        if len(sirens) != 1:
            raise ValueError(f"{cfg['dataset']}: code {code} has {len(sirens)} SIRENs in {latest_year}")
        siren = sirens.pop()
        floor = cfg["floor"].get(code, cfg["floor"]["*"]) or 0

        values: dict[int, dict[str, float]] = defaultdict(dict)
        population: dict[int, float] = {}
        for r in code_rows:
            year = int(r["exer"])
            aid = AGGREGATE_ID.get(r["agregat"])
            if aid is None or r["siren"] != siren or year < floor or year not in cpi:
                continue
            if aid in values[year]:
                raise ValueError(f"{cfg['dataset']}: two '{r['agregat']}' rows for {code} in {year}")
            values[year][aid] = r["montant"]
            population[year] = r["ptot"]

        years = sorted(values)
        entity = {
            "code": code,
            "name": current[0][name_f],
            "categ": current[0]["categ"],
            "first_year": years[0],
        }
        if code in cfg["notes"]:
            entity["note"] = cfg["notes"][code]
        entity["series"] = {
            aid: [
                {"year": y, "value": round(values[y][aid] / population[y] * cpi[base] / cpi[y])}
                for y in years if aid in values[y]
            ]
            for aid, _, _ in AGGREGATES
        }
        entity["debt_years"] = [
            {"year": y, **_debt_years(values[y]["debt"], values[y]["gross_savings"])}
            for y in years if "debt" in values[y] and "gross_savings" in values[y]
        ]
        entities.append(entity)
    return entities


def _methodology(level: str, base_year: int) -> str:
    start = (
        "Les régions sont suivies sur la carte de 2016 : la série de chaque région "
        "commence en 2016 (2018 pour la Corse)."
        if level == "regions" else
        "Chaque série commence la première année où la collectivité existe sous sa "
        "forme actuelle (Alsace 2021, Paris 2019, Rhône et Métropole de Lyon 2015)."
    )
    return (
        "Comptes consolidés publiés par l'OFGL à partir des balances comptables de "
        "la DGFiP : budget principal et budgets annexes, sans les flux entre eux. "
        "Montants divisés par la population totale de l'INSEE au 1er janvier de "
        "l'année retenue par l'OFGL, puis exprimés en euros constants de "
        f"{base_year} avec l'indice des prix à la consommation de l'INSEE (moyenne "
        "des douze mois). Durée de désendettement = encours de dette ÷ épargne "
        "brute, en euros courants de la même année : le nombre d'années d'épargne "
        "qu'il faudrait pour rembourser la dette ; non calculée quand l'épargne "
        "brute est négative ou nulle. « Impôts et taxes » comprend la part de TVA "
        "reçue depuis la réforme de 2021, qui a remplacé l'essentiel des impôts "
        "locaux des départements et des régions : la série reste continue, mais "
        "une plus petite part en est votée localement. " + start
    )


def compute_local_finances() -> dict:
    """Write local_departements.json and local_regions.json."""
    cpi = cpi_annual(load_insee_series()["cpi"])
    base_year = max(cpi)
    summary = {}
    for level, cfg in LEVELS.items():
        entities = build_entities(_load_rows(cfg["source"]), cfg, cpi)
        payload = {
            "level": level,
            "kpi_name": f"Finances locales — {cfg['label']}",
            "source": (
                f"OFGL — data.ofgl.fr, {cfg['dataset']} ; euros constants : INSEE BDM "
                "(indice des prix à la consommation)"
            ),
            "methodology": _methodology(level, base_year),
            "last_updated": now_iso(),
            "base_year": base_year,
            "aggregates": [{"id": aid, "label": label} for aid, _, label in AGGREGATES],
            "entities": entities,
        }
        filename = "local_departements.json" if level == "departements" else "local_regions.json"
        write_output(filename, payload, compact=True)
        log.info(f"{filename}: {len(entities)} entities")
        summary[level] = len(entities)
    return summary


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    compute_local_finances()

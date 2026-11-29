"""
Fetcher: local authority accounts from data.ofgl.fr (OFGL, Licence Ouverte
v2.0) — roadmap 4.1. The consolidated bases (main + annex budgets, internal
flows neutralised) for départements and régions, 8 aggregates, every year.

One `/exports/json` request per base with a server-side `select`/`where`
(the records endpoint pages 100 rows at a time: ~110 pages here). Aggregate
names are double-quoted in ODSQL because `Dépenses d'équipement` holds an
apostrophe.
"""

import logging

import requests

from fetchers import DEFAULT_HEADERS, save_raw

log = logging.getLogger(__name__)

BASE = "https://data.ofgl.fr/api/explore/v2.1/catalog/datasets"
AGGREGATES = [
    "Encours de dette",
    "Frais de personnel",
    "Dépenses d'équipement",
    "Epargne brute",
    "Impôts et taxes",
    "Recettes de fonctionnement",
    "Dépenses totales",
    "Annuité de la dette",
]
# source name → (dataset id, code field, name field)
BASES = {
    "ofgl_departements": ("ofgl-base-departements-consolidee", "dep_code", "dep_name"),
    "ofgl_regions": ("ofgl-base-regions-consolidee", "reg_code", "reg_name"),
}


def _export(dataset_id: str, code: str, name: str) -> list:
    """Every row of the 8 aggregates, all years, the columns the processor needs."""
    names = ", ".join(f'"{a}"' for a in AGGREGATES)
    response = requests.get(
        f"{BASE}/{dataset_id}/exports/json",
        params={
            "select": f"exer, {code}, {name}, categ, siren, ptot, agregat, montant, "
                      "euros_par_habitant",
            "where": f"agregat in ({names})",
        },
        headers=DEFAULT_HEADERS,
        timeout=120,
    )
    response.raise_for_status()
    rows = response.json()
    missing = set(AGGREGATES) - {r["agregat"] for r in rows}
    if missing:
        raise RuntimeError(
            f"{dataset_id}: no rows for {sorted(missing)} — OFGL renamed an aggregate, check it."
        )
    return rows


def fetch_ofgl() -> None:
    """Fetch the départements and régions consolidated bases; save each raw."""
    for source, (dataset_id, code, name) in BASES.items():
        rows = _export(dataset_id, code, name)
        log.info(f"{dataset_id}: {len(rows)} rows")
        save_raw(source, rows)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    fetch_ofgl()

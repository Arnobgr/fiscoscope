"""
KPI: Concurrence dans la commande publique (roadmap 5.1) — share of public
contracts that drew a single bid, and share awarded without advertising or
competition, from the DECP consolidation (counts in data/raw/decp_aggregates_*.json).

Single-bid share = contracts with one bid ÷ contracts with a known bid count,
excluding no-competition procedures (one bid by design). Contracts are published
months late, so year N stays `provisional` until 30 June N+1: drawn on the chart,
never fed to the headline, the context sentence or the tables (owner's decision
9.5.3 C, with the 30 June rule decided 2026-12-18). France only; no euro totals (`montant` holds
framework ceilings).
"""

import json
import logging
import unicodedata

from processors import build_context, build_latest, latest_raw, now_iso, write_output

log = logging.getLogger(__name__)

MIN_KNOWN = 300  # département rates need ≥ 300 contracts with a known bid count (9.5.6)
NO_CATEGORY = "Catégorie non renseignée"
NO_DEPARTEMENT = "Département non renseigné"
THRESHOLD_BREAK = {
    "year": 2026, "month": 4,
    "note": (
        "Depuis le 1er avril 2026 (décret n° 2025-1386 du 29 décembre 2025), les fournitures et "
        "services peuvent être achetés sans publicité ni mise en concurrence jusqu'à 60 000 € HT, "
        "contre 40 000 € auparavant : la part de 2026 n'est pas comparable à celle de 2025."
    ),
}


def _pct(num: int, den: int) -> float | None:
    return round(num / den * 100, 2) if den else None


def _rates(c: dict) -> dict:
    """Both rates, the fill rate and the sample sizes of one count row."""
    competitive = c["contracts"] - c["no_competition"]
    return {
        "single_bid": _pct(c["single_bid"], c["known_bids"]),
        "fill_rate": _pct(c["known_bids"], competitive),
        "n": c["known_bids"],
        "no_competition": _pct(c["no_competition"], c["contracts"]),
        "contracts": c["contracts"],
    }


def compute_procurement_competition() -> dict:
    """Compute the procurement competition KPI; write kpi_procurement_competition.json."""
    raw = json.loads(latest_raw("decp_aggregates").read_text())
    fetched = raw["fetched_on"]
    counts = raw["counts"]
    national = sorted((c for c in counts if c["scope"] == "france"), key=lambda c: c["year"])

    france, no_comp = [], []
    for c in national:
        r = _rates(c)
        extra = {"provisional": True} if f"{c['year'] + 1}-06-30" >= fetched else {}
        france.append({"year": c["year"], "value": r["single_bid"], "fill_rate": r["fill_rate"],
                       "n": r["n"], **extra})
        no_comp.append({"year": c["year"], "value": r["no_competition"], "n": r["contracts"], **extra})
    complete = [p for p in france if not p.get("provisional")]
    if not complete:
        raise ValueError("decp_aggregates has no complete year")
    year = complete[-1]["year"]

    def rows(scope: str) -> list[dict]:
        return [{"key": c["key"], **_rates(c), **({"name": c["name"]} if "name" in c else {})}
                for c in counts if c["scope"] == scope and c["year"] == year]

    categories = sorted(rows("category"), key=lambda r: (  # accents ignored: "État" after "EPIC"
        r["key"] is None, unicodedata.normalize("NFD", r["key"] or "")))
    for r in categories:
        r["label"] = r.pop("key") or NO_CATEGORY
    departements = sorted(rows("departement"), key=lambda r: (r["key"] is None, r["key"] or ""))
    for r in departements:
        r["code"] = r.pop("key")
        r["name"] = r["name"] or NO_DEPARTEMENT
        if r["n"] < MIN_KNOWN:
            r["single_bid"] = r["fill_rate"] = r["no_competition"] = None
            r["reason"] = f"moins de {MIN_KNOWN} marchés dont le nombre d'offres est connu"

    payload = {
        "kpi_id": "procurement_competition",
        "kpi_name": "Concurrence dans la commande publique",
        "description": (
            "Part des marchés publics n'ayant reçu qu'une seule offre, hors marchés passés sans "
            "publicité ni mise en concurrence, et part des marchés passés sans publicité ni mise "
            "en concurrence."
        ),
        "unit": "percent",
        "source": (
            "Données essentielles de la commande publique (DECP), publiées par chaque acheteur et "
            "consolidées par un projet indépendant de Colin Maudry "
            "(github.com/ColinMaudry/decp-processing), data.gouv.fr, Licence Ouverte 2.0 — "
            f"fichier du {raw['resource']['last_modified'][:10]}"
        ),
        "methodology": (
            "Chaque acheteur public doit publier les données essentielles des marchés qu'il "
            "attribue, dont la procédure suivie et le nombre d'offres reçues. Un marché = un "
            "identifiant (uid), lu dans son attribution initiale : les modifications ultérieures "
            "ne changent ni la procédure ni le nombre d'offres. Année = année de notification. Le "
            "nombre d'offres est tenu pour inconnu lorsqu'il est absent, égal à 0, à 99 (valeur "
            "de remplissage) ou supérieur à 200. Part « une seule offre » = marchés ayant reçu une "
            "offre ÷ marchés dont le nombre d'offres est connu, hors marchés passés sans publicité "
            "ni mise en concurrence (qui n'ont souvent qu'une offre par construction) ; le taux de "
            "renseignement du nombre d'offres est donné à côté de chaque part. Les accords-cadres "
            "sont inclus. La série commence en 2024 : avant, le nombre d'offres est trop rarement "
            "renseigné. Les marchés sont publiés avec plusieurs mois de retard : une année reste "
            "provisoire jusqu'au 30 juin de l'année suivante. Elle figure sur le graphique à titre "
            "indicatif, mais la valeur mise en avant et les tableaux portent sur la dernière année "
            "complète. La consolidation, le "
            "dédoublonnage et les catégories d'acheteurs sont l'œuvre d'un projet indépendant ; "
            "les acheteurs qui ne publient pas manquent, et des sources sont ajoutées après coup, "
            "si bien que les parts des années passées changent d'un téléchargement à l'autre. Le "
            "taux de renseignement varie selon la source (environ 65 % pour le flux du ministère, "
            "le plus important) : une part ne reflète que les marchés dont le nombre d'offres est "
            "connu. Une seule offre ne signifie pas une irrégularité : elle peut tenir à un marché "
            "étroit, à un petit lot ou à l'éloignement. Le marché sans publicité ni mise en "
            "concurrence est une procédure permise sous certains seuils et dans des cas prévus "
            "par la loi. Aucun montant n'est additionné : le champ montant contient les plafonds "
            "des accords-cadres. " + THRESHOLD_BREAK["note"]
        ),
        "last_updated": now_iso(),
        "france": france,
        "latest": build_latest(complete),
        "context": build_context(complete),
        "secondary": {"no_competition": no_comp, "break": THRESHOLD_BREAK},
        "by_category": {"year": year, "rows": categories},
        "by_departement": {"year": year, "min_known": MIN_KNOWN, "rows": departements},
    }
    write_output("kpi_procurement_competition.json", payload)
    return payload


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    r = compute_procurement_competition()
    print(f"\nSingle bid: {[(p['year'], p['value'], p['fill_rate']) for p in r['france']]}")
    print(f"Latest: {r['latest']}; context: {r['context']}")
    shown = sum(d["single_bid"] is not None for d in r["by_departement"]["rows"])
    print(f"Départements with a rate: {shown}/{len(r['by_departement']['rows'])}")

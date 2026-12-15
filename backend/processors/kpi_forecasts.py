"""
KPI: Prévisions vs réalité (roadmap 3.2) — the deficit France planned for a year in
its EDP notification against the first outturn it reported, in points of GDP.

Plan: the April notification of year N (last column of Table 1), else the October
one: France left the planned column empty in many notifications (Part 8.2 of the
roadmap). First outturn: the April notification of N+1, else INSEE's figure of the
same spring (2022, archive), else the October notification of N+1. Each ratio uses
the GDP of its own table. Deficit only (owner, 2026-12-13); France only.
"""

import json
import logging

from processors import latest_raw, now_iso, write_output

log = logging.getLogger(__name__)

INSEE_SOURCE = "INSEE, Informations Rapides n° 75 (mars 2023)"


def _pct(entry: dict | None, year: int, planned: bool) -> float | None:
    """Deficit as % of the same table's GDP; `planned`: only from the table's planned column."""
    if not entry:
        return None
    y = str(year)
    if planned and entry["years"][-1] != year:
        return None
    deficit, gdp = entry["deficit"].get(y), entry["gdp"].get(y)
    return deficit / gdp * 100 if deficit is not None and gdp else None


def compute_forecast_errors() -> dict:
    """Compute planned vs first-outturn deficit per year; write kpi_forecast_errors.json."""
    raw = json.loads(latest_raw("edp_notifications").read_text())
    notes, insee = raw["notifications"], raw["insee_first_outturns"]
    years = sorted({e["years"][-1] for e in notes.values()})

    planned, outturn, errors, missing = [], [], [], []
    for y in years:
        plan = next(((label, v) for label, key in (("avril", f"{y}-04"), ("octobre", f"{y}-10"))
                     if (v := _pct(notes.get(key), y, planned=True)) is not None), None)
        out = _pct(notes.get(f"{y + 1}-04"), y, planned=False)
        source = f"Eurostat, notification d'avril {y + 1}"
        if out is None and str(y) in insee:
            i = insee[str(y)]
            out, source = i["deficit"] / i["gdp"] * 100, INSEE_SOURCE
        if out is None and (out := _pct(notes.get(f"{y + 1}-10"), y, planned=False)) is not None:
            source = f"Eurostat, notification d'octobre {y + 1}"
        if plan:
            planned.append({"year": y, "value": round(plan[1], 2), "plan": plan[0]})
        if out is not None:
            outturn.append({"year": y, "value": round(out, 2), "source": source})
        if plan and out is not None:
            errors.append({"year": y, "value": round(out - plan[1], 2), "plan": plan[0]})
        elif out is not None:
            missing.append(y)

    payload = {
        "kpi_id": "forecast_errors",
        "kpi_name": "Écart entre le déficit prévu et le déficit constaté",
        "description": (
            "Déficit public constaté (première estimation) moins déficit prévu par le "
            "gouvernement la même année, en points de PIB."
        ),
        "unit": "pp",
        "source": (
            "Eurostat — tableaux de notification de la procédure de déficit excessif (France, "
            "avril et octobre), copies d'archive de la Wayback Machine pour les notifications "
            "retirées par Eurostat ; " + INSEE_SOURCE + " pour le constat de 2022"
        ),
        "methodology": (
            "Chaque avril et chaque octobre, la France notifie à la Commission européenne son "
            "déficit et sa dette des quatre dernières années et sa prévision pour l'année en "
            "cours (tableau 1). Prévision : celle de la notification d'avril de l'année, à défaut "
            "celle d'octobre — la France a laissé la colonne « prévu » vide dans plusieurs "
            "notifications ; aucune ne contient de prévision pour 2024 et 2025. Constat : la "
            "première estimation, publiée dans la notification d'avril de l'année suivante "
            "(2022 : chiffres notifiés en mars 2023, publiés par l'INSEE ; à défaut, notification "
            "d'octobre). Chaque déficit est rapporté au PIB du même tableau, si bien que l'écart "
            "mêle une erreur sur le déficit et une erreur sur le PIB. Écart = constaté − prévu : "
            "négatif quand le déficit a été plus élevé que prévu. Ruptures : la prévision 2014 "
            "est en SEC 95, son constat en SEC 2010. La prévision d'avril est faite à la fin du "
            "premier trimestre, celle d'octobre avec neuf mois de l'année connus ; ni l'une ni "
            "l'autre n'est l'objectif voté dans la loi de finances."
        ),
        "last_updated": now_iso(),
        "france": errors,
        "planned": planned,
        "outturn": outturn,
        "missing_plans": missing,
        "latest": {"year": errors[-1]["year"], "value": errors[-1]["value"]} if errors else None,
    }
    write_output("kpi_forecast_errors.json", payload)
    return payload


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    r = compute_forecast_errors()
    print(f"\nForecast errors: {[(p['year'], p['value'], p['plan']) for p in r['france']]}")
    print(f"Missing plans: {r['missing_plans']}; latest plan: {r['planned'][-1]}")

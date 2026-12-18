import json
import logging
import os
import re
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from config import RAW_DATA_DIR, OUTPUT_DATA_DIR

log = logging.getLogger(__name__)


def now_iso() -> str:
    """Current UTC timestamp, second precision, e.g. 2026-05-01T06:00:00Z."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_year(date_str) -> int:
    """Extract the calendar year from a BDM time-period id ('1995' or '2026-01')."""
    return int(str(date_str)[:4])


def latest_raw(source: str) -> Path | None:
    """Return the most recent data/raw/{source}_*.json path, or None if absent."""
    matches = sorted(Path(RAW_DATA_DIR).glob(f"{source}_*.json"))
    return matches[-1] if matches else None


def load_insee_series() -> dict[str, pd.DataFrame]:
    """
    Rebuild the logical_name -> DataFrame(date, value) mapping from the cached
    INSEE BDM raw response, without re-fetching. Reads the latest
    data/raw/insee_bdm_*.json and data/raw/insee_idbanks.json.
    """
    from fetchers.insee_bdm import _parse_sdmx_json

    raw_path = latest_raw("insee_bdm")
    if raw_path is None:
        raise FileNotFoundError(
            "No data/raw/insee_bdm_*.json found — run the INSEE fetcher first."
        )
    idbank_path = Path(RAW_DATA_DIR) / "insee_idbanks.json"
    if not idbank_path.exists():
        raise FileNotFoundError(
            "No data/raw/insee_idbanks.json found — run the idBank resolver first."
        )

    df = _parse_sdmx_json(json.loads(raw_path.read_text()), [])
    idbanks = json.loads(idbank_path.read_text())
    reverse = {v: k for k, v in idbanks.items()}
    df["series_name"] = df["idbank"].map(reverse)
    return {
        name: df[df["series_name"] == name][["date", "value"]].reset_index(drop=True)
        for name in idbanks
    }


_ANNUAL_DATE_RE = re.compile(r"^\d{4}$")
_QUARTERLY_DATE_RE = re.compile(r"^\d{4}-Q[1-4]$")


def annual_values(df: pd.DataFrame) -> dict[int, float]:
    """
    Collapse a (date, value) DataFrame to a {year: value} dict, dropping nulls.

    Accepts two BDM period formats:
      - Annual ('YYYY'): one observation per year, passed through.
      - Quarterly ('YYYY-QN'): 4 observations per year summed into the annual
        total; years with fewer than 4 quarters are dropped.

    Raises ValueError for unrecognized period formats (e.g. monthly 'YYYY-MM').
    """
    tmp = df.dropna(subset=["value"])
    if tmp.empty:
        return {}
    dates = tmp["date"].astype(str)
    if dates.str.match(_ANNUAL_DATE_RE).all():
        return {to_year(d): float(v) for d, v in zip(tmp["date"], tmp["value"])}
    if dates.str.match(_QUARTERLY_DATE_RE).all():
        tmp = tmp.assign(year=dates.map(to_year))
        counts = tmp.groupby("year").size()
        complete = counts[counts == 4].index
        agg = tmp[tmp["year"].isin(complete)].groupby("year")["value"].sum()
        return {int(y): float(v) for y, v in agg.items()}
    raise ValueError(
        f"annual_values: unrecognized date format. Sample dates: "
        f"{sorted(set(dates))[:3]}. Expected 'YYYY' or 'YYYY-QN'."
    )


def build_latest(france: list[dict]) -> dict | None:
    """Build the §5.1 'latest' block from the France series (peers omitted)."""
    if not france:
        return None
    last = france[-1]
    latest = {"year": last["year"], "value": last["value"]}
    if len(france) > 1:
        latest["yoy_change"] = round(last["value"] - france[-2]["value"], 2)
    return latest


# Context facts (roadmap 2.4): the frontend words them in French and shows the
# first one present, in this key order. Each fact is kept only when notable.
CONTEXT_MIN_SPAN = 5      # "highest since Y" only when Y is at least 5 years back
CONTEXT_MIN_RECORD = 10   # "record since the series began" only for ≥ 10 years of data


def build_context(france: list[dict], peers: dict | None = None) -> dict:
    """
    Facts about the latest France value:
    - history: {direction: high|low, since, record} — the last year with a value
      at least as high (low); `since` is the series' first year when `record`.
    - peers: {year, position: highest|lowest, of} — in the latest year France
      and every peer country have; only when France is strictly the extreme.
      Averages (OECD_AVG, EU27_AVG, OECD_REP) are never counted.
    - change_10y: {from_year, change} — latest value minus the value 10 years before.
    """
    if not france:
        return {}
    year, value = france[-1]["year"], france[-1]["value"]
    earlier = france[:-1]
    out = {}
    for direction, at_least in (("high", lambda v: v >= value), ("low", lambda v: v <= value)):
        reached = [p["year"] for p in earlier if at_least(p["value"])]
        if reached:
            if max(reached) <= year - CONTEXT_MIN_SPAN:
                out["history"] = {"direction": direction, "since": max(reached), "record": False}
        elif len(france) >= CONTEXT_MIN_RECORD:
            out["history"] = {"direction": direction, "since": france[0]["year"], "record": True}
    countries = {k: {p["year"]: p["value"] for p in s} for k, s in (peers or {}).items() if k in OECD_PEERS and s}
    if countries:
        fr = {p["year"]: p["value"] for p in france}
        common = [y for y in fr if all(y in c for c in countries.values())]
        if common:
            y = max(common)
            others = [c[y] for c in countries.values()]
            position = "highest" if fr[y] > max(others) else "lowest" if fr[y] < min(others) else None
            if position:
                out["peers"] = {"year": y, "position": position, "of": len(others) + 1}
    past = next((p["value"] for p in earlier if p["year"] == year - 10), None)
    if past is not None:
        out["change_10y"] = {"from_year": year - 10, "change": round(value - past, 2)}
    return out


def write_output(filename: str, payload: dict, compact: bool = False) -> Path:
    """Write a KPI payload to data/output/{filename} as indented JSON (compact: no whitespace)."""
    out_dir = Path(OUTPUT_DATA_DIR)
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / filename
    layout = {"separators": (",", ":")} if compact else {"indent": 2}
    # Write then rename: the API never reads a half-written file, and a crash keeps the old one.
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, **layout))
    os.replace(tmp, path)
    if "france" in payload:
        log.info(f"Wrote {filename} ({len(payload['france'])} France data points)")
    else:
        log.info(f"Wrote {filename}")
    return path


def year_end_value(df: pd.DataFrame) -> dict[int, float]:
    """
    Collapse a quarterly (date, value) DataFrame to {year: Q4_value} — the
    correct annual figure for a STOCK (e.g. outstanding debt). Years without a
    Q4 observation are dropped. Annual ('YYYY') input passes through unchanged.
    """
    tmp = df.dropna(subset=["value"])
    if tmp.empty:
        return {}
    dates = tmp["date"].astype(str)
    if dates.str.match(_ANNUAL_DATE_RE).all():
        return {to_year(d): float(v) for d, v in zip(tmp["date"], tmp["value"])}
    q4 = tmp[dates.str.endswith("-Q4")]
    return {to_year(d): float(v) for d, v in zip(q4["date"], q4["value"])}


OECD_PEERS = ["DEU", "GBR", "ITA", "ESP", "NLD", "SWE"]
OECD_AVG_KEY = "OECD_AVG"


def load_oecd_long(source: str) -> pd.DataFrame:
    """
    Load the most recent data/raw/{source}_*.json into a long DataFrame with
    columns: country, year, value, plus any of transaction/expenditure/measure/
    unit_measure that are present (lower-cased). value is numeric; nulls dropped.
    """
    path = latest_raw(source)
    if path is None:
        raise FileNotFoundError(f"No data/raw/{source}_*.json found — run its fetcher first.")
    df = pd.DataFrame(json.loads(path.read_text()))
    rename = {"REF_AREA": "country", "TIME_PERIOD": "year", "OBS_VALUE": "value"}
    for opt in ("TRANSACTION", "EXPENDITURE", "MEASURE", "UNIT_MEASURE"):
        if opt in df.columns:
            rename[opt] = opt.lower()
    out = df[list(rename)].rename(columns=rename)
    out["year"] = out["year"].astype(int)
    out["value"] = pd.to_numeric(out["value"], errors="coerce")
    return out.dropna(subset=["value"])


def peer_series(df: pd.DataFrame) -> dict:
    """
    Turn a long DataFrame (columns: country, year, value) into the §5.1 `peers`
    block: {country_code: [{year, value}, ...], "OECD_AVG": [...]}. France is
    excluded from both the per-country output and the average. OECD_AVG is the
    unweighted per-year mean across whatever peer countries are present.
    """
    sub = df[df["country"].isin(OECD_PEERS)]
    out = {}
    for country, g in sub.groupby("country"):
        rows = g.sort_values("year")
        out[country] = [
            {"year": int(r.year), "value": round(float(r.value), 2)} for r in rows.itertuples()
        ]
    avg = sub.groupby("year")["value"].mean().sort_index()
    out[OECD_AVG_KEY] = [{"year": int(y), "value": round(float(v), 2)} for y, v in avg.items()]
    return out


# --- Eurostat (roadmap Phase 1) ----------------------------------------------
# Eurostat has no UK: peers are 5 countries plus EU27_AVG, a true EU27
# aggregate published by Eurostat (not a mean computed here). A 5-country mean
# must never be stored under OECD_AVG ("Moyenne des 6 pays").
EUROSTAT_PEERS = ["DEU", "ITA", "ESP", "NLD", "SWE"]
EU27_AVG_KEY = "EU27_AVG"
_EUROSTAT_GEO = {
    "FR": "FRA", "DE": "DEU", "IT": "ITA", "ES": "ESP", "NL": "NLD", "SE": "SWE",
    "EU27_2020": EU27_AVG_KEY,
}


def load_eurostat_long(source: str) -> pd.DataFrame:
    """
    Decode the most recent data/raw/{source}_*.json (Eurostat JSON-stat) into a
    long DataFrame: one column per dimension (minus freq/geo/time), plus
    country (ISO3, or EU27_AVG), year (int) and value (float).
    """
    from fetchers.eurostat import decode_jsonstat

    path = latest_raw(source)
    if path is None:
        raise FileNotFoundError(f"No data/raw/{source}_*.json found — run its fetcher first.")
    d = json.loads(path.read_text())
    df = pd.DataFrame(
        [(*key, value) for key, value in decode_jsonstat(d).items()],
        columns=[*d["id"], "value"],
    )
    df["country"] = df["geo"].map(_EUROSTAT_GEO)
    df["year"] = df["time"].astype(int)
    df["value"] = df["value"].astype(float)
    return df.drop(columns=["freq", "geo", "time"]).dropna(subset=["country"])


def pick(df: pd.DataFrame, **filters) -> pd.DataFrame:
    """Rows matching every column=value filter, reduced to country/year/value."""
    mask = pd.Series(True, index=df.index)
    for col, val in filters.items():
        mask &= df[col] == val
    return df.loc[mask, ["country", "year", "value"]]


def ratio(num: pd.DataFrame, den: pd.DataFrame, scale: float = 100) -> pd.DataFrame:
    """num / den × scale per (country, year); pairs with a zero denominator are dropped."""
    m = num.merge(den, on=["country", "year"], suffixes=("_n", "_d"))
    m = m[m["value_d"] != 0]
    return m.assign(value=m["value_n"] / m["value_d"] * scale)[["country", "year", "value"]]


def series_by_country(df: pd.DataFrame, codes: list[str]) -> dict:
    """{code: [{year, value}, ...]} for each code present in a long country/year/value frame."""
    out = {}
    for code in codes:
        rows = df[df["country"] == code].sort_values("year")
        if len(rows):
            out[code] = [
                {"year": int(r.year), "value": round(float(r.value), 2)} for r in rows.itertuples()
            ]
    return out


def france_and_peers(df: pd.DataFrame, peers: list[str]) -> tuple[list, dict]:
    """Split a long country/year/value frame into the France series and the peers block."""
    return series_by_country(df, ["FRA"]).get("FRA", []), series_by_country(df, peers)


EUROSTAT_PEER_NOTE = (
    "Pays comparés : Allemagne, Espagne, Italie, Pays-Bas et Suède, même source "
    "et même définition que la France ; le Royaume-Uni n'est plus couvert par "
    "Eurostat depuis le Brexit. La « moyenne UE à 27 » (clé EU27_AVG) est "
    "l'agrégat de l'Union européenne publié par Eurostat (disponible depuis 2010 "
    "pour les dépenses par fonction)."
)


# --- € per inhabitant in constant euros (roadmap 2.1) -------------------------
# France only: comparing euros per head across countries would need purchasing-
# power parities; peers stay on the ratio view.
_MONTHLY_DATE_RE = re.compile(r"^\d{4}-\d{2}$")


def cpi_annual(df: pd.DataFrame) -> dict[int, float]:
    """Annual mean of a monthly ('YYYY-MM') index; years with fewer than 12 months are dropped."""
    tmp = df.dropna(subset=["value"])
    dates = tmp["date"].astype(str)
    if not dates.str.match(_MONTHLY_DATE_RE).all():
        raise ValueError(f"cpi_annual: expected 'YYYY-MM' dates, got e.g. {sorted(set(dates))[:3]}")
    tmp = tmp.assign(year=dates.map(to_year))
    grouped = tmp.groupby("year")["value"]
    means = grouped.mean()[grouped.size() == 12]
    return {int(y): float(v) for y, v in means.items()}


def france_values(df: pd.DataFrame) -> dict[int, float]:
    """{year: value} of the France rows of a long country/year/value frame."""
    fr = df[df["country"] == "FRA"]
    return {int(y): float(v) for y, v in zip(fr["year"], fr["value"])}


def per_capita_block(amounts_eur: dict[str, dict[int, float]]) -> dict:
    """
    Turn yearly amounts in current euros into € per inhabitant in constant
    euros of the latest complete CPI year: amount / average population (INSEE)
    × CPI[base] / CPI[year]. Returns {"base_year", "series": {name: [{year, value}]}},
    values rounded to the euro; years without population or a full CPI year are dropped.
    """
    insee = load_insee_series()
    population = annual_values(insee["population"])
    cpi = cpi_annual(insee["cpi"])
    base = max(cpi)
    return {
        "base_year": base,
        "series": {
            name: [
                {"year": y, "value": round(v / population[y] * cpi[base] / cpi[y])}
                for y, v in sorted(by_year.items())
                if population.get(y) and y in cpi
            ]
            for name, by_year in amounts_eur.items()
        },
    }


PER_CAPITA_SOURCE = " ; € par habitant : INSEE BDM (population moyenne, indice des prix à la consommation)"


def per_capita_note(base_year: int) -> str:
    """Methodology sentence for the € per inhabitant view (shown to users, in French)."""
    return (
        " En euros par habitant (France seule) : montant annuel en euros courants "
        "divisé par la population moyenne de l'année (INSEE, France entière), puis "
        f"exprimé en euros constants de {base_year} avec l'indice des prix à la "
        "consommation de l'INSEE (moyenne des douze mois de chaque année), "
        "disponible depuis 1996. Les montants par habitant de pays différents ne "
        "sont pas comparés : il faudrait corriger les écarts de prix entre pays ; "
        "la comparaison se fait sur les ratios."
    )

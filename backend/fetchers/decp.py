"""
Fetcher: DECP consolidées (roadmap 5.1) — the "données essentielles" of public
contracts, consolidated by an independent project (data.gouv.fr dataset
608c055b35eb4e6ee20eb325, Licence Ouverte 2.0).

The 279 MB parquet is streamed to a temp file, aggregated with DuckDB and
deleted. The raw file holds counts per year and scope, not rates, so every
threshold stays in the processor (a documented exception to "raw as received",
like the OFGL and EDP fetchers). One contract = one `uid`, read from its initial
award (`modification_id = 0`): procedure and bid count do not change after it.
"""

import logging
import os
import tempfile
from datetime import date

import duckdb
import requests

from fetchers import DEFAULT_HEADERS, save_raw

log = logging.getLogger(__name__)

DATASET_API = "https://www.data.gouv.fr/api/1/datasets/608c055b35eb4e6ee20eb325/"
RESOURCE_TITLE = "decp.parquet"
START_YEAR = 2024  # before 2024 the bid count is too sparse (roadmap 9.3)

# One row per contract and scope. Bid counts of 0, 99 (a placeholder) or > 200
# are unknown; "no competition" matches every spelling of "sans publicité".
_AGGREGATE = """
WITH m AS (
    SELECT uid,
           min(offresRecues) AS bids,
           min(procedure) AS proc,
           min(dateNotification) AS notified,
           min(acheteur_categorie) AS category,
           min(acheteur_departement_code) AS dep,
           min(acheteur_departement_nom) AS dep_name
    FROM read_parquet($path)
    WHERE modification_id = 0
      AND dateNotification >= make_date($start, 1, 1) AND dateNotification <= current_date
    GROUP BY uid
), c AS (
    SELECT year(notified) AS year, category, dep, dep_name,
           coalesce(proc ILIKE '%sans publicit%', false) AS no_comp,
           bids BETWEEN 1 AND 200 AND bids <> 99 AS known,
           bids = 1 AS single
    FROM m
)
SELECT year,
       CASE WHEN GROUPING(category) = 0 THEN 'category'
            WHEN GROUPING(dep) = 0 THEN 'departement' ELSE 'france' END AS scope,
       coalesce(category, dep) AS key,
       min(dep_name) AS name,
       count(*) AS contracts,
       count(*) FILTER (WHERE no_comp) AS no_competition,
       count(*) FILTER (WHERE NOT no_comp AND known) AS known_bids,
       count(*) FILTER (WHERE NOT no_comp AND single) AS single_bid
FROM c
GROUP BY GROUPING SETS ((year), (year, category), (year, dep))
ORDER BY year, scope, key NULLS LAST
"""


def aggregate(path: str) -> dict:
    """Counts per year × scope (france, category, departement) from a DECP parquet."""
    con = duckdb.connect(config={"memory_limit": "512MB", "threads": 2})
    try:
        cur = con.execute(_AGGREGATE, {"path": path, "start": START_YEAR})
        cols = [d[0] for d in cur.description]
        counts = [dict(zip(cols, row)) for row in cur.fetchall()]
        rows, uids = con.execute(
            "SELECT count(*), count(DISTINCT uid) FROM read_parquet($path)", {"path": path}
        ).fetchone()
    finally:
        con.close()
    for c in counts:
        if c["scope"] != "departement":
            del c["name"]
    return {"rows": rows, "uids": uids, "counts": counts}


def _resource() -> dict:
    r = requests.get(DATASET_API, headers=DEFAULT_HEADERS, timeout=30)
    r.raise_for_status()
    hit = next((x for x in r.json()["resources"] if x["title"] == RESOURCE_TITLE), None)
    if hit is None:
        raise RuntimeError(f"data.gouv.fr dataset has no resource titled {RESOURCE_TITLE!r}")
    return hit


def fetch_decp() -> dict:
    """Download decp.parquet, aggregate it and save the counts as data/raw/decp_aggregates_*.json."""
    res = _resource()
    fd, path = tempfile.mkstemp(suffix=".parquet")
    try:
        with os.fdopen(fd, "wb") as f, requests.get(
            res["url"], headers=DEFAULT_HEADERS, timeout=60, stream=True
        ) as r:
            r.raise_for_status()
            for chunk in r.iter_content(chunk_size=1 << 20):
                f.write(chunk)
        log.info(f"Downloaded {RESOURCE_TITLE} ({os.path.getsize(path):,} bytes)")
        data = aggregate(path)
    finally:
        os.unlink(path)
    data = {
        "fetched_on": date.today().isoformat(),
        "resource": {"url": res["url"], "filesize": res.get("filesize"),
                     "last_modified": res.get("last_modified")},
        **data,
    }
    save_raw("decp_aggregates", data)
    return data


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    d = fetch_decp()
    print(f"{d['rows']:,} rows, {d['uids']:,} uid; {len(d['counts'])} count rows")

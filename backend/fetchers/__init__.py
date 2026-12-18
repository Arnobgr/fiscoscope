import json
import logging
import re
from datetime import date
from pathlib import Path

import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

from config import RAW_DATA_DIR

# Dated raw copies kept per source (PRD §12 constraint 3): ~1 year of annual runs.
RAW_KEEP = 3

log = logging.getLogger(__name__)

# Generic browser-style headers — several public data hosts (INSEE CDN, OECD, ODS
# portals) refuse the default `python-requests/X.Y.Z` UA from datacenter IPs.
DEFAULT_HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0",
    "Accept-Language": "en-US,en;q=0.9,fr;q=0.8",
    "Accept": "*/*",
}


def save_raw(source: str, data) -> Path:
    """Write a fetcher's raw response to data/raw/{source}_{YYYY-MM-DD}.json."""
    raw_dir = Path(RAW_DATA_DIR)
    raw_dir.mkdir(parents=True, exist_ok=True)
    path = raw_dir / f"{source}_{date.today().isoformat()}.json"
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False, default=str))
    log.info(f"Saved raw {source} response to {path}")
    prune_raw(source)
    return path


def prune_raw(source: str, keep: int = RAW_KEEP) -> None:
    """Delete all but the `keep` newest data/raw/{source}_{YYYY-MM-DD}.json files.

    The exact-name match leaves other sources sharing the prefix (e.g.
    `oecd_debt` vs `oecd_debt_holders`) and undated files untouched.
    """
    pattern = re.compile(rf"{re.escape(source)}_\d{{4}}-\d{{2}}-\d{{2}}\.json")
    dated = sorted(p for p in Path(RAW_DATA_DIR).iterdir() if pattern.fullmatch(p.name))
    for old in dated[:-keep]:
        old.unlink()
        log.info(f"Pruned old raw file {old}")


# Public portals time out now and then (open.urssaf.fr, 2026-12-05): retry a GET 3 times,
# 20 s then 40 s apart, before the step fails. Honours Retry-After on 429.
_ods = requests.Session()
_ods.mount("https://", HTTPAdapter(max_retries=Retry(
    total=3, backoff_factor=10, status_forcelist=[429, 500, 502, 503, 504])))


def fetch_ods_records(base: str, dataset_id: str, page_size: int = 100) -> list:
    """
    Fetch every record from an OpenDataSoft Explore API v2.1 dataset,
    paginating until all records are retrieved. page_size 100 is the ODS max.
    """
    url = f"{base}/{dataset_id}/records"
    all_records = []
    offset = 0
    while True:
        params = {"limit": page_size, "offset": offset, "timezone": "UTC"}
        response = _ods.get(url, params=params, headers=DEFAULT_HEADERS, timeout=30)
        response.raise_for_status()
        data = response.json()
        records = data.get("results", [])
        all_records.extend(records)
        total = data.get("total_count", 0)
        offset += page_size
        if not records or offset >= total:
            break
    return all_records

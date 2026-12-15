"""
Fetcher: France's EDP notification tables (Eurostat) — roadmap 3.2.

Twice a year (April, October) France reports its deficit, debt, interest and
GDP to Eurostat, with its own plan for the current year in the last column of
Table 1 (page 2 of a 12-page PDF). Eurostat's page links only the two latest
notifications and deletes older files, so the raw saved here is the union of
the committed archive (data/archive/edp_fr.json, backfilled once from Wayback
Machine copies by fetchers.edp_backfill), the previous raw copy and what is
online now: a vintage captured once is never lost to the 3-copy pruning.
The PDF itself is not kept (values and its sha256 are).
"""

import hashlib
import html
import io
import json
import logging
import re
from datetime import date
from pathlib import Path

import pdfplumber
import requests

from config import RAW_DATA_DIR
from fetchers import DEFAULT_HEADERS, save_raw

log = logging.getLogger(__name__)

PAGE = "https://ec.europa.eu/eurostat/web/government-finance-statistics/excessive-deficit-procedure/edp-notification-tables"
ARCHIVE = Path(RAW_DATA_DIR).parent / "archive" / "edp_fr.json"
SOURCE = "edp_notifications"

# Table 1 rows, matched on the start of the line (M€). Until 2014-04 the table also
# has "Interest (consolidated) EDP D.41" (incl. swaps): D.41 (uses) is the one in every vintage.
ROWS = {
    "deficit": r"^General government S\.13\b",
    "central": r"^- Central government S\.1311\b",
    "local": r"^- Local government S\.1313\b",
    "social": r"^- Social security funds S\.1314\b",
    "debt": r"^Level at nominal value outstanding",
    "interest": r"Interest \(consolidated\) D\.41 \(uses\)",
    "gdp": r"^Gross domestic product at current market prices",
}


def _lines(words: list[dict], tol: float = 3) -> list[list[dict]]:
    """Group pdfplumber words into lines (same `top` within tol), left to right."""
    rows = []
    for w in sorted(words, key=lambda w: (round(w["top"]), w["x0"])):
        if rows and abs(rows[-1][0] - w["top"]) <= tol:
            rows[-1][1].append(w)
        else:
            rows.append([w["top"], [w]])
    return [sorted(ws, key=lambda w: w["x0"]) for _, ws in rows]


def _cell(text: str) -> float | None:
    """'-125.896', '-104,961', '-67962' (spaces joined), '-59576' → float; 'L', 'M', '' → None."""
    s = text.replace(",", "")
    if re.fullmatch(r"-?\d{1,3}(\.\d{3})+", s):
        s = s.replace(".", "")
    return float(s) if re.fullmatch(r"-?\d+", s) else None


def parse_table1(words: list[dict], page_width: float) -> dict:
    """
    Table 1 → {"years": [y1..y5], <item>: {year: M€ or None}}. The last year is the
    planned one. Values are placed by x-position under the header years: thousands
    separators vary by vintage (none, comma, dot, space) and spaces cannot be split
    reliably from the text. L (not available), M (not applicable) and blank → None.
    """
    lines = _lines(words)
    years = {}
    for ln in lines[:12]:  # the planned year's header cell may wrap onto a later line
        for prev, w in zip([None, *ln], ln):
            if prev and prev["text"] == "ESA":
                continue  # "ESA 2010" is the accounting basis, not a column
            if re.fullmatch(r"(19|20)\d\d", w["text"]) and w["x0"] > page_width * 0.3:
                years[int(w["text"])] = (w["x0"] + w["x1"]) / 2
        if len(years) >= 5:
            break
    ys = sorted(years)[-5:]
    if len(ys) != 5:
        raise ValueError(f"Table 1: expected 5 header years, found {ys}")
    centers = [years[y] for y in ys]
    half = min(b - a for a, b in zip(centers, centers[1:])) / 2
    out = {"years": ys}
    for item, pattern in ROWS.items():
        line = next((ln for ln in lines if re.search(pattern, " ".join(w["text"] for w in ln))), None)
        if line is None:
            raise ValueError(f"Table 1: row {item!r} not found")
        cells = dict.fromkeys(ys, "")
        for w in line:
            c = (w["x0"] + w["x1"]) / 2
            i = min(range(5), key=lambda j: abs(centers[j] - c))
            if abs(centers[i] - c) <= half * 1.2 and w["x0"] > centers[0] - half * 1.5:
                cells[ys[i]] += w["text"]
        out[item] = {y: _cell(t) for y, t in cells.items()}
    return out


def parse_pdf(content: bytes) -> dict:
    """Parse Table 1 of a notification PDF; adds the PDF's sha256."""
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        page = pdf.pages[1]
        table = parse_table1(page.extract_words(), page.width)
    return {**table, "sha256": hashlib.sha256(content).hexdigest()}


def _jsonable(table: dict) -> dict:
    """Year keys as strings, as they come back from JSON."""
    return {k: ({str(y): v for y, v in val.items()} if isinstance(val, dict) else val) for k, val in table.items()}


def online_notifications() -> dict:
    """The French PDFs linked on the Eurostat page today → {"YYYY-MM": entry}."""
    page = requests.get(PAGE, headers=DEFAULT_HEADERS, timeout=60)
    page.raise_for_status()
    links = {
        f"{m[2]}-{m[3]}": "https://ec.europa.eu" + html.unescape(m[1])
        for m in re.finditer(r'href="(/eurostat/documents/1015035/\d+/FR-(\d{4})-(04|10)\.pdf[^"]*)"', page.text)
    }
    if not links:
        raise RuntimeError("EDP page lists no French notification PDF — layout changed, check it.")
    out = {}
    for key, url in sorted(links.items()):
        pdf = requests.get(url, headers=DEFAULT_HEADERS, timeout=120)
        pdf.raise_for_status()
        out[key] = {**_jsonable(parse_pdf(pdf.content)), "url": url, "extracted": date.today().isoformat()}
    return out


def fetch_edp() -> dict:
    """Save the union archive ∪ previous raw ∪ online as data/raw/edp_notifications_<date>.json."""
    archive = json.loads(ARCHIVE.read_text())
    previous = sorted(Path(RAW_DATA_DIR).glob(f"{SOURCE}_*.json"))
    prev = json.loads(previous[-1].read_text())["notifications"] if previous else {}
    online = online_notifications()
    # The first capture of a vintage wins: Eurostat does not revise a published notification.
    notifications = {**online, **prev, **archive["notifications"]}
    new = sorted(set(notifications) - set(archive["notifications"]))
    if new:
        log.warning(f"EDP vintages not yet in the committed archive (copy them in): {new}")
    data = {"notifications": dict(sorted(notifications.items())), "insee_first_outturns": archive["insee_first_outturns"]}
    save_raw(SOURCE, data)
    return data


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    d = fetch_edp()
    print(f"{len(d['notifications'])} notifications: {', '.join(d['notifications'])}")

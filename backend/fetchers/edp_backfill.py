"""
One-time backfill of data/archive/edp_fr.json (roadmap 3.2, principle 4's declared
exception) — run by hand: `python -m fetchers.edp_backfill [dir]`. Each PDF is kept in
dir (default data/raw/edp_wayback) as FR-YYYY-MM.pdf and read from there on a rerun, so
an interrupted run resumes without downloading anything twice.

Polite to the Wayback Machine, which blocks heavy automated traffic by IP (HTTP 429,
then refused connections): one request at a time on one connection, a minute apart, no CDX
queries (the capture list below is fixed), and the run stops at the
first failure instead of retrying into a block. Rerun later to resume.

Eurostat deletes old EDP notification PDFs and its CircaBC archive is closed to
the public (404 since 2026-12), so the history comes from the Wayback Machine's
byte copies of the Eurostat files; each entry records both URLs and the sha256.
Missing from the Wayback Machine: 2010-10, 2012-10, 2023-04. The 2022 first
outturn therefore comes from INSEE's March 2023 release (the figures France
notified that spring), owner's decision 2026-12-15.
"""

import json
import logging
import sys
import time
from datetime import date
from pathlib import Path

import requests

from fetchers import DEFAULT_HEADERS
from fetchers.edp import ARCHIVE, _jsonable, online_notifications, parse_pdf

log = logging.getLogger(__name__)

# (vintage, Wayback timestamp, original Eurostat URL) — from the Wayback CDX index, 2026-12-13.
WAYBACK = [
    ("2008-04", "20170127184339", "http://ec.europa.eu/eurostat/documents/1015035/4255579/FR-2008-04.pdf"),
    ("2008-10", "20170128023421", "http://ec.europa.eu/eurostat/documents/1015035/4255595/FR-2008-10.pdf"),
    ("2009-04", "20170128071106", "http://ec.europa.eu/eurostat/documents/1015035/2026460/FR-2009-04-1.pdf/eb29566f-47c6-45b4-ad61-1663d229caf5"),
    ("2009-10", "20170128004153", "http://ec.europa.eu/eurostat/documents/1015035/2026464/FR-2009-10.pdf"),
    ("2010-04", "20170127154408", "http://ec.europa.eu/eurostat/documents/1015035/2028454/FR-2010-04.pdf"),
    ("2011-04", "20170127202831", "http://ec.europa.eu/eurostat/documents/1015035/2029809/FR-2011-04.pdf"),
    ("2011-10", "20170128024735", "http://ec.europa.eu/eurostat/documents/1015035/2029814/FR-2011-10.pdf"),
    ("2012-04", "20170128021051", "http://ec.europa.eu/eurostat/documents/1015035/2031189/FR-2012-04.pdf"),
    ("2013-04", "20170127155847", "http://ec.europa.eu/eurostat/documents/1015035/2032506/FR-2013-04.pdf"),
    ("2013-10", "20170127165736", "http://ec.europa.eu/eurostat/documents/1015035/2032510/FR-2013-10.pdf"),
    ("2014-04", "20170127172547", "http://ec.europa.eu/eurostat/documents/1015035/2033821/FR-2014-04.pdf"),
    ("2014-10", "20150504143415", "http://ec.europa.eu/eurostat/documents/1015035/2033825/FR-2014-10.pdf"),
    ("2015-04", "20170128055700", "http://ec.europa.eu/eurostat/documents/1015035/6795757/FR-2015-04.pdf"),
    ("2015-10", "20181003180611", "https://ec.europa.eu/eurostat/documents/1015035/7039947/FR-2015-10.pdf"),
    ("2016-04", "20181003180539", "https://ec.europa.eu/eurostat/documents/1015035/7237516/FR-2016-04.pdf"),
    ("2016-10", "20170724094006", "http://ec.europa.eu/eurostat/documents/1015035/7699290/FR-2016-10.pdf"),
    ("2017-04", "20170724093529", "http://ec.europa.eu/eurostat/documents/1015035/7997912/FR-2017-04.pdf"),
    ("2017-10", "20171220001005", "http://ec.europa.eu/eurostat/documents/1015035/8338804/FR-2017-10.pdf"),
    ("2018-04", "20181224131438", "https://ec.europa.eu/eurostat/documents/1015035/8819460/FR-2018-04.pdf"),
    ("2018-10", "20181103210226", "https://ec.europa.eu/eurostat/documents/1015035/9306962/FR-2018-10.pdf/25050739-d263-481b-b248-a0fe75c847b8"),
    ("2019-04", "20190616023403", "https://ec.europa.eu/eurostat/documents/1015035/9720700/FR-2019-04.pdf/5cbc6cea-001d-45ea-a00d-d3df1d36ff5e"),
    ("2019-10", "20220122154248", "https://ec.europa.eu/eurostat/documents/1015035/9746070/FR-2019-10.pdf/d3a5b96c-1d09-e055-8f23-d54db1b19cde"),
    ("2020-04", "20220122154251", "https://ec.europa.eu/eurostat/documents/1015035/10718819/FR-2020-04.pdf/2f89bda2-f5e2-5af9-0e1d-16afd553a031"),
    ("2020-10", "20220122154301", "https://ec.europa.eu/eurostat/documents/1015035/11440377/FR-2020-10.pdf/c9073941-b858-590d-2cfd-62b1e33f1656"),
    ("2021-04", "20220119021324", "https://ec.europa.eu/eurostat/documents/1015035/12665806/FR-2021-04.pdf/74831612-226e-6bc0-7ebc-7402028ff879"),
    ("2021-10", "20220119041633", "https://ec.europa.eu/eurostat/documents/1015035/13572767/FR-2021-10.pdf/6f3f83c8-566c-e9b1-c69c-9755832978cd"),
    ("2022-04", "20231118181445", "https://ec.europa.eu/eurostat/documents/1015035/14550361/FR-2022-04.pdf/5b5ed856-8ed9-648f-ac43-6a9b37302ea9"),
    ("2022-10", "20221209155059", "https://ec.europa.eu/eurostat/documents/1015035/15177006/FR-2022-10.pdf/41e8dbdd-46c0-1063-25e5-26844e51da16"),
    ("2023-10", "20240424121520", "https://ec.europa.eu/eurostat/documents/1015035/16570584/FR-2023-10.pdf/9155cd99-aa16-2426-9130-1a1cfc0d4e68"),
    ("2024-04", "20240424030809", "https://ec.europa.eu/eurostat/documents/1015035/18953640/FR-2024-04.pdf/3d5db622-c75f-6f8e-c634-bda1b3f357ea"),
    ("2024-10", "20250515061333", "https://ec.europa.eu/eurostat/documents/1015035/20208254/FR-2024-10.pdf/859c1a08-f39f-0671-790a-8494fe5a6b68"),
    ("2025-04", "20250515060852", "https://ec.europa.eu/eurostat/documents/1015035/21384415/FR-2025-04.pdf/33071306-28b4-5bef-441e-b162fd48977b"),
    ("2025-10", "20260103100132", "https://ec.europa.eu/eurostat/documents/1015035/22257070/FR-2025-10.pdf/c1c879eb-c689-7034-cdc3-3fe282769451?t=1760947151144"),
]

# INSEE Informations Rapides n° 75 (28 March 2023), sheet T_3106_Source_Prod_Euros_2,
# sourced "notification de mars 2023": S13 net lending and the GDP of the ratio, M€.
INSEE_FIRST_OUTTURNS = {
    "2022": {
        "deficit": -124867.3, "gdp": 2644038.6,
        "url": "https://www.insee.fr/fr/statistiques/fichier/7232553/IR75_complements.xlsx",
    },
}


PAUSE = 60  # seconds between downloads: 15 s still drew a 429 after 4 files (2026-12-15)


def backfill(local: Path = ARCHIVE.parent.parent / "raw" / "edp_wayback") -> dict:
    local.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    notifications = {}
    for vintage, ts, original in WAYBACK:
        wayback = f"https://web.archive.org/web/{ts}id_/{original}"
        copy = local / f"FR-{vintage}.pdf"
        if not copy.exists():
            try:
                r = session.get(wayback, headers=DEFAULT_HEADERS, timeout=120)
                r.raise_for_status()
            except requests.RequestException as e:
                raise SystemExit(f"{vintage}: {e}\nStopped without retrying; rerun later to resume "
                                 f"({len(list(local.glob('FR-*.pdf')))} PDFs kept in {local}).")
            if not r.content.startswith(b"%PDF"):
                raise SystemExit(f"{vintage}: the Wayback Machine did not return a PDF; stopped.")
            copy.write_bytes(r.content)
            log.info(f"{vintage}: downloaded")
            time.sleep(PAUSE)
        content = copy.read_bytes()
        notifications[vintage] = {
            **_jsonable(parse_pdf(content)),
            "url": original, "wayback": wayback, "extracted": date.today().isoformat(),
        }
        log.info(f"{vintage}: parsed")
    notifications.update(online_notifications())
    archive = {"notifications": dict(sorted(notifications.items())), "insee_first_outturns": INSEE_FIRST_OUTTURNS}
    ARCHIVE.parent.mkdir(parents=True, exist_ok=True)
    ARCHIVE.write_text(json.dumps(archive, indent=1, ensure_ascii=False) + "\n")
    return archive


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    a = backfill(Path(sys.argv[1])) if len(sys.argv) > 1 else backfill()
    print(f"Wrote {ARCHIVE}: {len(a['notifications'])} notifications")

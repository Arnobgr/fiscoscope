"""Roadmap 5.1: competition in public procurement, from the DECP consolidation."""

import json

import duckdb
import pytest

import processors
from fetchers.decp import aggregate
from processors.kpi_procurement import NO_CATEGORY, compute_procurement_competition

OPEN = "Appel d'offres ouvert"
COLUMNS = ("uid VARCHAR, modification_id INTEGER, offresRecues SMALLINT, procedure VARCHAR, "
           "dateNotification DATE, acheteur_categorie VARCHAR, acheteur_departement_code VARCHAR, "
           "acheteur_departement_nom VARCHAR")
ROWS = [
    # Two holders and a modification: one contract, one bid.
    ("a", 0, 1, OPEN, "2025-03-01", "Commune", "23", "Creuse"),
    ("a", 0, 1, OPEN, "2025-03-01", "Commune", "23", "Creuse"),
    ("a", 1, 1, OPEN, "2025-09-01", "Commune", "23", "Creuse"),
    # Placeholder and implausible bid counts: unknown.
    ("b99", 0, 99, OPEN, "2025-03-01", None, "23", "Creuse"),
    ("b0", 0, 0, OPEN, "2025-03-01", None, "23", "Creuse"),
    ("b250", 0, 250, OPEN, "2025-03-01", None, "23", "Creuse"),
    # No competition, in two spellings: out of the single-bid share.
    ("n1", 0, 1, "Marché passé sans publicité ni mise en concurrence préalable", "2025-03-01", "Commune", "23", "Creuse"),
    ("n2", 0, 1, "Marché négocié SANS PUBLICITÉ ni mise en concurrence", "2025-03-01", "Commune", "23", "Creuse"),
    # Junk year and a contract without an initial award: ignored.
    ("j", 0, 1, OPEN, "0023-03-01", "Commune", "23", "Creuse"),
    ("m", 1, 1, OPEN, "2025-03-01", "Commune", "23", "Creuse"),
    # Current year: provisional.
    ("c", 0, 1, OPEN, "2026-03-01", "Commune", "23", "Creuse"),
    ("d24", 0, 3, OPEN, "2024-03-01", "Commune", "75", "Paris"),
]


@pytest.fixture
def decp(tmp_path):
    path = str(tmp_path / "decp.parquet")
    con = duckdb.connect()
    con.execute(f"CREATE TABLE t ({COLUMNS})")
    con.executemany("INSERT INTO t VALUES (?, ?, ?, ?, ?, ?, ?, ?)", ROWS)
    # 300 contracts with two bids in Paris: enough for a département rate.
    con.execute(f"INSERT INTO t SELECT 'p' || i, 0, 2, '{OPEN.replace(chr(39), chr(39) * 2)}', "
                "DATE '2025-06-01', 'Commune', '75', 'Paris' FROM range(300) r(i)")
    con.execute(f"COPY t TO '{path}' (FORMAT parquet)")
    con.close()
    return aggregate(path)


def count(d, year, scope, key=None):
    return next(c for c in d["counts"] if (c["year"], c["scope"], c["key"]) == (year, scope, key))


def test_aggregate_counts_each_contract_once(decp):
    fr = count(decp, 2025, "france")
    # a, b99, b0, b250, n1, n2 and the 300 Paris contracts; j and m are dropped.
    assert fr["contracts"] == 306
    assert fr["no_competition"] == 2
    assert fr["known_bids"] == 301          # a + Paris; 99 / 0 / 250 unknown
    assert fr["single_bid"] == 1
    assert [c["year"] for c in decp["counts"] if c["scope"] == "france"] == [2024, 2025, 2026]
    assert count(decp, 2025, "category", None)["contracts"] == 3
    assert count(decp, 2025, "departement", "23")["name"] == "Creuse"


def test_processor_keeps_the_current_year_off_the_headline(decp, tmp_path, monkeypatch):
    monkeypatch.setattr(processors, "RAW_DATA_DIR", str(tmp_path / "raw"))
    monkeypatch.setattr(processors, "OUTPUT_DATA_DIR", str(tmp_path / "out"))
    (tmp_path / "raw").mkdir()
    raw = {"fetched_on": "2026-12-18", "resource": {"last_modified": "2026-12-18T03:08:35"}, **decp}
    (tmp_path / "raw" / "decp_aggregates_2026-12-18.json").write_text(json.dumps(raw))

    p = compute_procurement_competition()

    assert [(x["year"], x.get("provisional", False)) for x in p["france"]] == [
        (2024, False), (2025, False), (2026, True)]
    assert p["latest"]["year"] == 2025
    assert p["latest"]["value"] == round(1 / 301 * 100, 2)
    assert p["france"][1]["fill_rate"] == round(301 / 304 * 100, 2)
    assert p["secondary"]["no_competition"][1]["value"] == round(2 / 306 * 100, 2)
    assert p["by_departement"]["year"] == 2025
    deps = {d["code"]: d for d in p["by_departement"]["rows"]}
    assert deps["75"]["single_bid"] == 0.0
    assert deps["23"]["single_bid"] is None and "300" in deps["23"]["reason"]
    assert deps["23"]["fill_rate"] is None and deps["23"]["no_competition"] is None
    assert NO_CATEGORY in [r["label"] for r in p["by_category"]["rows"]]

    # Until 30 June N+1, year N stays provisional too.
    raw["fetched_on"] = "2026-06-30"
    (tmp_path / "raw" / "decp_aggregates_2026-12-18.json").write_text(json.dumps(raw))
    p = compute_procurement_competition()
    assert [x.get("provisional", False) for x in p["france"]] == [False, True, True]
    assert p["latest"]["year"] == 2024

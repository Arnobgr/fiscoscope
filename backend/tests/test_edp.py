"""Roadmap 3.2: EDP Table 1 parser (real vintages) and the plan / first-outturn pairing."""

import json
from pathlib import Path

import pytest

import fetchers
import fetchers.edp as edp
import processors
from fetchers.edp import fetch_edp, parse_table1
from processors.kpi_forecasts import INSEE_SOURCE, compute_forecast_errors

# Page-2 words of four real notifications (header lines + the parsed rows only).
WORDS = json.loads((Path(__file__).parent / "edp_table1_words.json").read_text())


def parse(vintage: str) -> dict:
    return parse_table1(WORDS[vintage]["words"], WORDS[vintage]["page_width"])


def test_no_separator_and_blank_planned_column():
    t = parse("2008-04")
    assert t["years"] == [2004, 2005, 2006, 2007, 2008]
    assert t["deficit"]["2004"] == -59576 and t["gdp"]["2007"] == 1883643
    assert t["deficit"]["2008"] is None and t["debt"]["2008"] is None  # France left "planned" blank


def test_comma_separator_and_spaced_cell():
    t = parse("2012-04")
    assert t["deficit"]["2012"] == -89550 and t["interest"]["2012"] == 51929
    assert t["debt"]["2012"] == 1821963  # printed "1 821 963" in a comma-separated table


def test_space_separator_and_not_available_cells():
    t = parse("2021-04")
    assert t["deficit"]["2021"] == -217999 and t["local"]["2017"] == 1639
    assert t["interest"]["2020"] == 29706 and t["gdp"]["2021"] is None  # "L"


def test_dot_separator_wrapped_header_and_esa_label():
    t = parse("2026-10")
    assert t["years"] == [2022, 2023, 2024, 2025, 2026]  # not "ESA 2010"; 2026 wraps onto its own line
    assert t["deficit"]["2026"] == -153715 and t["gdp"]["2026"] == 3058178
    assert t["social"]["2025"] == -5783


@pytest.fixture
def raw_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(processors, "RAW_DATA_DIR", str(tmp_path / "raw"))
    monkeypatch.setattr(processors, "OUTPUT_DATA_DIR", str(tmp_path / "out"))
    (tmp_path / "raw").mkdir()

    def write(data) -> None:
        (tmp_path / "raw" / "edp_notifications_2026-01-01.json").write_text(json.dumps(data))

    return write


def entry(last: int, deficit: dict, gdp: dict) -> dict:
    return {"years": list(range(last - 4, last + 1)),
            "deficit": {str(y): v for y, v in deficit.items()}, "gdp": {str(y): v for y, v in gdp.items()}}


def test_plan_falls_back_to_october_and_outturn_to_insee(raw_dir):
    raw_dir({
        "notifications": {
            "2019-04": entry(2019, {2019: -50}, {2019: 1000}),                      # April plan 2019: −5 %
            "2020-04": entry(2020, {2019: -60, 2020: None}, {2019: 1000, 2020: None}),  # 2019 outturn; no 2020 plan
            "2020-10": entry(2020, {2020: -100}, {2020: 1000}),                     # October plan 2020: −10 %
            "2021-10": entry(2021, {2020: -90}, {2020: 1000}),                      # beaten by INSEE for 2020
            "2022-04": entry(2022, {2021: -70, 2022: None}, {2021: 1000, 2022: None}),  # 2021 outturn, no plan
        },
        "insee_first_outturns": {"2020": {"deficit": -80, "gdp": 1000, "url": "x"}},
    })
    r = compute_forecast_errors()
    assert r["france"] == [{"year": 2019, "value": -1.0, "plan": "avril"},
                           {"year": 2020, "value": 2.0, "plan": "octobre"}]
    assert r["outturn"][1] == {"year": 2020, "value": -8.0, "source": INSEE_SOURCE}
    assert r["missing_plans"] == [2021]
    assert r["latest"] == {"year": 2020, "value": 2.0}


def test_fetch_keeps_vintages_known_only_from_the_previous_raw(tmp_path, monkeypatch):
    # Eurostat deletes old PDFs: a vintage captured by an earlier run must survive.
    raw, archive = tmp_path / "raw", tmp_path / "edp_fr.json"
    raw.mkdir()
    for module in (fetchers, edp):
        monkeypatch.setattr(module, "RAW_DATA_DIR", str(raw))
    monkeypatch.setattr(edp, "ARCHIVE", archive)
    archive.write_text(json.dumps({"notifications": {"2025-10": {"v": "archive"}}, "insee_first_outturns": {}}))
    (raw / "edp_notifications_2026-06-01.json").write_text(
        json.dumps({"notifications": {"2027-04": {"v": "captured"}, "2025-10": {"v": "old"}}}))
    monkeypatch.setattr(edp, "online_notifications", lambda: {"2027-10": {"v": "online"}, "2027-04": {"v": "refetched"}})
    data = fetch_edp()
    assert data["notifications"] == {"2025-10": {"v": "archive"}, "2027-04": {"v": "captured"}, "2027-10": {"v": "online"}}
    assert json.loads(sorted(raw.glob("edp_notifications_*.json"))[-1].read_text()) == data

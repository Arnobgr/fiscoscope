"""Roadmap 4.2: départements and régions finances from the OFGL consolidated bases."""

import json
from pathlib import Path

import pytest

import processors
from conftest import months
from processors.local_finances import LEVELS, build_entities, compute_local_finances

CPI = {2014: 100.0, 2015: 100.0, 2016: 100.0, 2019: 100.0, 2020: 100.0,
       2021: 100.0, 2022: 100.0, 2024: 80.0, 2025: 100.0}
DEP = LEVELS["departements"]
REG = LEVELS["regions"]


@pytest.fixture
def raw_dir(tmp_path, monkeypatch):
    monkeypatch.setattr(processors, "RAW_DATA_DIR", str(tmp_path / "raw"))
    monkeypatch.setattr(processors, "OUTPUT_DATA_DIR", str(tmp_path / "out"))
    (tmp_path / "raw").mkdir()

    def write(source: str, data) -> None:
        (tmp_path / "raw" / f"{source}_2026-01-01.json").write_text(json.dumps(data))

    return write


def rows(code, siren, years, field="dep_code", categ="DEPT", ptot=1000, **amounts):
    """One OFGL row per (year, aggregate); amounts default to debt 500, savings 100."""
    amounts = {"Encours de dette": 500.0, "Epargne brute": 100.0, **amounts}
    return [
        {"exer": str(y), field: code, field.replace("code", "name"): f"E{code}",
         "categ": categ, "siren": siren, "ptot": ptot, "agregat": agg, "montant": m}
        for y in years for agg, m in amounts.items()
    ]


def entity(entities, code):
    return next(e for e in entities if e["code"] == code)


def test_merger_series_starts_with_the_current_siren():
    data = (rows("67A", "bas", [2019, 2020]) + rows("67A", "haut", [2019, 2020])
            + rows("67A", "cea", [2021, 2022]))
    e = entity(build_entities(data, DEP, CPI), "67A")
    assert e["first_year"] == 2021
    assert [p["year"] for p in e["series"]["debt"]] == [2021, 2022]
    assert "Alsace" in e["note"]


def test_status_change_and_ended_entities():
    data = (rows("75", "dept", [2016]) + rows("75", "ville", [2019, 2022], categ="PARIS")
            + rows("2A", "corse-sud", [2016]) + rows("01", "ain", [2016, 2022]))
    ents = build_entities(data, DEP, CPI)
    assert [e["code"] for e in ents] == ["01", "75"]  # 2A absent in the latest year
    assert entity(ents, "75")["first_year"] == 2019
    assert entity(ents, "75")["categ"] == "PARIS"
    assert entity(ents, "01")["first_year"] == 2016


def test_floors_for_rhone_and_regions():
    dep = build_entities(rows("69", "rhone", [2014, 2015, 2016]), DEP, CPI)
    assert entity(dep, "69")["first_year"] == 2015
    reg = build_entities(rows("53", "bzh", [2014, 2015, 2016], field="reg_code", categ="REG"), REG, CPI)
    assert entity(reg, "53")["first_year"] == 2016


def test_debt_years_negative_savings_and_zero_debt():
    data = (rows("01", "a", [2020], **{"Epargne brute": -5.0})
            + rows("01", "a", [2021], **{"Epargne brute": 0.0})
            + rows("01", "a", [2022], **{"Encours de dette": 0.0, "Epargne brute": -5.0})
            + rows("01", "a", [2025], **{"Encours de dette": 450.0, "Epargne brute": 100.0}))
    assert entity(build_entities(data, DEP, CPI), "01")["debt_years"] == [
        {"year": 2020, "value": None, "negative_savings": True},
        {"year": 2021, "value": None, "negative_savings": True},
        {"year": 2022, "value": 0.0},
        {"year": 2025, "value": 4.5},
    ]


def test_per_inhabitant_in_constant_euros_and_impots_et_taxes():
    data = rows("01", "a", [2024, 2025], ptot=1000,
                **{"Impôts et taxes": 80_000.0, "Impôts locaux": 1.0})
    e = entity(build_entities(data, DEP, CPI), "01")
    # 2024: 80,000 / 1,000 × CPI 100 / 80 = 100 € of 2025
    assert e["series"]["taxes"] == [{"year": 2024, "value": 100}, {"year": 2025, "value": 80}]
    assert "Impôts locaux" not in json.dumps(e)


def test_compute_writes_both_levels(raw_dir, insee_raw):
    insee_raw({"cpi": months(2025, 100.0)})
    raw_dir("ofgl_departements", rows("33", "gironde", [2025]))
    raw_dir("ofgl_regions", rows("75", "naq", [2025], field="reg_code", categ="REG"))
    assert compute_local_finances() == {"departements": 1, "regions": 1}
    out = json.loads((Path(processors.OUTPUT_DATA_DIR) / "local_regions.json").read_text())
    assert out["base_year"] == 2025
    assert [a["id"] for a in out["aggregates"]][:2] == ["debt", "staff"]
    assert out["entities"][0]["debt_years"] == [{"year": 2025, "value": 5.0}]

"""PRD §5.6: monthly budget execution, from the wide data.economie.gouv.fr series."""

import json

import pytest

import processors
from processors.kpi_monthly import compute_monthly_execution

REVENUE = "Total recettes nettes du budget général"
ROWS = [
    # label, Jan 2025, Feb 2025, Jan 2026, Feb 2026 (already cumulated from 1 January)
    (REVENUE, 10, 20, 12, 25),
    ("Total dépenses nettes du budget général", 15, 30, 18, 33),
    ("Taxe sur la valeur ajoutée nette", None, None, 5, 9),
    ("Impôt sur le revenu", None, None, 3, 6),
    ("Impôt sur les sociétés", None, None, 1, 2),
]
DATES = ["31_01_2025", "28_02_2025", "31_01_2026", "28_02_2026"]


@pytest.fixture
def budget_raw(tmp_path, monkeypatch):
    monkeypatch.setattr(processors, "RAW_DATA_DIR", str(tmp_path / "raw"))
    monkeypatch.setattr(processors, "OUTPUT_DATA_DIR", str(tmp_path / "out"))
    (tmp_path / "raw").mkdir()

    def write(rows):
        records = [{"ligne_d_information": label, **dict(zip(DATES, values))} for label, *values in rows]
        (tmp_path / "raw" / "budget_execution_2026-03-05.json").write_text(json.dumps(records))

    return write


def test_monthly_execution_reshapes_the_latest_year(budget_raw):
    budget_raw(ROWS)
    p = compute_monthly_execution()

    assert (p["year"], p["last_month"]) == (2026, "2026-02")
    assert p["revenues"]["months"] == ["2026-01", "2026-02"]
    assert p["revenues"]["total"] == [12, 25]
    assert [p["revenues"][k] for k in ("TVA", "IR", "IS")] == [[5, 9], [3, 6], [1, 2]]
    assert p["spending"]["total"] == [18, 33]
    assert p["balance"]["cumulative"] == [-6, -8]
    # February 2026 against February 2025.
    assert p["yoy"] == {"revenue_change_pct": 25.0, "spending_change_pct": 10.0}


def test_monthly_execution_refuses_a_renamed_label(budget_raw, tmp_path):
    budget_raw([("Total des recettes nettes", *ROWS[0][1:]), *ROWS[1:]])
    with pytest.raises(ValueError, match="no row label matches"):
        compute_monthly_execution()
    assert not (tmp_path / "out").exists()  # nothing published

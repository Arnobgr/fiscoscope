"""PRD §5.6: monthly budget execution, from the wide data.economie.gouv.fr series."""

import json

import pytest

import processors
from processors.kpi_monthly import compute_monthly_execution

M = 1_000_000
PUBLISHED = "Total recettes nettes du budget général"
ROWS = [
    # label, Jan 2025, Feb 2025, Jan 2026, Feb 2026 (already cumulated from 1 January)
    (PUBLISHED, 10, 20, 12, 25),
    ("Total recettes fiscales", 8, 17, 10, 21),
    ("Total recettes non fiscales", 2, 3, 2, 4),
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
    assert p["discrepancies"] == []
    assert p["source"] and p["methodology"]


def test_monthly_execution_corrects_a_published_total_that_does_not_add_up(budget_raw):
    # As published for September 2026: the total is not the sum of its own lines.
    rows = [(label, *(v and v * M for v in values)) for label, *values in ROWS]
    budget_raw([(PUBLISHED, 10 * M, 20 * M, 12 * M, 5 * M), *rows[1:]])
    p = compute_monthly_execution()

    assert p["revenues"]["total"] == [12 * M, 25 * M]
    assert p["balance"]["cumulative"] == [-6 * M, -8 * M]
    assert p["yoy"]["revenue_change_pct"] == 25.0
    assert p["discrepancies"] == [{"month": "2026-02", "published": 5 * M, "computed": 25 * M}]


def test_monthly_execution_refuses_a_renamed_label(budget_raw, tmp_path):
    # One of the two revenue lines renamed: the other alone must not pass for the total.
    budget_raw([ROWS[0], ("Recettes des impôts", *ROWS[1][1:]), *ROWS[2:]])
    with pytest.raises(ValueError, match="no row label matches"):
        compute_monthly_execution()
    assert not (tmp_path / "out").exists()  # nothing published


def test_monthly_execution_refuses_an_empty_month(budget_raw, tmp_path):
    # Counted as 0, it would lower the total and make the published one look wrong.
    budget_raw([*ROWS[:2], ("Total recettes non fiscales", 2, 3, 2, None), *ROWS[3:]])
    with pytest.raises(ValueError, match="2026-02"):
        compute_monthly_execution()
    assert not (tmp_path / "out").exists()  # nothing published

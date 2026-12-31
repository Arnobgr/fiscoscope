"""Roadmap 2.2: public spending per 1,000 €, by COFOG function and sub-function."""


import pandas as pd
import pytest

from processors.spending_breakdown import FUNCTIONS, breakdown, compute_spending_breakdown, round_to_sum, total_pct_gdp
from test_phase1 import jsonstat, raw_dir  # noqa: F401 (fixture)

SUBS = ["GF0101", "GF0107", "GF1002", "GF1005"]
CODES = ["TOTAL", *FUNCTIONS, *SUBS]


def write_raw(raw_dir, change=None):  # noqa: F811
    """France 2023–2024 and Germany 2024 (level 1 only): 3,000 M€, thirds in GF01, GF02 and GF10."""
    dims = {
        "freq": ["A"], "unit": ["MIO_EUR"], "sector": ["S13"], "cofog99": CODES,
        "na_item": ["TE"], "geo": ["FR", "DE"], "time": ["2023", "2024"],
    }
    amounts = {c: 0.0 for c in CODES} | {
        "TOTAL": 3000.0, "GF01": 1000.0, "GF02": 1000.0, "GF10": 1000.0,
        "GF0101": 999.0, "GF0107": 1.0, "GF1002": 500.0, "GF1005": 500.0,
    }
    values = {}
    for geo, year in (("FR", "2023"), ("FR", "2024"), ("DE", "2024")):
        for code, v in amounts.items():
            if geo == "FR" or code not in SUBS:
                values[("A", "MIO_EUR", "S13", code, "TE", geo, year)] = v
    values |= change or {}
    data = jsonstat(dims, values)
    data["dimension"]["cofog99"]["category"]["label"] = {c: f"Nom {c}" for c in CODES}
    flat = jsonstat(dims, {("A", "MIO_EUR", "S13", "TOTAL", "TE", "FR", "2024"): "p"})
    data["status"] = flat["value"]
    raw_dir("eurostat_cofog2", data)

    raw_dir("eurostat_exp", jsonstat(
        {**dims, "unit": ["MIO_EUR", "PC_GDP"], "cofog99": ["TOTAL", "GF01"]},
        {("A", unit, "S13", code, "TE", "FR", "2024"): v for unit, code, v in (
            ("MIO_EUR", "TOTAL", 3000.0), ("MIO_EUR", "GF01", 1000.0), ("PC_GDP", "TOTAL", 57.2), ("PC_GDP", "GF01", 19.1),
        )},
    ))
    main_dims = {k: v for k, v in dims.items() if k != "cofog99"} | {"na_item": ["B9", "TE"]}
    raw_dir("eurostat_main", jsonstat(main_dims, {
        ("A", "MIO_EUR", "S13", "B9", "FR", "2024"): -303.0,
        ("A", "MIO_EUR", "S13", "TE", "FR", "2024"): 3000.0,
        ("A", "MIO_EUR", "S13", "B9", "DE", "2024"): 30.0,
        ("A", "MIO_EUR", "S13", "TE", "DE", "2024"): 3000.0,
    }))


def test_round_to_sum_gives_the_missing_units_to_the_largest_remainders():
    assert round_to_sum({"a": 333.4, "b": 333.3, "c": 333.3}, 1000) == {"a": 334, "b": 333, "c": 333}
    assert round_to_sum({"a": 5.6, "b": -0.2}, 5) == {"a": 5, "b": 0}


def test_breakdown_adds_up_and_omits_zeros(raw_dir):  # noqa: F811
    write_raw(raw_dir)
    out = compute_spending_breakdown()
    fr = out["years"]["2024"]["FRA"]
    v = fr["values"]
    assert set(v) == {"GF01", "GF02", "GF10", *SUBS}
    assert sum(v[f][1] for f in FUNCTIONS if f in v) == 1000
    assert v["GF0101"][1] + v["GF0107"][1] == v["GF01"][1]
    assert v["GF1002"][1] + v["GF1005"][1] == v["GF10"][1]
    assert (fr["total_eur_bn"], round(fr["pct_gdp"], 1), fr["borrowed"], fr["provisional"]) == (3.0, 57.2, 101, True)
    assert out["labels"]["GF02"] == "Nom GF02" and out["labels"]["GF0101"].startswith("Exécutif")
    assert "Nom GF0101" in out["methodology"]


def test_missing_data_gives_no_entry_rather_than_zeros(raw_dir):  # noqa: F811
    write_raw(raw_dir)
    years = compute_spending_breakdown()["years"]
    assert set(years["2023"]) == {"FRA"}
    assert (years["2023"]["FRA"]["pct_gdp"], years["2023"]["FRA"]["borrowed"]) == (None, None)
    assert set(years["2024"]["DEU"]["values"]) == {"GF01", "GF02", "GF10"}  # no level 2
    assert years["2024"]["DEU"]["borrowed"] == 0  # surplus


def exp_rows(*rows):
    return pd.DataFrame(
        [("TE", unit, code, "FRA", 2024, v) for code, eur, pct in rows for unit, v in (("MIO_EUR", eur), ("PC_GDP", pct))],
        columns=["na_item", "unit", "cofog99", "country", "year", "value"],
    )


def test_share_of_gdp_gives_back_every_published_share():
    # GDP is 2,935: health is 8.946 %, published 8.9. From the rounded total, 57.3 %, it would read 9.0.
    rows = [("TOTAL", 1681.0, 57.3), ("GF07", 262.6, 8.9), ("GF10", 696.9, 23.7), ("GF02", 0.0, 0.0)]
    total = total_pct_gdp(exp_rows(*rows))[("FRA", 2024)]
    assert [round(eur / 1681.0 * total, 1) for _, eur, _ in rows] == [57.3, 8.9, 23.7, 0.0]


def test_shares_that_fit_no_gdp_keep_the_published_total():
    assert total_pct_gdp(exp_rows(("TOTAL", 1000.0, 50.0), ("GF07", 100.0, 9.0)))[("FRA", 2024)] == 50.0


def test_tolerance_grows_with_the_amount():
    def amounts(gap):
        return {f: 0.0 for f in FUNCTIONS} | {"TOTAL": 200_000.0, "GF07": 200_000.0, "GF0701": 200_000.0 + gap}

    assert breakdown(amounts(1.5), "DEU 2014")["GF0701"][1] == 1000  # rounding: 0.01 % is 20 M€
    with pytest.raises(ValueError, match="DEU 2014 GF07"):
        breakdown(amounts(21.0), "DEU 2014")


@pytest.mark.parametrize("code", ["GF02", "GF1002"])
def test_broken_reconciliation_raises_and_keeps_the_previous_file(raw_dir, tmp_path, code):  # noqa: F811
    write_raw(raw_dir)
    compute_spending_breakdown()
    before = (tmp_path / "out" / "spending_breakdown.json").read_text()
    write_raw(raw_dir, {("A", "MIO_EUR", "S13", code, "TE", "FR", "2024"): 1010.0})
    with pytest.raises(ValueError, match="does not reconcile for FRA 2024"):
        compute_spending_breakdown()
    assert (tmp_path / "out" / "spending_breakdown.json").read_text() == before

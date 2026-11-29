"""Roadmap 4.0: save_raw keeps only the newest dated raw files per source."""

import pytest

import fetchers
from fetchers import save_raw


@pytest.fixture
def raw(tmp_path, monkeypatch):
    monkeypatch.setattr(fetchers, "RAW_DATA_DIR", str(tmp_path))
    return tmp_path


def touch(raw, *names):
    for name in names:
        (raw / name).write_text("[]")


def test_save_raw_keeps_the_three_newest_copies(raw):
    touch(raw, *(f"oecd_debt_2026-0{m}-01.json" for m in range(1, 6)))
    path = save_raw("oecd_debt", [{"x": 1}])
    kept = sorted(p.name for p in raw.glob("oecd_debt_*.json"))
    assert kept == ["oecd_debt_2026-04-01.json", "oecd_debt_2026-05-01.json", path.name]


def test_save_raw_leaves_other_sources_and_undated_files_alone(raw):
    others = [f"oecd_debt_holders_2026-0{m}-01.json" for m in range(1, 6)]
    undated = ["insee_idbanks.json", "insee_idbank_mapping.csv", "insee_idbank_mapping.zip"]
    touch(raw, *others, *undated, *(f"oecd_debt_2026-0{m}-01.json" for m in range(1, 6)))
    save_raw("oecd_debt", [])
    for name in others + undated:
        assert (raw / name).exists()

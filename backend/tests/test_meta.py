"""meta.json keeps the statuses of steps the current run did not execute."""

import json

import processors
import run_pipeline


def test_monthly_run_keeps_annual_statuses(tmp_path, monkeypatch):
    monkeypatch.setattr(run_pipeline, "OUTPUT_DATA_DIR", str(tmp_path))
    monkeypatch.setattr(processors, "OUTPUT_DATA_DIR", str(tmp_path))

    run_pipeline.write_meta("annual", {"edp": {"status": "error"}, "urssaf": {"status": "error"}})
    run_pipeline.write_meta("monthly", {"urssaf": {"status": "ok"}})

    meta = json.loads((tmp_path / "meta.json").read_text())
    assert meta["mode"] == "monthly"
    assert meta["sources"] == {"edp": {"status": "error"}, "urssaf": {"status": "ok"}}
    assert [p.name for p in tmp_path.iterdir()] == ["meta.json"]  # no .tmp left behind

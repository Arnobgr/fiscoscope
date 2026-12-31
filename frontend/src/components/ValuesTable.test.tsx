import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ValuesTable } from "./ValuesTable";
import type { ViewSeries } from "../data/types";

const rows = () => screen.getAllByRole("row").map((r) => [...r.children].map((c) => c.textContent!.replace(/\s/g, " ")));
const line = (id: string, label: string, points: ViewSeries["points"]): ViewSeries => ({ id, label, role: "france", points });

describe("ValuesTable", () => {
  it("lists every value, newest first, with its note and the gaps", () => {
    render(<ValuesTable view={{
      unit: "percent",
      series: [line("france", "France", [{ x: 2022, y: 1 }, { x: 2023, y: null }, { x: 2024, y: 3, note: "projection" }])],
      comparison: line("EU27_AVG", "Moyenne UE à 27", [{ x: 2021, y: 5 }, { x: 2022, y: 4 }]),
    }} />);
    expect(rows()).toEqual([
      ["Période", "France", "Moyenne UE à 27"],
      ["2024", "3,00 % (projection)", "n.d."],
      ["2023", "n.d.", "n.d."],
      ["2022", "1,00 %", "4,00 %"],
      ["2021", "n.d.", "5,00 %"],
    ]);
  });
  it("names the months", () => {
    render(<ValuesTable view={{ unit: "eur", series: [line("spending", "Dépenses", [{ x: "2026-09", y: 1e9 }, { x: "2026-10", y: 2e9 }])] }} />);
    expect(rows().map((r) => r[0])).toEqual(["Période", "octobre 2026", "septembre 2026"]);
  });
});

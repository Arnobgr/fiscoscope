import { describe, it, expect } from "vitest";
import raw from "../fixtures/spending_breakdown.json";
import { STREAMS, streamParts, streamValues, biggestMoves, hasDetail } from "./streams";
import type { SpendingBreakdownData } from "./types";

const { years, labels } = raw as unknown as SpendingBreakdownData;
const amounts = (year: string, country = "FRA") => Object.values(streamValues(years[year][country]));

describe("streams of the 1 000 €", () => {
  it("adds up the published amounts, France 2024", () => {
    expect(STREAMS.map((s) => streamValues(years["2024"].FRA)[s.id])).toEqual([235, 156, 180, 89, 99, 73, 35, 33, 31, 69]);
  });
  it("totals 1 000 € for France every year, and for every country in the latest one", () => {
    const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
    expect(Object.keys(years)).toHaveLength(30);
    for (const year of Object.keys(years)) expect(sum(amounts(year)), year).toBe(1000);
    for (const country of Object.keys(years["2024"])) expect(sum(amounts("2024", country)), country).toBe(1000);
  });
  it("splits a stream into five lines at most, then the rest", () => {
    const parts = (id: string) => streamParts(STREAMS.find((s) => s.id === id)!, years["2024"].FRA, labels).map((p) => `${p.label} ${p.euros}`);
    expect(parts("social")).toEqual(["Maladie et invalidité 50", "Famille et enfants 40", "Chômage 29", "Survivants 24", "Exclusion sociale 22", "Autres 15"]);
    expect(parts("defense")).toEqual(["Défense militaire 29", "Aide militaire à des pays étrangers 1", "R & D concernant la défense 1", "Autres 2"]);
    expect(parts("administration")).toHaveLength(4); // nothing left to group
    expect(parts("cadre-de-vie")).toHaveLength(6);
    expect(parts("retraites")).toEqual([]);
    expect(parts("dette")).toEqual([]);
  });
  it("splits every stream into its exact total, every year", () => {
    for (const [year, { FRA }] of Object.entries(years)) for (const s of STREAMS) {
      const parts = streamParts(s, FRA, labels);
      if (parts.length) expect(parts.reduce((total, p) => total + p.euros, 0), `${s.id} ${year}`).toBe(streamValues(FRA)[s.id]);
    }
  });
  it("finds what grew and what shrank most", () => {
    const { up, down } = biggestMoves(streamValues(years["1995"].FRA), streamValues(years["2024"].FRA));
    expect(up.map((s) => s.id)).toEqual(["retraites", "sante"]);
    expect(down.map((s) => s.id)).toEqual(["dette", "social"]);
  });
  it("finds no move between identical years", () => {
    const y = streamValues(years["2024"].FRA);
    expect(biggestMoves(y, y)).toEqual({ up: [], down: [] });
  });
  it("knows a country without the detail the streams need", () => {
    expect(hasDetail(years["2024"].DEU)).toBe(true);
    expect(hasDetail(years["1995"].DEU)).toBe(false);
    expect(hasDetail(undefined)).toBe(false);
    const values = { ...years["2024"].FRA.values };
    delete values.GF1002; // other sub-functions, but not the pensions
    expect(hasDetail({ ...years["2024"].FRA, values })).toBe(false);
  });
});

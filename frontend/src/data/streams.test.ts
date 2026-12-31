import { describe, it, expect } from "vitest";
import outcomes from "../fixtures/kpi_outcomes.json";
import raw from "../fixtures/spending_breakdown.json";
import { fmtEurHab, fmtPercent } from "./format";
import { STREAMS, streamEffort, streamParts, streamValues, hasDetail } from "./streams";
import type { SpendingBreakdownData } from "./types";
import { side } from "./verdict";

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
  it("has a short name for every line too long for the lens, every year", () => {
    const names = Object.values(years).flatMap(({ FRA }) => STREAMS.flatMap((s) => streamParts(s, FRA, labels)));
    expect(names.find((p) => p.label === "Services récréatifs et sportifs")!.short).toBe("Sport, loisirs");
    expect([...new Set(names.map((p) => p.short ?? p.label))].filter((name) => name.length > 18)).toEqual([]);
  });
  it("splits every stream into its exact total, every year", () => {
    for (const [year, { FRA }] of Object.entries(years)) for (const s of STREAMS) {
      const parts = streamParts(s, FRA, labels);
      if (parts.length) expect(parts.reduce((total, p) => total + p.euros, 0), `${s.id} ${year}`).toBe(streamValues(FRA)[s.id]);
    }
  });
  it("knows a country without the detail the streams need", () => {
    expect(hasDetail(years["2024"].DEU)).toBe(true);
    expect(hasDetail(years["1995"].DEU)).toBe(false);
    expect(hasDetail(undefined)).toBe(false);
    const values = { ...years["2024"].FRA.values };
    delete values.GF1002; // other sub-functions, but not the pensions
    expect(hasDetail({ ...years["2024"].FRA, values })).toBe(false);
  });
  it("gives each area the verdict of the approved design, 2024", () => {
    const { FRA, EU27_AVG } = years["2024"];
    const [france, europe] = [streamValues(FRA), streamValues(EU27_AVG)];
    const sides = Object.fromEntries(STREAMS.map((s) => [s.id, [
      side(france[s.id], europe[s.id], fmtEurHab),
      side(streamEffort(s, FRA)!, streamEffort(s, EU27_AVG)!, (v) => fmtPercent(v, 1)),
    ]]));
    expect(sides).toEqual({
      retraites: [1, 1], sante: [0, 1], social: [0, 1], education: [-1, 1], economie: [-1, 1],
      administration: [-1, 0], dette: [-1, 0], defense: [1, 1], securite: [-1, 0], "cadre-de-vie": [1, 1],
    });
  });
  it("gives the effort in % of GDP, or nothing without the GDP", () => {
    const { FRA } = years["2024"], education = STREAMS.find((s) => s.id === "education")!;
    expect(streamEffort(education, FRA)).toBeCloseTo(5.09, 2);
    expect(streamEffort(education, { ...FRA, pct_gdp: null })).toBeNull();
  });
  it("writes the effort on health as the health indicator does, every year", () => {
    const health = STREAMS.find((s) => s.id === "sante")!;
    expect(outcomes.health.spend_pct_gdp.map((p) => [p.year, fmtPercent(streamEffort(health, years[p.year].FRA)!, 1)]))
      .toEqual(outcomes.health.spend_pct_gdp.map((p) => [p.year, fmtPercent(p.value, 1)]));
  });
  it("has readable text on every colour, and dots that show on white", () => {
    const luminance = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (a: string, b: string) => {
      const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
      return (high + 0.05) / (low + 0.05);
    };
    for (const s of STREAMS) {
      expect(contrast(s.color, s.ink), s.id).toBeGreaterThanOrEqual(4.5);
      expect(contrast(s.edge, "#ffffff"), s.id).toBeGreaterThanOrEqual(3);
    }
  });
});

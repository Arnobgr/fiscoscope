import { describe, it, expect } from "vitest";
import rawDepartements from "../fixtures/local_departements.json";
import rawRegions from "../fixtures/local_regions.json";
import { debtMedian, localFinding, localScene, localVerdict } from "./local";
import type { LocalEntity, LocalFinancesKpi } from "./types";

const plain = (s?: string) => s?.replace(/[\u00a0\u202f]/g, " ");
const departements = (rawDepartements as unknown as LocalFinancesKpi).entities;
const regions = (rawRegions as unknown as LocalFinancesKpi).entities;
const departement = (code: string) => departements.find((e) => e.code === code)!;
const gironde = departement("33");
const changed = (e: LocalEntity, change: (copy: LocalEntity) => void) => { const copy = structuredClone(e); change(copy); return copy; };
const counts = (e: LocalEntity) => localScene(e)!.groups.map((g) => g.count);

describe("the 1 000 € of a place", () => {
  it("are split into staff, equipment and the rest", () => {
    expect(counts(gironde)).toEqual([185, 60, 755]);
    expect(localScene(gironde)!.groups.map((g) => plain(`${g.label} ${g.amount}`))).toEqual(["Personnel 185 €", "Équipement 60 €", "Autres dépenses 755 €"]);
  });
  it("have their own scene in each place, even when two share a code or a name", () => {
    const all = [...departements, ...regions];
    expect(new Set(all.map((e) => localScene(e)!.key)).size).toBe(114);
    for (const e of all) {
      expect(counts(e).reduce((a, b) => a + b, 0), e.name).toBe(1000);
      expect(Math.min(...counts(e)), e.name).toBeGreaterThanOrEqual(0);
    }
  });
  it("are not drawn when a series is missing for the year", () => {
    expect(localScene(changed(gironde, (e) => { e.series.capex = e.series.capex.filter((p) => p.year !== 2025); }))).toBeNull();
    expect(localScene(changed(gironde, (e) => { delete e.series.staff; }))).toBeNull();
  });
});

describe("years needed to repay the debt", () => {
  it("have a median, without the places whose savings are negative", () => {
    expect(debtMedian(departements, 2025)).toBe(4.9);
    expect(debtMedian(regions, 2025)).toBe(6.3);
    expect(debtMedian(departements, 2022)).toBeCloseTo(2.55, 9); // 96 values: the middle of the two
    expect(debtMedian(departements, 1990)).toBeNull();
  });
  it("are compared with the median of the same level", () => {
    const verdict = (code: string) => plain(localVerdict(departement(code), departements, "departement"));
    expect(verdict("33")).toBe("Plus long que la moitié des départements : 106,7 ans pour rembourser la dette, contre 4,9 ans pour la médiane, en 2025.");
    expect(verdict("15")).toBe("Comparable à la médiane des départements : 5,0 ans pour rembourser la dette, contre 4,9 ans, en 2025.");
    expect(verdict("09")).toBe("Moins long que la moitié des départements : 0,0 ans pour rembourser la dette, contre 4,9 ans pour la médiane, en 2025.");
    expect(plain(localVerdict(regions.find((e) => e.code === "02")!, regions, "region")))
      .toBe("Plus long que la moitié des régions : 27,2 ans pour rembourser la dette, contre 6,3 ans pour la médiane, en 2025.");
  });
  it("give no verdict when savings are negative", () => {
    const negative = changed(gironde, (e) => { e.debt_years.at(-1)!.value = null; });
    const all = departements.map((e) => (e === gironde ? negative : e));
    expect(localVerdict(negative, all, "departement")).toBeUndefined();
    const values = all.flatMap((e) => e.debt_years.find((d) => d.year === 2025)?.value ?? []).sort((a, b) => a - b);
    expect(values).toHaveLength(96);
    expect(debtMedian(all, 2025)).toBeCloseTo((values[47] + values[48]) / 2, 9);
  });
  it("open the page with a finding", () => {
    expect(plain(localFinding(departements, "departement"))).toBe("En 2025, la moitié des départements pourraient rembourser leur dette en 4,9 ans ou moins. Le plus long : Gironde, 106,7 ans.");
    expect(plain(localFinding(regions, "region"))).toBe("En 2025, la moitié des régions pourraient rembourser leur dette en 6,3 ans ou moins. Le plus long : Martinique, 27,2 ans.");
  });
});

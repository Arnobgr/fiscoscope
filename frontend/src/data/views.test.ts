import { describe, it, expect } from "vitest";
import spending from "../fixtures/spending_breakdown.json";
import wages from "../fixtures/kpi_overhead_rate.json";
import targets from "../fixtures/kpi_performance.json";
import type { PerformanceKpi, SpendingBreakdownData, StdSeriesKpi } from "./types";
import { VIEWS, resultsView, sourceView, spendingView, staffView, type ViewContent } from "./views";

const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
const data = spending as unknown as SpendingBreakdownData;
const overhead = wages as unknown as StdSeriesKpi;
const performance = targets as unknown as PerformanceKpi;
const changed = <T,>(raw: T, change: (copy: T) => void): T => { const copy = structuredClone(raw); change(copy); return copy; };
const counts = (v: ViewContent) => v.scene.groups.map((g) => g.count);
const total = (v: ViewContent) => counts(v).reduce((a, b) => a + b, 0);

describe("the four views", () => {
  it("are named in reading order", () => {
    expect(VIEWS.map((v) => `${v.id} ${v.label}`)).toEqual(["ou Où il va", "dou D’où il vient", "qui Qui il paie", "quoi Ce qu’il donne"]);
  });
  it("add up", () => {
    expect([spendingView(data), sourceView(data), staffView(data, overhead), resultsView(performance)].map(total)).toEqual([1000, 1000, 1000, 100]);
  });
  it("tell the 2024 snapshot", () => {
    expect(plain(spendingView(data).headline)).toBe("Sur 1 000 € d’argent public, 235 partent aux retraites.");
    expect(plain(spendingView(data).text)).toMatch(/^C’est 39 € de plus qu’en 1995\. Chaque point est un euro\./);
    expect(plain(sourceView(data).headline)).toBe("Sur 1 000 € dépensés, 101 sont empruntés.");
    expect(plain(sourceView(data).text)).toBe("La moyenne de l’Union européenne est de 64 €. La France finance donc une plus grande part de ses dépenses par l’emprunt. Chiffres de 2024.");
    expect(plain(staffView(data, overhead).headline)).toBe("217 € sur 1 000 paient les agents publics.");
    expect(plain(staffView(data, overhead).text)).toMatch(/^C’est comparable à la moyenne de six pays européens : 208 €\. On y compte/);
    expect(plain(resultsView(performance).headline)).toBe("L’État atteint 38 de ses objectifs sur 100.");
    expect(plain(resultsView(performance).text)).toMatch(/un point n’est plus un euro : il représente 1 % des objectifs/);
  });
  it("say the year of their figures", () => {
    for (const v of [spendingView(data), sourceView(data), staffView(data, overhead), resultsView(performance)])
      expect(plain(v.text)).toMatch(/ Chiffres de 2024\.$/);
  });
  it("write amounts in euros, except the targets", () => {
    const amounts = (v: ViewContent) => v.scene.groups.map((g) => plain(`${g.label} ${g.amount}`));
    expect(amounts(sourceView(data))).toEqual(["Impôts, cotisations, autres recettes 899 €", "Emprunt 101 €"]);
    expect(amounts(resultsView(performance))).toEqual(["Atteints 38", "En progrès 15", "Sans progrès 27", "Sans résultat publié 20"]);
  });
  it("lead from each area to its page, and from nothing else", () => {
    expect(spendingView(data).scene.groups[0].short).toBe("Retraites");
    expect(spendingView(data).scene.groups.map((g) => g.to).slice(0, 2)).toEqual(["/postes/retraites", "/postes/sante"]);
    for (const v of [sourceView(data), staffView(data, overhead), resultsView(performance)]) for (const g of v.scene.groups) expect(g.to).toBeUndefined();
  });
});

describe("when the data changes", () => {
  it("follows the first area and its change", () => {
    const later = changed(data, (d) => { d.years["2024"].FRA.values.GF1002[1] = 196; });
    expect(plain(spendingView(later).headline)).toBe("Sur 1 000 € d’argent public, 219 partent aux autres aides sociales."); // 180 + 39
    const same = changed(data, (d) => { d.years["1995"].FRA.values.GF1002[1] = 235; });
    expect(plain(spendingView(same).text)).toMatch(/^C’est autant qu’en 1995\. Chaque/);
  });
  it("still makes sense when nothing is borrowed", () => {
    const balanced = sourceView(changed(data, (d) => { d.years["2024"].FRA.borrowed = 0; }));
    expect(plain(balanced.headline)).toBe("En 2024, aucun euro n’est emprunté.");
    expect(plain(balanced.text)).toMatch(/une plus petite part/);
    expect(counts(balanced)).toEqual([1000, 0]);
  });
  it("compares borrowing only when there is a gap, and a European figure", () => {
    const near = changed(data, (d) => { d.years["2024"].EU27_AVG.borrowed = 100; });
    expect(plain(sourceView(near).text)).toBe("La moyenne de l’Union européenne est de 100 €. Chiffres de 2024.");
    const noEurope = changed(data, (d) => { delete (d.years["2024"] as Record<string, unknown>).EU27_AVG; });
    expect(sourceView(noEurope).text).toBe("Chiffres de 2024.");
  });
  it("fails rather than guess the borrowing", () => {
    expect(() => sourceView(changed(data, (d) => { d.years["2024"].FRA.borrowed = null; }))).toThrow();
  });
  it("compares wages in the year of the areas, or not at all", () => {
    const none = staffView(data, changed(overhead, (o) => { o.peers!.OECD_AVG.pop(); }));
    expect(plain(none.text)).toMatch(/^On y compte/);
    const more = staffView(data, changed(overhead, (o) => { o.peers!.OECD_AVG.at(-1)!.value = 15; }));
    expect(plain(more.text)).toMatch(/^C’est plus que la moyenne de six pays européens : 150 €\./);
  });
  it("always rounds the targets to 100 dots", () => {
    const values = [37.8, 14.6, 27.7, 19.9];
    const unrounded = changed(performance, (p) => Object.values(p.categories).forEach((points, i) => { points.at(-1)!.value = values[i]; }));
    expect(counts(resultsView(unrounded))).toEqual([38, 14, 28, 20]);
  });
});

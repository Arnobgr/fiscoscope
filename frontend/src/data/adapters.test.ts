import { describe, it, expect } from "vitest";
import { adaptEducationEffort, adaptEducationLevels, adaptProcurement, adaptStandard, adaptSustainability, perCapitaView, withPerCapita } from "./adapters";
import procurement from "../fixtures/kpi_procurement_competition.json";
import type { MonthlyKpi, OutcomesKpi, ProcurementKpi, SpendingBreakdownData, TaxExpenditureKpi } from "./types";
import overhead from "../fixtures/kpi_overhead_rate.json";
import sustainability from "../fixtures/kpi_sustainability.json";
import spending from "../fixtures/spending_breakdown.json";
import debtService from "../fixtures/kpi_debt_service.json";

const base = { slug: "overhead_rate", title: "T", explainer: "E", unit: "percent" as const };

describe("adaptStandard", () => {
  const v = adaptStandard(overhead as StdSeriesKpi, base);
  it("maps france series first, role france", () => {
    expect(v.series[0].role).toBe("france");
    expect(v.series[0].points[0]).toEqual({ x: 1995, y: 24.11 });
  });
  it("exposes OECD_AVG as comparison, labelled as the 6-country mean", () => {
    expect(v.comparison).toMatchObject({ id: "OECD_AVG", label: "Moyenne des 6 pays", role: "oecd" });
    expect(v.comparison?.points.length).toBeGreaterThan(0);
  });
  it("exposes the 6 peer countries in a fixed order with French labels", () => {
    expect(v.peers?.map((p) => p.id)).toEqual(["DEU", "ESP", "ITA", "NLD", "GBR", "SWE"]);
    expect(v.peers?.[0]).toMatchObject({ label: "Allemagne", role: "peer" });
    expect(v.peers?.every((p) => p.points.length > 0)).toBe(true);
  });
  it("derives latest with yoy", () => {
    expect(v.latest?.unit).toBe("percent");
    expect(typeof v.latest?.yoy).toBe("number");
  });
  it("xKind is year", () => expect(v.xKind).toBe("year"));
});

describe("adaptSustainability", () => {
  const v = adaptSustainability(sustainability as SustainabilityKpi,
    { slug: "sustainability", title: "T", explainer: "E", unit: "percent" });
  it("primary = deficit, comparison = OECD_AVG deficit", () => {
    expect(v.series[0].points.find((p) => p.x === 2024)?.y).toBe(-5.76);
    expect(v.comparison?.role).toBe("oecd");
  });
  it("secondary = debt with its own OECD comparison", () => {
    expect(v.secondary?.title).toMatch(/dette/i);
    expect(v.secondary?.series[0].points.find((p) => p.x === 2024)?.y).toBe(112.6);
    expect(v.secondary?.comparison?.points.length).toBeGreaterThan(0);
  });
  it("exposes peers for both deficit and debt", () => {
    expect(v.peers).toHaveLength(6);
    expect(v.secondary?.peers).toHaveLength(6);
  });
});

import { adaptOutcomes, adaptTaxExpenditure, adaptMonthly } from "./adapters";
import outcomes from "../fixtures/kpi_outcomes.json";
import taxexp from "../fixtures/kpi_tax_expenditure.json";
import monthly from "../fixtures/kpi_monthly_execution.json";

describe("adaptOutcomes", () => {
  const v = adaptOutcomes(outcomes as OutcomesKpi,
    { slug: "outcomes", title: "T", explainer: "E", unit: "mixed" });
  it("primary = health spend %GDP, secondary = life expectancy", () => {
    expect(v.series[0].points[0]).toEqual({ x: 1995, y: 6.9 });
    expect(v.secondary?.unit).toBe("years");
    expect(v.secondary?.series[0].points.length).toBeGreaterThan(0);
  });
  it("no OECD comparison", () => expect(v.comparison).toBeUndefined());
  it("no peers", () => expect(v.peers).toBeUndefined());
});

describe("adaptTaxExpenditure", () => {
  const v = adaptTaxExpenditure(taxexp as TaxExpenditureKpi,
    { slug: "tax_expenditure", title: "T", explainer: "E", unit: "eur_bn" });
  it("plots total_cost_eur_bn and labels projections in the tooltip", () => {
    expect(v.series[0].points[0]).toEqual({ x: 1999, y: 52.95 });
    expect(v.series[0].points.slice(-3)).toEqual([
      { x: 2024, y: 87.97 },
      { x: 2025, y: 87.94, note: "projection GTED" },
      { x: 2026, y: 78.63, note: "projection GTED" },
    ]);
    expect(v.perCapita!.blocks[0].series[0].points.at(-1)).toEqual({ x: 2025, y: 1275, note: "projection GTED" });
  });
  it("headlines the last estimated year, never a projection", () => {
    expect(v.latest).toEqual({ year: 2024, value: 87.97, unit: "eur_bn", yoy: 7.7 });
    expect(v.perCapita!.latest).toEqual({ year: 2024, value: 1294, unit: "eur_hab", yoy: 64 });
  });
});

describe("adaptMonthly", () => {
  const v = adaptMonthly(monthly as MonthlyKpi,
    { slug: "monthly_execution", title: "T", explainer: "E", unit: "eur" });
  it("uses a month x-axis with revenue/spending series", () => {
    expect(v.xKind).toBe("month");
    const ids = v.series.map((s) => s.id);
    expect(ids).toContain("revenues");
    expect(ids).toContain("spending");
    expect(v.series[0].points[0].x).toBe("2026-01");
  });
  it("carries its source and method", () => {
    expect(v.source).toMatch(/situations mensuelles budgétaires/);
    expect(v.methodology).toMatch(/prélèvements sur recettes/i);
  });
  it("says when the published total is not the sum of its lines, and only then", () => {
    expect(v.notice?.replace(/\s/g, " ")).toBe("Pour septembre 2026, le total des recettes publié par le ministère (219,1 Md€) ne correspond pas à la somme de ses propres lignes (270,0 Md€). Nous affichons cette somme.");
    const base = { slug: "monthly_execution", title: "T", explainer: "E", unit: "eur" as const };
    // [] once the ministry corrects its file; undefined from an API without the correction.
    for (const discrepancies of [[], undefined]) {
      expect(adaptMonthly({ ...monthly, discrepancies }, base).notice).toBeUndefined();
    }
  });
  it("headlines the balance by month in words, without a revenue change beside it", () => {
    expect(v.latest!.year).toBe("octobre 2026");
    expect(v.latest!.yoy).toBeUndefined();
  });
});

import { adaptPensions, adaptDeficitSubsector } from "./adapters";
import adminOverhead from "../fixtures/kpi_admin_overhead.json";
import pensions from "../fixtures/kpi_pensions.json";
import deficitSubsector from "../fixtures/kpi_deficit_subsector.json";
import type { StdSeriesKpi, PensionsKpi, DeficitSubsectorKpi, SustainabilityKpi } from "./types";

const deficitRaw = deficitSubsector as unknown as DeficitSubsectorKpi;

describe("Eurostat-based KPIs", () => {
  it("label the EU27 aggregate, and have 5 peers (no UK)", () => {
    const v = adaptStandard(adminOverhead as unknown as StdSeriesKpi, { ...base, slug: "admin_overhead" });
    expect(v.comparison).toMatchObject({ id: "EU27_AVG", label: "Moyenne UE à 27", role: "oecd" });
    expect(v.peers?.map((p) => p.id)).toEqual(["DEU", "ESP", "ITA", "NLD", "SWE"]);
  });
  it("pensions: share of spending first, % of GDP as secondary with its own peers", () => {
    const v = adaptPensions(pensions as unknown as PensionsKpi,
      { slug: "pensions", title: "T", explainer: "E", unit: "percent" });
    expect(v.series[0].role).toBe("france");
    expect(v.secondary?.title).toMatch(/PIB/);
    expect(v.secondary?.comparison?.id).toBe("EU27_AVG");
    expect(v.secondary?.peers).toHaveLength(5);
  });
  it("deficit by sub-sector: State first, then local, social security and total, in % and Md€", () => {
    const v = adaptDeficitSubsector(deficitRaw,
      { slug: "deficit_subsector", title: "T", explainer: "E", unit: "percent" });
    expect(v.series.map((s) => s.id)).toEqual(["central", "local", "social_security", "total"]);
    expect(v.series[0].role).toBe("france");
    expect(v.latest?.value).toBe(deficitRaw.latest?.value);
    expect(v.secondary?.unit).toBe("eur_bn");
    expect(v.secondary?.series).toHaveLength(4);
    expect(v.comparison).toBeUndefined();
  });
  it("sustainability: debt-holders panel with three series", () => {
    const v = adaptSustainability(sustainability as unknown as SustainabilityKpi,
      { slug: "sustainability", title: "T", explainer: "E", unit: "percent" });
    expect(v.panels?.[0].series.map((s) => s.id)).toEqual(["non_residents", "central_bank", "other_residents"]);
    expect(v.panels?.[0].note).toMatch(/2020/);
  });
});

import taxBurden from "../fixtures/kpi_tax_burden.json";
import publicEmployment from "../fixtures/kpi_public_employment.json";

describe("OECD-based KPIs (roadmap 1.5, 1.7)", () => {
  it("tax burden: OECD_REP labelled as the OECD average, 6 peers incl. UK", () => {
    const v = adaptStandard(taxBurden as unknown as StdSeriesKpi, { ...base, slug: "tax_burden" });
    expect(v.comparison).toMatchObject({ id: "OECD_REP", label: "Moyenne OCDE" });
    expect(v.peers).toHaveLength(6);
  });
  it("public employment: 6 peers, no average", () => {
    const v = adaptStandard(publicEmployment as unknown as StdSeriesKpi, { ...base, slug: "public_employment" });
    expect(v.comparison).toBeUndefined();
    expect(v.peers?.map((p) => p.id)).toContain("GBR");
  });
});

describe("€ par habitant view (roadmap 2.1)", () => {
  it("builds a France-only block in constant euros with its own headline figure", () => {
    const pc = adaptPensions(pensions as unknown as PensionsKpi, { ...base, slug: "pensions" }).perCapita!;
    expect(pc.label).toBe("€ par habitant (euros 2025)");
    expect(pc.ratioLabel).toBe("% de la dépense et du PIB");
    expect(pc.blocks).toHaveLength(1);
    expect(pc.blocks[0]).toMatchObject({ title: "Dépenses de vieillesse par habitant, en euros 2025", unit: "eur_hab" });
    expect(pc.blocks[0].comparison).toBeUndefined();
    expect(pc.blocks[0].peers).toBeUndefined();
    expect(pc.blocks[0].note).toMatch(/^France seule/);
    expect(pc.blocks[0].series[0].points[0].x).toBe(1996);
    expect(pc.latest?.unit).toBe("eur_hab");
    expect(pc.latest?.value).toBe(pensions.per_capita.series.france.at(-1)!.value);
  });
  it("keeps every sub-sector line", () => {
    const pc = adaptDeficitSubsector(deficitSubsector as unknown as DeficitSubsectorKpi, { ...base, slug: "deficit_subsector" }).perCapita!;
    expect(pc.blocks[0].series.map((s) => s.id)).toEqual(["central", "local", "social_security", "total"]);
  });
  it("is added to standard KPIs by withPerCapita, and absent without per_capita data", () => {
    const adapt = withPerCapita(adaptStandard, "% des recettes", [{ title: "Intérêts", lines: [["france", "France"]] }]);
    expect(adapt(debtService, { ...base, slug: "debt_service" }).perCapita?.ratioLabel).toBe("% des recettes");
    expect(adapt(overhead, base).perCapita).toBeUndefined();
    expect(perCapitaView(undefined, "% du PIB", [])).toBeUndefined();
  });
});

import { localBlocks } from "./adapters";
import type { LocalFinancesKpi } from "./types";

describe("localBlocks", () => {
  const raw: LocalFinancesKpi = {
    level: "departements", kpi_name: "", source: "", methodology: "", last_updated: "", base_year: 2025,
    aggregates: [{ id: "debt", label: "Encours de dette" }],
    entities: [],
  };
  const entity = {
    code: "33", name: "Gironde", categ: "DEPT", first_year: 2022,
    series: { debt: [{ year: 2022, value: 700 }, { year: 2023, value: 720 }] },
    debt_years: [{ year: 2022, value: 9.5 }, { year: 2023, value: null, negative_savings: true }],
  };

  it("leaves a gap where gross savings are negative and says so", () => {
    const [years, debt] = localBlocks(raw, entity);
    expect(years.series[0].points).toEqual([{ x: 2022, y: 9.5 }, { x: 2023, y: null }]);
    expect(years.note).toBe("Épargne brute négative en 2023 : durée non calculée.");
    expect(debt.title).toBe("Encours de dette, en euros 2025 par habitant");
    expect(debt.unit).toBe("eur_hab");
    expect(debt.series[0]).toMatchObject({ label: "Gironde", points: [{ x: 2022, y: 700 }, { x: 2023, y: 720 }] });
  });
});

describe("adaptProcurement (roadmap 5.1)", () => {
  const v = adaptProcurement(procurement as unknown as ProcurementKpi, { ...base, slug: "procurement_competition" });
  it("keeps the current year off the main line, the card and the headline", () => {
    const provisional = procurement.france.filter((p) => (p as { provisional?: boolean }).provisional).map((p) => p.year);
    expect(provisional.length).toBe(1);
    expect(v.series[0].points.map((p) => p.x)).not.toContain(provisional[0]);
    expect(v.series[1]).toMatchObject({ id: "provisional", label: expect.stringMatching(/données incomplètes/) });
    expect(v.series[1].points.filter((p) => p.y != null).map((p) => p.x)).toEqual(provisional);
    expect(v.latest?.year).toBeLessThan(provisional[0]);
  });
  it("shows the fill rate next to the headline and in the tooltip", () => {
    expect(v.context).toMatch(/^Nombre d’offres connu pour .+ des marchés en \d{4}\.$/);
    expect(v.series[0].points[0].note).toMatch(/nombre d’offres connu pour/);
  });
  it("marks the April 2026 threshold change and heads each table with France", () => {
    expect(v.secondary?.breaks?.[0]).toEqual({ x: 2026, label: "avril 2026 : seuil relevé" });
    expect(v.tables?.map((t) => t.rows[0][0])).toEqual(["France entière", "France entière"]);
    expect(v.tables?.[1].rows.some((r) => r[1] === "—")).toBe(true);
  });
});

describe("education, read from the spending breakdown", () => {
  const raw = () => structuredClone(spending) as unknown as SpendingBreakdownData;
  const plain = (s?: string) => s?.replace(/\s/g, " ");
  it("gives the effort in % of GDP since 1995, and Europe since 2010", () => {
    const v = adaptEducationEffort(raw(), { ...base, unit: "percent1" });
    expect(v.series[0].points[0]).toMatchObject({ x: 1995, y: expect.closeTo(5.76, 2) });
    expect(v.comparison).toMatchObject({ id: "EU27_AVG", label: "Moyenne UE à 27" });
    expect(v.comparison!.points[0].x).toBe(2010);
    expect(v.latest).toMatchObject({ year: 2024, value: expect.closeTo(5.09, 2), unit: "percent1", yoy: expect.closeTo(0.08, 2) });
    expect(plain(v.context)).toBe("−0,2 point en dix ans (2014–2024).");
    expect(v.source).toMatch(/^Eurostat/);
  });
  it("marks the provisional years", () => {
    expect(adaptEducationEffort(raw(), base).series[0].points.filter((p) => p.note).map((p) => [p.x, p.note])).toEqual([[2023, "provisoire"], [2024, "provisoire"]]);
  });
  it("leaves out the years without GDP, and Europe when no year has it", () => {
    const d = raw();
    d.years["2024"].FRA.pct_gdp = null;
    for (const year of Object.values(d.years)) delete (year as Record<string, unknown>).EU27_AVG;
    const v = adaptEducationEffort(d, base);
    expect(v.latest?.year).toBe(2023);
    expect(v.comparison).toBeUndefined();
  });
  it("gives the levels as a table, with no series", () => {
    const v = adaptEducationLevels(raw(), base);
    expect(v.series).toEqual([]);
    expect(v.latest).toEqual({ year: 2024, value: expect.closeTo(42.91, 2), unit: "percent" });
    expect(plain(v.context)).toBe("Maternelle et primaire : 28,38 %.");
    expect(v.tables![0].columns).toEqual(["Niveau", "France", "Moyenne UE à 27"]);
    expect(v.tables![0].rows.map((r) => r.map(plain))).toEqual([
      ["Collège et lycée", "42,91 %", "36,29 %"], ["Maternelle et primaire", "28,38 %", "34,69 %"],
      ["Services annexes (cantines, transports…)", "13,47 %", "6,83 %"], ["Enseignement supérieur", "8,28 %", "15,96 %"], ["Autres", "6,96 %", "6,22 %"],
    ]);
  });
  it("says which figures of the levels are provisional", () => {
    const note = (change: (d: SpendingBreakdownData) => void = () => {}) => { const d = raw(); change(d); return plain(adaptEducationLevels(d, base).tables![0].note); };
    expect(note()).toMatch(/comptée ici\. Données provisoires pour la France\.$/);
    expect(note((d) => { d.years["2024"].EU27_AVG.provisional = true; })).toMatch(/Données provisoires pour la France et l’UE à 27\.$/);
    expect(note((d) => { d.years["2024"].FRA.provisional = false; })).toMatch(/comptée ici\.$/);
  });
  it("writes n.d. for Europe when it is missing", () => {
    const d = raw();
    delete (d.years["2024"] as Record<string, unknown>).EU27_AVG;
    expect(adaptEducationLevels(d, base).tables![0].rows.map((r) => r[2])).toEqual(Array(5).fill("n.d."));
  });
  it("takes the last year split by level when a newer one is not", () => {
    const d = raw();
    d.years["2025"] = { FRA: { ...d.years["2024"].FRA, values: { GF09: [150, 89] } } };
    expect(adaptEducationLevels(d, base).latest).toMatchObject({ year: 2024, value: expect.closeTo(42.91, 2) });
  });
});

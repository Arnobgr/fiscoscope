import { describe, it, expect } from "vitest";
import { REGISTRY, THEMES, bySlug, buildView } from "./registry";
import overhead from "../fixtures/kpi_overhead_rate.json";

describe("registry", () => {
  it("has all 20 KPIs across 3 themes", () => {
    expect(REGISTRY.length).toBe(20);
    expect(THEMES.length).toBe(3);
  });
  it("every entry maps slug → apiId with kpi_ prefix, or to the spending breakdown, and has French copy", () => {
    for (const e of REGISTRY) {
      expect(e.apiId).toBe(e.slug.startsWith("education_") ? "spending_breakdown" : `kpi_${e.slug}`);
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.explainer.length).toBeGreaterThan(10);
      expect(e.unitLabel.length, e.slug).toBeGreaterThan(0);
      // The figure already carries its unit (Md€, ×, pt): the label must not repeat it.
      if (e.unit !== "percent" && e.unit !== "mixed") expect(e.unitLabel, e.slug).not.toMatch(/€|euros|points/);
      expect(e.title + e.explainer).not.toMatch(/friction/i);
    }
  });
  it("bySlug finds an entry", () => {
    expect(bySlug("overhead_rate")?.apiId).toBe("kpi_overhead_rate");
  });
  it("buildView produces a KpiView via the entry's adapter", () => {
    const v = buildView("overhead_rate", overhead);
    expect(v.series[0].role).toBe("france");
    expect(v.title).toMatch(/masse salariale publique/i);
    expect(v.title).not.toMatch(/administratif/i);
  });
  it("explains how the education figures are worked out, which their payload does not say", () => {
    expect(bySlug("education_effort")!.explainer).toMatch(/Calcul\s: .*PIB/);
    expect(bySlug("education_levels")!.explainer).toMatch(/«\s?Autres\s?» réunit/);
    for (const slug of ["education_effort", "education_levels"]) expect(bySlug(slug)!.explainer).toMatch(/la méthode donnée plus bas est la sienne/);
  });
  it("names the COFOG functions instead of calling them productive", () => {
    const title = bySlug("productive_spend")!.title;
    expect(title).toBe("Affaires économiques, environnement et logement");
    expect(title).not.toMatch(/productiv/i);
  });
  it("every KPI gets a context sentence (roadmap 2.4)", async () => {
    // These three get a plain count or amount, never a rank. performance: the indicator set changes
    // every year; monthly_execution: no yearly history; forecast_errors: a rank would read as a verdict.
    const plain: Record<string, string> = {
      performance: "Résultat non renseigné pour 20 % des indicateurs.",
      monthly_execution: "311,5 Md€ de recettes et 383,9 Md€ de dépenses depuis janvier.",
      forecast_errors: "Déficit plus élevé que prévu 8 années sur 16.",
    };
    for (const e of REGISTRY) {
      const raw = (await import(`../fixtures/${e.apiId}.json`)).default;
      const view = buildView(e.slug, raw);
      if (plain[e.slug]) expect(view.context?.replace(/\s/g, " ")).toBe(plain[e.slug]);
      else expect(view.context, e.slug).toMatch(/\.$/);
    }
  });
});


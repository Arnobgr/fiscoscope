import { describe, it, expect } from "vitest";
import { QUESTIONS, questionForKpi, referencesOf } from "./questions";
import { buildView } from "./registry";
import debt from "../fixtures/kpi_debt_service.json";

const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
const question = questionForKpi("debt_service")!;
const view = (points = debt.france) => {
  const last = points[points.length - 1];
  return buildView("debt_service", { ...debt, france: points, latest: { ...debt.latest, ...last } });
};
const answer = (points = debt.france) => {
  const { lead, rest } = question.answer(view(points));
  return plain(`${lead} ${rest}`);
};

describe("Combien coûte la dette ?", () => {
  it("answers in two sentences", () => {
    expect(answer()).toBe("En 2025, 4,20 € sur 100 € de recettes publiques ont servi à payer les intérêts. C’est moins qu’en 1995, mais la charge remonte depuis 2020.");
  });
  it("drops the rise when a new year reverses it", () => {
    expect(answer([...debt.france, { year: 2026, value: 4.1 }]))
      .toBe("En 2026, 4,10 € sur 100 € de recettes publiques ont servi à payer les intérêts. C’est moins qu’en 1995.");
  });
  it("changes its comparison when the figure passes the 1995 level", () => {
    expect(answer([...debt.france, { year: 2026, value: 7.1 }])).toMatch(/C’est plus qu’en 1995, et la charge remonte depuis 2020\.$/);
    expect(answer([...debt.france, { year: 2026, value: 6.79 }])).toMatch(/C’est autant qu’en 1995, mais la charge remonte depuis 2020\.$/);
  });
  it("gives the reference points the data has, each with its year", () => {
    const read = (v = view()) => referencesOf(question, v).map((r) => plain(`${r.label} : ${r.value} ${r.of ?? ""}`.trim()));
    expect(read()).toEqual([
      "Dix ans plus tôt, en 2015 : 3,78 € sur 100 €", "Moyenne UE à 27, en 2025 : 4,08 € sur 100 €", "Par habitant, en 2025 : 953 €",
    ]);
    expect(read({ ...view(debt.france.slice(-3)), comparison: undefined })).toEqual(["Par habitant, en 2025 : 953 €"]);
    const later = view(); later.perCapita!.baseYear = 2026; // prices known before the accounts
    expect(read(later).at(-1)).toBe("Par habitant, en 2025 (en euros 2026) : 953 €");
  });
});

describe("questions config", () => {
  it("has a unique slug and stated limits for each question", () => {
    expect(new Set(QUESTIONS.map((q) => q.slug)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) expect(q.limits).not.toBe("");
  });
});

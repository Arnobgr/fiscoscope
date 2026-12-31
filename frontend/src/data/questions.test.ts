import { describe, it, expect } from "vitest";
import { QUESTIONS, nextQuestions, questionForKpi, questionsAbout, questionsOf, referencesOf, verdictOf } from "./questions";
import { REGISTRY, buildView, bySlug } from "./registry";
import { STREAMS } from "./streams";
import type { Visual } from "./types";
import { VIEWS } from "./views";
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

// The fixture of a KPI, with changes made to a copy.
const fixtures = import.meta.glob("../fixtures/{kpi_*,spending_breakdown}.json", { eager: true, import: "default" });
const viewOf = (kpiId: string, change: (raw: any) => void = () => {}) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const raw = structuredClone(fixtures[`../fixtures/${bySlug(kpiId)!.apiId}.json`]);
  change(raw);
  return buildView(kpiId, raw);
};
const say = (kpiId: string, change?: Parameters<typeof viewOf>[1]) => {
  const { lead, rest } = questionForKpi(kpiId)!.answer(viewOf(kpiId, change));
  return plain([lead, rest].filter(Boolean).join(" "));
};
const verdict = (kpiId: string, change?: Parameters<typeof viewOf>[1]) => {
  const sentence = verdictOf(questionForKpi(kpiId)!, viewOf(kpiId, change));
  return sentence && plain(sentence);
};
const DRAWN = QUESTIONS.flatMap((q) => (q.visual === "line" ? [] : [{ q, visual: q.visual }])); // the others show their KPI's curve
const visual = (kpiId: string, change?: Parameters<typeof viewOf>[1]) => DRAWN.find(({ q }) => q.kpiId === kpiId)!.visual(viewOf(kpiId, change));
const of = <K extends Visual["kind"]>(v: Visual, kind: K) => {
  expect(v.kind).toBe(kind);
  return v as Extract<Visual, { kind: K }>;
};

const januaryOnly = (r: any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const block of [r.revenues, r.spending, r.balance]) for (const key in block) block[key].length = 1;
  r.last_month = "2026-01";
};

describe("answers", () => {
  it.each([
    ["tax_burden", "43,46 € sur 100 € de richesse produite en 2024. La moyenne de l’OCDE est de 34,06 €."],
    ["tax_expenditure", "88 milliards d’euros en 2024, répartis sur 411 dispositifs."],
    ["pensions", "Oui : 23,45 % de la dépense publique en 2024, contre 19,56 % en 1995. La part est proche de celle de 2015."],
    ["outcomes", "Les deux ont augmenté. Depuis 1995, la dépense publique de santé est passée de 6,9 % à 8,9 % du PIB, et l’espérance de vie de 78,1 à 83 ans."],
    ["productive_spend", "14,27 € sur 100 € de dépense publique en 2024. La moyenne européenne est de 13,95 €."],
    ["pension_investment", "En 2024, 5,46 € de protection sociale pour 1 € d’investissement public. La moyenne européenne est de 5,38 €."],
    ["friction_ratio", "19,12 € sur 100 € de recettes en 2024, contre 24,09 € en 1995. Ce socle réunit administration générale, intérêts de la dette, défense et sécurité."],
    ["public_employment", "21 travailleurs sur 100 en 2023. Ils étaient 23 en 2007."],
    ["overhead_rate", "21,58 € sur 100 € en 2025, contre 24,11 € en 1995."],
    ["admin_overhead", "2,85 € sur 100 € de dépense publique en 2024, contre 4,06 € en 1995. C’est la moyenne européenne."],
    ["wage_ratio", "En 2025, 50 € de salaires publics pour 100 € de salaires privés. C’était 57 € en 1997."],
    ["sustainability", "Oui, chaque année depuis 1995. En 2025, l’écart atteint 5,07 % du PIB."],
    ["deficit_subsector", "En 2025, 130 des 152 milliards d’euros de déficit viennent de l’État et de ses organismes."],
    ["debt_service", "En 2025, 4,20 € sur 100 € de recettes publiques ont servi à payer les intérêts. C’est moins qu’en 1995, mais la charge remonte depuis 2020."],
    ["forecast_errors", "Entre 2008 et 2023, il a dépassé la prévision 8 années sur 16."],
    ["performance", "38 sur 100 en 2024. Pour 20 autres, le résultat n’est pas renseigné."],
    ["procurement_competition", "Environ un sur cinq en 2025 (20,48 %)."],
    ["monthly_execution", "De janvier à octobre 2026, l’État a dépensé 384 milliards d’euros et en a reçu 311."],
  ])("%s", (kpiId, expected) => expect(say(kpiId)).toBe(expected));

  it("follow the data when it changes", () => {
    const last = (points: { value: number }[]) => points[points.length - 1];
    expect(say("pensions", (r) => { last(r.france).value = r.latest.value = 19; }))
      .toBe("Non : 19,00 % de la dépense publique en 2024, contre 19,56 % en 1995. La part est plus basse qu’en 2015.");
    expect(say("pensions", (r) => { last(r.france).value = r.latest.value = 23.97; })).toMatch(/La part est plus élevée qu’en 2015\.$/);
    expect(say("outcomes", (r) => { last(r.health.life_expectancy_years).value = 78; }))
      .toMatch(/^La dépense a augmenté, l’espérance de vie a baissé\. Depuis 1995/);
    expect(say("outcomes", (r) => { r.health.life_expectancy_years.push({ year: 2025, value: 84 }); })).toMatch(/de 78,1 à 83 ans\.$/);
    expect(say("admin_overhead", (r) => { last(r.peers.EU27_AVG).value = 2.86; })).toMatch(/La moyenne européenne est de 2,86 €\.$/);
    expect(say("sustainability", (r) => { r.france[5].value = 0.4; })).toMatch(/^Oui, 30 années sur 31 depuis 1995\. En 2025/);
    expect(say("sustainability", (r) => { last(r.france).value = r.latest.value = 0.4; }))
      .toBe("Non : en 2025, ils ont reçu plus qu’ils n’ont dépensé. L’écart atteint 0,40 % du PIB.");
    expect(say("procurement_competition", (r) => { r.latest.value = 24.9; })).toMatch(/^Environ un sur quatre en 2025/);
    expect(say("procurement_competition", (r) => { r.latest.value = 22.3; })).toMatch(/^Environ un sur cinq en 2025/); // nearer 20 than 25
    expect(say("monthly_execution", januaryOnly)).toMatch(/^En janvier 2026, l’État a dépensé 34 milliards/);
  });
  it("give an older average its year, and leave a missing one out", () => {
    expect(say("productive_spend", (r) => { r.peers.EU27_AVG.pop(); })).toMatch(/La moyenne européenne est de [\d,]+ € \(en 2023\)\.$/);
    for (const kpi of ["tax_burden", "productive_spend", "pension_investment", "admin_overhead"])
      expect(say(kpi, (r) => { r.peers = {}; })).not.toMatch(/moyenne|undefined|NaN/);
  });
});

describe("verdicts", () => {
  it("compare with the general yardstick, written as the answer is", () => {
    expect(verdict("debt_service")).toBe("Comparable à la moyenne de l’UE à 27 : 4,20 € contre 4,08 € en 2025.");
    expect(verdict("wage_ratio")).toBe("Moins qu’en 2015 : 50 € contre 54 €.");
  });
  it("say that health compares the spending, not life expectancy", () => {
    expect(verdict("outcomes")).toBe("La dépense de santé pèse plus qu’en 2014 : 8,9 % contre 8,3 %.");
  });
  it("name the State's own targets and forecasts", () => {
    expect(verdict("performance")).toBe("Repère : les objectifs que l’État s’est fixés.");
    expect(verdict("forecast_errors")).toBe("Repère : la prévision du gouvernement lui-même.");
  });
  it("are missing where there is no fair yardstick", () => {
    expect(verdict("monthly_execution")).toBeUndefined();
    expect(verdict("deficit_subsector")).toBeUndefined();
    expect(verdict("tax_expenditure")).toBeUndefined(); // current euros: up since 2014, but down per inhabitant once corrected for inflation
  });
  it("never judge", () => {
    for (const { kpiId } of QUESTIONS)
      expect(`${say(kpiId)} ${verdict(kpiId) ?? ""}`).not.toMatch(/\b(bon|mauvais|trop|seulement|dérapage)\b|!|undefined|NaN/i);
  });
});

/* eslint-disable @typescript-eslint/no-explicit-any */
describe("education", () => {
  const france = (r: any) => r.years["2024"].FRA.values;
  const noEurope = (r: any) => { delete r.years["2024"].EU27_AVG; };
  const rows = (change?: (r: any) => void) => of(visual("education_levels", change), "pairs").rows;

  it("compares the effort with 1995 and with Europe", () => {
    expect(say("education_effort")).toBe("Oui, en part de la richesse produite : 5,1 % du PIB en 2024, contre 5,8 % en 1995. En euros courants, la dépense est pourtant passée de 70 à 149 milliards.");
    expect(verdict("education_effort")).toBe("Au-dessus de la moyenne de l’UE à 27 : 5,1 % contre 4,7 % en 2024.");
  });
  it("reverses its answer if the share rises above 1995", () => {
    expect(say("education_effort", (r) => { france(r).GF09[0] = 180; }))
      .toBe("Non, en part de la richesse produite : 6,2 % du PIB en 2024, contre 5,8 % en 1995. En euros courants, la dépense est passée de 70 à 180 milliards.");
  });
  it("says so if both shares read the same", () => {
    expect(say("education_effort", (r) => { france(r).GF09[0] = 168; }))
      .toMatch(/^Non, en part de la richesse produite : 5,8 % du PIB en 2024, comme en 1995\. En euros courants, la dépense est passée/);
  });
  it("splits 100 € between the levels, and compares only the schools", () => {
    expect(say("education_levels")).toBe("Surtout au collège et au lycée : 43 € sur 100 € d’éducation. La maternelle et le primaire en reçoivent 28 €.");
    expect(verdict("education_levels")).toBe("Plus qu’en Europe pour le collège et le lycée (43 € contre 36 €), moins pour la maternelle et le primaire (28 € contre 35 €), en 2024.");
    expect(rows().map((r) => [r.label, r.france, r.average])).toEqual([
      ["Collège et lycée", 43, 36], ["Maternelle et primaire", 28, 35], ["Services annexes (cantines, transports…)", 13, 7],
      ["Enseignement supérieur", 8, 16], ["Autres", 7, 6],
    ]);
    expect(plain(visual("education_levels").note!)).toBe("En 2024. Données provisoires pour la France. Parts arrondies : leur total est de 99 € pour la France.");
  });
  it("warns about higher education beside its bar and in words, and never judges it", () => {
    const warning = "À comparer avec prudence : la recherche universitaire n’est pas toujours comptée ici.";
    expect(rows().flatMap((r) => (r.warning ? [[r.label, plain(r.warning)]] : []))).toEqual([["Enseignement supérieur", warning]]);
    expect(plain(visual("education_levels").alt)).toContain(warning);
    expect(verdict("education_levels")).not.toMatch(/supérieur/i);
  });
  it("changes its words if another level comes first", () => {
    expect(say("education_levels", (r) => { france(r).GF0901[0] = 70; })).toMatch(/^Surtout à la maternelle et au primaire : 47 € .* Le collège et le lycée en reçoivent 43 €\.$/);
    expect(say("education_levels", (r) => { france(r).GF0904[0] = 50; })).toMatch(/L’enseignement supérieur en reçoit 34 €\.$/);
  });
  it("words the verdict for each combination", () => {
    const europe = (secondary: number, primary: number) => (r: any) => {
      const { values } = r.years["2024"].EU27_AVG;
      values.GF0902[0] = values.GF09[0] * secondary; values.GF0901[0] = values.GF09[0] * primary;
    };
    expect(verdict("education_levels", europe(0.43, 0.28))).toBe("Comparable à l’Europe pour le collège et le lycée (43 € contre 43 €) et pour la maternelle et le primaire (28 € contre 28 €), en 2024.");
    expect(verdict("education_levels", europe(0.5, 0.28))).toBe("Moins qu’en Europe pour le collège et le lycée (43 € contre 50 €), comparable pour la maternelle et le primaire (28 € contre 28 €), en 2024.");
    expect(verdict("education_levels", europe(0.5, 0.2))).toBe("Plus qu’en Europe pour la maternelle et le primaire (28 € contre 20 €), moins pour le collège et le lycée (43 € contre 50 €), en 2024.");
  });
  it("answers without Europe when it, or its detail, is missing", () => {
    const noDetail = (r: any) => { const { values } = r.years["2024"].EU27_AVG; for (const code in values) if (code.startsWith("GF09") && code !== "GF09") delete values[code]; };
    for (const change of [noEurope, noDetail]) {
      expect(verdict("education_levels", change)).toBeUndefined();
      expect(rows(change).map((r) => r.average)).toEqual(Array(5).fill(undefined));
      expect(say("education_levels", change) + JSON.stringify(visual("education_levels", change))).not.toMatch(/NaN|undefined|null|Europe|UE/);
    }
    expect(verdict("education_effort", noEurope)).toBe("Au-dessus de la moyenne de l’UE à 27 : 5,0 % contre 4,7 % en 2023."); // the last year both have
  });
  it("reads a missing code as zero", () => {
    expect(rows((r) => expect(france(r)).not.toHaveProperty("GF0907")).at(-1)).toMatchObject({ label: "Autres", france: 7 });
  });
});
/* eslint-enable @typescript-eslint/no-explicit-any */

describe("next questions", () => {
  const next = (kpiId: string, area?: string) =>
    nextQuestions(questionForKpi(kpiId)!, STREAMS.find((s) => s.id === area)).map((q) => q.kpiId);
  it("are about the same area first, then from the same view", () => {
    expect(next("debt_service", "dette")).toEqual(["sustainability", "pensions"]);
    expect(next("friction_ratio", "administration")).toEqual(["admin_overhead", "debt_service"]);
  });
  it("follow the order of the view, back to its start, so that each one is linked", () => {
    expect(next("tax_burden")).toEqual(["tax_expenditure", "sustainability"]);
    expect(next("forecast_errors")).toEqual(["tax_burden", "tax_expenditure"]);
    expect(new Set(QUESTIONS.flatMap((q) => next(q.kpiId))).size).toBe(QUESTIONS.length);
  });
  it("never repeat a question, nor the one on the page", () => {
    for (const q of QUESTIONS) for (const area of [undefined, ...STREAMS.map((s) => s.id)]) {
      const found = next(q.kpiId, area);
      expect(new Set([q.kpiId, ...found]).size, `${q.kpiId} ${area}`).toBe(3);
    }
  });
});

describe("visuals", () => {
  it.each(DRAWN.map(({ q, visual }) => [q.kpiId, q, visual] as const))("%s says its key figure in words", (kpiId, q, visual) => {
    const view = viewOf(kpiId);
    const { alt } = visual(view);
    expect(alt).toMatch(/\d/);
    expect(alt).not.toMatch(/undefined|NaN|null/);
    // a figure of the answer (years aside) is in the alternative too
    const figures = (s: string) => (s.match(/\d+(,\d+)?/g) ?? []).filter((n) => !/^(19|20)\d\d$/.test(n) && n !== "100");
    const { lead, rest } = q.answer(view);
    const shared = figures(`${lead} ${rest}`).filter((n) => figures(alt).some((a) => a === n || a.split(",")[0] === n || Math.round(Number(a.replace(",", "."))) === Number(n)));
    expect(shared.length).toBeGreaterThan(0);
  });
  it("marks the projected years of tax breaks and highlights the last known one", () => {
    const { columns } = of(visual("tax_expenditure"), "columns");
    expect(columns.filter((c) => c.dashed).map((c) => c.label)).toEqual(["2025", "2026"]);
    expect(columns.filter((c) => c.on).map((c) => c.label)).toEqual(["2024"]);
  });
  it("leaves the years without a forecast empty, never at zero", () => {
    const { columns, note } = of(visual("forecast_errors"), "columns");
    expect(columns.at(-3)).toMatchObject({ label: "2023", value: -0.57, on: true });
    expect(columns.slice(-2).map((c) => [c.label, c.value])).toEqual([["2024", null], ["2025", null]]);
    expect(columns.filter((c) => c.on)).toHaveLength(8);
    expect(plain(note!)).toContain("Sans prévision dans notre source : 2024 et 2025.");
  });
  it("splits the deficit in three, or shows either side of zero when a part is in surplus", () => {
    expect(of(visual("deficit_subsector"), "parts").parts.map((p) => plain(p.text))).toEqual(["−130 Md€", "−16 Md€", "−6 Md€"]);
    const until2023 = (r: any) => { for (const s of Object.values<any>(r.subsectors)) s.eur_bn = s.eur_bn.filter((p: any) => p.year <= 2023); }; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(of(visual("deficit_subsector", until2023), "columns").columns.map((c) => Math.sign(c.value!))).toEqual([-1, -1, 1]);
    expect(say("deficit_subsector", until2023)).toBe("En 2023, l’État et ses organismes ont un déficit de 154 milliards d’euros. "
      + "Les collectivités locales ont un déficit de 10 milliards d’euros, la Sécurité sociale un excédent de 12 milliards d’euros, et l’ensemble un déficit de 152 milliards d’euros.");
  });
  it("never gives the State more than the whole deficit, nor a zero with a sign", () => {
    const set = (...values: number[]) => (r: any) => ["central", "local", "social_security", "total"].forEach((k, i) => { r.subsectors[k].eur_bn.at(-1).value = values[i]; }); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(say("deficit_subsector", set(-80.6, 0.4, -0.2, -80.4))).toBe("En 2025, l’État et ses organismes ont un déficit de 81 milliards d’euros. "
      + "Les collectivités locales ont un solde proche de zéro, la Sécurité sociale un solde proche de zéro, et l’ensemble un déficit de 80 milliards d’euros.");
    expect(of(visual("deficit_subsector", set(-80, -0.44, -5.66, -86.1)), "parts").parts.map((p) => plain(p.text))).toEqual(["−80 Md€", "0 Md€", "−6 Md€"]);
  });
  it("draws the budget as two bars when January is the only month", () => {
    const v = of(visual("monthly_execution", januaryOnly), "bars");
    expect(v.rows.map((r) => plain(`${r.label} ${r.text}`))).toEqual(["Dépenses 33,7 Md€", "Recettes 36,1 Md€"]);
    expect(plain(v.note!)).toBe("Écart : 2,4 Md€.");
  });
  it("ignores the provisional year of public contracts", () => {
    expect(JSON.stringify([visual("procurement_competition"), questionForKpi("procurement_competition")!.answer(viewOf("procurement_competition"))])).not.toMatch(/2026|18,63/);
  });
  it("groups the State's targets under a name each", () => {
    expect(of(visual("performance"), "grid").groups.map((g) => [g.label, g.count])).toEqual([
      ["Atteints", 38], ["En progrès", 15], ["Sans progrès", 27], ["Non renseignés", 20],
    ]);
    expect(visual("performance").note).toBeUndefined();
    const until2017 = visual("performance", (r) => { r.latest = { year: 2017, value: 40.94 }; });
    expect(plain(until2017.note!)).toBe("Parts arrondies : leur total est de 101."); // 41 + 12 + 22 + 26
  });
  it("compares countries in the same year, or names the year", () => {
    const { rows } = of(visual("productive_spend", (r) => { r.peers.EU27_AVG.pop(); }), "bars");
    expect(rows.map((r) => r.label)).toEqual(["France", "Moyenne UE à 27 (2023)"]);
  });
});

describe("questions config", () => {
  it("has one question per KPI, with a unique slug and stated limits", () => {
    expect(QUESTIONS.map((q) => q.kpiId).sort()).toEqual(REGISTRY.map((e) => e.slug).sort());
    expect(new Set(QUESTIONS.map((q) => q.slug)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) expect(q.limits).not.toBe("");
    expect(VIEWS.map((v) => QUESTIONS.filter((q) => q.views[0] === v.id).length)).toEqual([8, 5, 4, 3]);
  });
  it("places every question in a view and gives every area a question", () => {
    const ids = (questions: typeof QUESTIONS) => questions.map((q) => q.kpiId);
    expect(ids(questionsOf("ou"))).toEqual(["pensions", "outcomes", "pension_investment", "education_effort", "education_levels", "productive_spend", "friction_ratio", "debt_service"]);
    expect(ids(questionsOf("dou"))).toEqual(["tax_burden", "tax_expenditure", "sustainability", "deficit_subsector", "forecast_errors"]);
    expect(ids(questionsOf("qui"))).toEqual(["overhead_rate", "public_employment", "admin_overhead", "wage_ratio"]);
    expect(ids(questionsOf("quoi"))).toEqual(["performance", "procurement_competition", "monthly_execution", "outcomes"]);
    expect(ids(questionsAbout("dette"))).toEqual(["debt_service", "sustainability"]);
    expect(ids(questionsAbout("administration"))).toEqual(["admin_overhead", "friction_ratio"]);
    expect(ids(questionsAbout("education"))).toEqual(["education_effort", "education_levels"]);
    for (const s of STREAMS) expect(questionsAbout(s.id).length, s.id).toBeGreaterThan(0);
  });
  it("gives a stream the question closest to it", () => {
    expect((["retraites", "sante", "dette", "administration", "economie", "social", "defense", "securite", "education", "cadre-de-vie"] as const)
      .map((id) => questionsAbout(id).at(0)?.kpiId))
      .toEqual(["pensions", "outcomes", "debt_service", "admin_overhead", "productive_spend", "pension_investment", "friction_ratio", "friction_ratio", "education_effort", "productive_spend"]);
  });
  it("puts a space that cannot break before units and double punctuation", () => {
    const written = QUESTIONS.flatMap((q) => {
      const view = viewOf(q.kpiId), { lead, rest } = q.answer(view), v = q.visual === "line" ? undefined : q.visual(view);
      return [q.question, q.chartTitle, q.limits, q.source, lead, rest, v?.alt, v?.note, ...referencesOf(q, view).flatMap((r) => [r.label, r.value, r.of])];
    });
    for (const s of written) expect(s ?? "").not.toMatch(/ [?:;»]|« |\d [%€]/);
  });
});

describe("reference points", () => {
  const read = (kpiId: string) => referencesOf(questionForKpi(kpiId)!, viewOf(kpiId)).map((r) => plain(`${r.label} : ${r.value} ${r.of}`));
  it("write each figure as its page does", () => {
    expect(read("public_employment")).toEqual(["Dix ans plus tôt, en 2013 : 22 sur 100 travailleurs"]);
    expect(read("wage_ratio")).toEqual(["Dix ans plus tôt, en 2015 : 54 € pour 100 € de salaires privés"]);
    expect(read("tax_burden")).toEqual([
      "Au début de la série, en 1965 : 33,93 € sur 100 €", "Dix ans plus tôt, en 2014 : 45,41 € sur 100 €", "Par habitant, en 2024 (en euros 2025) : 18 768 € undefined",
    ]);
  });
  it("give the debt per inhabitant beside the deficit", () => {
    expect(read("sustainability").at(-1)).toBe("Dette publique par habitant, en 2025 : 50 170 € undefined");
  });
});

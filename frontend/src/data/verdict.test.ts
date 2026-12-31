import { describe, it, expect } from "vitest";
import { fmtEurHab, fmtPercent, fmtValue } from "./format";
import { questionForKpi } from "./questions";
import { buildView } from "./registry";
import { areaVerdict, side, yardstick } from "./verdict";

const plain = (s?: string) => s?.replace(/[\u00a0\u202f]/g, " ");
const whole = (v: number) => fmtEurHab(v), tenth = (v: number) => fmtPercent(v, 1);

// The yardstick sentence of a KPI's fixture, with changes made to a copy.
const fixtures = import.meta.glob("../fixtures/kpi_*.json", { eager: true, import: "default" });
const of = (kpiId: string, change: (raw: any) => void = () => {}) => { // eslint-disable-line @typescript-eslint/no-explicit-any
  const raw = structuredClone(fixtures[`../fixtures/kpi_${kpiId}.json`]);
  change(raw);
  const question = questionForKpi(kpiId)!;
  return plain(yardstick(buildView(kpiId, raw), question.figure ?? ((v) => fmtValue(v, question.unit))));
};

describe("side", () => {
  it("calls comparable what is within 6 %, or written the same", () => {
    expect(side(105.9, 100, whole)).toBe(0);
    expect(side(106, 100, whole)).toBe(1);
    expect(side(94, 100, whole)).toBe(-1);
    expect(side(5.3, 5, tenth)).toBe(1); // 5.3 - 5 is a hair under 0.3 in binary
    expect(side(4.7, 5, tenth)).toBe(-1);
    expect(side(0.04, 0.03, tenth)).toBe(0); // both read 0,0 %
  });
  it("compares the sizes of two deficits", () => {
    expect(side(-5.8, -2.9, tenth)).toBe(1);
    expect(side(-2.9, -5.8, tenth)).toBe(-1);
  });
});

describe("areaVerdict", () => {
  it("words the nine cases", () => {
    expect(areaVerdict(-1, 1)).toBe("Une plus petite part qu’en Europe, mais un effort plus grand.");
    expect(areaVerdict(-1, 0)).toBe("Une plus petite part qu’en Europe, pour un effort comparable.");
    expect(areaVerdict(-1, -1)).toBe("Une plus petite part qu’en Europe, et un effort plus faible.");
    expect(areaVerdict(0, 1)).toBe("Une part comparable à l’Europe, mais un effort plus grand.");
    expect(areaVerdict(0, 0)).toBe("Une part et un effort comparables à l’Europe.");
    expect(areaVerdict(0, -1)).toBe("Une part comparable à l’Europe, mais un effort plus faible.");
    expect(areaVerdict(1, 1)).toBe("Une plus grande part qu’en Europe, et un effort plus grand.");
    expect(areaVerdict(1, 0)).toBe("Une plus grande part qu’en Europe, pour un effort comparable.");
    expect(areaVerdict(1, -1)).toBe("Une plus grande part qu’en Europe, mais un effort plus faible.");
  });
  it("says only what it knows", () => {
    expect(areaVerdict(1, null)).toBe("Une plus grande part qu’en Europe.");
    expect(areaVerdict(0, null)).toBe("Une part comparable à l’Europe.");
    expect(areaVerdict(null, 1)).toBeUndefined();
  });
});

describe("yardstick", () => {
  it("compares with the average, in a year both have", () => {
    expect(of("tax_burden")).toBe("Au-dessus de la moyenne de l’OCDE : 43,46 € contre 34,06 € en 2024.");
    expect(of("debt_service")).toBe("Comparable à la moyenne de l’UE à 27 : 4,20 € contre 4,08 € en 2025.");
    expect(of("overhead_rate")).toBe("Comparable à la moyenne de six pays européens : 21,70 € contre 20,78 € en 2024.");
  });
  it("words a deficit as a deficit, against the average or its own past", () => {
    expect(of("sustainability")).toBe("Un déficit plus élevé que la moyenne de six pays européens : −5,76 % contre −2,93 % en 2024.");
    expect(of("sustainability", (r) => { r.peers = {}; })).toBe("Un déficit plus élevé qu’en 2015 : −5,07 % contre −3,89 %.");
  });
  it("falls back to ten years earlier, and never uses a projection", () => {
    expect(of("tax_expenditure")).toBe("Plus qu’en 2014 : 88,0 Md€ contre 75,7 Md€.");
    expect(of("wage_ratio")).toBe("Moins qu’en 2015 : 50 € contre 54 €."); // rounded as in the answer
    expect(of("public_employment")).toBe("Moins qu’en 2013 : 21 sur 100 contre 22 sur 100.");
  });
  it("falls back to the start of a short series", () => {
    expect(of("procurement_competition")).toBe("Moins qu’en 2024 : 20,48 % contre 21,90 %.");
  });
  it("says nothing of a series that has only its latest year", () => {
    expect(of("procurement_competition", (r) => { r.france = r.france.slice(1); })).toBeUndefined();
  });
});

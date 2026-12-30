import { describe, it, expect } from "vitest";
import { compare, per100, risingSince } from "./sentences";
import type { ViewPoint } from "./types";
import debt from "../fixtures/kpi_debt_service.json";

const points: ViewPoint[] = debt.france.map((p) => ({ x: p.year, y: p.value }));

describe("sentence helpers", () => {
  it("writes a share as euros out of 100 €", () => {
    expect(per100(4.2)).toBe("4,20\u00a0€ sur 100\u00a0€");
  });
  it("compares the values as displayed", () => {
    expect(compare(4.2, 6.79, 2)).toBe("moins");
    expect(compare(4.2, 3.78, 2)).toBe("plus");
    expect(compare(4.201, 4.199, 2)).toBe("autant");
  });
  it("dates a rise from the lowest year, and drops it once it stops", () => {
    expect(risingSince(points, 2)).toBe(2020);
    expect(risingSince([...points, { x: 2026, y: 4.1 }], 2)).toBeNull();
  });
  it("needs an earlier level and two rising years", () => {
    const at = (...ys: (number | null)[]) => ys.map((y, i) => ({ x: 2020 + i, y }));
    expect(risingSince(at(3, 2, 2.5), 2)).toBeNull();
    expect(risingSince(at(3, 2, 2.5, 2.6), 2)).toBe(2021);
    expect(risingSince(at(3, 2, 2.5, 2.501), 2)).toBeNull(); // equal once displayed
    expect(risingSince(at(2, 2.5, 2.6, 2.7), 2)).toBeNull(); // higher every year: nothing to go back up from
    expect(risingSince(at(3, 2, null, 2.5, 2.6), 2)).toBe(2021);
    expect(risingSince([], 2)).toBeNull();
  });
});

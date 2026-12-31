import { describe, it, expect } from "vitest";
import { pack, placeDot } from "./pack";

const CASES = [[235, 156, 180, 89, 99, 73, 35, 33, 31, 69], [899, 101], [50, 40, 29, 24, 22, 15], [35]];

describe.each(CASES.map((sizes) => [sizes.join(" "), sizes] as const))("pack %s", (_, sizes) => {
  it("keeps every circle inside the lens, without overlap, sized by amount", () => {
    const circles = pack(sizes);
    expect(circles).toHaveLength(sizes.length);
    circles.forEach((a, i) => {
      expect(Math.hypot(a.x, a.y) + a.r).toBeLessThanOrEqual(1);
      expect((a.r ** 2 / sizes[i]) / (circles[0].r ** 2 / sizes[0])).toBeCloseTo(1, 2);
      circles.slice(0, i).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(a.r + b.r));
    });
  });
  it("fills the lens", () => {
    expect(Math.max(...pack(sizes).map((c) => Math.hypot(c.x, c.y) + c.r))).toBeGreaterThan(0.85);
  });
  it("keeps every dot inside its circle", () => {
    pack(sizes).forEach((c, i) => {
      for (let j = 0; j < sizes[i]; j++) {
        const dot = placeDot(c, j, sizes[i]);
        expect(Math.hypot(dot.x - c.x, dot.y - c.y) + dot.r).toBeLessThanOrEqual(c.r * 1.05);
      }
    });
  });
});

describe("pack", () => {
  it("gives the same result every time", () => {
    const [first, again] = [pack(CASES[0]), pack([...CASES[0]])];
    expect(again).toEqual(first);
  });
  it("ignores empty groups", () => {
    const [none, all] = pack([0, 5]);
    expect(none.r).toBe(0);
    expect(all.r).toBeGreaterThan(0.85);
    for (const c of [none, all, ...pack([0, 0]), ...pack([])]) expect(Object.values(c).every(Number.isFinite)).toBe(true);
  });
});

import { beforeEach, describe, it, expect } from "vitest";
import { aim, resetDots, step, type Scene } from "./dots";

const group = (count: number, color = "#0b1f4b") => ({ id: `g${count}`, label: "", amount: "", count, color });
const home: Scene = { key: "home", offset: 0, groups: [235, 156, 180, 89, 99, 73, 35, 33, 31, 69].map((n) => group(n)) };
const area: Scene = { key: "area", offset: 571, groups: [group(89, "#007852")] }; // Éducation
const visible = (now: number) => step(now, false).dots.flatMap((d, i) => (d.visible ? [i] : []));

beforeEach(resetDots);

describe("dots", () => {
  it("waits in grey, spread over the whole lens", () => {
    const { dots, settled } = step(0, false);
    expect(settled).toBe(true);
    expect(new Set(dots.map((d) => d.color)).size).toBe(1);
    expect(dots.every((d) => d.visible && Math.hypot(d.x, d.y) < 1)).toBe(true);
    expect(dots.slice(0, 100).some((d) => Math.hypot(d.x, d.y) > 0.8)).toBe(true); // not only in the middle
  });
  it("shows exactly the dots of the scene, in their colour", () => {
    aim(home, 0);
    expect(visible(5000)).toHaveLength(1000);
    aim(area, 6000);
    expect(visible(11000)).toEqual(Array.from({ length: 89 }, (_, i) => 571 + i));
    expect(step(11000, false).dots[571]).toMatchObject({ color: "#007852", edge: "#007852" });
  });
  it("draws every euro at the same size, even alone in its group", () => {
    const groups = [65, 55, 26, 5, 4, 1].map((count, i) => ({ id: `${i}`, label: "", amount: "", count, color: "#ff7e2e" }));
    aim({ key: "sante", offset: 235, groups }, 0);
    const sizes = step(1100, true).dots.filter((d) => d.visible).map((d) => d.r.toFixed(6));
    expect(sizes).toHaveLength(156);
    expect(new Set(sizes).size).toBe(1);
  });
  it("continues from where the dots are when the scene changes midway", () => {
    const xy = () => step(300, false).dots.map((d) => [d.x, d.y]);
    aim(home, 0);
    const before = xy();
    aim(area, 300);
    expect(xy()).toEqual(before);
  });
  it("ends on the last scene asked for", () => {
    const rest = () => step(6000, false).dots.filter((d) => d.visible).map((d) => [d.x, d.y]);
    aim(home, 0); step(50, false); aim(area, 50);
    const fast = rest();
    resetDots(); aim(area, 0);
    expect(fast).toEqual(rest());
  });
  it("sends the other dots out of the lens, and no further once they are out", () => {
    const gone = () => step(5000, false).dots.filter((d) => !d.visible);
    aim(null, 0);
    expect(gone()).toHaveLength(1000);
    expect(gone().every((d) => Math.hypot(d.x, d.y) - d.r > 1)).toBe(true);
    const before = gone().map((d) => d.x);
    aim(null, 0);
    expect(gone().map((d) => d.x)).toEqual(before);
  });
  it("goes back to grey for a scene without groups", () => {
    const start = step(0, false).dots.map((d) => ({ ...d }));
    aim(home, 0); step(5000, false);
    aim({ key: "waiting", offset: 0, groups: [] }, 5000);
    expect(step(10000, false).dots).toEqual(start);
  });
  it("comes to rest within 5 seconds", () => {
    aim(home, 0);
    expect(step(0, false).settled).toBe(false);
    expect(step(5000, false).settled).toBe(true);
  });
  it("goes straight to the end with reduced motion", () => {
    aim(home, 0);
    const { dots, settled } = step(0, true);
    expect(settled).toBe(true);
    const now = dots.map((d) => d.x);
    expect(step(5000, false).dots.map((d) => d.x)).toEqual(now);
  });
});

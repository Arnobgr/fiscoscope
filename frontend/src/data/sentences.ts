import { fmtNumber, fmtValue } from "./format";
import type { ViewPoint } from "./types";

// Words that compare two figures. All of them work on the figures as displayed,
// so a sentence never contradicts what the reader sees.
const shown = (v: number, digits: number) =>
  Number(new Intl.NumberFormat("en-US", { maximumFractionDigits: digits, useGrouping: false }).format(v));

export function per100(v: number): string {
  return `${fmtValue(v, "per100")} sur 100\u00a0€`;
}

export function billions(v: number): string {
  const n = Math.round(Math.abs(v));
  return `${fmtNumber(n)}\u00a0milliard${n > 1 ? "s" : ""} d’euros`;
}

export function compare(now: number, then: number, digits: number): "plus" | "moins" | "autant" {
  const a = shown(now, digits), b = shown(then, digits);
  return a > b ? "plus" : a < b ? "moins" : "autant";
}

// The lowest year of a series that fell, then has risen every year since (two years at least).
export function risingSince(points: ViewPoint[], digits: number): number | null {
  const known = points.flatMap((p) => (p.y == null ? [] : [{ year: Number(p.x), y: shown(p.y, digits) }]));
  const low = known.map((p) => p.y).lastIndexOf(Math.min(...known.map((p) => p.y)));
  const since = known.slice(low);
  const rising = since.every((p, i) => i === 0 || p.y > since[i - 1].y);
  return low > 0 && since.length > 2 && rising ? since[0].year : null;
}

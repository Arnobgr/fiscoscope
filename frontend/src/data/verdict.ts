import type { KpiView, ViewPoint } from "./types";

// Verdicts: a comparison with a named yardstick, both figures shown. Never whether spending more is right.

export const COMPARABLE = 0.06; // within 6 % of the yardstick, explained on /methodologie
export type Side = -1 | 0 | 1;

const bothDeficits = (a: number, b: number) => a < 0 && b < 0;

// 0 when comparable, or equal once written by `show`. For two negatives, compares sizes.
export function side(value: number, yardstick: number, show: (v: number) => string): Side {
  // 1e-9: decimals are inexact, and a gap of exactly 6 % must not count as comparable
  if (Math.abs(value - yardstick) < COMPARABLE * Math.abs(yardstick) - 1e-9 || show(value) === show(yardstick)) return 0;
  return value > yardstick !== bothDeficits(value, yardstick) ? 1 : -1;
}

// `effort` null: the share half alone. `share` null: no verdict.
export function areaVerdict(share: Side | null, effort: Side | null): string | undefined {
  if (share === null) return undefined;
  const part = { [-1]: "Une plus petite part qu’en Europe", 0: "Une part comparable à l’Europe", 1: "Une plus grande part qu’en Europe" }[share];
  if (effort === null) return `${part}.`;
  if (effort === 0) return share === 0 ? "Une part et un effort comparables à l’Europe." : `${part}, pour un effort comparable.`;
  return `${part}, ${share === effort ? "et" : "mais"} un effort plus ${effort === 1 ? "grand" : "faible"}.`;
}

const AVERAGE_NAMES: Record<string, string> = {
  OECD_REP: "la moyenne de l’OCDE", EU27_AVG: "la moyenne de l’UE à 27", OECD_AVG: "la moyenne de six pays européens",
};
const AVERAGE = { 1: "Au-dessus de", 0: "Comparable à", [-1]: "En dessous de" };
const AVERAGE_DEFICIT = { 1: "Un déficit plus élevé que", 0: "Un déficit comparable à", [-1]: "Un déficit plus faible que" };
const PAST = { 1: "Plus qu’en", 0: "À peu près autant qu’en", [-1]: "Moins qu’en" };
const PAST_DEFICIT = { 1: "Un déficit plus élevé qu’en", 0: "Un déficit comparable à celui de", [-1]: "Un déficit plus faible qu’en" };

// France against the average in the latest year both have, else against itself ten years earlier, else
// at the start of the series. Years after the latest figure are projections or provisional: never used.
export function yardstick(view: KpiView, show: (v: number) => string): string | undefined {
  const { latest, comparison } = view;
  if (!latest) return undefined;
  const year = Number(latest.year);
  const known = (points: ViewPoint[]) => points.filter((p): p is { x: number; y: number } => p.y != null && Number(p.x) <= year);
  const france = known(view.series[0].points);

  const average = comparison && known(comparison.points).filter((p) => france.some((f) => f.x === p.x)).at(-1);
  if (average) {
    const value = france.find((f) => f.x === average.x)!.y;
    const words = bothDeficits(value, average.y) ? AVERAGE_DEFICIT : AVERAGE;
    return `${words[side(value, average.y, show)]} ${AVERAGE_NAMES[comparison.id]}\u00a0: ${show(value)} contre ${show(average.y)} en ${average.x}.`;
  }
  const then = france.find((f) => f.x === year - 10) ?? france[0];
  if (!then || then.x === year) return undefined;
  const words = bothDeficits(latest.value, then.y) ? PAST_DEFICIT : PAST;
  return `${words[side(latest.value, then.y, show)]} ${then.x}\u00a0: ${show(latest.value)} contre ${show(then.y)}.`;
}

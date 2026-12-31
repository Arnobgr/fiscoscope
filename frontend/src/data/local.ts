import type { Scene } from "../components/lens/dots";
import { fmtYears } from "./format";
import type { LocalEntity } from "./types";
import { side } from "./verdict";
import { CORAL, NAVY, SAND, euros } from "./views";

// Près de chez vous: the 1 000 € of a département or a région, and the years it needs to repay its debt.
export type LocalLevel = "departement" | "region";
const PLURAL: Record<LocalLevel, string> = { departement: "départements", region: "régions" };

const debtIn = (e: LocalEntity, year: number) => e.debt_years.find((d) => d.year === year)?.value ?? null; // null: negative savings

// Null when a series it needs is missing for the year.
export function localScene(e: LocalEntity): Scene | null {
  const total = e.series.total_spending?.at(-1);
  if (!total) return null;
  const [staff, capex] = [e.series.staff, e.series.capex].map((points) => points?.find((p) => p.year === total.year)?.value);
  if (staff === undefined || capex === undefined) return null;
  const [people, equipment] = [staff, capex].map((v) => Math.round((v / total.value) * 1000));
  return {
    key: `local-${e.code}-${e.name}`, offset: 0, // 75 is Paris and Nouvelle-Aquitaine
    groups: [
      euros({ id: "personnel", label: "Personnel", count: people, color: NAVY }),
      euros({ id: "equipement", label: "Équipement", count: equipment, color: CORAL }),
      euros({ id: "autres", label: "Autres dépenses", count: 1000 - people - equipment, ...SAND }),
    ],
  };
}

export function debtMedian(entities: LocalEntity[], year: number): number | null {
  const values = entities.flatMap((e) => debtIn(e, year) ?? []).sort((a, b) => a - b);
  if (!values.length) return null;
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2;
}

export function localVerdict(e: LocalEntity, entities: LocalEntity[], level: LocalLevel): string | undefined {
  const last = e.debt_years.at(-1);
  const median = last ? debtMedian(entities, last.year) : null;
  if (!last || last.value === null || median === null) return undefined;
  const years = `${fmtYears(last.value)} pour rembourser la dette, contre ${fmtYears(median)}`;
  const against = side(last.value, median, fmtYears);
  return against === 0 ? `Comparable à la médiane des ${PLURAL[level]}\u00a0: ${years}, en ${last.year}.`
    : `${against > 0 ? "Plus" : "Moins"} long que la moitié des ${PLURAL[level]}\u00a0: ${years} pour la médiane, en ${last.year}.`;
}

export function localFinding(entities: LocalEntity[], level: LocalLevel): string {
  const year = Math.max(...entities.flatMap((e) => e.debt_years.at(-1)?.year ?? []));
  const longest = entities.reduce((a, b) => ((debtIn(b, year) ?? -1) > (debtIn(a, year) ?? -1) ? b : a));
  return `En ${year}, la moitié des ${PLURAL[level]} pourraient rembourser leur dette en ${fmtYears(debtMedian(entities, year)!)} ou moins. `
    + `Le plus long\u00a0: ${longest.name}, ${fmtYears(debtIn(longest, year)!)}.`;
}

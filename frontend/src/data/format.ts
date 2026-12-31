import type { ContextFacts } from "./types";
const MINUS = "−"; // fr typographic minus sign (Intl emits ASCII "-" on some ICU builds)

// signDisplay "negative": no sign on a value that rounds to zero.
const nf = (min: number, max: number) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: min, maximumFractionDigits: max, signDisplay: "negative" });

// Format a number in fr-FR, normalizing the leading sign to U+2212 and the thousands
// separator to a full space: the narrow one disappears after a "1" in Albert Sans.
const num = (v: number, min: number, max: number) => nf(min, max).format(v).replace("-", MINUS).replace(/\u202f/g, "\u00a0");

export function fmtPercent(v: number, decimals = 2): string {
  return `${num(v, decimals, decimals)}\u00a0%`;
}
export function fmtEurBn(v: number): string {
  return `${num(v, 1, 1)}\u00a0Md€`;
}
export function fmtYears(v: number): string {
  return `${num(v, 1, 1)}\u00a0ans`;
}
export function fmtRatio(v: number): string {
  return `${num(v, 1, 1)}×`;
}
export function fmtEurHab(v: number): string {
  return `${num(v, 0, 0)}\u00a0€`;
}
// Points of GDP, always signed (a forecast error: outturn − plan).
export function fmtPp(v: number): string {
  return `${v > 0 ? "+" : ""}${num(v, 1, 1)}\u00a0pt`;
}
export function fmtNumber(v: number): string {
  return num(v, 0, 0);
}
// Headline figure (card and detail callout).
export function fmtHeadline(v: number, unit: string): string {
  return ["eur", "eur_bn", "eur_hab", "years", "ratio", "pp", "percent1"].includes(unit) ? fmtValue(v, unit) : fmtPercent(v); // e.g. "mixed": %
}
// Chart tooltip value for a KPI unit. "eur" series are raw euros → shown in Md€.
export function fmtValue(v: number, unit: string): string {
  switch (unit) {
    case "percent": return fmtPercent(v);
    case "percent1": return fmtPercent(v, 1);
    case "eur_bn": return fmtEurBn(v);
    case "eur": return fmtEurBn(v / 1e9);
    case "eur_hab": return fmtEurHab(v);
    case "per100": return `${num(v, 2, 2)}\u00a0€`;
    case "years": return fmtYears(v);
    case "ratio": return fmtRatio(v);
    case "pp": return fmtPp(v);
    default: return num(v, 0, 2);
  }
}
// Shorter variant for chart axis ticks.
export function fmtAxis(v: number, unit: string): string {
  switch (unit) {
    case "percent":
    case "percent1": return `${num(v, 0, 1)}\u00a0%`;
    case "eur_bn": return `${num(v, 0, 0)}\u00a0Md€`;
    case "eur": return `${num(v / 1e9, 0, 0)}\u00a0Md€`;
    case "eur_hab": return Math.abs(v) >= 10000 ? `${num(v / 1000, 0, 1)}\u00a0k€` : `${num(v, 0, 0)}\u00a0€`;
    case "per100": return `${num(v, 0, 1)}\u00a0€`;
    case "years": return `${num(v, 0, 0)}\u00a0ans`;
    case "ratio": return `${num(v, 0, 1)}×`;
    case "pp": return `${num(v, 0, 1)}\u00a0pt`;
    default: return num(v, 0, 1);
  }
}
// Context sentence (roadmap 2.4): the first fact present among history, peers,
// change over 10 years. `balance` (public balances, negative = deficit) words
// the extremes as deficits so "highest" never reads as "largest deficit".
export function fmtContext(facts: ContextFacts | undefined, unit: string, balance?: { value: number }): string | undefined {
  if (!facts) return undefined;
  const deficit = balance && balance.value < 0;
  const extreme = (high: boolean) => !balance
    ? (high ? "la plus élevée" : "la plus basse")
    : deficit ? (high ? "le plus faible" : "le plus élevé") : (high ? "le plus élevé" : "le plus bas");
  const noun = !balance ? null : deficit ? "Déficit" : "Solde";
  const { history: h, peers: p, change_10y: c } = facts;
  if (h) {
    const since = h.record ? `depuis le début de la série (${h.since})` : `depuis ${h.since}`;
    if (!noun) return `Plus ${h.direction === "high" ? "haut" : "bas"} niveau ${since}.`;
    return `${noun} ${extreme(h.direction === "high")} ${since}.`;
  }
  if (p) return `${noun ?? "Valeur"} ${extreme(p.position === "highest")} des ${p.of} pays comparés en ${p.year}.`;
  if (c) {
    const span = `en dix ans (${c.from_year}–${c.from_year + 10})`;
    if (Math.abs(c.change) < 0.05) return `Quasiment inchangé ${span}.`;
    const sign = c.change > 0 ? "+" : "";
    if (deficit && balance.value - c.change < 0) { // a deficit both years: say which way it moved
      const pts = `${num(Math.abs(c.change), 1, 1)}\u00a0${Math.round(Math.abs(c.change) * 10) >= 20 ? "points" : "point"}`;
      return `Déficit ${c.change < 0 ? "plus élevé" : "plus faible"} de ${pts} qu’en ${c.from_year}.`;
    }
    const amount = unit === "eur_bn" ? fmtEurBn(c.change)
      : unit === "ratio" ? `${num(c.change, 1, 1)}×`
      : `${num(c.change, 1, 1)}\u00a0${Math.round(Math.abs(c.change) * 10) >= 20 ? "points" : "point"}`; // fr: plural from 2
    return `${sign}${amount} ${span}.`;
  }
  return undefined;
}

export function fmtDateFr(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(iso));
}
export type YoyDir = "up" | "down" | "flat";
// `unit` "ratio" → YoY is a delta of multiples (×), shown without a "%" suffix;
// "percent"/"percent1"/"pp" → a difference of two rates, in points (pt), not a relative %;
// "eur_hab" → a delta in euros per inhabitant; others ("eur", "eur_bn") → a relative %.
export function fmtYoy(v: number, unit?: string): { text: string; dir: YoyDir } {
  if (unit === "percent1") v = Math.round(v * 10) / 10;
  const dir: YoyDir = v > 0 ? "up" : v < 0 ? "down" : "flat";
  const sign = v > 0 ? "+" : ""; // negatives carry U+2212 via num()
  if (unit === "eur_hab") return { text: `${sign}${fmtEurHab(v)}`, dir };
  const suffix = unit === "ratio" ? "×" : unit === "percent" || unit === "percent1" || unit === "pp" ? "\u00a0pt" : "\u00a0%";
  return { text: `${sign}${num(v, 1, 2)}${suffix}`, dir }; // 1–2 decimals (e.g. +1,2 / −0,41)
}

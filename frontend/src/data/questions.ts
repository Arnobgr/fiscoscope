import { fmtValue } from "./format";
import { compare, per100, risingSince } from "./sentences";
import type { KpiView, Unit } from "./types";

type Reference = "tenYearsAgo" | "average" | "perCapita";
export interface Question {
  kpiId: string;           // registry slug, as in /kpi/:slug
  slug: string;
  theme: "recettes" | "depenses" | "agents" | "deficit-dette" | "budget-objectifs";
  question: string;
  answer: (view: KpiView) => { lead: string; rest?: string }; // figures and comparison words come from the data
  chartTitle: string;      // with its unit
  unit: Unit;              // how the page writes the KPI's values
  references: Reference[]; // shown only when the data has them
  limits: string;
  source: string;          // in plain words; the exact series are on the KPI page
}

// Every question of the site. To add one, add an entry.
export const QUESTIONS: Question[] = [
  {
    kpiId: "debt_service",
    slug: "combien-coute-la-dette",
    theme: "deficit-dette",
    question: "Combien coûte la dette\u00a0?",
    answer: ({ latest, series: [{ points }] }) => {
      const { year, value } = latest!;
      const change = compare(value, points[0].y!, 2);
      const rise = risingSince(points, 2);
      return {
        lead: `En ${year}, ${per100(value)} de recettes publiques ont servi à payer les intérêts.`,
        rest: `C’est ${change} qu’en ${points[0].x}${rise ? `, ${change === "plus" ? "et" : "mais"} la charge remonte depuis ${rise}` : ""}.`,
      };
    },
    chartTitle: "Intérêts payés, en € pour 100\u00a0€ de recettes publiques",
    unit: "per100",
    references: ["tenYearsAgo", "average", "perCapita"],
    limits: "Il compte les intérêts, pas le remboursement du capital. Il ne dit pas non plus à quoi l’argent emprunté a servi, ni si cet usage était utile.",
    source: "Sources : INSEE pour la France, Eurostat pour les autres pays.",
  },
];

export const questionForKpi = (kpiId: string) => QUESTIONS.find((q) => q.kpiId === kpiId);

export interface ReferencePoint { label: string; value: string; of?: string }
export function referencesOf(question: Question, view: KpiView): ReferencePoint[] {
  const year = Number(view.latest!.year);
  const figure = (v: number) => ({ value: fmtValue(v, question.unit), of: question.unit === "per100" ? "sur 100\u00a0€" : undefined });
  const find: Record<Reference, () => ReferencePoint | undefined> = {
    tenYearsAgo: () => {
      const then = view.series[0].points.find((p) => p.x === year - 10);
      return then?.y != null ? { label: `Dix ans plus tôt, en ${then.x}`, ...figure(then.y) } : undefined;
    },
    average: () => {
      const last = view.comparison?.points.filter((p) => Number(p.x) <= year).at(-1);
      return last?.y != null ? { label: `${view.comparison!.label}, en ${last.x}`, ...figure(last.y) } : undefined;
    },
    perCapita: () => {
      const pc = view.perCapita;
      if (!pc?.latest) return undefined;
      const { value, unit, year: y } = pc.latest;
      const euros = pc.baseYear === y ? "" : ` (en euros ${pc.baseYear})`;
      return { label: `Par habitant, en ${y}${euros}`, value: fmtValue(value, unit) };
    },
  };
  return question.references.flatMap((key) => find[key]() ?? []);
}

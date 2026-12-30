import { fmtEurHab } from "./format";
import type { SpendingYear } from "./types";

export type StreamId = "retraites" | "sante" | "social" | "education" | "economie"
  | "administration" | "dette" | "defense" | "securite" | "cadre-de-vie";
export interface Stream {
  id: StreamId;
  label: string;
  to: string;       // "on consacre plus … " + to
  covers: string;
  plus: string[];   // COFOG codes added up
  minus?: string[]; // sub-functions followed as their own stream
  elsewhere?: { code: string; text: (euros: string) => string }; // what readers may expect here, counted in another stream
}
export type StreamValues = Record<StreamId, number>;

// Ten streams, each a sum of published whole-euro amounts: together they total 1 000 €.
export const STREAMS: Stream[] = [
  { id: "retraites", label: "Retraites et vieillesse", to: "aux retraites", plus: ["GF1002"],
    covers: "Pensions de retraite et prise en charge du grand âge.",
    elsewhere: { code: "GF1003", text: (euros) => `Les pensions de réversion (${euros}) sont comptées dans «\u00a0Autres aides sociales\u00a0».` } },
  { id: "sante", label: "Santé", to: "à la santé", plus: ["GF07"],
    covers: "Hôpitaux, consultations, médicaments.",
    elsewhere: { code: "GF1001", text: (euros) => `Les aides liées à la maladie et au handicap (${euros}), dont les arrêts de travail, sont comptées dans «\u00a0Autres aides sociales\u00a0».` } },
  { id: "social", label: "Autres aides sociales", to: "aux autres aides sociales", plus: ["GF10"], minus: ["GF1002"],
    covers: "Famille, chômage, maladie, handicap, pensions de réversion, logement, exclusion." },
  { id: "education", label: "Éducation", to: "à l’éducation", plus: ["GF09"],
    covers: "De la maternelle à l’université." },
  { id: "economie", label: "Économie et transports", to: "à l’économie", plus: ["GF04"],
    covers: "Transports, énergie, agriculture, soutien aux entreprises." },
  { id: "administration", label: "Administration générale", to: "à l’administration générale", plus: ["GF01"], minus: ["GF0107"],
    covers: "Pouvoirs exécutif et législatif, services financiers, affaires étrangères, recherche fondamentale." },
  { id: "dette", label: "Intérêts de la dette", to: "aux intérêts de la dette", plus: ["GF0107"],
    covers: "Ce que coûte l’argent déjà emprunté, sans le remboursement du capital." },
  { id: "defense", label: "Défense", to: "à la défense", plus: ["GF02"],
    covers: "Armées, aide militaire à l’étranger, recherche de défense." },
  { id: "securite", label: "Police, justice, secours", to: "à la police, à la justice et aux secours", plus: ["GF03"],
    covers: "Police, gendarmerie, tribunaux, prisons, pompiers." },
  { id: "cadre-de-vie", label: "Cadre de vie et culture", to: "au cadre de vie", plus: ["GF05", "GF06", "GF08"],
    covers: "Environnement, eau, équipements collectifs, culture, sport." },
];

// The streams split two functions, so they need these sub-functions, not published for every country and year.
export function hasDetail(y: SpendingYear | undefined): y is SpendingYear {
  return !!y && "GF1002" in y.values && "GF0107" in y.values;
}

export function streamValues(y: SpendingYear): StreamValues {
  const sum = (codes: string[] = []) => codes.reduce((total, code) => total + (y.values[code]?.[1] ?? 0), 0);
  return Object.fromEntries(STREAMS.map((s) => [s.id, sum(s.plus) - sum(s.minus)])) as StreamValues;
}

// What a stream contains: its five largest sub-functions, then the rest, so that the lines add up to
// the stream. Empty for a stream that is a single sub-function.
export function streamParts(s: Stream, y: SpendingYear, labels: Record<string, string>): { label: string; euros: number }[] {
  const parts = Object.entries(y.values)
    .filter(([code]) => code.length === 6 && s.plus.includes(code.slice(0, 4)) && !s.minus?.includes(code))
    .sort(([, a], [, b]) => b[0] - a[0])
    // "n.c.a." is the unclassified rest of a function, except for social exclusion, where it is only part of the name
    .map(([code, [, euros]]) => ({ euros, label: code === "GF1007" ? "Exclusion sociale" : labels[code] }));
  const named = parts.filter((p) => p.euros > 0 && !p.label.endsWith("n.c.a.")).slice(0, 5);
  const rest = parts.filter((p) => !named.includes(p)).reduce((total, p) => total + p.euros, 0);
  return rest ? [...named, { label: "Autres", euros: rest }] : named;
}

export const elsewhereText = (s: Stream, y: SpendingYear) => s.elsewhere?.text(fmtEurHab(y.values[s.elsewhere.code]?.[1] ?? 0));

// The two streams that grew most and the two that shrank most.
export function biggestMoves(from: StreamValues, to: StreamValues): { up: Stream[]; down: Stream[] } {
  const change = (s: Stream) => to[s.id] - from[s.id];
  const sorted = [...STREAMS].sort((a, b) => change(b) - change(a));
  return {
    up: sorted.filter((s) => change(s) > 0).slice(0, 2),
    down: sorted.reverse().filter((s) => change(s) < 0).slice(0, 2),
  };
}

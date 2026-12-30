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
}
export type StreamValues = Record<StreamId, number>;

// Ten streams, each a sum of published whole-euro amounts: together they total 1 000 €.
export const STREAMS: Stream[] = [
  { id: "retraites", label: "Retraites et vieillesse", to: "aux retraites", plus: ["GF1002"],
    covers: "Pensions de retraite et prise en charge du grand âge." },
  { id: "sante", label: "Santé", to: "à la santé", plus: ["GF07"],
    covers: "Hôpitaux, consultations, médicaments." },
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

// The two streams that grew most and the two that shrank most.
export function biggestMoves(from: StreamValues, to: StreamValues): { up: Stream[]; down: Stream[] } {
  const change = (s: Stream) => to[s.id] - from[s.id];
  const sorted = [...STREAMS].sort((a, b) => change(b) - change(a));
  return {
    up: sorted.filter((s) => change(s) > 0).slice(0, 2),
    down: sorted.reverse().filter((s) => change(s) < 0).slice(0, 2),
  };
}

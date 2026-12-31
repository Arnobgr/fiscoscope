import { fmtEurHab } from "./format";
import type { SpendingBreakdownData, SpendingYear } from "./types";

export type StreamId = "retraites" | "sante" | "social" | "education" | "economie"
  | "administration" | "dette" | "defense" | "securite" | "cadre-de-vie";
export interface Stream {
  id: StreamId;
  label: string;
  short: string;    // where the label has no room
  color: string;    // identifies the stream, and nothing else
  ink: string;      // text on that colour
  edge: string;     // outline of its dots: 3:1 on white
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
    short: "Retraites", color: "#003ca6", ink: "#ffffff", edge: "#003ca6",
    covers: "Pensions de retraite et prise en charge du grand âge.",
    elsewhere: { code: "GF1003", text: (euros) => `Les pensions de réversion (${euros}) sont comptées dans «\u00a0Autres aides sociales\u00a0».` } },
  { id: "sante", label: "Santé", to: "à la santé", plus: ["GF07"],
    short: "Santé", color: "#ff7e2e", ink: "#0b1f4b", edge: "#d9600f",
    covers: "Hôpitaux, consultations, médicaments.",
    elsewhere: { code: "GF1001", text: (euros) => `Les aides liées à la maladie et au handicap (${euros}), dont les arrêts de travail, sont comptées dans «\u00a0Autres aides sociales\u00a0».` } },
  { id: "social", label: "Autres aides sociales", to: "aux autres aides sociales", plus: ["GF10"], minus: ["GF1002"],
    short: "Social", color: "#ffcd00", ink: "#0b1f4b", edge: "#a07f00",
    covers: "Famille, chômage, maladie, handicap, pensions de réversion, logement, exclusion." },
  { id: "education", label: "Éducation", to: "à l’éducation", plus: ["GF09"],
    short: "Éducation", color: "#007852", ink: "#ffffff", edge: "#007852",
    covers: "De la maternelle à l’université." },
  { id: "economie", label: "Économie et transports", to: "à l’économie", plus: ["GF04"],
    short: "Économie", color: "#cf009e", ink: "#ffffff", edge: "#cf009e",
    covers: "Transports, énergie, agriculture, soutien aux entreprises." },
  { id: "administration", label: "Administration générale", to: "à l’administration générale", plus: ["GF01"], minus: ["GF0107"],
    short: "Admin.", color: "#756c00", ink: "#ffffff", edge: "#756c00",
    covers: "Pouvoirs exécutif et législatif, services financiers, affaires étrangères, recherche fondamentale." },
  { id: "dette", label: "Intérêts de la dette", to: "aux intérêts de la dette", plus: ["GF0107"],
    short: "Dette", color: "#62259d", ink: "#ffffff", edge: "#62259d",
    covers: "Ce que coûte l’argent déjà emprunté, sans le remboursement du capital." },
  { id: "defense", label: "Défense", to: "à la défense", plus: ["GF02"],
    short: "Défense", color: "#704b1c", ink: "#ffffff", edge: "#704b1c",
    covers: "Armées, aide militaire à l’étranger, recherche de défense." },
  { id: "securite", label: "Police, justice, secours", to: "à la police, à la justice et aux secours", plus: ["GF03"],
    short: "Sécurité", color: "#fa9aba", ink: "#0b1f4b", edge: "#d9527f",
    covers: "Police, gendarmerie, tribunaux, prisons, pompiers." },
  { id: "cadre-de-vie", label: "Cadre de vie et culture", to: "au cadre de vie", plus: ["GF05", "GF06", "GF08"],
    short: "Cadre de vie", color: "#6eca97", ink: "#0b1f4b", edge: "#2f9a63",
    covers: "Environnement, eau, équipements collectifs, culture, sport." },
];

// The streams split two functions, so they need these sub-functions, not published for every country and year.
export function hasDetail(y: SpendingYear | undefined): y is SpendingYear {
  return !!y && "GF1002" in y.values && "GF0107" in y.values;
}

export const detailedYears = ({ years }: SpendingBreakdownData) => Object.keys(years).filter((y) => hasDetail(years[y].FRA)).sort();

// `unit`: 0 for Md€, 1 for whole euros per 1 000 €.
function amount(s: Stream, y: SpendingYear, unit: 0 | 1): number {
  const sum = (codes: string[] = []) => codes.reduce((total, code) => total + (y.values[code]?.[unit] ?? 0), 0);
  return sum(s.plus) - sum(s.minus);
}
export function streamValues(y: SpendingYear): StreamValues {
  return Object.fromEntries(STREAMS.map((s) => [s.id, amount(s, y, 1)])) as StreamValues;
}
// In % of GDP; null when the GDP share of the whole is not published.
export function streamEffort(s: Stream, y: SpendingYear): number | null {
  return y.pct_gdp === null ? null : (amount(s, y, 0) / y.total_eur_bn) * y.pct_gdp;
}

// Sub-functions whose official name is too long for the lens.
const SHORT_PARTS: Record<string, string> = {
  GF0101: "Exécutif, finances", GF0102: "Aide extérieure", GF0104: "Recherche",
  GF0201: "Armées", GF0203: "Aide", GF0204: "Recherche",
  GF0301: "Police", GF0302: "Secours", GF0304: "Prisons",
  GF0401: "Économie, emploi", GF0402: "Agriculture", GF0403: "Énergie", GF0407: "Autres branches", GF0408: "Recherche",
  GF0501: "Déchets", GF0602: "Équipements",
  GF0701: "Produits médicaux", GF0702: "Soins de ville", GF0703: "Hôpital", GF0704: "Santé publique", GF0705: "Recherche",
  GF0801: "Sport, loisirs", GF0802: "Culture", GF0803: "Médias",
  GF0901: "Primaire", GF0902: "Secondaire", GF0904: "Supérieur", GF0905: "Non réparti", GF0906: "Services annexes",
  GF1001: "Maladie, handicap", GF1004: "Famille",
};

// What a stream contains: its five largest sub-functions, then the rest, so that the lines add up to
// the stream. Empty for a stream that is a single sub-function.
export function streamParts(s: Stream, y: SpendingYear, labels: Record<string, string>): { label: string; short?: string; euros: number }[] {
  const parts = Object.entries(y.values)
    .filter(([code]) => code.length === 6 && s.plus.includes(code.slice(0, 4)) && !s.minus?.includes(code))
    .sort(([, a], [, b]) => b[0] - a[0])
    // "n.c.a." is the unclassified rest of a function, except for social exclusion, where it is only part of the name
    .map(([code, [, euros]]) => ({ euros, short: SHORT_PARTS[code], label: code === "GF1007" ? "Exclusion sociale" : labels[code] }));
  const named = parts.filter((p) => p.euros > 0 && !p.label.endsWith("n.c.a.")).slice(0, 5);
  const rest = parts.filter((p) => !named.includes(p)).reduce((total, p) => total + p.euros, 0);
  return rest ? [...named, { label: "Autres", euros: rest }] : named;
}

export const elsewhereText = (s: Stream, y: SpendingYear) => s.elsewhere?.text(fmtEurHab(y.values[s.elsewhere.code]?.[1] ?? 0));

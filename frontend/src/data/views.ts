import type { Group, Scene } from "../components/lens/dots";
import { fmtEurHab, fmtNumber } from "./format";
import { STREAMS, detailedYears, streamValues } from "./streams";
import type { PerformanceKpi, RawPoint, SpendingBreakdownData, StdSeriesKpi } from "./types";
import { side } from "./verdict";
import type { ViewId } from "./where";

// The homepage: four ways to look at the same 1 000 €. Each text ends with the year; every figure and comparison is computed from the payload.
export const VIEWS: { id: ViewId; label: string }[] = [
  { id: "ou", label: "Où il va" },
  { id: "dou", label: "D’où il vient" },
  { id: "qui", label: "Qui il paie" },
  { id: "quoi", label: "Ce qu’il donne" },
];
export interface ViewContent { headline: string; text: string; scene: Scene }

const THOUSAND = "1\u00a0000";
export const NAVY = "#0b1f4b", CORAL = "#cc785c";
export const SAND = { color: "#d3cab4", edge: "#9a8f73" };

export const euros = (group: Omit<Group, "amount">): Group => ({ ...group, amount: fmtEurHab(group.count) });
const dated = (year: number | string) => `Chiffres de ${year}.`;
const at = (points: RawPoint[] | undefined, year: number) => points?.find((p) => p.year === year)?.value;
const latest = (data: SpendingBreakdownData) => detailedYears(data).at(-1)!;

export function spendingView(data: SpendingBreakdownData): ViewContent {
  const [first, last] = [detailedYears(data)[0], latest(data)];
  const [then, now] = [first, last].map((year) => streamValues(data.years[year].FRA));
  const top = STREAMS.reduce((a, b) => (now[b.id] > now[a.id] ? b : a));
  const gap = now[top.id] - then[top.id];
  return {
    headline: `Sur ${THOUSAND}\u00a0€ d’argent public, ${now[top.id]} partent ${top.to}.`,
    text: `C’est ${gap ? `${fmtEurHab(Math.abs(gap))} de ${gap > 0 ? "plus" : "moins"}` : "autant"} qu’en ${first}. `
      + `Chaque point est un euro. Choisissez un groupe pour le regarder de plus près. ${dated(last)}`,
    scene: {
      key: "ou", offset: 0,
      groups: STREAMS.map(({ id, label, short, color, edge }) => euros({ id, label, short, color, edge, count: now[id], to: `/postes/${id}` })),
    },
  };
}

export function sourceView(data: SpendingBreakdownData): ViewContent {
  const year = latest(data);
  const { borrowed } = data.years[year].FRA;
  if (borrowed === null) throw new Error(`borrowing not published for ${year}`);
  const europe = data.years[year].EU27_AVG?.borrowed ?? null;
  const more = europe === null ? 0 : side(borrowed, europe, fmtEurHab);
  return {
    headline: borrowed ? `Sur ${THOUSAND}\u00a0€ dépensés, ${borrowed} ${borrowed > 1 ? "sont empruntés" : "est emprunté"}.`
      : `En ${year}, aucun euro n’est emprunté.`,
    text: [
      europe !== null && `La moyenne de l’Union européenne est de ${fmtEurHab(europe)}.`,
      more && `La France finance donc une plus ${more > 0 ? "grande" : "petite"} part de ses dépenses par l’emprunt.`,
      dated(year),
    ].filter(Boolean).join(" "),
    scene: {
      key: "dou", offset: 0, groups: [
        euros({ id: "recettes", label: "Impôts, cotisations, autres recettes", short: "Recettes", count: 1000 - borrowed, color: NAVY }),
        euros({ id: "emprunt", label: "Emprunt", count: borrowed, color: CORAL }),
      ],
    },
  };
}

// In the year of the areas, for France and for the average, so that the four views describe the same 1 000 €.
export function staffView(data: SpendingBreakdownData, raw: StdSeriesKpi): ViewContent {
  const year = Number(latest(data));
  const share = at(raw.france, year), average = at(raw.peers?.OECD_AVG, year);
  if (share === undefined) throw new Error(`wages not published for ${year}`);
  const staff = Math.round(share * 10);
  const comparison = average !== undefined
    && `C’est ${{ [-1]: "moins que", 0: "comparable à", 1: "plus que" }[side(share * 10, average * 10, fmtEurHab)]} la moyenne de six pays européens\u00a0: ${fmtEurHab(average * 10)}.`;
  return {
    headline: `${fmtEurHab(staff)} sur ${THOUSAND} paient les agents publics.`,
    text: [comparison, "On y compte les enseignants, les soignants et les policiers.", dated(year)].filter(Boolean).join(" "),
    scene: {
      key: "qui", offset: 0, groups: [
        euros({ id: "agents", label: "Agents publics", short: "Agents", count: staff, color: NAVY }),
        euros({ id: "autres", label: "Toutes les autres dépenses", short: "Autres dépenses", count: 1000 - staff, ...SAND }),
      ],
    },
  };
}

// Whole numbers that add up to 100: rounded down, then one more for the largest remainders.
function outOf100(values: number[]): number[] {
  const sum = values.reduce((a, b) => a + b, 0);
  const exact = values.map((v) => (v * 100) / sum);
  const missing = 100 - exact.reduce((total, v) => total + Math.floor(v), 0);
  const first = exact.map((v, i) => ({ i, rest: v % 1 })).sort((a, b) => b.rest - a.rest).slice(0, missing).map(({ i }) => i);
  return exact.map((v, i) => Math.floor(v) + (first.includes(i) ? 1 : 0));
}

export function resultsView(raw: PerformanceKpi): ViewContent {
  const { met, improved, not_improved, not_reported } = raw.categories;
  const counts = outOf100([met, improved, not_improved, not_reported].map((points) => at(points, raw.latest!.year) ?? 0));
  const groups = [
    { id: "atteints", label: "Atteints", color: NAVY },
    { id: "progres", label: "En progrès", color: "#7f9bd6", edge: "#5f7fc4" },
    { id: "sans-progres", label: "Sans progrès", color: CORAL },
    { id: "sans-resultat", label: "Sans résultat publié", short: "Sans résultat", ...SAND },
  ];
  return {
    headline: `L’État atteint ${counts[0]} de ses objectifs sur 100.`,
    text: `Ici, un point n’est plus un euro\u00a0: il représente 1\u00a0% des objectifs que l’État s’est fixés. Le repère est donc le sien. ${dated(raw.latest!.year)}`,
    scene: { key: "quoi", offset: 0, groups: groups.map((g, i) => ({ ...g, count: counts[i], amount: fmtNumber(counts[i]) })) },
  };
}

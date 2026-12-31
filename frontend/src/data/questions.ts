import { educationLevels, yearsFr, type LevelId } from "./adapters";
import { fmtAxis, fmtEurHab, fmtNumber, fmtPercent, fmtValue } from "./format";
import { billions, compare, per100, risingSince } from "./sentences";
import type { Stream, StreamId } from "./streams";
import type {
  Column, ForecastErrorsKpi, KpiView, ProcurementKpi, SpendingBreakdownData, TaxExpenditureKpi, Unit, ViewPoint, ViewSeries, Visual, VisualLine,
} from "./types";
import { side, yardstick } from "./verdict";
import type { ViewId } from "./where";

type Reference = "latest" | "tenYearsAgo" | "seriesStart" | "average" | "perCapita" | "debtPerCapita";
export interface Question {
  kpiId: string;           // registry slug, as in /kpi/:slug
  slug: string;
  views: ViewId[];         // where it is listed; the first one is its home
  streams: StreamId[];     // the areas of the 1 000 € it is about, closest first
  question: string;
  answer: (view: KpiView) => { lead: string; rest?: string }; // figures and comparison words come from the data; lead is bold in the list
  visual: "line" | ((view: KpiView) => Visual); // "line": the curve of the KPI, with its average
  chartTitle: string;      // of the visual, with its unit
  unit: Unit;              // how the page writes the KPI's values
  figure?: (v: number) => string; // the same for its reference points, when they are rounded differently
  of: string;              // what these figures are a share of
  references: Reference[]; // shown only when the data has them
  yardstick?: ((view: KpiView, show: (v: number) => string) => string | undefined) | null; // overrides the general rule (data/verdict.ts); null: no fair yardstick, no verdict
  limits: string;
  source: string;          // in plain words; the exact series are on the KPI page
}
// A question the site cannot answer yet: shown nowhere until it has a KPI and the fields above.
interface Pending { kpiId: null; views: ViewId[]; question: string }

// ---- Reading a view ----
const known = (points: ViewPoint[] = []) => points.filter((p): p is ViewPoint & { y: number } => p.y != null);
const upTo = (points: ViewPoint[] | undefined, year: number) => known(points).filter((p) => Number(p.x) <= year).at(-1);
const at = (points: ViewPoint[] | undefined, year: number) => known(points).find((p) => p.x === year);
function read(view: KpiView) {
  const points = known(view.series[0].points);
  return { year: Number(view.latest!.year), value: view.latest!.value, first: points[0], points };
}
const euros = (v: number) => fmtValue(v, "per100");
const plain = (v: number) => fmtValue(v, "mixed"); // no trailing zeros: 83, not 83,0

function averageSentence(view: KpiView, name = "européenne"): string | undefined {
  const { year } = read(view);
  const p = upTo(view.comparison?.points, year);
  return p && `La moyenne ${name} est de ${euros(p.y)}${p.x === year ? "" : ` (en ${p.x})`}.`;
}

// ---- Building a visual ----
// France and the average out of 100, in the year of the answer; an older figure says its year.
function countryBars(view: KpiView): Visual {
  const { year } = read(view);
  const rows = [view.series[0], ...(view.comparison ? [view.comparison] : [])].flatMap((s, i) => {
    const p = upTo(s.points, year);
    return p ? [{ label: p.x === year ? s.label : `${s.label} (${p.x})`, value: p.y, text: euros(p.y), on: i === 0 }] : [];
  });
  return { kind: "bars", rows, outOf: 100, alt: `En ${year}. ${rows.map((r) => `${r.label}\u00a0: ${r.text}`).join(", ")}.` };
}

function lineOf(s: ViewSeries, on: boolean, write: (v: number) => string): VisualLine {
  const p = known(s.points);
  return { points: p, on, text: `${s.label}\u00a0: ${write(p[0].y)} en ${p[0].x}, ${write(p.at(-1)!.y)} en ${p.at(-1)!.x}` };
}

function outcomeYears(view: KpiView) {
  const [spend, life] = [view.series[0], view.secondary!.series[0]];
  const years = known(spend.points).map((p) => p.x).filter((x) => known(life.points).some((p) => p.x === x));
  const both = (s: ViewSeries) => known(s.points).filter((p) => years.includes(p.x));
  return { spend: both(spend), life: both(life) };
}

const SUBSECTORS = ["État et ses organismes", "Collectivités locales", "Sécurité sociale"];
function balances(view: KpiView) {
  const [central, local, social, total] = view.secondary!.series.map((s) => known(s.points).at(-1)!);
  const parts = [central, local, social].map((p) => p.y);
  return { year: central.x, parts, total: total.y, allDeficits: parts.every((v) => v <= 0) };
}

// The levels of education in a sentence; "Autres" is never named.
const LEVEL_WORDS: Record<Exclude<LevelId, "other">, { at: string; name: string; receive: string }> = {
  secondary: { at: "au collège et au lycée", name: "le collège et le lycée", receive: "reçoivent" },
  primary: { at: "à la maternelle et au primaire", name: "la maternelle et le primaire", receive: "reçoivent" },
  services: { at: "dans les services annexes", name: "les services annexes", receive: "reçoivent" },
  higher: { at: "dans l’enseignement supérieur", name: "l’enseignement supérieur", receive: "reçoit" },
};
const HIGHER_WARNING = "À comparer avec prudence\u00a0: la recherche universitaire n’est pas toujours comptée ici.";
const levelsOf = (view: KpiView) => educationLevels(view.raw as SpendingBreakdownData);

// Compares the schools only: university research is not counted in the same place everywhere.
function schoolsVerdict(view: KpiView, show: (v: number) => string): string | undefined {
  const { year, rows } = levelsOf(view);
  const schools = rows.flatMap(({ id, france, average }) => ((id === "secondary" || id === "primary") && average !== undefined
    ? [{ side: side(france, average, show), text: `pour ${LEVEL_WORDS[id].name} (${show(france)} contre ${show(average)})` }] : []));
  if (!schools.length) return undefined;
  const words = { 1: ["Plus qu’en Europe", "plus"], [-1]: ["Moins qu’en Europe", "moins"], 0: ["Comparable à l’Europe", "comparable"] };
  const parts = ([1, -1, 0] as const).map((s) => ({ words: words[s], texts: schools.filter((x) => x.side === s).map((x) => x.text) }))
    .filter((p) => p.texts.length);
  return `${parts.map((p, i) => `${p.words[i ? 1 : 0]} ${p.texts.join(" et ")}`).join(", ")}, en ${year}.`;
}

const NUMBERS = ["", "", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix"];
// The "one in N" nearest to a percentage, N from 2 to 10.
const oneIn = (percent: number) =>
  [2, 3, 4, 5, 6, 7, 8, 9, 10].reduce((a, b) => (Math.abs(100 / b - percent) < Math.abs(100 / a - percent) ? b : a));

const ENTRIES: (Question | Pending)[] = [
  // ---- Où il va
  {
    kpiId: "pensions",
    slug: "les-retraites-pesent-elles-plus-qu-avant",
    views: ["ou"],
    streams: ["retraites"],
    question: "Les retraites pèsent-elles plus qu’avant\u00a0?",
    answer: (view) => {
      const { year, value, first, points } = read(view);
      const yes = { plus: "Oui", moins: "Non", autant: "Autant" }[compare(value, first.y, 2)];
      const middle = at(points, 2015);
      const gap = middle && Number((value - middle.y).toFixed(2));
      return {
        lead: `${yes}\u00a0: ${fmtPercent(value)} de la dépense publique en ${year},`,
        rest: `contre ${fmtPercent(first.y)} en ${first.x}.${gap === undefined ? ""
          : Math.abs(gap) <= 0.5 ? " La part est proche de celle de 2015." : ` La part est plus ${gap > 0 ? "élevée" : "basse"} qu’en 2015.`}`,
      };
    },
    visual: "line",
    chartTitle: "Dépenses de vieillesse, en % de la dépense publique",
    unit: "percent",
    of: "de la dépense publique",
    references: ["average", "perCapita"],
    limits: "Il comprend la prise en charge du grand âge, et ne dit pas combien de retraités se partagent cette somme.",
    source: "Sources\u00a0: Eurostat, et INSEE pour le montant par habitant.",
  },
  {
    kpiId: "outcomes",
    slug: "depense-t-on-plus-pour-la-sante-et-vit-on-plus-longtemps",
    views: ["ou", "quoi"],
    streams: ["sante"],
    question: "Dépense-t-on plus pour la santé, et vit-on plus longtemps\u00a0?",
    answer: (view) => {
      const { spend, life } = outcomeYears(view);
      const [s, l] = [spend, life].map((p) => compare(p.at(-1)!.y, p[0].y, 1));
      const verb = { plus: "a augmenté", moins: "a baissé", autant: "n’a pas changé" };
      return {
        lead: s !== l ? `La dépense ${verb[s]}, l’espérance de vie ${verb[l]}.`
          : { plus: "Les deux ont augmenté.", moins: "Les deux ont baissé.", autant: "Aucune des deux n’a changé." }[s],
        rest: `Depuis ${spend[0].x}, la dépense publique de santé est passée de ${fmtAxis(spend[0].y, "percent")} à ${fmtAxis(spend.at(-1)!.y, "percent")} du PIB, et l’espérance de vie de ${plain(life[0].y)} à ${plain(life.at(-1)!.y)}\u00a0ans.`,
      };
    },
    visual: (view) => {
      const { spend, life } = outcomeYears(view);
      const charts = [
        lineOf({ ...view.series[0], label: "Dépense publique de santé", points: spend }, true, (v) => `${fmtAxis(v, "percent")} du PIB`),
        lineOf({ ...view.series[0], label: "Espérance de vie", points: life }, true, (v) => `${plain(v)}\u00a0ans`),
      ].map((line) => ({ lines: [line], zoom: true }));
      return { kind: "lines", charts, alt: `${charts.map((c) => c.lines[0].text).join(". ")}.`, note: "Chaque courbe a sa propre échelle, qui ne part pas de zéro." };
    },
    chartTitle: "Dépense publique de santé, en % du PIB, et espérance de vie à la naissance, en années",
    unit: "percent",
    figure: (v) => fmtAxis(v, "percent"),
    of: "du PIB pour la santé",
    references: ["tenYearsAgo", "perCapita"],
    yardstick: (view, show) => { // its subject: the answer is about life expectancy too
      const past = yardstick(view, show);
      return past && `La dépense de santé pèse ${past[0].toLowerCase()}${past.slice(1)}`;
    },
    limits: "L’un ne prouve pas l’autre. L’espérance de vie dépend aussi du mode de vie, des revenus et de l’environnement.",
    source: "Sources\u00a0: Eurostat pour la dépense, OCDE pour l’espérance de vie, INSEE pour le montant par habitant.",
  },
  {
    kpiId: "pension_investment",
    slug: "combien-pour-la-protection-sociale-combien-pour-l-investissement",
    views: ["ou"],
    streams: ["social"],
    question: "Combien pour la protection sociale, combien pour l’investissement\u00a0?",
    answer: (view) => ({
      lead: `En ${view.latest!.year}, ${euros(view.latest!.value)} de protection sociale pour 1\u00a0€ d’investissement public.`,
      rest: averageSentence(view),
    }),
    visual: ({ latest }) => ({
      kind: "bars",
      rows: [
        { label: "Protection sociale", value: latest!.value, text: euros(latest!.value), on: true },
        { label: "Investissement public", value: 1, text: "1\u00a0€" },
      ],
      alt: `Protection sociale\u00a0: ${euros(latest!.value)}. Investissement public\u00a0: 1\u00a0€.`,
    }),
    chartTitle: "Protection sociale, en € pour 1\u00a0€ d’investissement public",
    unit: "per100",
    of: "pour 1\u00a0€",
    references: ["tenYearsAgo", "seriesStart"],
    limits: "Les deux dépenses ne servent pas à la même chose, et il n’existe pas de «\u00a0bon\u00a0» rapport entre elles.",
    source: "Source\u00a0: Eurostat.",
  },
  {
    kpiId: "education_effort",
    slug: "depense-t-on-moins-qu-avant-pour-l-education",
    views: ["ou"],
    streams: ["education"],
    question: "Dépense-t-on moins qu’avant pour l’éducation\u00a0?",
    answer: (view) => {
      const { year, value, first } = read(view);
      const { years } = view.raw as SpendingBreakdownData;
      const [before, now] = [first.x, year].map((y) => years[y].FRA.values.GF09[0]);
      const change = compare(value, first.y, 1);
      return {
        lead: `${change === "moins" ? "Oui" : "Non"}, en part de la richesse produite\u00a0: ${fmtValue(value, "percent1")} du PIB en ${year},`,
        rest: `${change === "autant" ? "comme" : `contre ${fmtValue(first.y, "percent1")}`} en ${first.x}. `
          + `En euros courants, la dépense est ${change === "moins" && now > before ? "pourtant " : ""}passée de ${fmtNumber(before)} à ${fmtNumber(now)}\u00a0milliards.`,
      };
    },
    visual: "line",
    chartTitle: "Dépense publique d’éducation, en % du PIB",
    unit: "percent1",
    of: "du PIB",
    references: ["tenYearsAgo", "average"],
    limits: "Une part qui baisse n’est pas un budget qui baisse\u00a0: il suffit que le PIB augmente plus vite. Ce chiffre ne tient pas compte du nombre d’élèves, et ne dit rien de leurs résultats.",
    source: "Source\u00a0: Eurostat.",
  },
  {
    kpiId: "education_levels",
    slug: "a-quel-niveau-va-l-argent-de-l-education",
    views: ["ou"],
    streams: ["education"],
    question: "À quel niveau va l’argent de l’éducation\u00a0?",
    answer: (view) => {
      const [first, second] = levelsOf(view).rows.flatMap(({ id, france }) => (id === "other" ? [] : [{ ...LEVEL_WORDS[id], france }]))
        .sort((a, b) => b.france - a.france);
      return {
        lead: `Surtout ${first.at}\u00a0: ${fmtEurHab(first.france)} sur 100\u00a0€ d’éducation.`,
        rest: `${second.name[0].toUpperCase()}${second.name.slice(1)} en ${second.receive} ${fmtEurHab(second.france)}.`,
      };
    },
    visual: (view) => {
      const { year, rows, provisional } = levelsOf(view);
      const pairs = rows.map(({ id, label, france, average }) => ({
        label, france: Math.round(france), average: average === undefined ? undefined : Math.round(average),
        warning: id === "higher" && average !== undefined ? HIGHER_WARNING : undefined,
      }));
      const totals = [
        { name: "la France", sum: pairs.reduce((total, p) => total + p.france, 0) },
        { name: "l’UE à 27", sum: pairs.reduce((total, p) => total + (p.average ?? 0), 0) }, // 0 without Europe
      ].filter(({ sum }) => sum !== 0 && sum !== 100).map(({ name, sum }) => `${fmtEurHab(sum)} pour ${name}`);
      const inWords = pairs.map((p) =>
        `${p.label}\u00a0: France ${fmtEurHab(p.france)}${p.average === undefined ? "" : `, UE à 27 ${fmtEurHab(p.average)}`}.${p.warning ? ` ${p.warning}` : ""}`);
      return {
        kind: "pairs", rows: pairs, alt: `En ${year}. ${inWords.join(" ")}`,
        note: `En ${year}.${provisional}${totals.length ? ` Parts arrondies\u00a0: leur total est de ${totals.join(" et ")}.` : ""}`,
      };
    },
    chartTitle: "Répartition de 100\u00a0€ de dépense publique d’éducation",
    unit: "percent",
    figure: fmtEurHab,
    of: "",
    references: [],
    yardstick: schoolsVerdict,
    limits: "Les pays ne découpent pas tous la scolarité aux mêmes âges. L’enseignement supérieur se compare mal\u00a0: la recherche universitaire n’est pas toujours comptée dans l’éducation.",
    source: "Source\u00a0: Eurostat.",
  },
  {
    kpiId: "productive_spend",
    slug: "combien-pour-l-economie-l-environnement-et-le-logement",
    views: ["ou"],
    streams: ["economie", "cadre-de-vie"],
    question: "Combien pour l’économie, l’environnement et le logement\u00a0?",
    answer: (view) => ({
      lead: `${per100(view.latest!.value)} de dépense publique en ${view.latest!.year}.`,
      rest: averageSentence(view),
    }),
    visual: countryBars,
    chartTitle: "Économie, environnement et logement, en € pour 100\u00a0€ de dépense publique",
    unit: "per100",
    of: "sur 100\u00a0€",
    references: ["tenYearsAgo", "seriesStart"],
    limits: "Il additionne trois politiques différentes, et ne compte pas toutes les aides accordées sous forme de baisses d’impôt.",
    source: "Source\u00a0: Eurostat.",
  },
  {
    kpiId: "friction_ratio",
    slug: "quelle-part-des-recettes-finance-le-socle-de-l-etat",
    views: ["ou"],
    streams: ["defense", "securite", "administration"],
    question: "Quelle part des recettes finance le socle de l’État\u00a0?",
    answer: (view) => {
      const { year, value, first } = read(view);
      return {
        lead: `${per100(value)} de recettes en ${year},`,
        rest: `contre ${euros(first.y)} en ${first.x}. Ce socle réunit administration générale, intérêts de la dette, défense et sécurité.`,
      };
    },
    visual: "line",
    chartTitle: "Socle de l’État, en € pour 100\u00a0€ de recettes publiques",
    unit: "per100",
    of: "sur 100\u00a0€",
    references: ["tenYearsAgo", "average"],
    limits: "Ce n’est pas une mesure du gaspillage. Une hausse des dépenses de défense, par exemple, le fait monter.",
    source: "Source\u00a0: Eurostat.",
  },
  {
    kpiId: "debt_service",
    slug: "combien-coute-la-dette",
    views: ["ou"],
    streams: ["dette"],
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
    visual: "line",
    chartTitle: "Intérêts payés, en € pour 100\u00a0€ de recettes publiques",
    unit: "per100",
    of: "sur 100\u00a0€",
    references: ["tenYearsAgo", "average", "perCapita"],
    limits: "Il compte les intérêts, pas le remboursement du capital. Il ne dit pas non plus à quoi l’argent emprunté a servi, ni si cet usage était utile.",
    source: "Sources\u00a0: INSEE pour la France, Eurostat pour les autres pays.",
  },
  { kpiId: null, views: ["ou"], question: "Combien coûtent la défense, la police et la justice\u00a0?" },
  { kpiId: null, views: ["ou"], question: "À qui vont les autres aides sociales\u00a0?" },
  { kpiId: null, views: ["ou"], question: "Que dépense-t-on pour la culture et l’environnement\u00a0?" },

  // ---- D’où il vient
  {
    kpiId: "tax_burden",
    slug: "combien-preleve-t-on-en-impots-et-cotisations",
    views: ["dou"],
    streams: [],
    question: "Combien prélève-t-on en impôts et cotisations\u00a0?",
    answer: (view) => ({
      lead: `${per100(view.latest!.value)} de richesse produite en ${view.latest!.year}.`,
      rest: averageSentence(view, "de l’OCDE"),
    }),
    visual: "line",
    chartTitle: "Impôts et cotisations, en € pour 100\u00a0€ de richesse produite (PIB)",
    unit: "per100",
    of: "sur 100\u00a0€",
    references: ["seriesStart", "tenYearsAgo", "perCapita"],
    limits: "Il ne dit pas ce que les habitants reçoivent en retour\u00a0: retraites, soins, école.",
    source: "Sources\u00a0: OCDE, et INSEE pour le montant par habitant.",
  },
  {
    kpiId: "tax_expenditure",
    slug: "combien-coutent-les-niches-fiscales",
    views: ["dou"],
    streams: [],
    question: "Combien coûtent les niches fiscales\u00a0?",
    answer: ({ latest, raw }) => {
      const row = (raw as TaxExpenditureKpi).france.find((r) => r.year === latest!.year)!;
      return { lead: `${billions(latest!.value)} en ${row.year},`, rest: `répartis sur ${fmtNumber(row.count)} dispositifs.` };
    },
    visual: (view) => {
      const { year, points, first } = read(view);
      const columns = points.map((p) => ({ label: String(p.x), value: p.y, text: fmtValue(p.y, "eur_bn"), on: p.x === year, dashed: !!p.note }));
      const top = columns.reduce((a, b) => (b.value > a.value ? b : a));
      const [last, projected] = [columns.find((c) => c.on)!, columns.filter((c) => c.dashed)];
      return {
        kind: "columns", columns,
        alt: `${fmtValue(first.y, "eur_bn")} en ${first.x}, ${last.text} en ${last.label}.`,
        note: `En bleu\u00a0: ${last.text} en ${last.label}. Le plus haut\u00a0: ${top.text} en ${top.label}.${projected.length ? ` En pointillé\u00a0: projections pour ${yearsFr(projected.map((c) => Number(c.label)))}.` : ""}`,
      };
    },
    chartTitle: "Recettes non perçues, en milliards d’euros courants",
    unit: "eur_bn",
    of: "",
    references: ["tenYearsAgo", "perCapita"],
    yardstick: null, // its amounts include inflation, so ten years earlier is not comparable
    limits: "C’est une estimation des recettes auxquelles l’État renonce. Supprimer un dispositif ne rapporterait pas forcément le même montant. Les milliards d’euros ne sont pas corrigés de l’inflation.",
    source: "Sources\u00a0: Global Tax Expenditures Database, et INSEE pour le montant par habitant.",
  },
  {
    kpiId: "sustainability",
    slug: "depense-t-on-plus-qu-on-ne-recoit",
    views: ["dou"],
    streams: ["dette"],
    question: "L’État et les administrations dépensent-ils plus qu’ils ne reçoivent\u00a0?",
    answer: (view) => {
      const { year, value, first, points } = read(view);
      const gap = fmtPercent(Math.abs(value));
      if (value >= 0) return { lead: `Non\u00a0: en ${year}, ils ont reçu plus qu’ils n’ont dépensé.`, rest: `L’écart atteint ${gap} du PIB.` };
      const deficits = points.filter((p) => p.y < 0).length;
      return {
        lead: `Oui, ${deficits === points.length ? "chaque année" : `${deficits} années sur ${points.length}`} depuis ${first.x}.`,
        rest: `En ${year}, l’écart atteint ${gap} du PIB.`,
      };
    },
    visual: (view) => {
      const { year, value, first, points } = read(view);
      const low = points.reduce((a, b) => (b.y < a.y ? b : a));
      return {
        kind: "columns",
        columns: points.map((p) => ({ label: String(p.x), value: p.y, text: fmtPercent(p.y), on: p.x === year })),
        alt: `Solde public, en % du PIB\u00a0: ${fmtPercent(first.y)} en ${first.x}, ${fmtPercent(value)} en ${year}.`,
        note: `Sous la ligne\u00a0: les administrations dépensent plus qu’elles ne reçoivent. Le plus bas\u00a0: ${fmtPercent(low.y)} du PIB en ${low.x}.`,
      };
    },
    chartTitle: "Recettes moins dépenses des administrations publiques, en % du PIB",
    unit: "percent",
    of: "du PIB",
    references: ["tenYearsAgo", "average", "debtPerCapita"],
    limits: "Il ne dit pas si l’argent emprunté a payé des investissements ou des dépenses courantes.",
    source: "Sources\u00a0: INSEE pour la France, OCDE pour les autres pays.",
  },
  {
    kpiId: "deficit_subsector",
    slug: "d-ou-vient-le-deficit",
    views: ["dou"],
    streams: [],
    question: "D’où vient le déficit\u00a0?",
    answer: (view) => {
      const { year, parts, total, allDeficits } = balances(view);
      if (allDeficits) return {
        lead: `En ${year}, ${fmtNumber(Math.abs(parts[0]))} des ${billions(total)} de déficit`, rest: "viennent de l’État et de ses organismes.",
      };
      const [central, local, social, all] = [...parts, total].map((v) =>
        (Math.round(v) === 0 ? "un solde proche de zéro" : `un ${v < 0 ? "déficit" : "excédent"} de ${billions(v)}`));
      return {
        lead: `En ${year}, l’État et ses organismes ont ${central}.`,
        rest: `Les collectivités locales ont ${local}, la Sécurité sociale ${social}, et l’ensemble ${all}.`,
      };
    },
    visual: (view) => {
      const { year, parts, allDeficits } = balances(view);
      const rows = parts.map((v, i) => ({ label: SUBSECTORS[i], value: v, on: i === 0, text: fmtAxis(v, "eur_bn") }));
      const alt = `Solde en ${year}. ${rows.map((r) => `${r.label}\u00a0: ${r.text}`).join(", ")}.`;
      return allDeficits ? { kind: "parts", parts: rows, alt }
        : { kind: "columns", columns: rows, alt, note: "Au-dessus de la ligne\u00a0: un excédent. En dessous\u00a0: un déficit." };
    },
    chartTitle: "Solde de chaque type d’administration, en milliards d’euros",
    unit: "percent",
    figure: (v) => fmtAxis(v, "percent"),
    of: "du PIB, pour l’État",
    references: ["latest", "tenYearsAgo"],
    yardstick: null,
    limits: "L’État finance une partie des deux autres\u00a0: son déficit reflète donc aussi leurs dépenses.",
    source: "Source\u00a0: Eurostat.",
  },
  {
    kpiId: "forecast_errors",
    slug: "le-deficit-etait-il-prevu",
    views: ["dou"],
    streams: [],
    question: "Le déficit était-il prévu\u00a0?",
    answer: (view) => {
      const { first, points } = read(view);
      return {
        lead: `Entre ${first.x} et ${points.at(-1)!.x}, il a dépassé la prévision ${points.filter((p) => p.y < 0).length} années sur ${points.length}.`,
      };
    },
    visual: (view) => {
      const { points } = read(view);
      const missing = (view.raw as ForecastErrorsKpi).missing_plans;
      const columns: Column[] = [
        ...points.map((p) => ({ label: String(p.x), value: p.y, text: fmtValue(p.y, "pp"), on: p.y < 0 })),
        ...missing.map((year) => ({ label: String(year), value: null, text: "" })),
      ].sort((a, b) => Number(a.label) - Number(b.label));
      return {
        kind: "columns", columns,
        alt: `Déficit plus élevé que prévu ${points.filter((p) => p.y < 0).length} années sur ${points.length}. Dernier écart\u00a0: ${fmtValue(points.at(-1)!.y, "pp")} de PIB en ${points.at(-1)!.x}.`,
        note: `En bleu, sous la ligne\u00a0: déficit plus élevé que prévu.${missing.length ? ` Sans prévision dans notre source\u00a0: ${yearsFr(missing)}.` : ""}`,
      };
    },
    chartTitle: "Écart entre le solde public constaté et le solde prévu, en points de PIB",
    unit: "pp",
    of: "de PIB",
    references: [],
    yardstick: () => "Repère\u00a0: la prévision du gouvernement lui-même.",
    limits: "Certaines prévisions datent d’avril, d’autres d’octobre\u00a0: elles ne sont pas aussi difficiles à faire. Les crises pèsent lourd dans ces écarts.",
    source: "Sources\u00a0: Eurostat et INSEE.",
  },

  // ---- Qui il paie
  {
    kpiId: "overhead_rate",
    slug: "quelle-part-de-la-depense-paie-les-agents-publics",
    views: ["qui"],
    streams: [],
    question: "Quelle part de la dépense sert à payer les agents publics\u00a0?",
    answer: (view) => {
      const { year, value, first } = read(view);
      return { lead: `${per100(value)} en ${year},`, rest: `contre ${euros(first.y)} en ${first.x}.` };
    },
    visual: (view) => {
      const { year, value, first } = read(view);
      return {
        kind: "bars", outOf: 100, rows: [{ label: String(year), value, text: euros(value), on: true, tick: first.y }],
        alt: `${per100(value)} en ${year}, ${euros(first.y)} en ${first.x}.`,
        note: `Le trait vertical marque le niveau de ${first.x}\u00a0: ${euros(first.y)}.`,
      };
    },
    chartTitle: "Rémunération des agents publics, en € pour 100\u00a0€ de dépense publique",
    unit: "per100",
    of: "sur 100\u00a0€",
    references: ["tenYearsAgo", "average"],
    limits: "Il couvre tous les agents publics, dont les enseignants, les soignants, les policiers et les militaires. La part peut baisser alors que le montant en euros augmente.",
    source: "Sources\u00a0: INSEE pour la France, OCDE pour les autres pays.",
  },
  {
    kpiId: "public_employment",
    slug: "combien-de-personnes-travaillent-pour-le-public",
    views: ["qui"],
    streams: [],
    question: "Combien de personnes travaillent pour le public\u00a0?",
    answer: (view) => {
      const { year, value, first } = read(view);
      return { lead: `${fmtNumber(value)} travailleurs sur 100 en ${year}.`, rest: `Ils étaient ${fmtNumber(first.y)} en ${first.x}.` };
    },
    visual: (view) => {
      const { year, value } = read(view);
      const peers = (view.peers ?? []).flatMap((s) => { const p = at(s.points, year); return p ? [{ label: s.label, y: p.y }] : []; }).sort((a, b) => a.y - b.y);
      return {
        kind: "grid", total: 100, groups: [{ count: Math.round(value), tone: "on" }],
        alt: `${fmtNumber(value)} points sur 100 sont en bleu.`,
        note: peers.length > 1 ? `Parmi les pays comparés, de ${fmtNumber(peers[0].y)} (${peers[0].label}) à ${fmtNumber(peers.at(-1)!.y)} (${peers.at(-1)!.label}).` : undefined,
      };
    },
    chartTitle: "Personnes employées par les administrations publiques, sur 100 travailleurs",
    unit: "percent",
    figure: (v) => `${fmtNumber(v)} sur 100`,
    of: "travailleurs",
    references: ["tenYearsAgo"],
    limits: "Il couvre l’État, les collectivités locales, les hôpitaux publics et la Sécurité sociale. Les pays n’organisent pas ces services de la même façon\u00a0: certains les confient à des entreprises ou à des associations.",
    source: "Source\u00a0: OCDE.",
  },
  {
    kpiId: "admin_overhead",
    slug: "combien-coutent-les-salaires-de-l-administration",
    views: ["qui"],
    streams: ["administration"],
    question: "Combien coûtent les salaires de l’administration générale\u00a0?",
    answer: (view) => {
      const { year, value, first } = read(view);
      const average = at(view.comparison?.points, year);
      const same = average && compare(value, average.y, 2) === "autant";
      return {
        lead: `${per100(value)} de dépense publique en ${year},`,
        rest: [`contre ${euros(first.y)} en ${first.x}.`, same ? "C’est la moyenne européenne." : averageSentence(view)].filter(Boolean).join(" "),
      };
    },
    visual: "line",
    chartTitle: "Salaires de l’administration générale, en € pour 100\u00a0€ de dépense publique",
    unit: "per100",
    of: "sur 100\u00a0€",
    references: ["tenYearsAgo", "average"],
    limits: "Les enseignants, les soignants, les policiers et les militaires n’y sont pas comptés.",
    source: "Source\u00a0: Eurostat.",
  },
  {
    kpiId: "wage_ratio",
    slug: "que-pesent-les-salaires-publics-face-aux-salaires-prives",
    views: ["qui"],
    streams: [],
    question: "Que pèsent les salaires publics face aux salaires privés\u00a0?",
    answer: (view) => {
      const { year, value, first } = read(view);
      return {
        lead: `En ${year}, ${fmtEurHab(value)} de salaires publics pour 100\u00a0€ de salaires privés.`,
        rest: `C’était ${fmtEurHab(first.y)} en ${first.x}.`,
      };
    },
    visual: ({ latest }) => ({
      kind: "bars",
      rows: [
        { label: "Salaires publics", value: latest!.value, text: fmtEurHab(latest!.value), on: true },
        { label: "Salaires privés", value: 100, text: "100\u00a0€" },
      ],
      alt: `Salaires publics\u00a0: ${fmtEurHab(latest!.value)}. Salaires privés\u00a0: 100\u00a0€.`,
    }),
    chartTitle: "Total des salaires publics, en € pour 100\u00a0€ de salaires privés",
    unit: "per100",
    figure: fmtEurHab,
    of: "pour 100\u00a0€ de salaires privés",
    references: ["tenYearsAgo"],
    limits: "Il compare le total des salaires versés, pas ce que gagne une personne.",
    source: "Sources\u00a0: INSEE et Urssaf.",
  },

  // ---- Ce qu’il donne
  {
    kpiId: "performance",
    slug: "l-etat-atteint-il-ses-propres-objectifs",
    views: ["quoi"],
    streams: [],
    question: "L’État atteint-il ses propres objectifs\u00a0?",
    answer: (view) => {
      const { year, value } = read(view);
      const unreported = at(view.secondary!.series[3].points, year);
      return {
        lead: `${fmtNumber(value)} sur 100 en ${year}.`,
        rest: unreported && `Pour ${fmtNumber(unreported.y)} autres, le résultat n’est pas renseigné.`,
      };
    },
    visual: (view) => {
      const { year } = read(view);
      const tones = ["on", "outline", "sand", "empty"] as const;
      const groups = ["Atteints", "En progrès", "Sans progrès", "Non renseignés"].map((label, i) => ({
        label, tone: tones[i], count: Math.round(at(view.secondary!.series[i].points, year)?.y ?? 0),
      }));
      const sum = groups.reduce((total, g) => total + g.count, 0);
      return {
        kind: "grid", square: true, groups,
        alt: `Sur 100 objectifs\u00a0: ${groups.map((g) => `${g.label.toLowerCase()} ${g.count}`).join(", ")}.`,
        note: sum === 100 ? undefined : `Parts arrondies\u00a0: leur total est de ${sum}.`,
      };
    },
    chartTitle: "Résultat des objectifs suivis par l’État, sur 100",
    unit: "percent",
    figure: fmtNumber,
    of: "objectifs atteints sur 100",
    references: ["tenYearsAgo", "seriesStart"],
    yardstick: () => "Repère\u00a0: les objectifs que l’État s’est fixés.",
    limits: "L’administration fixe elle-même ses objectifs, et leur liste change chaque année.",
    source: "Source\u00a0: ministère de l’Économie et des Finances.",
  },
  {
    kpiId: "procurement_competition",
    slug: "combien-de-marches-publics-n-attirent-qu-une-seule-offre",
    views: ["quoi"],
    streams: [],
    question: "Combien de marchés publics n’attirent qu’une seule offre\u00a0?",
    answer: ({ latest }) => ({ lead: `Environ un sur ${NUMBERS[oneIn(latest!.value)]} en ${latest!.year} (${fmtPercent(latest!.value)}).` }),
    visual: ({ series, raw }) => {
      const { by_category: { year, rows } } = raw as ProcurementKpi;
      const bars = [{ label: "Tous les acheteurs", single_bid: at(series[0].points, year)?.y ?? null }, ...rows].flatMap(({ label, single_bid: v }, i) =>
        (v == null ? [] : [{ label, value: v, text: fmtPercent(v), on: i === 0 }]));
      return {
        kind: "bars", rows: bars, alt: `En ${year}. ${bars.map((b) => `${b.label}\u00a0: ${b.text}`).join(", ")}.`,
        note: `En ${year}. EPIC\u00a0: établissement public industriel et commercial.`,
      };
    },
    chartTitle: "Marchés n’ayant reçu qu’une offre, par type d’acheteur, en % des marchés mis en concurrence dont le nombre d’offres est connu",
    unit: "percent",
    of: "des marchés",
    references: ["seriesStart"],
    limits: "Une seule offre n’est pas la preuve d’un problème. Le nombre d’offres est inconnu pour une partie des marchés, et ceux passés sans mise en concurrence ne sont pas comptés.",
    source: "Source\u00a0: données essentielles de la commande publique, publiées par les acheteurs.",
  },
  {
    kpiId: "monthly_execution",
    slug: "ou-en-est-le-budget-de-l-etat-cette-annee",
    views: ["quoi"],
    streams: [],
    question: "Où en est le budget de l’État cette année\u00a0?",
    answer: ({ latest, series }) => {
      const [received, spent] = series.map((s) => known(s.points).at(-1)!.y / 1e9);
      return {
        lead: `${series[0].points.length > 1 ? "De janvier à" : "En"} ${latest!.year}, l’État a dépensé ${billions(spent)}`,
        rest: `et en a reçu ${fmtNumber(received)}.`,
      };
    },
    visual: ({ latest, series: [revenues, spending] }) => {
      const [received, spent] = [revenues, spending].map((s) => fmtValue(known(s.points).at(-1)!.y, "eur"));
      const gap = `Écart\u00a0: ${fmtValue(Math.abs(latest!.value), "eur")}`;
      const lines = [
        { points: spending.points, on: true, text: `Dépenses\u00a0: ${spent}` },
        { points: revenues.points, text: `Recettes\u00a0: ${received}` },
      ];
      const alt = `${lines.map((l) => l.text).join(". ")}. ${gap}.`;
      if (spending.points.length === 1) return { // January alone draws no line
        kind: "bars", alt, note: `${gap}.`,
        rows: [{ label: "Dépenses", s: spending, text: spent, on: true }, { label: "Recettes", s: revenues, text: received }]
          .map(({ s, ...row }) => ({ ...row, value: s.points[0].y! })),
      };
      return { kind: "lines", charts: [{ lines, gap }], alt, note: `Cumul depuis janvier, jusqu’en ${latest!.year}.` };
    },
    chartTitle: "Dépenses et recettes du budget général de l’État, cumulées depuis janvier, en milliards d’euros",
    unit: "eur",
    of: "",
    references: [],
    yardstick: null,
    limits: "C’est le budget de l’État seul, en cours d’année, et non le déficit public annuel. Les sommes reversées aux collectivités locales et à l’Union européenne ne sont pas comprises.",
    source: "Source\u00a0: ministère de l’Économie et des Finances.",
  },
];

// Every question of the site, in reading order. To add one, add an entry above.
export const QUESTIONS = ENTRIES.filter((q): q is Question => q.kpiId !== null);

// Those that have it first, then those that also have it.
const having = <T,>(id: T, read: (q: Question) => T[]) =>
  [...QUESTIONS.filter((q) => read(q)[0] === id), ...QUESTIONS.filter((q) => read(q).indexOf(id) > 0)];
export const questionsOf = (view: ViewId) => having(view, (q) => q.views);
export const questionsAbout = (id: StreamId) => having(id, (q) => q.streams);
export const questionForKpi = (kpiId?: string) => QUESTIONS.find((q) => q.kpiId === kpiId);
export const questionBySlug = (slug?: string) => QUESTIONS.find((q) => q.slug === slug);

// Up to two questions to look at next: about the same area, then from the same view, starting after
// this one and back to the first, so that every question is linked.
export function nextQuestions(q: Question, area?: Stream): Question[] {
  const after = (list: Question[]) => { const i = list.indexOf(q) + 1; return [...list.slice(i), ...list.slice(0, i)]; };
  const found = new Set([...(area ? after(questionsAbout(area.id)) : []), ...after(questionsOf(q.views[0]))]);
  found.delete(q);
  return [...found].slice(0, 2);
}

// The figure against its yardstick, written as the answer is unless `show` says otherwise.
export function verdictOf(q: Question, view: KpiView, show = q.figure ?? ((v: number) => fmtValue(v, q.unit))): string | undefined {
  return q.yardstick === undefined ? yardstick(view, show) : q.yardstick?.(view, show);
}

export interface ReferencePoint { label: string; value: string; of?: string }
export function referencesOf(question: Question, view: KpiView): ReferencePoint[] {
  const year = Number(view.latest!.year);
  const figure = (v: number) => ({ value: question.figure?.(v) ?? fmtValue(v, question.unit), of: question.of });
  if (!question.references.length) return []; // the KPI may have no series
  const { points } = view.series[0];
  const find: Record<Reference, () => ReferencePoint | undefined> = {
    latest: () => ({ label: `En ${year}`, ...figure(view.latest!.value) }),
    seriesStart: () => ({ label: `Au début de la série, en ${points[0].x}`, ...figure(points[0].y!) }),
    tenYearsAgo: () => {
      const then = at(points, year - 10);
      return then ? { label: `Dix ans plus tôt, en ${then.x}`, ...figure(then.y) } : undefined;
    },
    average: () => {
      const last = upTo(view.comparison?.points, year);
      return last ? { label: `${view.comparison!.label}, en ${last.x}`, ...figure(last.y) } : undefined;
    },
    perCapita: () => {
      const pc = view.perCapita;
      if (!pc?.latest) return undefined;
      const { value, unit, year: y } = pc.latest;
      const euros = pc.baseYear === y ? "" : ` (en euros ${pc.baseYear})`;
      return { label: `Par habitant, en ${y}${euros}`, value: fmtValue(value, unit) };
    },
    debtPerCapita: () => {
      const debt = known(view.perCapita?.blocks[1]?.series[0].points).at(-1);
      return debt && { label: `Dette publique par habitant, en ${debt.x}`, value: fmtValue(debt.y, "eur_hab") };
    },
  };
  return question.references.flatMap((key) => find[key]() ?? []);
}

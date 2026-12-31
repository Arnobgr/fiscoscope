import type {
  KpiView, ViewPoint, ViewSeries, Unit, RawPoint, StdSeriesKpi, SustainabilityKpi,
  OutcomesKpi, TaxExpenditureKpi, MonthlyKpi, PensionsKpi, DeficitSubsectorKpi, ForecastErrorsKpi,
  ProcurementKpi, ProcurementPoint, ProcurementRates,
  PerformanceKpi, PerfStatus, PerCapitaRaw, PerCapitaView, SecondaryBlock,
  LocalFinancesKpi, LocalEntity, SpendingBreakdownData, SpendingYear,
} from "./types";
import { fmtAxis, fmtContext, fmtNumber, fmtPercent, fmtValue } from "./format";
import { STREAMS, streamEffort } from "./streams";

export interface AdaptBase { slug: string; title: string; explainer: string; unit: Unit }

// Averages a payload may carry, with their on-screen labels. OECD_AVG is the
// unweighted mean of the 6 peers (never an OECD average); EU27_AVG and OECD_REP
// (Revenue Statistics "OECD average") are published by Eurostat / the OECD.
export const AVERAGES: [string, string][] = [
  ["OECD_AVG", "Moyenne des 6 pays"], ["EU27_AVG", "Moyenne UE à 27"], ["OECD_REP", "Moyenne OCDE"],
];
export const PEERS: [string, string][] = [
  ["DEU", "Allemagne"], ["ESP", "Espagne"], ["ITA", "Italie"],
  ["NLD", "Pays-Bas"], ["GBR", "Royaume-Uni"], ["SWE", "Suède"],
];
export const EUROSTAT_PEERS = PEERS.filter(([iso]) => iso !== "GBR"); // no UK in Eurostat

function yearPoints(rows: RawPoint[]): { x: number; y: number }[] {
  return rows.map((r) => ({ x: r.year, y: r.value }));
}
function franceSeries(rows: RawPoint[]): ViewSeries {
  return { id: "france", label: "France", role: "france", points: yearPoints(rows) };
}
function averageSeries(peers?: Record<string, RawPoint[]>): ViewSeries | undefined {
  const hit = AVERAGES.find(([key]) => peers?.[key]?.length);
  if (!hit) return undefined;
  const [key, label] = hit;
  return { id: key, label, role: "oecd", points: yearPoints(peers![key]) };
}
function peerSeries(peers?: Record<string, RawPoint[]>): ViewSeries[] {
  return PEERS.filter(([iso]) => peers?.[iso]?.length)
    .map(([iso, label]) => ({ id: iso, label, role: "peer" as const, points: yearPoints(peers![iso]) }));
}
function latestFrom(rows: RawPoint[], unit: Unit, given?: StdSeriesKpi["latest"]) {
  if (given) return { year: given.year, value: given.value, unit, yoy: given.yoy_change };
  if (rows.length === 0) return undefined;
  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const yoy = prev ? last.value - prev.value : undefined;
  return { year: last.year, value: last.value, unit, yoy };
}

function meta(raw: { source: string; methodology: string }) {
  return { source: raw.source, methodology: raw.methodology };
}

// "€ par habitant" view (roadmap 2.1): France only, constant euros of base_year.
// Each block lists [per_capita series key, line label]; the first line of the
// first block drives the headline figure.
type PerCapitaBlocks = { title: string; lines: [string, string][] }[];
export function perCapitaView(pc: PerCapitaRaw | undefined, ratioLabel: string, blocks: PerCapitaBlocks): PerCapitaView | undefined {
  if (!pc) return undefined;
  const out: SecondaryBlock[] = blocks.map((block, bi) => ({
    title: `${block.title}, en euros ${pc.base_year}`, unit: "eur_hab" as const,
    note: bi === 0
      ? `France seule : des euros par habitant ne se comparent pas d’un pays à l’autre sans corriger les écarts de prix ; la comparaison internationale se fait sur la vue « ${ratioLabel} ». Montants divisés par la population moyenne de l’année et convertis en euros ${pc.base_year} avec l’indice des prix à la consommation de l’INSEE, depuis 1996.`
      : undefined,
    series: block.lines.filter(([key]) => pc.series[key]?.length).map(([key, label], i) => ({
      id: key, label, role: i === 0 ? "france" as const : "secondary" as const, points: yearPoints(pc.series[key]),
    })),
  })).filter((block) => block.series.length > 0);
  const head = pc.series[blocks[0]?.lines[0]?.[0]] ?? [];
  if (out.length === 0 || head.length === 0) return undefined;
  return { label: `€ par habitant (euros ${pc.base_year})`, baseYear: pc.base_year, ratioLabel, blocks: out, latest: latestFrom(head, "eur_hab") };
}
export const withPerCapita = <R extends { per_capita?: PerCapitaRaw }>(
  adapt: (raw: R, b: AdaptBase) => KpiView, ratioLabel: string, blocks: PerCapitaBlocks,
) => (raw: R, b: AdaptBase): KpiView => ({ ...adapt(raw, b), perCapita: perCapitaView(raw.per_capita, ratioLabel, blocks) });

export function adaptStandard(raw: StdSeriesKpi, b: AdaptBase): KpiView {
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: b.unit, xKind: "year",
    series: [franceSeries(raw.france)],
    comparison: averageSeries(raw.peers),
    peers: peerSeries(raw.peers),
    latest: latestFrom(raw.france, b.unit, raw.latest),
    context: fmtContext(raw.context, b.unit),
    ...meta(raw),
  };
}

export function adaptSustainability(raw: SustainabilityKpi, b: AdaptBase): KpiView {
  const deficitPeers = raw.peers?.deficit;
  const debtPeers = raw.peers?.debt;
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: "percent", xKind: "year",
    series: [franceSeries(raw.france)],
    comparison: averageSeries(deficitPeers),
    peers: peerSeries(deficitPeers),
    secondary: {
      title: "Dette publique (Maastricht, % du PIB)", unit: "percent",
      series: [franceSeries(raw.debt.france)],
      comparison: averageSeries(debtPeers),
      peers: peerSeries(debtPeers),
    },
    panels: raw.debt_holders ? [{
      title: "Qui détient la dette ? (% du PIB)", unit: "percent1",
      note: "Ventilation publiée par Eurostat depuis 2020. « Autres résidents » : banques, assurances, fonds, ménages…",
      series: [
        { id: "non_residents", label: "Non-résidents", role: "france", points: yearPoints(raw.debt_holders.france.non_residents) },
        { id: "central_bank", label: "Banque de France", role: "secondary", points: yearPoints(raw.debt_holders.france.central_bank) },
        { id: "other_residents", label: "Autres résidents", role: "secondary", points: yearPoints(raw.debt_holders.france.other_residents) },
      ],
    }] : undefined,
    perCapita: perCapitaView(raw.per_capita, "% du PIB", [
      { title: "Solde public par habitant", lines: [["deficit", "France"]] },
      { title: "Dette publique par habitant", lines: [["debt", "France"]] },
    ]),
    latest: latestFrom(raw.france, "percent", raw.latest),
    context: fmtContext(raw.context, "percent", raw.france[raw.france.length - 1]),
    ...meta(raw),
  };
}

export function adaptPensions(raw: PensionsKpi, b: AdaptBase): KpiView {
  return {
    ...adaptStandard(raw, b),
    secondary: {
      title: "Dépenses de vieillesse (% du PIB)", unit: "percent1",
      series: [franceSeries(raw.pct_gdp.france)],
      comparison: averageSeries(raw.pct_gdp.peers),
      peers: peerSeries(raw.pct_gdp.peers),
    },
    perCapita: perCapitaView(raw.per_capita, "% de la dépense et du PIB", [
      { title: "Dépenses de vieillesse par habitant", lines: [["france", "France"]] },
    ]),
  };
}

const SUBSECTORS: [keyof DeficitSubsectorKpi["subsectors"], string][] = [
  ["central", "État et organismes centraux"], ["local", "Collectivités locales"],
  ["social_security", "Sécurité sociale"], ["total", "Ensemble des administrations"],
];
export function adaptDeficitSubsector(raw: DeficitSubsectorKpi, b: AdaptBase): KpiView {
  const lines = (field: "pct_gdp" | "eur_bn"): ViewSeries[] => SUBSECTORS.map(([key, label], i) => ({
    id: key, label, role: i === 0 ? "france" : "secondary", points: yearPoints(raw.subsectors[key][field]),
  }));
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: "percent1", xKind: "year",
    series: lines("pct_gdp"),
    secondary: { title: "En milliards d’euros courants", unit: "eur_bn", series: lines("eur_bn") },
    perCapita: perCapitaView(raw.per_capita, "% du PIB", [{ title: "Solde par habitant", lines: SUBSECTORS }]),
    latest: latestFrom(raw.france, "percent1", raw.latest),
    context: fmtContext(raw.context, "percent", raw.france[raw.france.length - 1]),
    ...meta(raw),
  };
}

// Roadmap 3.2. The planned / outturn chart spans all years, so a year without a
// plan is a visible gap (null); the headline lines span the error years only
// (trailing nulls would squeeze the card's sparkline).
export function adaptForecastErrors(raw: ForecastErrorsKpi, b: AdaptBase): KpiView {
  const years = [...new Set([...raw.planned, ...raw.outturn].map((p) => p.year))].sort((x, y) => x - y);
  const errorYears = raw.france.map((r) => r.year);
  type Row = RawPoint & { plan?: string };
  const line = (xs: number[], id: string, label: string, role: ViewSeries["role"], rows: Row[], keep?: (r: Row) => boolean): ViewSeries => {
    const at = new Map(rows.filter((r) => !keep || keep(r)).map((r) => [r.year, r.value]));
    return { id, label, role, points: xs.map((x) => ({ x, y: at.get(x) ?? null })) };
  };
  const october = (r: Row) => r.plan === "octobre";
  const pending = raw.planned.filter((p) => !raw.outturn.some((o) => o.year === p.year));
  const note = [
    "Prévision : notification d’avril de l’année, à défaut celle d’octobre. Constat : première estimation, notifiée au printemps suivant.",
    raw.missing_plans.length ? `Aucune prévision dans les notifications pour ${raw.missing_plans.join(", ")}.` : "",
    ...pending.map((p) => `${p.year} : prévision du gouvernement (notification d’${p.plan} ${p.year}), constat attendu au printemps ${p.year + 1}.`),
  ].filter(Boolean).join(" ");
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: "pp", xKind: "year",
    series: [
      line(errorYears, "france", "Écart constaté − prévu", "france", raw.france),
      line(errorYears, "october", "dont prévision d’octobre", "secondary", raw.france, october),
    ],
    secondary: {
      title: "Déficit prévu et constaté, en % du PIB", unit: "percent", note,
      series: [line(years, "planned", "Prévu", "france", raw.planned), line(years, "outturn", "Constaté", "secondary", raw.outturn)],
    },
    latest: latestFrom(raw.france, "pp", raw.latest ?? undefined),
    // A count, not a rank: "highest since…" on a forecast error would read as a verdict.
    context: `Déficit plus élevé que prévu ${raw.france.filter((r) => r.value < 0).length} années sur ${raw.france.length}.`,
    ...meta(raw),
  };
}

// Roadmap 5.1. Complete years form the main line (and the card's sparkline);
// provisional years (until 30 June N+1) are hollow points, never the headline (9.5.3 C).
function withProvisional(rows: ProcurementPoint[], id: string, label: string, note?: (r: ProcurementPoint) => string | undefined): ViewSeries[] {
  const point = (r: ProcurementPoint) => ({ x: r.year, y: r.value, note: note?.(r) });
  const current = rows.filter((r) => r.provisional);
  return [
    { id, label, role: "france", points: rows.filter((r) => !r.provisional).map(point) },
    ...(current.length ? [{
      id: "provisional", label: `${current.map((r) => r.year).join(" et ")} : données incomplètes, marchés en cours de publication`,
      role: "france" as const, points: rows.map((r) => (r.provisional ? point(r) : { x: r.year, y: null })),
    }] : []),
  ];
}
export function adaptProcurement(raw: ProcurementKpi, b: AdaptBase): KpiView {
  const filled = (fill?: number | null) => (fill != null ? `nombre d’offres connu pour ${fmtPercent(fill)} des marchés` : undefined);
  const pct = (v: number | null) => (v != null ? fmtPercent(v) : "—");
  const headline = raw.france.find((p) => p.year === raw.latest?.year);
  const fill = filled(headline?.fill_rate);
  const brk = raw.secondary.break;
  const columns = ["Une seule offre", "Nombre d’offres connu", "Marchés avec nombre d’offres connu", "Sans publicité ni mise en concurrence"];
  const cells = (r: ProcurementRates) => [pct(r.single_bid), pct(r.fill_rate), fmtNumber(r.n), pct(r.no_competition)];
  // The national value of the tables' year heads both tables, as reference (9.5.5).
  const ref = raw.france.find((p) => p.year === raw.by_category.year);
  const refNoComp = raw.secondary.no_competition.find((p) => p.year === raw.by_category.year);
  const reference = ref && refNoComp
    ? [["France entière", pct(ref.value), pct(ref.fill_rate ?? null), fmtNumber(ref.n), pct(refNoComp.value)]] : [];
  const dep = raw.by_departement;
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: "percent", xKind: "year",
    series: withProvisional(raw.france, "france", "Une seule offre reçue", (r) => filled(r.fill_rate)),
    secondary: {
      title: "Marchés passés sans publicité ni mise en concurrence (% des marchés)", unit: "percent",
      note: brk.note,
      breaks: [{ x: brk.year, label: `${new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(new Date(brk.year, brk.month - 1))} ${brk.year} : seuil relevé` }],
      series: withProvisional(raw.secondary.no_competition, "no_competition", "Sans publicité ni mise en concurrence"),
    },
    tables: [
      {
        title: `Par catégorie d’acheteur, ${raw.by_category.year}`,
        note: "Catégories établies par la consolidation ; « Catégorie non renseignée » regroupe les acheteurs qu’elle n’a pas classés.",
        columns: ["Catégorie", ...columns],
        rows: [...reference, ...raw.by_category.rows.map((r) => [r.label, ...cells(r)])],
      },
      {
        title: `Par département de l’acheteur, ${dep.year}`,
        note: `— : moins de ${fmtNumber(dep.min_known)} marchés dont le nombre d’offres est connu, trop peu pour une part. Lieu de l’acheteur, pas du marché.`,
        columns: ["Département", ...columns],
        rows: [...reference, ...dep.rows.map((r) => [r.code ? `${r.code} ${r.name}` : r.name, ...cells(r)])],
      },
    ],
    latest: latestFrom(raw.france, "percent", raw.latest),
    context: [fmtContext(raw.context, "percent"), fill && `${fill[0].toUpperCase()}${fill.slice(1)} en ${headline!.year}.`]
      .filter(Boolean).join(" ") || undefined,
    ...meta(raw),
  };
}

// Attainment categories of the State's performance indicators, in the ministry's
// own terms. Shared by the KPI chart and the drill-down page.
export const PERFORMANCE_STATUS: Record<PerfStatus | "unassessed", string> = {
  met: "Cible atteinte",
  improved: "Cible non atteinte, en amélioration",
  not_improved: "Cible non atteinte, sans amélioration",
  not_reported: "Résultat non renseigné",
  not_retained: "Indicateur non retenu",
  unassessed: "Non évalué",
};
const PERFORMANCE_LINES = ["met", "improved", "not_improved", "not_reported"] as const;
export function adaptPerformance(raw: PerformanceKpi, b: AdaptBase): KpiView {
  const years = raw.detail_years;
  const unreported = raw.categories.not_reported.find((r) => r.year === raw.latest?.year);
  return {
    ...adaptStandard(raw, b),
    context: unreported && `Résultat non renseigné pour ${fmtAxis(unreported.value, "percent")} des indicateurs.`,
    series: [{ id: "france", label: PERFORMANCE_STATUS.met, role: "france", points: yearPoints(raw.france) }],
    secondary: {
      title: "Répartition des indicateurs (% du total)", unit: "percent",
      note: "Les indicateurs « non retenus » par le ministère sont exclus du total.",
      series: PERFORMANCE_LINES.map((key, i) => ({
        id: key, label: PERFORMANCE_STATUS[key], role: i === 0 ? "france" as const : "secondary" as const,
        points: yearPoints(raw.categories[key]),
      })),
    },
    drilldown: years.length
      ? { to: "/performance", label: `Voir chaque indicateur : cible, résultat, mission par mission (${years[0]}–${years[years.length - 1]})` }
      : undefined,
  };
}

export function adaptOutcomes(raw: OutcomesKpi, b: AdaptBase): KpiView {
  const spend = raw.health.spend_pct_gdp;
  const life = raw.health.life_expectancy_years;
  const lifeBlock: SecondaryBlock = {
    title: "Espérance de vie à la naissance", unit: "years",
    series: [{ id: "life_exp", label: "Espérance de vie", role: "secondary", points: yearPoints(life) }],
  };
  const perCapita = perCapitaView(raw.per_capita, "% du PIB", [
    { title: "Dépenses publiques de santé par habitant", lines: [["france", "France"]] },
  ]);
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: "percent1", xKind: "year",
    series: [{ id: "health_spend", label: "Dépenses de santé (% du PIB)", role: "france", points: yearPoints(spend) }],
    secondary: lifeBlock,
    // Life expectancy stays next to the spending in either view.
    perCapita: perCapita && { ...perCapita, blocks: [...perCapita.blocks, lifeBlock] },
    latest: latestFrom(spend, "percent1"),
    context: fmtContext(raw.context, "percent"),
    ...meta(raw),
  };
}

// GTED's latest years are projections: drawn, labelled in the tooltip, never the headline
// (as the backend's context sentence; same rule as provisional procurement years).
const PROJECTION_NOTE = "projection GTED";
export function adaptTaxExpenditure(raw: TaxExpenditureKpi, b: AdaptBase): KpiView {
  const projected = new Set(raw.france.filter((r) => r.projection).map((r) => r.year));
  const mark = (p: ViewPoint): ViewPoint => (projected.has(p.x as number) ? { ...p, note: PROJECTION_NOTE } : p);
  const points = raw.france.map((r) => mark({ x: r.year, y: r.total_cost_eur_bn }));
  const rows = raw.france.filter((r) => !r.projection);
  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const perCapita = perCapitaView(raw.per_capita, "Md€ courants", [
    { title: "Coût des dépenses fiscales par habitant", lines: [["france", "France"]] },
  ]);
  if (perCapita) {
    perCapita.blocks[0].series[0].points = perCapita.blocks[0].series[0].points.map(mark);
    perCapita.latest = latestFrom(raw.per_capita!.series.france.filter((p) => !projected.has(p.year)), "eur_hab");
  }
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: "eur_bn", xKind: "year",
    series: [{ id: "tax_cost", label: "Coût des dépenses fiscales", role: "france", points }],
    perCapita,
    latest: last
      ? { year: last.year, value: last.total_cost_eur_bn, unit: "eur_bn",
          yoy: last.yoy_change_pct ?? (prev ? ((last.total_cost_eur_bn - prev.total_cost_eur_bn) / prev.total_cost_eur_bn) * 100 : undefined) }
      : undefined,
    context: fmtContext(raw.context, "eur_bn"),
    ...meta(raw),
  };
}

// "2026-09" → "septembre 2026"
export function monthFr(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(y, m - 1));
}
export function adaptMonthly(raw: MonthlyKpi, b: AdaptBase): KpiView {
  const months = raw.revenues.months;
  const toPoints = (vals: number[]) => months.map((m, i) => ({ x: m, y: vals[i] }));
  const lastIdx = months.length - 1;
  return {
    slug: b.slug, apiId: `kpi_${b.slug}`, title: b.title, explainer: b.explainer,
    unit: "eur", xKind: "month",
    series: [
      { id: "revenues", label: "Recettes (cumul, €)", role: "france", points: toPoints(raw.revenues.total as number[]) },
      { id: "spending", label: "Dépenses (cumul, €)", role: "secondary", points: toPoints(raw.spending.total as number[]) },
    ],
    // No year-on-year figure: the payload has the change in revenue and in spending, not in
    // the balance shown here, and a revenue change beside a deficit reads as the deficit's.
    latest: { year: monthFr(raw.last_month), value: (raw.balance.cumulative as number[])[lastIdx], unit: "eur" },
    context: `${fmtValue((raw.revenues.total as number[])[lastIdx], "eur")} de recettes et ${fmtValue((raw.spending.total as number[])[lastIdx], "eur")} de dépenses depuis janvier.`,
    notice: raw.discrepancies?.map((d) =>
      `Pour ${monthFr(d.month)}, le total des recettes publié par le ministère (${fmtValue(d.published, "eur")}) ne correspond pas à la somme de ses propres lignes (${fmtValue(d.computed, "eur")}). Nous affichons cette somme.`,
    ).join(" ") || undefined,
    ...meta(raw),
  };
}

// ---- Education: two KPIs read from the payload of "Où vont 1 000 €".
const EDUCATION = STREAMS.find((s) => s.id === "education")!;
export function adaptEducationEffort(raw: SpendingBreakdownData, b: AdaptBase): KpiView {
  const effort = (iso: string) => Object.keys(raw.years).sort().flatMap((year) => {
    const y = raw.years[year][iso], value = y && streamEffort(EDUCATION, y);
    return value == null ? [] : [{ year: Number(year), value, provisional: y.provisional }];
  });
  const line = (rows: ReturnType<typeof effort>): ViewPoint[] =>
    rows.map((r) => ({ x: r.year, y: r.value, ...(r.provisional && { note: "provisoire" }) }));
  const france = effort("FRA"), europe = effort("EU27_AVG");
  const latest = latestFrom(france, b.unit)!;
  const then = france.find((r) => r.year === latest.year - 10);
  return {
    slug: b.slug, apiId: "spending_breakdown", title: b.title, explainer: b.explainer,
    unit: b.unit, xKind: "year",
    series: [{ id: "france", label: "France", role: "france", points: line(france) }],
    comparison: europe.length ? { id: "EU27_AVG", label: "Moyenne UE à 27", role: "oecd", points: line(europe) } : undefined,
    latest,
    context: then && fmtContext({ change_10y: { from_year: then.year, change: latest.value - then.value } }, "percent"),
    ...meta(raw),
  };
}

const LEVELS = [
  { id: "secondary", label: "Collège et lycée", codes: ["GF0902"] },
  { id: "primary", label: "Maternelle et primaire", codes: ["GF0901"] },
  { id: "services", label: "Services annexes (cantines, transports…)", codes: ["GF0906"] },
  { id: "higher", label: "Enseignement supérieur", codes: ["GF0904"] },
  { id: "other", label: "Autres", codes: ["GF0903", "GF0905", "GF0907", "GF0908"] },
] as const;
export type LevelId = (typeof LEVELS)[number]["id"];
// Each level in % of the spending on education, in the last year that is split by level.
export function educationLevels({ years }: SpendingBreakdownData) {
  const isSplit = (y?: SpendingYear) => !!y && "GF0902" in y.values;
  const year = Object.keys(years).filter((y) => isSplit(years[y].FRA)).sort().at(-1)!;
  const { FRA: france, EU27_AVG: europe } = years[year];
  const share = ({ values }: SpendingYear, codes: readonly string[]) =>
    (codes.reduce((sum, code) => sum + (values[code]?.[0] ?? 0), 0) / values.GF09[0]) * 100; // zero amounts are absent
  const rows = LEVELS.map(({ id, label, codes }) => (
    { id, label, france: share(france, codes), average: isSplit(europe) ? share(europe, codes) : undefined }));
  const provisional = [france.provisional && "la France", isSplit(europe) && europe.provisional && "l’UE à 27"].filter(Boolean);
  return { year: Number(year), rows, provisional: provisional.length ? ` Données provisoires pour ${provisional.join(" et ")}.` : "" };
}
export function adaptEducationLevels(raw: SpendingBreakdownData, b: AdaptBase): KpiView {
  const { year, rows, provisional } = educationLevels(raw);
  const [secondary, primary] = rows;
  return {
    slug: b.slug, apiId: "spending_breakdown", title: b.title, explainer: b.explainer,
    unit: "percent", xKind: "year",
    series: [], // a single year: a table, no curve
    tables: [{
      title: `Dépense d’éducation par niveau, ${year} (% du total)`,
      note: `L’enseignement supérieur est à comparer avec prudence\u00a0: la recherche universitaire n’est pas toujours comptée ici.${provisional}`,
      columns: ["Niveau", "France", "Moyenne UE à 27"],
      rows: rows.map((r) => [r.label, fmtPercent(r.france), r.average === undefined ? "n.d." : fmtPercent(r.average)]),
    }],
    latest: { year, value: secondary.france, unit: "percent" },
    context: `${primary.label}\u00a0: ${fmtPercent(primary.france)}.`,
    ...meta(raw),
  };
}

// ---- Local finances (roadmap 4.3): one territory's own series, no comparison.
const LOCAL_NOTES: Record<string, string> = {
  debt: "Dette restant à rembourser au 31 décembre.",
  capex: "Investissements réalisés par la collectivité elle-même (travaux, équipements), hors subventions versées à d’autres.",
  gross_savings: "Recettes de fonctionnement moins dépenses de fonctionnement : ce qui reste pour investir et rembourser la dette.",
  taxes: "Depuis 2021, comprend une part de la TVA nationale versée à la place de la plupart des impôts locaux : une plus petite part de ces recettes est votée localement.",
  debt_annuity: "Capital de la dette remboursé et intérêts payés dans l’année.",
};
export const yearsFr = (years: number[]) => new Intl.ListFormat("fr", { type: "conjunction" }).format(years.map(String));

export function localBlocks(raw: LocalFinancesKpi, e: LocalEntity): SecondaryBlock[] {
  const line = (id: string, points: ViewSeries["points"]): ViewSeries[] => [{ id, label: e.name, role: "france", points }];
  const negative = e.debt_years.filter((d) => d.negative_savings).map((d) => d.year);
  return [
    {
      title: "Durée de désendettement, en années", unit: "years",
      series: line("debt_years", e.debt_years.map((d) => ({ x: d.year, y: d.value }))),
      note: negative.length ? `Épargne brute négative en ${yearsFr(negative)} : durée non calculée.` : undefined,
    },
    ...raw.aggregates.map((a) => ({
      title: `${a.label}, en euros ${raw.base_year} par habitant`, unit: "eur_hab" as const,
      series: line(a.id, yearPoints(e.series[a.id] ?? [])), note: LOCAL_NOTES[a.id],
    })),
  ];
}

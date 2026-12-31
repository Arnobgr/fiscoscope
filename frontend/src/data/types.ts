// ---- Raw JSON (as served by the backend) -------------------------------
export interface RawPoint { year: number; value: number; source?: string }
// € per inhabitant in constant euros of base_year, France only (roadmap 2.1).
export interface PerCapitaRaw { base_year: number; series: Record<string, RawPoint[]> }
// Notable facts about the latest France value, computed by the processors (roadmap 2.4).
export interface ContextFacts {
  history?: { direction: "high" | "low"; since: number; record: boolean };
  peers?: { year: number; position: "highest" | "lowest"; of: number };
  change_10y?: { from_year: number; change: number };
}
export interface StdSeriesKpi {            // overhead, admin_overhead, friction, productive, debt_service, pension_investment, wage_ratio
  kpi_id: string; kpi_name: string; description: string; unit: string;
  source: string; methodology: string; last_updated: string;
  france: RawPoint[];
  peers?: Record<string, RawPoint[]>;      // ISO3 country keys + at most one average (OECD_AVG, EU27_AVG or OECD_REP)
  latest?: { year: number; value: number; yoy_change?: number };
  per_capita?: PerCapitaRaw;
  context?: ContextFacts;
}
// Roadmap 3.2: deficit forecast error (pp of GDP) per year; plan from the April
// notification, else the October one; years with an outturn but no plan listed.
type PlanLabel = "avril" | "octobre";
export interface ForecastErrorsKpi extends StdSeriesKpi {
  france: (RawPoint & { plan: PlanLabel })[];
  planned: (RawPoint & { plan: PlanLabel })[];
  outturn: RawPoint[];
  missing_plans: number[];
}
// Roadmap 5.1: single-bid share (excl. no-competition procedures) per year, its
// fill rate and sample; the current year is `provisional` (never the headline).
export interface ProcurementPoint extends RawPoint { fill_rate?: number | null; n: number; provisional?: boolean }
export interface ProcurementRates { single_bid: number | null; fill_rate: number | null; n: number; no_competition: number | null; contracts: number }
export interface ProcurementKpi extends StdSeriesKpi {
  france: ProcurementPoint[];
  secondary: { no_competition: ProcurementPoint[]; break: { year: number; month: number; note: string } };
  by_category: { year: number; rows: (ProcurementRates & { label: string })[] };
  by_departement: { year: number; min_known: number; rows: (ProcurementRates & { code: string | null; name: string; reason?: string })[] };
}
export interface SustainabilityKpi extends Omit<StdSeriesKpi, "peers"> {
  debt: { france: RawPoint[] };
  debt_holders?: { france: { non_residents: RawPoint[]; central_bank: RawPoint[]; other_residents: RawPoint[] } };
  peers?: { deficit?: Record<string, RawPoint[]>; debt?: Record<string, RawPoint[]> };
}
export interface PensionsKpi extends StdSeriesKpi {
  pct_gdp: { france: RawPoint[]; peers?: Record<string, RawPoint[]> };
}
export interface SubsectorSeries { pct_gdp: RawPoint[]; eur_bn: RawPoint[] }
export interface DeficitSubsectorKpi extends StdSeriesKpi {
  subsectors: { central: SubsectorSeries; local: SubsectorSeries; social_security: SubsectorSeries; total: SubsectorSeries };
}
export type PerfStatus = "met" | "improved" | "not_improved" | "not_reported" | "not_retained";
export type PerfCounts = Record<PerfStatus | "unassessed", number>;
export interface PerformanceKpi extends StdSeriesKpi {
  categories: Record<"met" | "improved" | "not_improved" | "not_reported", RawPoint[]>;
  detail_years: number[];
}
// performance_detail_YYYY.json — every sub-indicator of one RAP year, values as published.
export interface PerfRow {
  sub_indicator: string | null; unit: string | null;
  target: string | number | null; result: string | number | null;
  status: PerfStatus | null; comment: string | null;
}
export interface PerfIndicator { code: string | null; indicator: string; rows: PerfRow[] }
export interface PerfObjective { objective: string | null; indicators: PerfIndicator[] }
export interface PerfGroup { programme_code: number | null; programme: string | null; objectives: PerfObjective[] } // code null = mission-level indicators
export interface PerfMission { mission: string; counts: PerfCounts; groups: PerfGroup[] }
export interface PerformanceDetail { year: number; source: string; last_updated: string; counts: PerfCounts; missions: PerfMission[] }
export interface OutcomesKpi {
  kpi_id: string; kpi_name: string; description: string; unit: string;
  source: string; methodology: string; last_updated: string;
  health: { spend_pct_gdp: RawPoint[]; life_expectancy_years: RawPoint[] };
  education: null; peers: Record<string, never>;
  latest?: Record<string, unknown>;
  per_capita?: PerCapitaRaw;
  context?: ContextFacts;
}
export interface TaxExpRow {
  year: number; total_cost_eur_bn: number; count: number;
  projection: boolean; ratio_to_revenue_pct?: number; yoy_change_pct?: number;
}
export interface TaxExpenditureKpi {
  kpi_id: string; kpi_name: string; description: string; unit: string;
  source: string; methodology: string; last_updated: string;
  france: TaxExpRow[]; peers: Record<string, never>;
  latest?: Record<string, unknown>;
  per_capita?: PerCapitaRaw;
  context?: ContextFacts;
}
export interface MonthlyBlock { months: string[]; [series: string]: number[] | string[] }
export interface MonthlyKpi {
  kpi_id: string; year: number; last_month: string; last_updated: string;
  revenues: MonthlyBlock; spending: MonthlyBlock; balance: MonthlyBlock;
  yoy: { revenue_change_pct: number; spending_change_pct: number };
  source: string; methodology: string;
  // Months whose published revenue total is not the sum of its own lines (we show the sum).
  discrepancies?: { month: string; published: number; computed: number }[];
}
export interface Meta {
  last_run: string; pipeline_version: string; mode: string;
  output_files: string[]; sources: Record<string, unknown>;
}

// Local finances (roadmap 4.2): one file per level from the OFGL consolidated
// accounts; € per inhabitant in constant euros of base_year.
export interface LocalDebtYears { year: number; value: number | null; negative_savings?: boolean }
export interface LocalEntity {
  code: string; name: string; categ: string; first_year: number; note?: string;
  series: Record<string, RawPoint[]>;
  debt_years: LocalDebtYears[];       // value null when gross savings ≤ 0
}
export interface LocalFinancesKpi {
  level: "departements" | "regions"; kpi_name: string; source: string; methodology: string;
  last_updated: string; base_year: number;
  aggregates: { id: string; label: string }[];
  entities: LocalEntity[];
}

// "Où vont 1 000 €" (roadmap 2.2): spending per 1,000 € by COFOG code
// ("GF01" function, "GF0107" sub-function); codes with a zero amount are absent.
export interface SpendingYear {
  total_eur_bn: number;
  pct_gdp: number | null;
  borrowed: number | null;                   // € per 1,000 €; 0 = balanced or surplus
  provisional: boolean;
  values: Record<string, [number, number]>;  // [Md€, whole euros per 1,000 €]
}
export interface SpendingBreakdownData {
  source: string; methodology: string; last_updated: string;
  labels: Record<string, string>;
  years: Record<string, Record<string, SpendingYear> & { FRA: SpendingYear }>;
}

// ---- Normalized view model (what components consume) --------------------
export type Unit = "percent" | "percent1" | "pp" | "eur_bn" | "years" | "eur" | "eur_hab" | "ratio" | "mixed" | "per100"; // percent1: known to one decimal only; per100: a percentage written as euros out of 100 €
export type XKind = "year" | "month";
export interface ViewPoint { x: number | string; y: number | null; note?: string } // null: a gap in the line; note: shown in the tooltip
export interface ViewSeries { id: string; label: string; role: "france" | "oecd" | "peer" | "secondary"; points: ViewPoint[] }
export interface Break { x: number; label: string }  // a vertical marker on a chart (e.g. a legal threshold change)
export interface SecondaryBlock { title: string; unit: Unit; series: ViewSeries[]; comparison?: ViewSeries; peers?: ViewSeries[]; note?: string; breaks?: Break[] }
// A plain table of pre-formatted cells; each row's first cell is its header.
export interface TableBlock { title: string; note?: string; columns: string[]; rows: string[][] }
// Replaces the ratio charts when the reader picks "€ par habitant": France only.
export interface PerCapitaView {
  label: string;        // toggle label, e.g. "€ par habitant (euros 2025)"
  baseYear: number;     // the euros of that year
  ratioLabel: string;   // label of the default view, e.g. "% du PIB"
  blocks: SecondaryBlock[];
  latest?: LatestStat;
}
export interface LatestStat { year: number | string; value: number; unit: Unit; yoy?: number }
export interface KpiView {
  slug: string;            // route slug, e.g. "overhead_rate"
  apiId: string;           // file/api id, e.g. "kpi_overhead_rate"; several KPIs may read the same one
  title: string;           // French label (from registry)
  explainer: string;       // French explainer (from registry)
  unit: Unit;
  unitLabel?: string;      // what the figure is a share of, e.g. "% des recettes publiques" (from registry)
  xKind: XKind;
  series: ViewSeries[];        // primary chart series (france first)
  comparison?: ViewSeries;     // an average (6-country mean, EU27 or OECD — label says which); undefined when unavailable
  peers?: ViewSeries[];        // individual peer countries (role "peer"), fixed order
  secondary?: SecondaryBlock;  // e.g. debt (sustainability), life expectancy (outcomes)
  panels?: SecondaryBlock[];   // further detail charts below the secondary one (e.g. debt holders)
  drilldown?: { to: string; label: string }; // link to a dedicated detail page (e.g. performance indicators)
  perCapita?: PerCapitaView;   // alternative "€ par habitant" view of the page (roadmap 2.1)
  tables?: TableBlock[];       // tables below the charts (e.g. procurement by buyer category, roadmap 5.1)
  breaks?: Break[];            // markers on the chart drawing this view
  latest?: LatestStat;
  context?: string;            // one fact about the latest value, worded from ContextFacts (roadmap 2.4)
  notice?: string;             // a correction made to the published figures, always visible
  source: string;              // from JSON
  methodology: string;         // from JSON
  raw?: unknown;               // the payload itself, for the few figures the view leaves out
}

// ---- Visuals of the questions: plain shapes, drawn by components/questions/Visual ----
// `on` marks what the answer talks about (navy, or the colour of the area); everything else is sand.
export interface BarRow { label: string; value: number; text: string; on?: boolean; tick?: number }
export interface Column { label: string; value: number | null; text: string; on?: boolean; dashed?: boolean } // null: a missing year
export interface GridGroup { label?: string; count: number; tone: "on" | "outline" | "sand" | "empty" }
export interface VisualLine { text: string; points: ViewPoint[]; on?: boolean }
export type Visual = { alt: string; note?: string } & (
  | { kind: "bars"; rows: BarRow[]; outOf?: number }                 // outOf: each bar is a slice of that total
  | { kind: "columns"; columns: Column[] }                           // on either side of a zero line
  | { kind: "grid"; groups: GridGroup[]; total?: number; square?: boolean }
  | { kind: "lines"; charts: { lines: VisualLine[]; zoom?: boolean; gap?: string }[] } // zoom: the scale does not start at zero
  | { kind: "pairs"; rows: { label: string; france: number; average?: number; warning?: string }[] } // whole euros
  | { kind: "parts"; parts: { label: string; value: number; text: string }[] });

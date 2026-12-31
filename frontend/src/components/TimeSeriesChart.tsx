import { useState } from "react";
import {
  ResponsiveContainer, ComposedChart, LineChart, Area, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, ReferenceLine,
} from "recharts";
import type { KpiView, ViewSeries } from "../data/types";
import { fmtValue, fmtAxis } from "../data/format";

const COLORS: Record<ViewSeries["role"], string> = {
  france: "#0b1f4b", oecd: "#6d6a60", peer: "#A39E90", secondary: "#CC785C",
};
// Fixed per-series hues, none near France's navy: muted peer countries, then the
// lines of multi-series charts (deficit by sub-sector, debt holders).
const SERIES_COLORS: Record<string, string> = {
  DEU: "#5F8A78", ESP: "#B8894A", ITA: "#A06A5E", NLD: "#C08A9A", GBR: "#8A6C93", SWE: "#7D8A45",
  local: "#CC785C", social_security: "#5F8A78", total: "#8A6C93",
  central_bank: "#CC785C", other_residents: "#8A6C93",
  improved: "#5F8A78", not_improved: "#CC785C", not_reported: "#8A8576",
};

function merge(seriesList: ViewSeries[]): Record<string, number | string | null>[] {
  const byX = new Map<number | string, Record<string, number | string | null>>();
  for (const s of seriesList) {
    for (const p of s.points) {
      const row = byX.get(p.x) ?? { x: p.x };
      row[s.id] = p.y;
      if (p.note) row[`${s.id}__note`] = p.note;
      byX.set(p.x, row);
    }
  }
  return [...byX.values()].sort((a, b) => String(a.x).localeCompare(String(b.x)));
}

// `fill`: the area under France, in this colour. `compare` false: every comparison is shown, without the checkboxes.
export function TimeSeriesChart({ view, initial, fill, compare = true }: {
  view: Pick<KpiView, "unit" | "series" | "comparison" | "peers" | "breaks">; initial?: string[]; fill?: string; compare?: boolean;
}) {
  const options = [...(view.comparison ? [view.comparison] : []), ...(view.peers ?? [])];
  const [shown, setShown] = useState<Set<string>>(new Set(compare ? initial : options.map((s) => s.id)));
  const Chart = fill ? ComposedChart : LineChart;
  const toggle = (id: string) => setShown((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  // Comparisons first so France is drawn on top.
  const active = [...options.filter((s) => shown.has(s.id)), ...view.series];
  const data = merge(active);
  return (
    <div className="chart">
      {compare && options.length > 0 && (
        <fieldset className="chart__compare">
          <legend className="chart__compare-label">Comparer à</legend>
          {options.map((s) => (
            <label key={s.id} className="chart__toggle">
              <input type="checkbox" checked={shown.has(s.id)} onChange={() => toggle(s.id)} />
              {s.label}
            </label>
          ))}
        </fieldset>
      )}
      <div className="chart__plot">
        <ResponsiveContainer width="100%" height="100%">
          <Chart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D6" />
            <XAxis dataKey="x" />
            <YAxis width={76} tickFormatter={(v: number) => fmtAxis(v, view.unit)} />
            <Tooltip formatter={(v, _name, item) => {
              const note = item.payload?.[`${String(item.dataKey)}__note`];
              return note ? `${fmtValue(Number(v), view.unit)} (${note})` : fmtValue(Number(v), view.unit);
            }} />
            {view.breaks?.map((b) => (
              <ReferenceLine key={b.x} x={b.x} stroke="#8A8576" strokeDasharray="4 4"
                label={{ value: b.label, position: "insideTopRight", fill: "#4A4740", fontSize: 14 }} />
            ))}
            <Legend />
            {fill && <Area type="monotone" dataKey={view.series[0].id} fill={fill} fillOpacity={0.35} stroke="none"
              legendType="none" tooltipType="none" activeDot={false} isAnimationActive={false} />}
            {active.map((s) => {
              // A series with gaps (null values) keeps them visible and shows its
              // points, so a year standing alone after a gap is not lost.
              const gaps = s.points.some((p) => p.y == null);
              return <Line key={s.id} type="monotone" dataKey={s.id} name={s.label}
                stroke={SERIES_COLORS[s.id] ?? COLORS[s.role]}
                strokeWidth={s.role === "france" ? 2.5 : s.role === "peer" ? 1.25 : 1.75}
                strokeDasharray={s.role === "oecd" ? "6 4" : undefined}
                dot={gaps ? { r: 3 } : false} isAnimationActive={false} connectNulls={!gaps} />;
            })}
          </Chart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

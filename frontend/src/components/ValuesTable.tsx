import { monthFr } from "../data/adapters";
import { fmtValue } from "../data/format";
import type { KpiView } from "../data/types";
import "../styles/lens.css";

// Every value of a chart, newest first: France's series, then the average.
export function ValuesTable({ view }: { view: Pick<KpiView, "unit" | "series" | "comparison"> }) {
  const columns = [...view.series, ...(view.comparison ? [view.comparison] : [])];
  const periods = [...new Set(columns.flatMap((s) => s.points.map((p) => p.x)))].sort((a, b) => String(b).localeCompare(String(a)));
  return (
    <section>
      <h2 id="values-title">Toutes les valeurs</h2>
      <div className="values" role="region" aria-labelledby="values-title" tabIndex={0}>
        <table aria-labelledby="values-title">
          <thead>
            <tr><th scope="col">Période</th>{columns.map((s) => <th key={s.id} scope="col">{s.label}</th>)}</tr>
          </thead>
          <tbody>
            {periods.map((x) => (
              <tr key={x}>
                <th scope="row">{typeof x === "string" ? monthFr(x) : x}</th>
                {columns.map((s) => {
                  const p = s.points.find((p) => p.x === x);
                  return <td key={s.id}>{p?.y == null ? "n.d." : fmtValue(p.y, view.unit)}{p?.note && ` (${p.note})`}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

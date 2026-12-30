import type { KpiView } from "../data/types";
import { fmtHeadline, fmtYoy } from "../data/format";

export function StatCallout({ view }: { view: KpiView }) {
  if (!view.latest) return null;
  const { unit, value, year, yoy } = view.latest;
  const v = fmtHeadline(value, unit);
  const y = yoy != null ? fmtYoy(yoy, unit) : null;
  return (
    <div className="stat-callout">
      <span className="stat-callout__value">{v}</span>
      <span className="stat-callout__year">{unit === "eur_hab" ? "par habitant " : view.unitLabel ? `${view.unitLabel}, ` : ""}en {year}</span>
      {y && <span className="stat-callout__yoy" data-dir={y.dir}>
        {y.dir === "up" ? "▲" : y.dir === "down" ? "▼" : "▬"} {y.text} sur un an</span>}
      {view.context && <p data-testid="stat-context" className="stat-callout__context">{view.context}</p>}
    </div>
  );
}

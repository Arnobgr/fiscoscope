import type { KpiView } from "../data/types";
import { fmtHeadline, fmtYoy, yoySentiment } from "../data/format";

export function StatCallout({ view }: { view: KpiView }) {
  if (!view.latest) return null;
  const { unit, value, year, yoy } = view.latest;
  const v = fmtHeadline(value, unit);
  const y = yoy != null ? fmtYoy(yoy, unit) : null;
  const sentiment = y ? yoySentiment(y.dir, view.polarity) : "neutral";
  return (
    <div className="stat-callout">
      <span className="stat-callout__value">{v}</span>
      <span className="stat-callout__year">{unit === "eur_hab" ? "par habitant " : ""}en {year}</span>
      {y && <span className={`stat-callout__yoy yoy--${sentiment}`} data-dir={y.dir} data-sentiment={sentiment}>
        {y.dir === "up" ? "▲" : y.dir === "down" ? "▼" : "▬"} {y.text} sur un an</span>}
      {view.context && <p data-testid="stat-context" className="stat-callout__context">{view.context}</p>}
    </div>
  );
}

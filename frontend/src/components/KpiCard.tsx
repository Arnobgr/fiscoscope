import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import type { KpiView } from "../data/types";
import { questionForKpi, verdictOf } from "../data/questions";
import { AreaDots } from "./AreaDots";
import { Sparkline } from "./Sparkline";
import { fmtHeadline, fmtYoy } from "../data/format";

export function KpiCard({ view, index = 0 }: { view: KpiView; index?: number }) {
  const yoy = view.latest?.yoy != null ? fmtYoy(view.latest.yoy, view.latest.unit) : null;
  const question = questionForKpi(view.slug)!; // every KPI has one
  const verdict = verdictOf(question, view, (v) => fmtHeadline(v, view.unit)); // in the unit of the card's own figure
  const spark = view.series[0];
  return (
    <Link to={`/kpi/${view.slug}`} className="kpi-card" style={{ "--i": index } as CSSProperties}>
      <h3 className="kpi-card__title">{view.title}</h3>
      <div className="kpi-card__figure">
        {view.latest && (
          <span data-testid="kpi-latest" className="kpi-card__value">
            {fmtHeadline(view.latest.value, view.latest.unit)}
          </span>
        )}
        {yoy && (
          <span data-testid="kpi-yoy" data-dir={yoy.dir} className="kpi-card__yoy">
            <span className="kpi-card__yoy-glyph" aria-hidden="true">
              {yoy.dir === "up" ? "▲" : yoy.dir === "down" ? "▼" : "▬"}
            </span>
            {yoy.text}
          </span>
        )}
      </div>
      {view.unitLabel && <span className="kpi-card__unit">{view.unitLabel}</span>}
      {view.context && <span data-testid="kpi-context" className="kpi-card__context">{view.context}</span>}
      {spark?.points.length ? <Sparkline series={spark} /> : null}
      {view.latest && (
        <span className="kpi-card__asof">données jusqu’à {view.latest.year}</span>
      )}
      {verdict && <span className="kpi-card__verdict">{verdict}</span>}
      <AreaDots streams={question.streams} />
    </Link>
  );
}

export function KpiCardSkeleton() {
  return (
    <div className="kpi-card kpi-card--skeleton" aria-hidden="true">
      <div className="skeleton-line skeleton-line--title" />
      <div className="skeleton-line skeleton-line--value" />
      <div className="skeleton-line skeleton-line--spark" />
      <div className="skeleton-line skeleton-line--meta" />
    </div>
  );
}

export function KpiCardError({ title, onRetry, index = 0 }: { title: string; onRetry: () => void; index?: number }) {
  return (
    <div className="kpi-card kpi-card--error" style={{ "--i": index } as CSSProperties}>
      <h3 className="kpi-card__title">{title}</h3>
      <p className="kpi-card__error-text">Données momentanément indisponibles.</p>
      <button type="button" className="link-button" onClick={onRetry}>Réessayer</button>
    </div>
  );
}

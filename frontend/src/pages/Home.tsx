import { Link, useSearchParams } from "react-router-dom";
import { questionsOf } from "../data/questions";
import type { PerformanceKpi, SpendingBreakdownData, StdSeriesKpi } from "../data/types";
import { usePayload } from "../data/useData";
import { VIEWS, resultsView, sourceView, spendingView, staffView, type ViewContent } from "../data/views";
import { scaleLinks, type ViewId } from "../data/where";
import { LensPage } from "../components/lens/LensPage";
import { usePageTitle } from "../components/usePageTitle";

const SPENDING = "spending_breakdown";
const OWN: Partial<Record<ViewId, string>> = { qui: "kpi_overhead_rate", quoi: "kpi_performance" }; // the payload of one view

// Null while it loads; throws when a figure it needs is missing.
function contentOf(view: ViewId, spending: SpendingBreakdownData | null, own: unknown): ViewContent | null {
  if (view === "quoi") return own ? resultsView(own as PerformanceKpi) : null;
  if (!spending) return null;
  if (view === "qui") return own ? staffView(spending, own as StdSeriesKpi) : null;
  return view === "dou" ? sourceView(spending) : spendingView(spending);
}

export function Home() {
  usePageTitle("Où vont 1\u00a0000\u00a0€ d’argent public\u00a0?");
  const [params, setParams] = useSearchParams();
  const view = VIEWS.find((v) => v.id === params.get("vue"))?.id ?? "ou";
  const spending = usePayload<SpendingBreakdownData>(SPENDING);
  const own = usePayload<unknown>(OWN[view] ?? SPENDING);
  const down = [own, ...(view === "quoi" ? [] : [spending])].filter((payload) => payload.error);

  let content: ViewContent | null = null, failed = down.length > 0;
  try { content = contentOf(view, spending.data, own.data); } catch { failed = true; }

  return (
    <LensPage scene={content?.scene ?? null} loading={!content && !failed} scale={scaleLinks({ level: 1, view })}
      below={view === "ou" ? content && <Areas {...content} /> : (
        <ul className="next-list">
          {questionsOf(view).map((q) => <li key={q.slug}><Link to={`/questions/${q.slug}`}>{q.question}</Link></li>)}
        </ul>
      )}>
      <div className="views" role="group" aria-labelledby="views">
        <span id="views">L’argent public&nbsp;:</span>
        {VIEWS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={id === view}
            onClick={() => setParams(id === "ou" ? {} : { vue: id }, { replace: true })}>{label}</button>
        ))}
      </div>
      <h1>{content?.headline ?? "1\u00a0000\u00a0€ d’argent public"}</h1>
      {content?.text && <p className="lens-page__lead">{content.text}</p>}
      {failed && (
        <div className="state state--error">
          <p>Les données de cette vue n’ont pas pu être chargées.</p>
          {down.length > 0 && <button type="button" className="link-button" onClick={() => down.forEach((payload) => payload.retry())}>Réessayer</button>}
        </div>
      )}
    </LensPage>
  );
}

// On phones, where small groups have no room for their name.
function Areas({ scene }: ViewContent) {
  return (
    <section className="areas">
      <h2 id="areas">Les dix postes</h2>
      <ul aria-labelledby="areas">
        {scene.groups.map((g) => (
          <li key={g.id}>
            <Link to={g.to!}><i style={{ background: g.color, borderColor: g.edge }} /><span>{g.label}</span> <b>{g.amount}</b></Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

import { useParams, useSearchParams, Link } from "react-router-dom";
import { useKpiView } from "../data/useData";
import { bySlug } from "../data/registry";
import { questionForKpi } from "../data/questions";
import { TimeSeriesChart } from "../components/TimeSeriesChart";
import { StatCallout } from "../components/StatCallout";
import { MethodologyDisclosure } from "../components/MethodologyDisclosure";
import type { KpiView, SecondaryBlock, TableBlock } from "../data/types";
import { usePageTitle } from "../components/usePageTitle";

// ?vue=habitant switches to the "€ par habitant" view (roadmap 2.1), so the view can be linked.
const PER_CAPITA_PARAM = "habitant";

function Block({ view, block }: { view: KpiView; block: SecondaryBlock }) {
  return (
    <section className="kpi-detail__secondary">
      <h2>{block.title}</h2>
      {block.note && <p className="kpi-detail__note">{block.note}</p>}
      <TimeSeriesChart view={{ ...view, unit: block.unit, series: block.series,
        comparison: block.comparison, peers: block.peers, breaks: block.breaks,
        secondary: undefined, panels: undefined }} />
    </section>
  );
}

function Table({ table, index }: { table: TableBlock; index: number }) {
  const id = `kpi-table-${index}`;
  return (
    <section className="kpi-detail__secondary">
      <h2 id={id}>{table.title}</h2>
      {table.note && <p className="kpi-detail__note">{table.note}</p>}
      <div className="perf-table__scroll">
        <table className="perf-table" aria-labelledby={id}>
          <thead>
            <tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map(([head, ...cells]) => (
              <tr key={head} className="perf-table__row">
                <th scope="row">{head}</th>
                {cells.map((c, i) => (
                  <td key={table.columns[i + 1]} data-label={table.columns[i + 1]} className="perf-table__num">{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function KpiDetail() {
  const { slug = "" } = useParams();
  const title = bySlug(slug)?.title;
  usePageTitle(title);
  const { view, error } = useKpiView(slug);
  return (
    <article className="kpi-detail">
      <nav className="breadcrumb"><Link to="/indicateurs">← Tous les indicateurs</Link></nav>
      {title && <h1>{title}</h1>}
      {view ? <Detail view={view} />
        : <p className="state">{error ? "Cet indicateur n’a pas pu être chargé." : "Chargement…"}</p>}
    </article>
  );
}

function Detail({ view }: { view: KpiView }) {
  const question = questionForKpi(view.slug);
  const [params, setParams] = useSearchParams();
  const perCapita = params.get("vue") === PER_CAPITA_PARAM ? view.perCapita : undefined;
  const blocks = perCapita ? perCapita.blocks
    : [view.secondary, ...(view.panels ?? [])].filter((block): block is SecondaryBlock => !!block);
  return (
    <>
      <p className="kpi-detail__explainer">{view.explainer}</p>
      {question && <p className="kpi-detail__note">La question&nbsp;: <Link to={`/questions/${question.slug}`}>{question.question}</Link></p>}
      {view.perCapita && (
        <fieldset className="chart__compare kpi-detail__view">
          <legend className="chart__compare-label">Afficher</legend>
          {[[view.perCapita.ratioLabel, ""], [view.perCapita.label, PER_CAPITA_PARAM]].map(([label, value]) => (
            <label key={value} className="chart__toggle">
              <input type="radio" name="vue" checked={(perCapita ? PER_CAPITA_PARAM : "") === value}
                onChange={() => setParams((p) => { if (value) p.set("vue", value); else p.delete("vue"); return p; }, { replace: true })} />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      <StatCallout view={perCapita ? { ...view, latest: perCapita.latest, context: undefined } : view} />
      {view.notice && <p className="kpi-detail__note">{view.notice}</p>}
      {!perCapita && <TimeSeriesChart view={view} />}
      {view.drilldown && (
        <p className="kpi-detail__drilldown"><Link to={view.drilldown.to}>{view.drilldown.label} →</Link></p>
      )}
      {blocks.map((block) => <Block key={block.title} view={view} block={block} />)}
      {!perCapita && view.tables?.map((table, i) => <Table key={table.title} table={table} index={i} />)}
      <MethodologyDisclosure source={view.source} methodology={view.methodology} />
    </>
  );
}

import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useKpiView } from "../data/useData";
import { bySlug, type Entry } from "../data/registry";
import { questionForKpi } from "../data/questions";
import { scaleLinks, where, withArea } from "../data/where";
import { LensPage } from "../components/lens/LensPage";
import { TimeSeriesChart } from "../components/TimeSeriesChart";
import { StatCallout } from "../components/StatCallout";
import { MethodologyDisclosure } from "../components/MethodologyDisclosure";
import { ValuesTable } from "../components/ValuesTable";
import type { KpiView, SecondaryBlock, TableBlock } from "../data/types";
import { usePageTitle } from "../components/usePageTitle";
import { NotFound } from "./NotFound";

// ?vue=habitant switches to the "€ par habitant" view (roadmap 2.1), so the view can be linked.
const PER_CAPITA_PARAM = "habitant";

// The area under the curve is filled when there is only one.
function Chart({ view }: { view: KpiView | SecondaryBlock }) {
  return <TimeSeriesChart view={view} fill={view.series.length === 1 ? "var(--area)" : undefined} />;
}

function Block({ block }: { block: SecondaryBlock }) {
  return (
    <section>
      <h2>{block.title}</h2>
      {block.note && <p>{block.note}</p>}
      <Chart view={block} />
    </section>
  );
}

function Table({ table, index }: { table: TableBlock; index: number }) {
  const id = `kpi-table-${index}`;
  return (
    <section>
      <h2 id={id}>{table.title}</h2>
      {table.note && <p>{table.note}</p>}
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
  const entry = bySlug(slug);
  return entry ? <Page key={slug} entry={entry} /> : <NotFound />;
}

function Page({ entry: { slug, title } }: { entry: Entry }) {
  usePageTitle(title);
  const { pathname, search } = useLocation();
  const { area } = where(pathname, search);
  const [params, setParams] = useSearchParams();
  const { view, error, retry } = useKpiView(slug);
  const question = questionForKpi(slug);
  const perCapita = params.get("vue") === PER_CAPITA_PARAM ? view?.perCapita : undefined;
  const tableInLens = view?.series.length === 0 ? view.tables?.[0] : undefined; // no curve to draw
  const blocks = perCapita ? perCapita.blocks.slice(1) // the first one is in the lens
    : [view?.secondary, ...(view?.panels ?? [])].filter((block): block is SecondaryBlock => !!block);
  return (
    <LensPage scene={null} loading={!view && !error}
      scale={scaleLinks({ level: 4, view: area ? undefined : question?.views[0], area, question })}
      plate={view && (perCapita ? <Block block={perCapita.blocks[0]} /> : tableInLens ? <Table table={tableInLens} index={0} /> : <Chart view={view} />)}
      below={view && (
        <>
          <div className="lens-page__more">
            <p>{view.explainer}</p>
            {view.notice && <p className="lens-page__notice">{view.notice}</p>}
            {question && <p>La question&nbsp;: <Link to={withArea(`/questions/${question.slug}`, area)}>{question.question}</Link></p>}
            {view.drilldown && <p><Link to={view.drilldown.to}>{view.drilldown.label} →</Link></p>}
          </div>
          <div className="lens-page__sheet">
            {blocks.map((block) => <Block key={block.title} block={block} />)}
            {!perCapita && view.tables?.map((table, i) => table !== tableInLens && <Table key={table.title} table={table} index={i} />)}
            {!tableInLens && <ValuesTable view={perCapita ? perCapita.blocks[0] : view} />}
            <MethodologyDisclosure source={view.source} methodology={view.methodology} />
          </div>
        </>
      )}>
      <nav className="breadcrumb"><Link to="/indicateurs">← Tous les indicateurs</Link></nav>
      <h1>{title}</h1>
      {view ? (
        <>
          <StatCallout view={perCapita ? { ...view, latest: perCapita.latest, context: undefined } : view} />
          {view.perCapita && (
            <fieldset className="chart__compare">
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
        </>
      ) : error ? (
        <div className="state state--error">
          <p>Cet indicateur n’a pas pu être chargé.</p>
          <button type="button" className="link-button" onClick={retry}>Réessayer</button>
        </div>
      ) : <div className="skeleton-line" aria-hidden="true" />}
    </LensPage>
  );
}

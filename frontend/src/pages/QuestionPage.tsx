import { Link, useLocation, useParams } from "react-router-dom";
import { nextQuestions, questionBySlug, referencesOf, verdictOf, type Question } from "../data/questions";
import { fmtValue } from "../data/format";
import type { Stream } from "../data/streams";
import { useKpiView } from "../data/useData";
import type { KpiView } from "../data/types";
import { scaleLinks, where, withArea } from "../data/where";
import { LensPage } from "../components/lens/LensPage";
import { TimeSeriesChart } from "../components/TimeSeriesChart";
import { QuestionTitle } from "../components/questions/QuestionTitle";
import { VisualFigure } from "../components/questions/VisualFigure";
import { usePageTitle } from "../components/usePageTitle";
import { NotFound } from "./NotFound";
import "../styles/questions.css";

export function QuestionPage() {
  const { slug } = useParams();
  const question = questionBySlug(slug);
  return question ? <Page key={slug} question={question} /> : <NotFound />;
}

function Page({ question }: { question: Question }) {
  usePageTitle(question.question);
  const { pathname, search } = useLocation();
  const { area } = where(pathname, search);
  const { view, error, retry } = useKpiView(question.kpiId);
  const title = <QuestionTitle text={question.question} />;
  const answer = view && question.answer(view);
  const verdict = view && verdictOf(question, view);
  return (
    <LensPage scene={null} loading={!view && !error}
      scale={scaleLinks({ level: 3, view: area ? undefined : question.views[0], area, question })}
      plate={view && (
        <figure aria-labelledby="question-chart">
          <h2 id="question-chart">{question.chartTitle}</h2>
          {question.visual === "line" ? <LineChart question={question} view={view} />
            : <VisualFigure visual={question.visual(view)} />}
        </figure>
      )}
      below={
        <>
          <div className="lens-page__more">
            {view && <References question={question} view={view} area={area} />}
            <h2>À regarder ensuite</h2>
            <ul className="next-list">
              {nextQuestions(question, area).map((q) => (
                <li key={q.slug}>
                  <Link to={withArea(`/questions/${q.slug}`, area && q.streams.includes(area.id) ? area : undefined)}>{q.question}</Link>
                </li>
              ))}
            </ul>
          </div>
          <section className="lens-page__limits">
            <h2>Ce que ce chiffre ne dit pas</h2>
            <p>{question.limits}</p>
            <p>{question.source}</p>
          </section>
        </>
      }>
      <h1 className="is-answer">
        {error ? title : <><small>{title}</small>{answer && ` ${[answer.lead, answer.rest].filter(Boolean).join(" ")}`}</>}
      </h1>
      {verdict && <p className="lens-page__lead"><strong>{verdict}</strong></p>}
      {error ? (
        <div className="state state--error">
          <p>Les données de cette question n’ont pas pu être chargées.</p>
          <button type="button" className="link-button" onClick={retry}>Réessayer</button>
        </div>
      ) : !view && <div className="skeleton-line" aria-hidden="true" />}
    </LensPage>
  );
}

function References({ question, view, area }: { question: Question; view: KpiView; area?: Stream }) {
  const references = referencesOf(question, view);
  return (
    <>
      {view.notice && <p className="lens-page__notice">{view.notice}</p>}
      {references.length > 0 && (
        <dl className="references">
          {references.map(({ label, value, of }) => (
            <div key={label}><dt>{label}</dt><dd>{value}{of && <span> {of}</span>}</dd></div>
          ))}
        </dl>
      )}
      <Link className="lens-page__button" to={withArea(`/kpi/${question.kpiId}`, area)}>Voir les données et la méthode</Link>
    </>
  );
}

// The curve of the KPI page with its average alone, preceded by its key figures in words.
function LineChart({ question, view }: { question: Question; view: KpiView }) {
  const inWords = [...view.series, ...(view.comparison ? [view.comparison] : [])].map(({ label, points }) => {
    const known = points.filter((p) => p.y != null);
    const low = known.reduce((a, b) => (b.y! < a.y! ? b : a));
    const key = known.filter((p, i) => i === 0 || p === low || i === known.length - 1);
    return `${label}\u00a0: ${key.map((p) => `${question.figure?.(p.y!) ?? fmtValue(p.y!, question.unit)} en ${p.x}`).join(", ")}.`;
  }).join(" ");
  return (
    <>
      <p className="sr-only">{inWords}</p>
      <TimeSeriesChart view={{ ...view, unit: question.unit, peers: undefined }} compare={false} fill="var(--area)" />
    </>
  );
}

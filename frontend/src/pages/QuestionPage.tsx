import { Link, useParams } from "react-router-dom";
import { QUESTIONS, questionBySlug, referencesOf, type Question } from "../data/questions";
import { fmtValue } from "../data/format";
import { useKpiView } from "../data/useData";
import type { KpiView } from "../data/types";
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
  const { view, error, retry } = useKpiView(question.kpiId);
  const sameView = QUESTIONS.filter((q) => q.views[0] === question.views[0]);
  const at = sameView.indexOf(question);
  const [previous, next] = [sameView[at - 1], sameView[at + 1]];
  return (
    <article className="question">
      <Link className="question__back" to="/questions">← Toutes les questions</Link>
      <h1><QuestionTitle text={question.question} /></h1>
      {view ? <Answer question={question} view={view} /> : error ? (
        <div className="state state--error">
          <p>Les données de cette question n’ont pas pu être chargées.</p>
          <button type="button" className="link-button" onClick={retry}>Réessayer</button>
        </div>
      ) : (
        <div className="question-skeleton">
          <p className="sr-only">Chargement…</p>
          <div className="skeleton-line" /><div className="skeleton-line" />
        </div>
      )}
      {(previous || next) && (
        <nav className="question__nav" aria-label="Questions du même thème">
          {previous && <Link to={`/questions/${previous.slug}`}><span>Question précédente</span> {previous.question}</Link>}
          {next && <Link className="question__next" to={`/questions/${next.slug}`}><span>Question suivante</span> {next.question}</Link>}
        </nav>
      )}
    </article>
  );
}

function Answer({ question, view }: { question: Question; view: KpiView }) {
  const { lead, rest } = question.answer(view);
  const references = referencesOf(question, view);
  return (
    <>
      <p className="question__answer">{lead} {rest}</p>
      <figure aria-labelledby="question-chart">
        <h2 id="question-chart">{question.chartTitle}</h2>
        {question.page === "line" ? <LineChart question={question} view={view} />
          : <VisualFigure visual={(question.page ?? question.visual)(view)} />}
      </figure>
      {view.notice && <p className="question__notice">{view.notice}</p>}
      {references.length > 0 && (
        <section>
          <h2>Pour situer ce chiffre</h2>
          <dl className="question__references">
            {references.map(({ label, value, of }) => (
              <div key={label}><dt>{label}</dt><dd>{value}{of && <span> {of}</span>}</dd></div>
            ))}
          </dl>
        </section>
      )}
      <div className="question__checks">
        <section>
          <h2>Ce que ce chiffre ne dit pas</h2>
          <p>{question.limits}</p>
        </section>
        <section>
          <h2>Vérifier par soi-même</h2>
          <p>{question.source}</p>
          <Link className="question__button" to={`/kpi/${question.kpiId}`}>Données et méthode</Link>
        </section>
      </div>
    </>
  );
}

// The full chart of the KPI page, preceded by its key figures in words.
function LineChart({ question, view }: { question: Question; view: KpiView }) {
  const inWords = [...view.series, ...(view.comparison ? [view.comparison] : [])].map(({ label, points }) => {
    const known = points.filter((p) => p.y != null);
    const low = known.reduce((a, b) => (b.y! < a.y! ? b : a));
    const key = known.filter((p, i) => i === 0 || p === low || i === known.length - 1);
    return `${label}\u00a0: ${key.map((p) => `${fmtValue(p.y!, question.unit)} en ${p.x}`).join(", ")}.`;
  }).join(" ");
  return (
    <>
      <p className="sr-only">{inWords}</p>
      <TimeSeriesChart view={{ ...view, unit: question.unit }} initial={view.comparison && [view.comparison.id]} />
    </>
  );
}

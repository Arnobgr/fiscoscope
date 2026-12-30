import { Link, useParams } from "react-router-dom";
import { QUESTIONS, referencesOf, type Question } from "../data/questions";
import { fmtValue } from "../data/format";
import { useKpiView } from "../data/useData";
import type { KpiView } from "../data/types";
import { TimeSeriesChart } from "../components/TimeSeriesChart";
import { usePageTitle } from "../components/usePageTitle";
import { NotFound } from "./NotFound";
import "../styles/questions.css";

export function QuestionPage() {
  const { slug } = useParams();
  const question = QUESTIONS.find((q) => q.slug === slug);
  return question ? <Page key={slug} question={question} /> : <NotFound />;
}

function Page({ question }: { question: Question }) {
  usePageTitle(question.question);
  const { view, error, retry } = useKpiView(question.kpiId);
  const theme = QUESTIONS.filter((q) => q.theme === question.theme);
  const at = theme.indexOf(question);
  const [previous, next] = [theme[at - 1], theme[at + 1]];
  return (
    <article className="question">
      <Link className="question__back" to="/questions">← Toutes les questions</Link>
      <h1>{question.question}</h1>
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
  const chart = { ...view, unit: question.unit };
  const inWords = [...view.series, ...(view.comparison ? [view.comparison] : [])].map(({ label, points }) => {
    const known = points.filter((p) => p.y != null);
    const low = known.reduce((a, b) => (b.y! < a.y! ? b : a));
    const key = known.filter((p, i) => i === 0 || p === low || i === known.length - 1);
    return `${label} : ${key.map((p) => `${fmtValue(p.y!, question.unit)} en ${p.x}`).join(", ")}.`;
  }).join(" ");
  const references = referencesOf(question, view);
  return (
    <>
      <p className="question__answer">{lead} {rest}</p>
      <figure aria-labelledby="question-chart">
        <h2 id="question-chart">{question.chartTitle}</h2>
        <p className="sr-only">{inWords}</p>
        <TimeSeriesChart view={chart} initial={view.comparison && [view.comparison.id]} />
      </figure>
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

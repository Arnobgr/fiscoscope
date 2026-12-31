import { Link } from "react-router-dom";
import { FEATURED, QUESTIONS, type Question } from "../data/questions";
import { useKpiView } from "../data/useData";
import { VIEWS } from "../data/views";
import { QuestionTitle } from "../components/questions/QuestionTitle";
import { VisualFigure } from "../components/questions/VisualFigure";
import { usePageTitle } from "../components/usePageTitle";
import "../styles/questions.css";

export function Questions() {
  usePageTitle("Les questions");
  return (
    <div className="questions">
      <h1>Vos questions sur l’argent public</h1>
      <p className="questions__intro">Une réponse en une phrase, une image, et les données pour vérifier.</p>
      <Entry question={QUESTIONS.find((q) => q.kpiId === FEATURED)!} featured />
      {VIEWS.map((view) => (
        <section key={view.id}>
          <h2>{view.label}</h2>
          <div className="questions__grid">
            {QUESTIONS.filter((q) => q.views[0] === view.id &&q.kpiId !== FEATURED).map((q) => <Entry key={q.slug} question={q} />)}
          </div>
        </section>
      ))}
      <section>
        <h2>Et près de chez moi{"\u00a0"}?</h2>
        <p>
          Les comptes de chaque département et de chaque région, en euros par habitant.{" "}
          <Link to="/finances-locales">Trouver mon département ou ma région</Link>
        </p>
      </section>
    </div>
  );
}

// Each entry loads its own data, so one failure leaves the others alone.
function Entry({ question, featured }: { question: Question; featured?: boolean }) {
  const { view, error, retry } = useKpiView(question.kpiId);
  const Title = featured ? "h2" : "h3";
  const answer = view && question.answer(view);
  return (
    <article className={featured ? "entry entry--featured" : "entry"}>
      <Title><Link to={`/questions/${question.slug}`}><QuestionTitle text={question.question} /></Link></Title>
      {answer ? (
        <>
          <p className="entry__answer"><strong>{answer.lead}</strong> {answer.rest}</p>
          <div className="entry__visual"><VisualFigure visual={question.visual(view)} /></div>
        </>
      ) : error ? (
        <p className="entry__error">
          Cette réponse n’a pas pu être chargée.{" "}
          <button type="button" className="link-button" onClick={retry}>Réessayer<span className="sr-only"> : {question.question}</span></button>
        </p>
      ) : <div className="skeleton-line"><span className="sr-only">Chargement…</span></div>}
      <p className="entry__source">{question.source}</p>
    </article>
  );
}

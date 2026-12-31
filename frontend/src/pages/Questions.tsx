import { Link } from "react-router-dom";
import { QUESTIONS, type Question } from "../data/questions";
import { useKpiView } from "../data/useData";
import { VIEWS } from "../data/views";
import { AreaDots } from "../components/AreaDots";
import { QuestionTitle } from "../components/questions/QuestionTitle";
import { usePageTitle } from "../components/usePageTitle";
import "../styles/questions.css";

export function Questions() {
  usePageTitle("Toutes les questions");
  return (
    <div className="questions">
      <h1>Toutes les questions</h1>
      <p className="questions__intro">Une réponse en une phrase, puis une image et les données pour vérifier. Les points de couleur montrent les postes de dépense concernés.</p>
      {VIEWS.map((view) => (
        <section key={view.id}>
          <h2>{view.label}</h2>
          <ul>
            {QUESTIONS.filter((q) => q.views[0] === view.id).map((q) => <Entry key={q.slug} question={q} />)}
          </ul>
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
function Entry({ question }: { question: Question }) {
  const { view, error, retry } = useKpiView(question.kpiId);
  const answer = view && question.answer(view);
  return (
    <li className="entry">
      <h3><Link to={`/questions/${question.slug}`}><QuestionTitle text={question.question} /></Link></h3>
      {answer ? <p><strong>{answer.lead}</strong> {answer.rest}</p>
        : error ? (
          <p>
            Cette réponse n’a pas pu être chargée.{" "}
            <button type="button" className="link-button" onClick={retry}>Réessayer<span className="sr-only"> : {question.question}</span></button>
          </p>
        ) : <p>Chargement…</p>}
      <AreaDots streams={question.streams} />
    </li>
  );
}

import { Link } from "react-router-dom";
import { questionForStream } from "../../data/questions";
import { QuestionTitle } from "../questions/QuestionTitle";
import type { Stream } from "../../data/streams";

export function Closing({ stream }: { stream: Stream }) {
  const question = questionForStream(stream.id);
  const local = stream.id === "cadre-de-vie";
  return (
    <section className="closing">
      <p>Vous avez suivi&nbsp;: {stream.label}</p>
      <h2>{question ? <QuestionTitle text={question.question} /> : (local ? "Et près de chez moi\u00a0?" : "Continuez avec une autre question")}</h2>
      <div className="closing__links">
        {question && <Link className="closing__button" to={`/questions/${question.slug}`}>Voir la réponse</Link>}
        {local && <Link className="closing__button" to="/finances-locales">Voir les finances locales</Link>}
        <Link className={question || local ? undefined : "closing__button"} to="/questions">Toutes les questions</Link>
      </div>
    </section>
  );
}

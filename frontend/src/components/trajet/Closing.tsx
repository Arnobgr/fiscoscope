import { Link } from "react-router-dom";
import type { Stream, StreamId } from "../../data/streams";

// The question of the KPI closest to each stream; the title never promises more than its page answers.
const QUESTIONS: Partial<Record<StreamId, string>> = {
  retraites: "Les retraites pèsent-elles plus qu’avant\u00a0?",
  sante: "Dépense-t-on plus pour la santé, et vit-on plus longtemps\u00a0?",
  social: "Combien pour la protection sociale, combien pour l’investissement\u00a0?",
  economie: "Combien pour l’économie, l’environnement et le logement\u00a0?",
  administration: "Combien coûtent les salaires de l’administration générale\u00a0?",
  dette: "Combien coûte la dette\u00a0?",
  securite: "Quelle part des recettes finance le socle de l’État\u00a0?",
};

export function Closing({ stream }: { stream: Stream }) {
  const question = QUESTIONS[stream.id];
  const local = stream.id === "cadre-de-vie";
  return (
    <section className="closing">
      <p>Vous avez suivi : {stream.label}</p>
      <h2>{question ?? (local ? "Et près de chez moi\u00a0?" : "Continuez avec une autre question")}</h2>
      <div className="closing__links">
        {question && <Link className="closing__button" to="/questions">Voir la réponse</Link>}
        {local && <Link className="closing__button" to="/finances-locales">Voir les finances locales</Link>}
        <Link className={question || local ? undefined : "closing__button"} to="/questions">Toutes les questions</Link>
      </div>
    </section>
  );
}

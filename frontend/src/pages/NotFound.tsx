import { Link } from "react-router-dom";
import { usePageTitle } from "../components/usePageTitle";

export function NotFound() {
  usePageTitle("Page introuvable");
  return (
    <article>
      <h1>Page introuvable</h1>
      <p className="state">Cette adresse ne correspond à aucune page du site. <Link to="/">Retour à l’accueil</Link></p>
    </article>
  );
}

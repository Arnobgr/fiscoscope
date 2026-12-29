import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { fmtDateFr } from "../data/format";

export function AppShell({ lastUpdated, children }: { lastUpdated?: string; children: ReactNode }) {
  return (
    <div className="app-shell">
      <header role="banner" className="app-header">
        <Link to="/" className="brand">Fiscoscope</Link>
        <p className="tagline">L’efficacité de l’administration publique française, en chiffres</p>
        <nav className="header-nav" aria-label="Navigation principale">
          <Link to="/">Indicateurs nationaux</Link>
          <Link to="/depenses">Où vont 1 000 €</Link>
          <Link to="/finances-locales">Finances locales</Link>
        </nav>
        {lastUpdated && (
          <p className="last-updated">Dernière mise à jour : {fmtDateFr(lastUpdated)}</p>
        )}
      </header>
      <main>{children}</main>
      <footer className="app-footer">
        <p>
          Sources : INSEE, Eurostat, OCDE (Government at a Glance), GTED (CC-BY-4.0), OFGL, DECP consolidées (data.gouv.fr). Données publiques.{" "}
          <Link to="/methodologie">Méthodologie</Link>
        </p>
        <nav className="footer-links" aria-label="Liens de l’auteur">
          <span className="footer-links__by">
            Réalisé par{" "}
            <a className="footer-links__name" href="https://arno.sh" target="_blank" rel="noopener noreferrer">Arno Beauger</a>
          </span>
          <a href="https://www.linkedin.com/in/arno-beauger/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://github.com/Arnobgr/" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://x.com/arnobgr" target="_blank" rel="noopener noreferrer">X</a>
        </nav>
      </footer>
    </div>
  );
}

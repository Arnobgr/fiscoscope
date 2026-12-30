import type { ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import { fmtDateFr } from "../data/format";

export function AppShell({ lastUpdated, children }: { lastUpdated?: string; children: ReactNode }) {
  return (
    <div className="app-shell">
      <header role="banner" className="app-header">
        <Link to="/" className="brand">Fiscoscope</Link>
        <nav className="header-nav" aria-label="Navigation principale">
          <NavLink to="/" end>Explorer</NavLink>
          <NavLink to="/questions">Toutes les questions</NavLink>
          <NavLink to="/indicateurs">Tous les indicateurs</NavLink>
          <NavLink to="/finances-locales">Près de chez vous</NavLink>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="app-footer">
        <p>
          Sources&nbsp;: INSEE, Eurostat, OCDE (Government at a Glance), GTED (CC-BY-4.0), OFGL, DECP consolidées (data.gouv.fr). Données publiques.{" "}
          <Link to="/methodologie">Méthodologie</Link>
        </p>
        {lastUpdated && <p>Dernière mise à jour&nbsp;: {fmtDateFr(lastUpdated)}</p>}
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

import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getKpi } from "../data/api";
import { PEERS } from "../data/adapters";
import { fmtEurBn, fmtEurHab } from "../data/format";
import { MethodologyDisclosure } from "../components/MethodologyDisclosure";
import type { SpendingBreakdownData, SpendingYear } from "../data/types";
import { usePageTitle } from "../components/usePageTitle";

// ?annee=2010&comparaison=DEU, so a view can be linked. No UK in Eurostat.
const COMPARATORS: [string, string][] = [
  ["EU27_AVG", "Moyenne UE à 27"], ...PEERS.filter(([iso]) => iso !== "GBR"),
];
const pct = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// Whole euros per 1,000 €; a real amount that rounds to 0 reads "< 1 €".
function euros(cell: [number, number] | undefined): string {
  if (!cell) return fmtEurHab(0);
  return cell[1] === 0 && cell[0] >= 0 ? "< 1 €" : fmtEurHab(cell[1]);
}

function Bar({ who, cell, max, other }: { who: string; cell?: [number, number]; max: number; other?: boolean }) {
  return (
    <span className={`spend-bar${other ? " spend-bar--other" : ""}`}>
      <span className="sr-only">{who} : </span>
      {cell && <span className="spend-bar__mark" style={{ width: `${Math.max(0, (cell[1] / max) * 100)}%` }} />}
      <span className="spend-bar__value">{euros(cell)}</span>
    </span>
  );
}

function borrowedText(borrowed: number): string {
  return borrowed > 0 ? fmtEurHab(borrowed) : "aucun emprunt, le budget était à l’équilibre ou en excédent";
}

export function SpendingBreakdown() {
  usePageTitle("Où vont 1\u00a0000\u00a0€ de dépense publique");
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<SpendingBreakdownData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    getKpi("spending_breakdown")
      .then((raw) => live && setData(raw as SpendingBreakdownData))
      .catch(() => live && setError(true));
    return () => { live = false; };
  }, []);

  if (error) return <p className="state">La répartition des dépenses n’a pas pu être chargée. <Link to="/">Le trajet</Link></p>;
  if (!data) return <p className="state">Chargement…</p>;

  const years = Object.keys(data.years).sort().reverse();
  const year = years.find((y) => y === params.get("annee")) ?? years[0];
  const [otherId, otherLabel] = COMPARATORS.find(([id]) => id === params.get("comparaison")) ?? COMPARATORS[0];
  const france = data.years[year].FRA;
  const other: SpendingYear | undefined = data.years[year][otherId];
  const choose = (key: string, value: string) =>
    setParams((p) => { p.set(key, value); return p; }, { replace: true });

  // Codes either side spends on, largest French amount first.
  const codes = [...new Set([...Object.keys(france.values), ...Object.keys(other?.values ?? {})])]
    .sort((a, b) => (france.values[b]?.[0] ?? 0) - (france.values[a]?.[0] ?? 0) || a.localeCompare(b));
  const functions = codes.filter((c) => c.length === 4);
  const max = Math.max(...functions.flatMap((c) => [france.values[c]?.[1] ?? 0, other?.values[c]?.[1] ?? 0]));
  const otherHasDetail = !!other && Object.keys(other.values).some((c) => c.length === 6);
  const provisional = [france.provisional && "France", other?.provisional && otherLabel].filter(Boolean);

  const row = (code: string, withOther: boolean) => (
    <span className="spend-row">
      <span className={code.length === 4 ? "perf-mission__name" : undefined}>{data.labels[code]}</span>
      <span>
        <Bar who="France" cell={france.values[code]} max={max} />
        {withOther && other && <Bar who={otherLabel} cell={other.values[code]} max={max} other />}
      </span>
    </span>
  );

  return (
    <article className="perf-page">
      <nav className="breadcrumb"><Link to="/">← Le trajet</Link></nav>
      <h1>Où vont 1 000 € de dépense publique</h1>
      <p className="perf-page__intro">
        Sur 1 000 € dépensés par l’État, les collectivités locales et la sécurité sociale réunis,
        voici combien vont à chaque fonction. Ouvrez une ligne pour voir le détail : les retraites
        sont dans la protection sociale («&nbsp;Vieillesse&nbsp;»), les intérêts de la dette dans les services généraux.
      </p>

      <div className="perf-controls">
        <label className="perf-controls__year">
          Année
          <select value={year} onChange={(e) => choose("annee", e.target.value)}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="perf-controls__year">
          Comparer avec
          <select value={otherId} onChange={(e) => choose("comparaison", e.target.value)}>
            {COMPARATORS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
      </div>

      <p className="perf-page__note">
        En {year}, les administrations publiques françaises ont dépensé {fmtEurBn(france.total_eur_bn)}
        {france.pct_gdp != null && `, soit ${pct.format(france.pct_gdp)}\u00a0% du PIB`}
        {other?.pct_gdp != null && ` (${otherLabel} : ${pct.format(other.pct_gdp)}\u00a0%)`}.
      </p>
      {france.borrowed != null && (
        <p className="perf-page__note">
          {france.borrowed > 0
            ? `En ${year}, environ ${fmtEurHab(france.borrowed)} de ces 1 000 € ont été financés par l’emprunt`
            : `En ${year}, le budget était à l’équilibre ou en excédent`}
          {other?.borrowed != null && ` (${otherLabel} : ${borrowedText(other.borrowed)})`}.
        </p>
      )}
      {!other && <p className="perf-page__note">{otherLabel} : pas de données pour {year}.</p>}
      {provisional.length > 0 && <p className="perf-page__note">Données {year} provisoires : {provisional.join(", ")}.</p>}

      <p className="spend-key" aria-hidden="true">
        <span>France</span>
        {other && <span className="spend-key__other">{otherLabel}</span>}
      </p>
      {functions.map((f) => (
        <details key={f} className="perf-mission">
          <summary>{row(f, true)}</summary>
          <ul className="spend-subs">
            {codes.filter((c) => c.length === 6 && c.startsWith(f)).map((c) => <li key={c}>{row(c, otherHasDetail)}</li>)}
          </ul>
          {other && !otherHasDetail && <p className="spend-subs__note">{otherLabel} : détail non publié pour {year}.</p>}
        </details>
      ))}
      <MethodologyDisclosure source={data.source} methodology={data.methodology} />
    </article>
  );
}

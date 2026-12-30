import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getKpi } from "../data/api";
import { fmtEurHab, fmtNumber } from "../data/format";
import { STREAMS, biggestMoves, elsewhereText, hasDetail, streamParts, streamValues, type Stream, type StreamId } from "../data/streams";
import type { SpendingBreakdownData } from "../data/types";
import { usePageTitle } from "../components/usePageTitle";
import { Ribbons } from "../components/trajet/Ribbons";
import { YearBars } from "../components/trajet/YearBars";
import { Neighbours } from "../components/trajet/Neighbours";
import { Closing } from "../components/trajet/Closing";
import "../styles/trajet.css";

const DEFAULT = STREAMS.find((s) => s.id === "dette")!;
const list = (streams: Stream[]) => streams.map((s) => s.to).join(" et ");

export function Trajet() {
  usePageTitle("Où vont 1\u00a0000\u00a0€ d’argent public\u00a0?");
  const [data, setData] = useState<SpendingBreakdownData | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    getKpi("spending_breakdown")
      .then((raw) => live && setData(raw as SpendingBreakdownData))
      .catch(() => live && setError(true));
    return () => { live = false; };
  }, [attempt]);

  return (
    <article className="trajet">
      <h1>Où vont 1&nbsp;000&nbsp;€ d’argent public&nbsp;?</h1>
      {data ? <Sections data={data} /> : error ? (
        <div className="state state--error">
          <p>La répartition des dépenses n’a pas pu être chargée.</p>
          <button type="button" className="link-button" onClick={() => { setError(false); setAttempt(attempt + 1); }}>Réessayer</button>
        </div>
      ) : (
        <div className="trajet-skeleton">
          <p className="sr-only">Chargement…</p>
          <div className="skeleton-line" /><div className="skeleton-line" /><div className="skeleton-line" />
        </div>
      )}
    </article>
  );
}

function Sections({ data }: { data: SpendingBreakdownData }) {
  const years: SpendingBreakdownData["years"] = Object.fromEntries(Object.entries(data.years).filter(([, y]) => hasDetail(y.FRA)));
  const sorted = Object.keys(years).sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const [year, setYear] = useState(last);
  const [params, setParams] = useSearchParams();
  const stream = STREAMS.find((s) => s.id === params.get("flux")) ?? DEFAULT;
  const select = (id: StreamId) => setParams((p) => { p.set("flux", id); return p; }, { replace: true });

  const france = years[last].FRA;
  const eu = years[last].EU27_AVG;
  const start = streamValues(years[first].FRA);
  const now = streamValues(france);
  const { up, down } = biggestMoves(start, now);
  const parts = streamParts(stream, france, data.labels);
  const elsewhere = elsewhereText(stream, france);
  const borrowed = france.borrowed == null ? null : Math.round(france.borrowed / 10) * 10;
  const facts = [[first, start[stream.id]], [last, now[stream.id]], ...(hasDetail(eu) ? [[`UE à 27, ${last}`, streamValues(eu)[stream.id]]] : [])] as [string, number][];

  return (
    <>
      <p className="trajet__intro">
        En {last}, les administrations françaises ont dépensé {fmtNumber(france.total_eur_bn)} milliards d’euros.
        Ramenons-les à 1&nbsp;000&nbsp;€, et suivons-les.
      </p>
      {borrowed != null && (
        <>
          <div className="trajet-bar" aria-hidden="true">
            <div style={{ flexGrow: 1000 - borrowed }} />
            {borrowed > 0 && <div className="trajet-bar__borrowed" style={{ flexGrow: borrowed }} />}
          </div>
          <div className="trajet-bar__key">
            <p><strong>Environ {fmtEurHab(1000 - borrowed)}</strong> viennent des recettes&nbsp;: impôts, cotisations et autres.</p>
            {borrowed > 0 && <p><strong>Environ {fmtEurHab(borrowed)}</strong> sont empruntés.</p>}
          </div>
        </>
      )}

      <section>
        <h2>Où ils vont</h2>
        <p className="trajet__lead">Choisissez un flux. Il restera en bleu jusqu’au bout de la page.</p>
        <Ribbons values={now} selected={stream.id} onSelect={select} />
        <div className="trajet__covers">
          <p><strong>{stream.label}, {fmtEurHab(now[stream.id])}.</strong> {stream.covers}</p>
          {parts.length > 0 && (
            <ul className="trajet__parts">
              {parts.map((p) => <li key={p.label}><span>{p.label}</span> <span className="trajet__part-amount">{fmtEurHab(p.euros)}</span></li>)}
            </ul>
          )}
          {elsewhere && <p className="trajet__elsewhere">{elsewhere}</p>}
          {parts.length > 0 && <Link to="/depenses">Voir toutes les lignes</Link>}
        </div>
        <dl className="trajet__facts">
          {facts.map(([label, euros]) => <div key={label}><dt>{label}</dt><dd>{fmtEurHab(euros)}</dd></div>)}
        </dl>
      </section>

      <section>
        <h2>Ce qui a changé depuis {first}</h2>
        {up.length > 0 && (
          <p className="trajet__lead">
            En {last}, sur 1&nbsp;000&nbsp;€, on consacre plus {list(up)} qu’en {first}, et moins {list(down)}.
          </p>
        )}
        <YearBars years={years} first={first} last={last} year={year} onYear={setYear} selected={stream.id} onSelect={select} />
      </section>

      <section>
        <h2>Et chez nos voisins&nbsp;?</h2>
        <Neighbours year={last} data={years[last]} selected={stream} />
      </section>

      <Closing stream={stream} />

      <p className="trajet__note">
        Source&nbsp;: {data.source}. Aucun impôt n’est affecté à une dépense précise&nbsp;: ce trajet montre une répartition, pas un circuit.{" "}
        <Link to="/depenses">Données et méthode</Link>
      </p>
      <p className="sr-only" aria-live="polite">
        {stream.label}&nbsp;: {fmtEurHab(streamValues(years[year].FRA)[stream.id])} sur 1&nbsp;000&nbsp;€ en {year}.
      </p>
    </>
  );
}

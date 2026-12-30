import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getKpi } from "../data/api";
import { localBlocks } from "../data/adapters";
import { fmtYears } from "../data/format";
import { TimeSeriesChart } from "../components/TimeSeriesChart";
import { MethodologyDisclosure } from "../components/MethodologyDisclosure";
import type { KpiView, LocalEntity, LocalFinancesKpi } from "../data/types";
import { usePageTitle } from "../components/usePageTitle";

// ?niveau=departement|region&code=33 (roadmap 4.3), so a territory can be linked.
type Level = "departement" | "region";
const LEVELS: { id: Level; label: string; file: string; pick: string; explainer: string }[] = [
  {
    id: "departement", label: "Départements", file: "local_departements", pick: "Choisir un département",
    explainer: "Les départements financent surtout l’action sociale (RSA, allocation personnalisée d’autonomie, prestation de compensation du handicap), les collèges et les routes départementales.",
  },
  {
    id: "region", label: "Régions", file: "local_regions", pick: "Choisir une région",
    explainer: "Les régions financent surtout les transports (trains et cars régionaux), les lycées, la formation professionnelle et les aides aux entreprises.",
  },
];

function Headline({ entity }: { entity: LocalEntity }) {
  const last = entity.debt_years[entity.debt_years.length - 1];
  if (!last) return null;
  return (
    <div className="stat-callout">
      <span className="stat-callout__value">{last.value == null ? "Épargne brute négative" : fmtYears(last.value)}</span>
      <span className="stat-callout__year">{last.value == null ? "" : "de désendettement "}en {last.year}</span>
      <p className="stat-callout__context">
        {last.value == null
          ? "Les dépenses de fonctionnement ont dépassé les recettes de fonctionnement : la durée de désendettement n’est pas calculée."
          : "Encours de dette ÷ épargne brute : le nombre d’années d’épargne qu’il faudrait pour rembourser toute la dette."}
      </p>
    </div>
  );
}

export function LocalFinances() {
  usePageTitle("Finances locales");
  const [params, setParams] = useSearchParams();
  const level = LEVELS.find((l) => l.id === params.get("niveau")) ?? LEVELS[0];
  const [loaded, setLoaded] = useState<{ file: string; data: LocalFinancesKpi } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    getKpi(level.file)
      .then((raw) => live && setLoaded({ file: level.file, data: raw as LocalFinancesKpi }))
      .catch(() => live && setError(true));
    return () => { live = false; };
  }, [level.file]);

  const data = loaded?.file === level.file ? loaded.data : null;
  const entities = !data ? [] : level.id === "region"
    ? [...data.entities].sort((a, b) => a.name.localeCompare(b.name, "fr"))
    : data.entities;
  const entity = entities.find((e) => e.code === params.get("code"));
  const base: KpiView | null = data && entity ? {
    slug: "finances_locales", apiId: level.file, title: entity.name, explainer: "", unit: "eur_hab",
    xKind: "year", series: [], source: data.source, methodology: data.methodology,
  } : null;

  if (error) return <p className="state">Les finances locales n’ont pas pu être chargées. <Link to="/indicateurs">Tous les indicateurs</Link></p>;
  return (
    <article className="kpi-detail local-page">
      <nav className="breadcrumb"><Link to="/indicateurs">← Tous les indicateurs</Link></nav>
      <h1>Finances locales</h1>
      <p className="kpi-detail__explainer">
        Les comptes de chaque département et de chaque région, en euros par habitant, publiés par
        l’Observatoire des finances et de la gestion publique locales (OFGL). Chaque niveau a ses
        propres compétences : les montants d’un département et ceux d’une région ne se comparent pas.
      </p>

      <div className="perf-controls">
        <fieldset className="perf-controls__filter">
          <legend>Niveau</legend>
          {LEVELS.map((l) => (
            <label key={l.id} className="chart__toggle">
              <input type="radio" name="niveau" checked={l.id === level.id}
                onChange={() => setParams({ niveau: l.id }, { replace: true })} />
              {l.label}
            </label>
          ))}
        </fieldset>
        {data && (
          <label className="perf-controls__year">
            {level.id === "region" ? "Région" : "Département"}
            <select value={entity?.code ?? ""}
              onChange={(e) => setParams({ niveau: level.id, code: e.target.value }, { replace: true })}>
              <option value="" disabled>{level.pick}</option>
              {entities.map((e) => (
                <option key={e.code} value={e.code}>{level.id === "region" ? e.name : `${e.code} — ${e.name}`}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <p className="perf-page__note">{level.explainer}</p>

      {!data ? <p className="state">Chargement…</p> : !entity || !base ? (
        <p className="state">{level.pick} pour afficher ses comptes.</p>
      ) : (
        <>
          <h2 className="local-page__entity">{entity.name}</h2>
          <Headline entity={entity} />
          {entity.note && <p className="kpi-detail__note local-page__note">{entity.note}</p>}
          {localBlocks(data, entity).map((block) => (
            <section key={block.title} className="kpi-detail__secondary">
              <h2>{block.title}</h2>
              {block.note && <p className="kpi-detail__note">{block.note}</p>}
              <TimeSeriesChart view={{ ...base, unit: block.unit, series: block.series }} />
            </section>
          ))}
          <MethodologyDisclosure source={data.source} methodology={data.methodology} />
        </>
      )}
    </article>
  );
}

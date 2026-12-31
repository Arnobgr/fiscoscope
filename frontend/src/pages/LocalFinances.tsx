import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { localBlocks } from "../data/adapters";
import { fmtYears } from "../data/format";
import { localFinding, localScene, localVerdict, type LocalLevel } from "../data/local";
import type { LocalEntity, LocalFinancesKpi } from "../data/types";
import { usePayload } from "../data/useData";
import { GroupList } from "../components/lens/GroupList";
import { LensPage } from "../components/lens/LensPage";
import { MethodologyDisclosure } from "../components/MethodologyDisclosure";
import { TimeSeriesChart } from "../components/TimeSeriesChart";
import { usePageTitle } from "../components/usePageTitle";

// ?niveau=departement|region&code=33 (roadmap 4.3), so a territory can be linked.
const LEVELS: { id: LocalLevel; label: string; one: string; file: string; pick: string; explainer: string }[] = [
  {
    id: "departement", label: "Départements", one: "Département", file: "local_departements", pick: "Choisir un département",
    explainer: "Les départements financent surtout l’action sociale (RSA, allocation personnalisée d’autonomie, prestation de compensation du handicap), les collèges et les routes départementales.",
  },
  {
    id: "region", label: "Régions", one: "Région", file: "local_regions", pick: "Choisir une région",
    explainer: "Les régions financent surtout les transports (trains et cars régionaux), les lycées, la formation professionnelle et les aides aux entreprises.",
  },
];

const nameIn = (level: LocalLevel, e: LocalEntity) => (level === "region" ? e.name : `${e.code} — ${e.name}`);
// Whatever the accents, capitals and punctuation: some phones suggest nothing, and names are typed by hand.
const same = (a: string, b: string) => a.localeCompare(b, "fr", { sensitivity: "base", ignorePunctuation: true }) === 0;

export function LocalFinances() {
  usePageTitle("Près de chez vous");
  const [params, setParams] = useSearchParams();
  const level = LEVELS.find((l) => l.id === params.get("niveau")) ?? LEVELS[0];
  const { data, error, retry } = usePayload<LocalFinancesKpi>(level.file);

  const entities = !data ? [] : level.id === "region"
    ? [...data.entities].sort((a, b) => a.name.localeCompare(b.name, "fr"))
    : data.entities;
  const entity = entities.find((e) => e.code === params.get("code"));
  const scene = entity ? localScene(entity) : null;
  const year = entity?.series.total_spending?.at(-1)?.year;

  return (
    <LensPage scene={scene} loading={!data && !error} scale={null}
      below={
        <>
          {scene && <GroupList title={`Sur 1\u00a0000\u00a0€ dépensés en ${year}`} groups={scene.groups} />}
          <div className="lens-page__more">
            {scene && <p>Chaque point est un euro sur 1&nbsp;000&nbsp;€ dépensés en {year}.</p>}
            <p>
              Durée pour rembourser la dette&nbsp;: encours de dette ÷ épargne brute, soit le nombre d’années d’épargne qu’il faudrait
              pour rembourser toute la dette. Elle n’est pas calculée quand l’épargne brute est négative, et la médiane n’en tient pas compte.
            </p>
            <p>{level.explainer}</p>
            <p>
              Les comptes locaux sont publiés par type de dépense, pas par poste&nbsp;: on change de lame, on ne zoome pas.
              Chaque niveau a ses propres compétences&nbsp;: les montants d’un département et ceux d’une région ne se comparent pas.
            </p>
          </div>
          {data && entity && <Data data={data} entity={entity} />}
        </>
      }>
      <h1>Près de chez vous</h1>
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
        <PlaceField level={level} entities={entities} entity={entity}
          onPick={(code) => setParams({ niveau: level.id, code }, { replace: true })} />
      </div>
      {error ? (
        <div className="state state--error">
          <p>Les comptes des {level.label.toLowerCase()} n’ont pas pu être chargés.</p>
          <button type="button" className="link-button" onClick={retry}>Réessayer</button>
        </div>
      ) : data && (entity ? <Place entity={entity} verdict={localVerdict(entity, entities, level.id)} /> : (
        <>
          <p className="lens-page__lead">{localFinding(entities, level.id)}</p>
          <p>{level.pick} pour afficher ses comptes.</p>
        </>
      ))}
    </LensPage>
  );
}

// Apart from the page, so that a key does not draw the nine charts again.
function PlaceField({ level, entities, entity, onPick }: {
  level: (typeof LEVELS)[number]; entities: LocalEntity[]; entity?: LocalEntity; onPick: (code: string) => void;
}) {
  const [typed, setTyped] = useState<string | null>(null); // null: the field shows the current place
  // The choice is cleared: so is the text, even when a tap leaves the focus in the field.
  const choice = `${level.id} ${entity?.code ?? ""}`;
  const [last, setLast] = useState(choice);
  if (choice !== last) {
    setLast(choice);
    if (!entity) setTyped(null);
  }
  // The number alone for a département only: 75 is also the code of Nouvelle-Aquitaine.
  const namesOf = (e: LocalEntity) => [nameIn(level.id, e), e.name, ...(level.id === "departement" ? [e.code] : [])];
  const type = (text: string) => {
    setTyped(text);
    const found = entities.find((e) => namesOf(e).some((name) => same(text, name)));
    if (found) onPick(found.code);
  };
  return (
    <>
      <label className="perf-controls__year">
        {level.one}
        <input list="places" autoComplete="off" placeholder={level.pick} disabled={!entities.length}
          value={typed ?? (entity ? nameIn(level.id, entity) : "")}
          onChange={(e) => type(e.target.value)} onFocus={(e) => e.target.select()} onBlur={() => setTyped(null)} />
      </label>
      <datalist id="places">
        {entities.map((e) => <option key={e.code} value={nameIn(level.id, e)} />)}
      </datalist>
    </>
  );
}

function Place({ entity, verdict }: { entity: LocalEntity; verdict?: string }) {
  const last = entity.debt_years.at(-1);
  const past = entity.debt_years.slice(0, -1).filter((d) => d.value !== null).at(-1);
  return (
    <>
      <h2>{entity.name}</h2>
      {verdict ? <p className="lens-page__lead">{verdict}</p> : last?.value === null && (
        <p className="lens-page__lead">
          En {last.year}, les dépenses de fonctionnement ont dépassé les recettes de fonctionnement&nbsp;: la durée de désendettement n’est pas calculée.
        </p>
      )}
      {past && <p>En {past.year}&nbsp;: {fmtYears(past.value!)}.</p>}
      {entity.note && <p>{entity.note}</p>}
    </>
  );
}

function Data({ data, entity }: { data: LocalFinancesKpi; entity: LocalEntity }) {
  return (
    <div className="lens-page__sheet is-bare">
      <h2>Les données</h2>
      {localBlocks(data, entity).map((block) => (
        <section key={block.title}>
          <h3>{block.title}</h3>
          {block.note && <p>{block.note}</p>}
          <TimeSeriesChart view={block} fill="var(--area)" />
        </section>
      ))}
      <MethodologyDisclosure source={data.source} methodology={data.methodology} />
    </div>
  );
}

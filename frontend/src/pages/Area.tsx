import { Link, useParams } from "react-router-dom";
import { EUROSTAT_PEERS } from "../data/adapters";
import { fmtEurHab, fmtPercent } from "../data/format";
import { questionsAbout } from "../data/questions";
import { STREAMS, detailedYears, elsewhereText, hasDetail, streamEffort, streamParts, streamValues, type Stream } from "../data/streams";
import type { SpendingBreakdownData, SpendingYear, ViewSeries } from "../data/types";
import { usePayload } from "../data/useData";
import { areaVerdict, side } from "../data/verdict";
import { scaleLinks, withArea } from "../data/where";
import type { Scene } from "../components/lens/dots";
import { GroupList } from "../components/lens/GroupList";
import { LensPage } from "../components/lens/LensPage";
import { PairBars } from "../components/PairBars";
import { TimeSeriesChart } from "../components/TimeSeriesChart";
import { usePageTitle } from "../components/usePageTitle";
import { NotFound } from "./NotFound";

const FRANCE: [string, string] = ["FRA", "France"], EUROPE: [string, string] = ["EU27_AVG", "UE à 27"];
const effortText = (v: number) => fmtPercent(v, 1);
const share = (area: Stream, y: SpendingYear) => streamValues(y)[area.id];

export function Area() {
  const { id } = useParams();
  const area = STREAMS.find((s) => s.id === id);
  return area ? <Page area={area} /> : <NotFound />;
}

function Page({ area }: { area: Stream }) {
  usePageTitle(area.label);
  const { data: payload, error, retry } = usePayload<SpendingBreakdownData>("spending_breakdown");
  const data = payload && detailedYears(payload).length > 0 ? payload : null;
  const failed = error || (!!payload && !data);
  const scene = data && sceneOf(area, data);
  const verdict = data && verdictOf(area, data);
  return (
    <LensPage scene={scene} loading={!data && !failed} scale={scaleLinks({ level: 2, area })}
      below={
        <>
          <div className="lens-page__more">
            {data && <Facts area={area} data={data} />}
            <ul className="next-list">
              {questionsAbout(area.id).map((q) => (
                <li key={q.slug}><Link to={withArea(`/questions/${q.slug}`, area)}>{q.question}</Link></li>
              ))}
            </ul>
          </div>
          {scene && scene.groups.length > 1 && <GroupList title="Ce que contient ce poste" groups={scene.groups} />}
          {data && <History area={area} data={data} />}
        </>
      }>
      <h1>{verdict ? <><small>{area.label}</small> {verdict}</> : area.label}</h1>
      {data && <Pairs area={area} year={data.years[lastYear(data)]} countries={[FRANCE, EUROPE]} when={` en ${lastYear(data)}`} />}
      {failed && (
        <div className="state state--error">
          <p>Les données de ce poste n’ont pas pu être chargées.</p>
          {error && <button type="button" className="link-button" onClick={retry}>Réessayer</button>}
        </div>
      )}
    </LensPage>
  );
}

const lastYear = (data: SpendingBreakdownData) => detailedYears(data).at(-1)!;

// The area's own dots, split by what they pay for.
function sceneOf(area: Stream, data: SpendingBreakdownData): Scene {
  const france = data.years[lastYear(data)].FRA, values = streamValues(france);
  const parts = streamParts(area, france, data.labels);
  return {
    key: `poste-${area.id}`,
    offset: STREAMS.slice(0, STREAMS.indexOf(area)).reduce((sum, s) => sum + values[s.id], 0),
    groups: (parts.length ? parts : [{ label: area.label, short: area.short, euros: values[area.id] }]).map(({ label, short, euros }) => (
      { id: label, label, short, amount: fmtEurHab(euros), count: Math.max(0, euros), color: area.color, edge: area.edge })),
  };
}

function verdictOf(area: Stream, data: SpendingBreakdownData): string | undefined {
  const { FRA: france, EU27_AVG: europe } = data.years[lastYear(data)];
  if (!hasDetail(europe)) return undefined;
  const [here, there] = [streamEffort(area, france), streamEffort(area, europe)];
  return areaVerdict(side(share(area, france), share(area, europe), fmtEurHab),
    here === null || there === null ? null : side(here, there, effortText));
}

// Share and effort of each country that publishes them.
function Pairs({ area, year, countries, when = "" }: {
  area: Stream; year: Record<string, SpendingYear>; countries: [string, string][]; when?: string;
}) {
  const rows = countries.flatMap(([iso, label]) => (hasDetail(year[iso]) ? [{ label, main: iso === "FRA", year: year[iso] }] : []));
  const efforts = rows.flatMap(({ label, main, year }) => {
    const value = streamEffort(area, year);
    return value === null ? [] : [{ label, main, value, text: effortText(value) }];
  });
  return (
    <div className="pairs">
      <PairBars title={`La part, sur 1\u00a0000\u00a0€ dépensés${when}`}
        rows={rows.map(({ label, main, year }) => ({ label, main, value: share(area, year), text: fmtEurHab(share(area, year)) }))} />
      {efforts[0]?.main && <PairBars title="L’effort, en % de la richesse produite (PIB)" rows={efforts} />}
    </div>
  );
}

function Facts({ area, data }: { area: Stream; data: SpendingBreakdownData }) {
  const [first, last] = [detailedYears(data)[0], lastYear(data)];
  const change = share(area, data.years[last].FRA) - share(area, data.years[first].FRA);
  const elsewhere = elsewhereText(area, data.years[last].FRA);
  return (
    <>
      <p className="lens-page__lead">
        Depuis {first}, la part {change ? `a ${change > 0 ? "gagné" : "perdu"} ${fmtEurHab(Math.abs(change))}` : "n’a pas changé"}.
      </p>
      <p>{area.covers}{elsewhere && ` ${elsewhere}`}</p>
    </>
  );
}

function History({ area, data }: { area: Stream; data: SpendingBreakdownData }) {
  const years = detailedYears(data), last = lastYear(data);
  const line = ([iso, label]: [string, string], role: ViewSeries["role"]): ViewSeries => ({
    id: iso, label, role,
    points: years.flatMap((y) => (hasDetail(data.years[y][iso]) ? [{ x: Number(y), y: share(area, data.years[y][iso]) }] : [])),
  });
  const europe = line(EUROPE, "oecd");
  // The curve shows every year of France and Europe; the bars, the last year of the neighbours.
  const provisional = [FRANCE, EUROPE, ...EUROSTAT_PEERS].flatMap(([iso, label], i) => {
    const found = (i < 2 ? years : [last]).filter((y) => data.years[y][iso]?.provisional);
    return found.length ? [`${label} (${found.join(", ")})`] : [];
  });
  return (
    <div className="lens-page__sheet">
      <section>
        <h2>Depuis {years[0]}</h2>
        <p>La part, sur 1&nbsp;000&nbsp;€ dépensés{europe.points.length > 0 && ", en France et en moyenne dans l’UE à 27"}.</p>
        <TimeSeriesChart key={area.id} fill={area.color} compare={false}
          view={{ unit: "eur_hab", series: [line(FRANCE, "france")], comparison: europe.points.length ? europe : undefined }} />
      </section>
      <section>
        <h2>Chez nos voisins, en {last}</h2>
        <Pairs area={area} year={data.years[last]} countries={[FRANCE, ...EUROSTAT_PEERS]} />
      </section>
      <p>
        Source&nbsp;: {data.source}.{provisional.length > 0 && ` Données provisoires\u00a0: ${provisional.join(", ")}.`}{" "}
        <Link to="/depenses">Toutes les lignes et la méthode</Link>
      </p>
    </div>
  );
}

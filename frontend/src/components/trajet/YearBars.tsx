import { STREAMS, streamValues, type StreamId } from "../../data/streams";
import { fmtEurHab } from "../../data/format";
import type { SpendingBreakdownData } from "../../data/types";

interface Props {
  years: SpendingBreakdownData["years"];
  first: string; last: string; year: string;
  onYear: (year: string) => void;
  selected: StreamId; onSelect: (id: StreamId) => void;
}

function change(euros: number): string {
  return euros === 0 ? "stable" : `${euros > 0 ? "+" : ""}${fmtEurHab(euros)}`;
}

export function YearBars({ years, first, last, year, onYear, selected, onSelect }: Props) {
  const start = streamValues(years[first].FRA);
  const values = streamValues(years[year].FRA);
  // One scale for all years, so that a bar only moves when its amount does.
  const max = Math.max(...Object.values(years).flatMap((y) => Object.values(streamValues(y.FRA))));
  const width = (euros: number) => `${(Math.max(0, euros) / max) * 100}%`;

  return (
    <>
      <div className="year-picker">
        <span className="year-picker__year" aria-hidden="true">{year}</span>
        <label className="year-picker__slider">
          Faites glisser pour changer d’année
          <input type="range" min={first} max={last} value={year} onChange={(e) => onYear(e.target.value)} />
        </label>
      </div>
      <div className="year-bars">
        {STREAMS.map((s) => (
          <button key={s.id} type="button" className="year-bars__row" aria-pressed={s.id === selected} onClick={() => onSelect(s.id)}>
            <span className="year-bars__name">{s.label}</span>{" "}
            <span className="year-bars__track" aria-hidden="true">
              <span className="year-bars__bar" style={{ width: width(values[s.id]) }} />
              <span className="year-bars__start" style={{ left: width(start[s.id]) }} />
            </span>
            <span className="year-bars__figures">
              <span className="year-bars__amount">{fmtEurHab(values[s.id])}</span>
              <span className="year-bars__change">{year === first ? "départ" : change(values[s.id] - start[s.id])}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="trajet__note">Le trait vertical marque le niveau de {first}. L’écart affiché est calculé par rapport à cette année-là.</p>
    </>
  );
}

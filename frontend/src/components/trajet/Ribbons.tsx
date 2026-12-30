import type { CSSProperties } from "react";
import { STREAMS, type StreamId, type StreamValues } from "../../data/streams";
import { fmtEurHab } from "../../data/format";

const SCALE = 0.5;   // px per euro
const MIN_SLOT = 44; // px, a comfortable touch target
const GAP = 10;      // px between labels, same value in trajet.css

interface Props { values: StreamValues; selected: StreamId; onSelect: (id: StreamId) => void }

// Desktop: ribbons drawn from the 1 000 € bar to the labels.
// Mobile (CSS only): the bar and ribbons go, the labels become stacked blocks.
export function Ribbons({ values, selected, onSelect }: Props) {
  const slots = STREAMS.map((s) => Math.max(values[s.id] * SCALE, MIN_SLOT));
  const height = slots.reduce((a, b) => a + b, 0) + GAP * (STREAMS.length - 1);
  const top = (height - 1000 * SCALE) / 2;
  let left = top;
  let slotTop = 0;
  const ribbons: { id: StreamId; d: string }[] = [];
  for (const [i, s] of STREAMS.entries()) {
    const h = values[s.id] * SCALE;
    const l = left;
    const r = slotTop + (slots[i] - h) / 2;
    ribbons.push({ id: s.id, d: `M0 ${l}C50 ${l} 50 ${r} 100 ${r}V${r + h}C50 ${r + h} 50 ${l + h} 0 ${l + h}Z` });
    left += h;
    slotTop += slots[i] + GAP;
  }

  return (
    <div className="ribbons">
      <div className="ribbons__source" style={{ height: 1000 * SCALE, marginTop: top }} aria-hidden="true" />
      <svg className="ribbons__svg" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" style={{ height }} aria-hidden="true">
        {ribbons.map(({ id, d }) => (
          <path key={id} d={d} className={id === selected ? "is-selected" : undefined} onClick={() => onSelect(id)} />
        ))}
      </svg>
      <div className="ribbons__labels">
        {STREAMS.map((s, i) => (
          <button
            key={s.id} type="button" className="ribbons__label" aria-pressed={s.id === selected}
            style={{ "--slot": `${slots[i]}px`, "--euros": values[s.id] } as CSSProperties}
            onClick={() => onSelect(s.id)}
          >
            <span className="ribbons__amount">{fmtEurHab(values[s.id])}</span>{" "}
            <span className="ribbons__name">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

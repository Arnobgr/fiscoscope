import { STREAMS, type StreamId } from "../data/streams";

// The spending areas something is about, one dot each in their colours; nothing for the whole budget.
export function AreaDots({ streams }: { streams: StreamId[] }) {
  if (!streams.length) return null;
  const areas = streams.map((id) => STREAMS.find((s) => s.id === id)!);
  return (
    <span className="area-dots">
      <span className="sr-only">{areas.length > 1 ? "Postes" : "Poste"}&nbsp;: {areas.map((s) => s.short).join(", ")}</span>
      {areas.map((s) => <i key={s.id} title={s.label} style={{ background: s.color, borderColor: s.edge }} />)}
    </span>
  );
}

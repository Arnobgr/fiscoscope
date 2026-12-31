import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { fmtEurHab } from "../data/format";
import { STREAMS, detailedYears, streamValues, type Stream } from "../data/streams";
import type { SpendingBreakdownData } from "../data/types";
import { usePayload } from "../data/useData";
import "../styles/lens.css";

// The ten areas in proportion, to go from one to another without zooming out.
export function AreaBar({ area }: { area: Stream }) {
  const { data } = usePayload<SpendingBreakdownData>("spending_breakdown");
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const current = bar.current?.querySelector<HTMLElement>("[aria-current]");
    if (current) bar.current!.scrollLeft = current.offsetLeft - (bar.current!.clientWidth - current.offsetWidth) / 2;
  }, [data, area]);
  const year = data && detailedYears(data).at(-1);
  if (!year) return null;
  const values = streamValues(data.years[year].FRA);
  return (
    <nav ref={bar} className="area-bar" aria-label="Les postes de dépense">
      {STREAMS.map((s) => (
        <Link key={s.id} to={`/postes/${s.id}`} aria-current={s.id === area.id ? "true" : undefined}
          style={{ flexGrow: values[s.id], background: s.color, color: s.ink }}>
          <span className="sr-only">{s.label}, {fmtEurHab(values[s.id])}</span>
          <span aria-hidden="true"><b>{fmtEurHab(values[s.id])}</b> {s.short}</span>
        </Link>
      ))}
    </nav>
  );
}

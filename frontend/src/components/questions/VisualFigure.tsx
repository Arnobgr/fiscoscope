import { fmtEurHab } from "../../data/format";
import type { BarRow, Column, GridGroup, Visual, VisualLine } from "../../data/types";

// The picture of an answer. Assistive tech reads `alt` instead of the shapes.
export function VisualFigure({ visual }: { visual: Visual }) {
  return (
    <>
      <div role="img" aria-label={visual.alt} className={`visual visual--${visual.kind}`}>{draw(visual)}</div>
      {visual.note && <p className="visual__note">{visual.note}</p>}
    </>
  );
}

function draw(visual: Visual) {
  switch (visual.kind) {
    case "bars": return <Bars {...visual} />;
    case "columns": return <Columns {...visual} />;
    case "grid": return <Grid {...visual} />;
    case "lines": return visual.charts.map((chart) => <Lines key={chart.lines[0].text} {...chart} />);
    case "pairs": return <Pairs {...visual} />;
    case "parts": return <Parts {...visual} />;
  }
}

const percent = (share: number) => `${share * 100}%`;

function Bars({ rows, outOf }: { rows: BarRow[]; outOf?: number }) {
  const max = outOf ?? Math.max(...rows.map((r) => r.value));
  return rows.map((r) => (
    <div key={r.label} className="visual-bar">
      <span>{r.label}</span>
      <div className={outOf ? "visual-bar__track is-whole" : "visual-bar__track"}>
        <div className={r.on ? "is-on" : outOf ? "is-half" : undefined} style={{ width: percent(r.value / max) }} />
        {r.tick != null && <i style={{ left: percent(r.tick / max) }} />}
      </div>
      <strong>{r.text}</strong>
    </div>
  ));
}

// Bars above and below zero. A few columns carry their own labels; a series shows its first and last year.
function Columns({ columns }: { columns: Column[] }) {
  const values = columns.map((c) => c.value ?? 0);
  const top = Math.max(0, ...values), height = top - Math.min(0, ...values);
  const few = columns.length <= 4;
  return (
    <>
      <div className="visual-columns">
        {columns.map((c) => (
          <div key={c.label}>
            {c.value != null && (
              <div className={[c.on && "is-on", c.dashed && "is-dashed"].filter(Boolean).join(" ")}
                style={{ top: percent((top - Math.max(0, c.value)) / height), height: percent(Math.abs(c.value) / height) }} />
            )}
          </div>
        ))}
        <i style={{ top: percent(top / height) }} />
      </div>
      <div className="visual-columns__labels">
        {(few ? columns : [columns[0], columns[columns.length - 1]]).map((c) => (
          <span key={c.label}>{c.label}{few && <strong>{c.text}</strong>}</span>
        ))}
      </div>
    </>
  );
}

// Dots or squares, filled group after group. Counts are whole numbers.
function Grid({ groups, total, square }: { groups: GridGroup[]; total?: number; square?: boolean }) {
  const cells = groups.flatMap((g) => Array.from({ length: g.count }, () => g.tone));
  const rest = Math.max(0, (total ?? 0) - cells.length);
  return (
    <>
      <div className={square ? "visual-grid is-square" : "visual-grid"}>
        {cells.map((tone, i) => <div key={i} className={`is-${tone}`} />)}
        {Array.from({ length: rest }, (_, i) => <div key={`rest-${i}`} />)}
      </div>
      {groups.some((g) => g.label) && (
        <div className="visual-key">
          {groups.map((g) => <span key={g.label}><i className={`is-${g.tone}`} />{g.label} <strong>{g.count}</strong></span>)}
        </div>
      )}
    </>
  );
}

function Lines({ lines, zoom, gap }: { lines: VisualLine[]; zoom?: boolean; gap?: string }) {
  const all = lines.flatMap((l) => l.points);
  const xs = [...new Set(all.map((p) => p.x))].sort((a, b) => String(a).localeCompare(String(b)));
  const values = all.map((p) => p.y!);
  const max = Math.max(...values), min = zoom ? Math.min(...values) : 0;
  const x = (v: number | string) => (xs.indexOf(v) / (xs.length - 1)) * 100;
  const y = (v: number) => 4 + ((max - v) / (max - min || 1)) * 92; // 4: room for the stroke
  const ends = lines.map((l) => y(l.points[l.points.length - 1].y!));
  return (
    <div className="visual-lines">
      <div className={gap ? "visual-lines__plot has-gap" : "visual-lines__plot"}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lines.map((l) => <path key={l.text} className={l.on ? "is-on" : undefined} d={`M${l.points.map((p) => `${x(p.x)} ${y(p.y!)}`).join("L")}`} />)}
        </svg>
        {gap && <span className="visual-lines__gap" style={{ top: percent(Math.min(...ends) / 100), height: percent(Math.abs(ends[0] - ends[1]) / 100) }}><b>{gap}</b></span>}
      </div>
      <div className="visual-key">
        {lines.map((l) => <span key={l.text}><i className={l.on ? "is-line is-on" : "is-line"} />{l.text}</span>)}
      </div>
    </div>
  );
}

// France, filled, above the average, outlined, on one scale.
function Pairs({ rows }: Extract<Visual, { kind: "pairs" }>) {
  const max = Math.max(...rows.flatMap((r) => [r.france, r.average ?? 0]));
  const bar = (value: number, tone: string) => (
    <div><i className={tone} style={{ width: percent(value / max) }} /><strong>{fmtEurHab(value)}</strong></div>
  );
  return (
    <>
      {rows.map((r) => (
        <div key={r.label} className="visual-pair">
          <span>{r.label}</span>
          <div>
            {bar(r.france, "is-on")}
            {r.average !== undefined && bar(r.average, "is-outline")}
          </div>
          {r.warning && <p>{r.warning}</p>}
        </div>
      ))}
      <div className="visual-key">
        <span><i className="is-on" />France</span>
        {rows.some((r) => r.average !== undefined) && <span><i className="is-outline" />Moyenne UE à 27</span>}
      </div>
    </>
  );
}

function Parts({ parts }: { parts: { label: string; value: number; text: string }[] }) {
  return (
    <>
      <div className="visual-parts">
        {parts.map((p) => <div key={p.label} style={{ flexGrow: Math.abs(p.value) }} />)}
      </div>
      <div className="visual-key visual-key--parts">
        {parts.map((p) => <span key={p.label}><i />{p.label} <strong>{p.text}</strong></span>)}
      </div>
    </>
  );
}

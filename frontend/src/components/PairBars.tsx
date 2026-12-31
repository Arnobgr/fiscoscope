import "../styles/lens.css";

// France against its yardsticks, as bars on one scale. `main`: the filled one.
export function PairBars({ title, rows }: { title: string; rows: { label: string; value: number; text: string; main?: boolean }[] }) {
  const max = Math.max(...rows.map((r) => r.value));
  return (
    <figure className="pair">
      <figcaption>{title}</figcaption>
      <dl>
        {rows.map((r) => (
          <div key={r.label} className={r.main ? "is-main" : undefined}>
            <dt>{r.label}</dt>
            <dd><i style={{ width: `${max > 0 ? (Math.max(0, r.value) / max) * 100 : 0}%` }} /><b>{r.text}</b></dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

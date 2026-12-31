import { useId } from "react";
import { Link } from "react-router-dom";
import type { Group } from "./dots";

// The groups by name, on narrow screens, where the small ones have no room for it in the lens.
export function GroupList({ title, groups }: { title: string; groups: Group[] }) {
  const id = useId();
  return (
    <section className="group-list">
      <h2 id={id}>{title}</h2>
      <ul aria-labelledby={id}>
        {groups.map((g) => {
          const line = <><i style={{ background: g.color, borderColor: g.edge }} /><span>{g.label}</span> <b>{g.amount}</b></>;
          return <li key={g.id}>{g.to ? <Link to={g.to}>{line}</Link> : <div>{line}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

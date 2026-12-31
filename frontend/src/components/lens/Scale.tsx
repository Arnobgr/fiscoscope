import { Link, useLocation } from "react-router-dom";
import { where, type scaleLinks } from "../../data/where";

// The magnification scale: the four levels, with links to those that can be reached.
export function Scale({ links }: { links: ReturnType<typeof scaleLinks> }) {
  const { pathname, search } = useLocation();
  const { level: current } = where(pathname, search);
  return (
    <nav className="scale" aria-label="Grossissement">
      {links.map(({ level, label, to }) => {
        const text = <><b><span>×</span>{10 ** (level - 1)}</b> {label}</>;
        return to
          ? <Link key={level} to={to} aria-current={level === current ? "step" : undefined}>{text}</Link>
          : <span key={level}>{text}</span>;
      })}
    </nav>
  );
}

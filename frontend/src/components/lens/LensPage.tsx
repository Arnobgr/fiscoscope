import type { ReactNode } from "react";
import type { scaleLinks } from "../../data/where";
import type { Scene } from "./dots";
import { Lens } from "./Lens";
import { Scale } from "./Scale";

// The layout of every page with the lens: the text, the lens and its scale, then the rest below.
export function LensPage({ scene, scale, loading, plate, below, children }: {
  scene: Scene | null; scale: ReturnType<typeof scaleLinks> | null; loading?: boolean;
  plate?: ReactNode; below?: ReactNode; children: ReactNode;
}) {
  return (
    <article className="lens-page">
      <div className="lens-page__text">{children}</div>
      <div className="lens-page__lens">
        <Lens scene={scene} loading={loading}>{plate}</Lens>
        {scale && <Scale links={scale} />}
      </div>
      {below && <div className="lens-page__below">{below}</div>}
    </article>
  );
}

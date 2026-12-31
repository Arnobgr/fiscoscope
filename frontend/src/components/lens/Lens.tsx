import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { aim, reducedMotion, step, type Dot, type Scene } from "./dots";
import { pack } from "./pack";
import "../../styles/lens.css";

const LONG = 24; // characters: a longer name covers the dots of its own group
const WAITING: Scene = { key: "waiting", offset: 0, groups: [] };

function draw(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, dots: readonly Dot[]) {
  const size = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const lens = size / 2;
  const disc = (d: Dot, r: number, color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc(lens + d.x * lens, lens + d.y * lens, r * lens, 0, 7);
    context.fill();
  };
  context.clearRect(0, 0, size, size);
  for (const d of dots) {
    if (!d.visible) continue;
    disc(d, d.r, d.edge);
    if (d.edge !== d.color) disc(d, d.r * 0.76, d.color);
  }
}

// The scene on screen, kept between pages like the dots.
let shown: string | undefined;

// The eyepiece: dots on a canvas, real links over them, or a plate in their place.
export function Lens({ scene, loading, children }: { scene: Scene | null; loading?: boolean; children?: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wake = useRef(() => {}); // draws until the dots are at rest
  const target = scene ?? (children ? null : WAITING);

  useEffect(() => {
    const element = canvas.current!; // React clears the ref before this effect ends: a frame can come in between
    const context = element.getContext("2d");
    if (!context) return;
    let frame = 0;
    const run = (now: number) => {
      const { dots, settled } = step(now, reducedMotion());
      draw(element, context, dots);
      frame = settled || document.hidden ? 0 : requestAnimationFrame(run);
    };
    wake.current = () => { if (!frame) frame = requestAnimationFrame(run); };
    wake.current();
    const resized = window.ResizeObserver && new ResizeObserver(() => wake.current());
    resized?.observe(element);
    const seen = () => wake.current();
    document.addEventListener("visibilitychange", seen);
    return () => {
      cancelAnimationFrame(frame);
      resized?.disconnect();
      document.removeEventListener("visibilitychange", seen);
      wake.current = () => {};
    };
  }, []);

  const key = target?.key ?? "plate";
  useEffect(() => {
    if (loading) return; // the dots wait where they are
    aim(target, performance.now());
    if (shown !== undefined && shown !== key && !reducedMotion())
      canvas.current!.animate?.([{ filter: "blur(6px)" }, { filter: "none" }], 350);
    shown = key;
    wake.current();
  }, [key, loading]); // eslint-disable-line react-hooks/exhaustive-deps -- a key names one scene

  const total = scene?.groups.reduce((sum, g) => sum + g.count, 0) ?? 0;
  const circles = pack(scene?.groups.map((g) => g.count) ?? []);
  return (
    <div className={children ? "lens is-plate" : "lens"}>
      <canvas ref={canvas} aria-hidden="true" />
      {children ? <div className="lens__plate">{children}</div>
        : loading ? <p className="lens__loading">Chargement…</p>
        : scene && (
          <ul key={scene.key} className="lens__groups">
            {scene.groups.map((g, i) => {
              if (!g.count) return null;
              const { x, y, r } = circles[i];
              const text = (
                <>
                  <span className="sr-only">{g.label}, {g.amount}</span>
                  <span className="lens__label" aria-hidden="true"><b>{g.amount}</b> <span className="lens__full">{g.label.length > LONG && g.short ? g.short : g.label}</span><span className="lens__short">{g.short ?? g.label}</span></span>
                </>
              );
              return (
                <li key={g.id} className={g.count < total / 10 ? "is-small" : undefined}
                  style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%`, width: `${r * 100}%`, height: `${r * 100}%` }}>
                  {g.to ? <Link to={g.to}>{text}</Link> : <div>{text}</div>}
                </li>
              );
            })}
          </ul>
        )}
    </div>
  );
}

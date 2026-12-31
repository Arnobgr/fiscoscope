import { dotSize, pack, placeDot, type Circle } from "./pack";

// The 1 000 dots. Their positions live here, outside React, so they carry on when the page changes.
export interface Group { id: string; label: string; short?: string; amount: string; count: number; color: string; edge?: string; to?: string }
export interface Scene { key: string; offset: number; groups: Group[] } // the groups take dots offset, offset + 1, …; no group: waiting, in grey
export interface Dot { x: number; y: number; r: number; color: string; edge: string; visible: boolean }

const COUNT = 1000;
const MOVE = 1000; // ms
const REST = 5000; // ms: still by then (WCAG 2.2.2)
const GREY = "#bebec8";
const LENS = { x: 0, y: 0, r: 0.95 };

// Where a dot goes: x, y, r and its two colours as numbers, so that all of it can be mixed on the way.
interface Place { at: number[]; color: string; edge: string }
interface Moving { from: number[]; to: Place; now: number[]; inside: boolean }

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const place = ({ x, y, r }: Circle, color: string, edge = color): Place => ({ at: [x, y, r, ...rgb(color), ...rgb(edge)], color, edge });
const waiting = (k: number) => place(placeDot(LENS, (k * 617) % COUNT, COUNT), GREY); // 617: neighbours are not in order

let moving: Moving[], dots: Dot[], start: number;
export function resetDots(): void {
  moving = Array.from({ length: COUNT }, (_, k) => ({ from: waiting(k).at, to: waiting(k), now: waiting(k).at, inside: true }));
  dots = moving.map(({ to: { at: [x, y, r], color, edge } }) => ({ x, y, r, color, edge, visible: true }));
  start = -Infinity;
}
resetDots();

// The place of each dot in the scene; undefined for the dots it leaves out.
function placesIn(scene: Scene | null): (Place | undefined)[] {
  if (!scene) return [];
  if (!scene.groups.length) return dots.map((_, k) => waiting(k));
  const circles = pack(scene.groups.map((g) => g.count));
  const size = Math.min(...scene.groups.flatMap((g, i) => (g.count ? [dotSize(circles[i], g.count)] : []))); // a dot is a euro in every group
  return [
    ...new Array<undefined>(scene.offset).fill(undefined),
    ...scene.groups.flatMap((g, i) => Array.from({ length: g.count }, (_, j) => place(placeDot(circles[i], j, g.count, size), g.color, g.edge))),
  ];
}

// `null`: every dot leaves.
export function aim(scene: Scene | null, now: number): void {
  const places = placesIn(scene);
  // Zooming in: the others move away from those that stay.
  const staying = dots.filter((d, k) => places[k] && d.visible);
  const middle = (axis: "x" | "y") => staying.reduce((sum, d) => sum + d[axis], 0) / (staying.length || 1);
  const [cx, cy] = [middle("x"), middle("y")];
  moving = moving.map(({ now: drawn, to }, k) => {
    const [x, y] = [dots[k].x, dots[k].y]; // drift included
    const from = [x, y, ...drawn.slice(2)];
    const goal = places[k];
    if (goal) return { from, now: from, to: goal, inside: true };
    const angle = Math.atan2(y - cy, x - cx), way = dots[k].visible ? 2.4 : 0;
    const at = [x + Math.cos(angle) * way, y + Math.sin(angle) * way, ...from.slice(2)];
    return { from, now: from, to: { ...to, at }, inside: false };
  });
  start = now;
}

// Moves the dots to where they are at `now`; `still`: straight to the end.
export function step(now: number, still: boolean): { dots: readonly Dot[]; settled: boolean } {
  const age = still ? Infinity : Math.max(0, now - start); // a frame can be older than `aim`
  const arrived = age >= MOVE;
  const eased = arrived ? 1 : 1 - (1 - age / MOVE) ** 4;
  const drift = 0.15 * eased * Math.max(0, Math.min(1, (REST - age) / (REST - MOVE)));
  moving.forEach((m, k) => {
    m.now = arrived ? m.to.at : m.from.map((v, i) => v + (m.to.at[i] - v) * eased);
    const [x, y, r, ...colors] = m.now;
    const mixed = (first: number) => `rgb(${colors.slice(first, first + 3).map(Math.round)})`;
    const d = dots[k];
    d.x = x + Math.sin(now / 900 + k) * r * drift;
    d.y = y + Math.cos(now / 1100 + k * 1.7) * r * drift;
    d.r = r;
    d.color = arrived ? m.to.color : mixed(0);
    d.edge = arrived ? m.to.edge : mixed(3);
    d.visible = m.inside || (d.visible && !arrived);
  });
  return { dots, settled: age >= REST };
}

export const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

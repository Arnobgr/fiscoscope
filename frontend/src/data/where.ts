import { matchPath } from "react-router-dom";
import { questionBySlug, questionForKpi } from "./questions";
import { STREAMS, type Stream } from "./streams";

// Where the reader is, read from the address alone, so that a link opened cold looks right at once.

export type ViewId = "ou" | "dou" | "qui" | "quoi"; // the four views of the 1 000 € (data/views.ts)
export type Level = 1 | 2 | 3 | 4;
export interface Where { level: Level | null; area?: Stream; tone: "cream" | "navy" | "area" }

const areaById = (id: string | null | undefined) => STREAMS.find((s) => s.id === id);

export function where(pathname: string, search: string): Where {
  if (pathname === "/") return { level: 1, tone: "cream" };
  const inArea = matchPath("/postes/:id", pathname);
  const area = areaById(inArea ? inArea.params.id : new URLSearchParams(search).get("poste"));
  const level = inArea ? area && 2
    : questionBySlug(matchPath("/questions/:slug", pathname)?.params.slug) ? 3
    : questionForKpi(matchPath("/kpi/:slug", pathname)?.params.slug) ? 4 : undefined;
  if (!level) return { level: null, tone: "cream" };
  return area ? { level, area, tone: "area" } : { level, tone: "navy" };
}

export const withArea = (path: string, area?: Stream) => (area ? `${path}?poste=${area.id}` : path);

// The four steps of the magnification scale; no `to` when a step cannot be reached from here.
export function scaleLinks({ view, area, question }: {
  level: Level; view?: ViewId; area?: Stream; question?: { slug: string; kpiId: string };
}): { level: Level; label: string; to?: string }[] {
  return [
    { level: 1, label: "L’ensemble", to: view && view !== "ou" ? `/?vue=${view}` : "/" },
    { level: 2, label: "Un poste", to: area && `/postes/${area.id}` },
    { level: 3, label: "Une question", to: question && withArea(`/questions/${question.slug}`, area) },
    { level: 4, label: "Les données", to: question ? withArea(`/kpi/${question.kpiId}`, area) : area && "/depenses" },
  ];
}

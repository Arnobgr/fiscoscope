import { useEffect, useState } from "react";
import { getKpi, getMeta } from "./api";
import { buildView, bySlug } from "./registry";
import type { KpiView, Meta } from "./types";

export function useMeta() {
  const [meta, setMeta] = useState<Meta | null>(null);
  useEffect(() => { getMeta().then(setMeta).catch(() => setMeta(null)); }, []);
  return meta;
}
// A payload as it is served. Its state belongs to its name, so a page can switch from one to another.
export function usePayload<T>(name: string) {
  const [loaded, setLoaded] = useState<{ name: string; data: T | null } | null>(null); // data null: failed
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    getKpi(name)
      .then((data) => live && setLoaded({ name, data: data as T }))
      .catch(() => live && setLoaded({ name, data: null }));
    return () => { live = false; };
  }, [name, attempt]);
  const current = loaded?.name === name ? loaded : null;
  const retry = () => { setLoaded(null); setAttempt(attempt + 1); };
  return { data: current?.data ?? null, error: !!current && !current.data, retry };
}
export function useKpiView(slug: string) {
  const [view, setView] = useState<KpiView | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    getKpi(bySlug(slug)!.apiId)
      .then((raw) => live && setView(buildView(slug, raw)))
      .catch(() => live && setError(true));
    return () => { live = false; };
  }, [slug, attempt]);
  const retry = () => { setError(false); setAttempt(attempt + 1); };
  return { view, error, retry };
}

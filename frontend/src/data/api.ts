import type { Meta } from "./types";

const BASE = import.meta.env.VITE_API_BASE ?? "";

// Fixtures for dev/test (used when BASE is empty). Lazy: each is its own chunk,
// loaded on first use, so the ~0.5 MB performance drill-down files never weigh
// on the main bundle.
const fixtures = import.meta.glob("../fixtures/*.json", { import: "default" }) as Record<string, () => Promise<unknown>>;
async function fixture(name: string): Promise<unknown> {
  const hit = fixtures[`../fixtures/${name}.json`];
  if (!hit) throw new Error(`fixture not found: ${name}`);
  return hit();
}

let cache = new Map<string, Promise<unknown>>(); // the requests, so that two components asking at once share one
export function _resetCache() { cache = new Map(); }

function load(name: string, apiPath: string): Promise<unknown> {
  const hit = cache.get(name);
  if (hit) return hit;
  const request = BASE
    ? fetch(`${BASE}${apiPath}`).then((r) => {
        if (!r.ok) throw new Error(`${apiPath} -> ${r.status}`);
        return r.json();
      })
    : fixture(name);
  cache.set(name, request);
  request.catch(() => cache.delete(name)); // a retry asks again
  return request;
}

export async function getMeta(): Promise<Meta> {
  return load("meta", "/api/meta") as Promise<Meta>;
}
export async function getKpi(apiId: string): Promise<unknown> {
  return load(apiId, `/api/kpi/${apiId}`);
}

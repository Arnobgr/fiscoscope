import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { getMeta, getKpi, _resetCache } from "./api";

beforeEach(() => _resetCache());

describe("api (fixtures mode)", () => {
  it("getMeta returns the meta fixture", async () => {
    const m = await getMeta();
    expect(typeof m.last_run).toBe("string");
  });
  it("getKpi returns a raw KPI by apiId", async () => {
    const raw = await getKpi("kpi_overhead_rate");
    expect(raw).toMatchObject({ kpi_id: "overhead_rate" });
  });
  it("caches: second call returns same reference", async () => {
    const a = await getKpi("kpi_overhead_rate");
    const b = await getKpi("kpi_overhead_rate");
    expect(a).toBe(b);
  });
});

describe("api (served by the backend)", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });
  const served = async (fetch: () => Promise<unknown>) => {
    vi.stubEnv("VITE_API_BASE", "https://api.test");
    vi.stubGlobal("fetch", fetch);
    vi.resetModules();
    return import("./api");
  };
  it("downloads once a payload asked for twice at the same time", async () => {
    const fetch = vi.fn(async () => ({ ok: true, json: async () => ({ a: 1 }) }));
    const api = await served(fetch);
    const [a, b] = await Promise.all([api.getKpi("spending_breakdown"), api.getKpi("spending_breakdown")]);
    expect(a).toBe(b);
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("asks again after a failure", async () => {
    const fetch = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ a: 1 }) })).mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ a: 0 }) });
    const api = await served(fetch);
    await expect(api.getKpi("x")).rejects.toThrow("503");
    expect(await api.getKpi("x")).toEqual({ a: 1 });
  });
});

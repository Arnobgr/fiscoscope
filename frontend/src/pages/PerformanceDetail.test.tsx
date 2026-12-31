import { afterEach, describe, it, expect, vi } from "vitest";
import { configure, render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import * as api from "../data/api";
import { PerformanceDetail } from "./PerformanceDetail";
import { KpiDetail } from "./KpiDetail";

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/performance" element={<PerformanceDetail />} />
        <Route path="/kpi/:slug" element={<KpiDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

// 2,000 rows are slow to search on a busy machine
configure({ asyncUtilTimeout: 10_000 });
vi.setConfig({ testTimeout: 30_000 });
afterEach(() => { vi.restoreAllMocks(); });

describe("PerformanceDetail", () => {
  it("opens on the year of the share shown elsewhere, and offers the newer report", async () => {
    renderAt("/performance");
    await waitFor(() => expect(screen.getByRole("heading", { name: /En 2024, sur l’ensemble des missions/ })).toBeInTheDocument());
    const summary = screen.getByRole("region", { name: "Bilan 2024" });
    expect(within(summary).getByText("760")).toBeInTheDocument(); // of 2,011 counted: the 38 % of the KPI
    expect(screen.getByRole("combobox")).toHaveValue("2024");
    expect(screen.getByRole("option", { name: "2025" })).toBeInTheDocument();
  });

  it("honours ?annee= and lists missions alphabetically, accents ignored", async () => {
    const { container } = renderAt("/performance?annee=2022");
    await waitFor(() => expect(screen.getByRole("heading", { name: /En 2022/ })).toBeInTheDocument());
    const names = [...container.querySelectorAll(".perf-mission__name")].map((n) => n.textContent!);
    const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    expect(names.length).toBeGreaterThan(30);
    expect(names.map(norm)).toEqual([...names.map(norm)].sort());
  });

  it("filters to not-reported results only", async () => {
    const { container } = renderAt("/performance?annee=2025");
    await waitFor(() => expect(screen.getByRole("heading", { name: /En 2025/ })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("radio", { name: "Résultats non renseignés" }));
    const statuses = [...container.querySelectorAll(".perf-table__row td:last-child")].map((td) => td.textContent);
    expect(statuses.length).toBe(292);
    expect(new Set(statuses)).toEqual(new Set(["Résultat non renseigné"]));
  });

  it("is reachable from the KPI detail page", async () => {
    renderAt("/kpi/performance");
    const link = await screen.findByRole("link", { name: /Voir chaque indicateur/ });
    expect(link).toHaveAttribute("href", "/performance");
  });

  it.each(["kpi_performance", "performance_detail_2024"])("keeps its title when %s fails, and asks again", async (name) => {
    const real = api.getKpi;
    let down = true;
    vi.spyOn(api, "getKpi").mockImplementation((id) => (down && id === name ? Promise.reject(new Error("down")) : real(id)));
    renderAt("/performance");
    const retry = await screen.findByRole("button", { name: "Réessayer" });
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    down = false;
    fireEvent.click(retry);
    expect(await screen.findByRole("heading", { name: /En 2024, sur l’ensemble/ })).toBeInTheDocument();
  });

  it("another year can be chosen when one fails", async () => {
    const real = api.getKpi;
    vi.spyOn(api, "getKpi").mockImplementation((id) => (id === "performance_detail_2024" ? Promise.reject(new Error("down")) : real(id)));
    renderAt("/performance");
    await screen.findByRole("button", { name: "Réessayer" });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "2022" } });
    expect(await screen.findByRole("heading", { name: /En 2022, sur l’ensemble/ })).toBeInTheDocument();
  });
});

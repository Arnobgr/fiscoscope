import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Overview } from "./Overview";
import * as api from "../data/api";
import { REGISTRY } from "../data/registry";

const open = () => render(<MemoryRouter><Overview /></MemoryRouter>);

afterEach(() => vi.restoreAllMocks());

describe("Overview", () => {
  it("shows one card per KPI under its three sections, efficiency first", async () => {
    open();
    expect(screen.getByRole("heading", { level: 1, name: "Tous les indicateurs" })).not.toHaveClass("sr-only");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Efficacité administrative", "Soutenabilité des finances publiques", "Dépenses & résultats",
    ]);
    await screen.findByRole("link", { name: /^Charge de la dette/ });
    const cards = screen.getAllByRole("link").map((c) => c.getAttribute("href")!).filter((href) => href.startsWith("/kpi/"));
    expect(cards.sort()).toEqual(REGISTRY.map((e) => `/kpi/${e.slug}`).sort());
    expect(screen.getByRole("link", { name: /Où vont 1\s000\s€/ })).toHaveAttribute("href", "/depenses");
  });
  it("gives the cards about an area its dot, and the others none", async () => {
    open();
    const card = await screen.findByRole("link", { name: /^Charge de la dette/ });
    expect([...card.querySelectorAll<HTMLElement>(".area-dots i")].map((i) => i.title)).toEqual(["Intérêts de la dette"]);
    expect(screen.getByRole("link", { name: /^Impôts et cotisations/ }).querySelector(".area-dots")).toBeNull();
  });
  it("keeps the other cards when one fails", async () => {
    const real = api.getKpi;
    vi.spyOn(api, "getKpi").mockImplementation((id) => id === "kpi_pensions" ? Promise.reject(new Error("down")) : real(id));
    open();
    expect(await screen.findByRole("button", { name: "Réessayer" })).toBeInTheDocument();
    expect(document.querySelectorAll("a.kpi-card")).toHaveLength(REGISTRY.length - 1);
  });
});

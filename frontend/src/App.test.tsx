import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

describe("routes", () => {
  it("opens on Le trajet", () => {
    renderAt("/");
    expect(screen.getByRole("heading", { level: 1 }).textContent?.replace(/\s/g, " ")).toBe("Où vont 1 000 € d’argent public ?");
  });
  it("keeps the dashboard at /indicateurs, without any verdict", async () => {
    const { container } = renderAt("/indicateurs");
    await waitFor(() => expect(container.querySelectorAll("a.kpi-card")).toHaveLength(18));
    expect(container.textContent).not.toMatch(/favorable|friction/i);
    expect(document.title).toBe("Tous les indicateurs | Fiscoscope");
  });
  it("keeps the /kpi/:slug links, back to /indicateurs", async () => {
    renderAt("/kpi/friction_ratio");
    expect(await screen.findByRole("heading", { level: 1, name: "Poids du socle de l’État" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "← Tous les indicateurs" })).toHaveAttribute("href", "/indicateurs");
    expect(document.title).toBe("Poids du socle de l’État | Fiscoscope");
  });
  it("shows a French 404 on an unknown route", () => {
    renderAt("/nimporte/quoi");
    expect(screen.getByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour à l’accueil" })).toHaveAttribute("href", "/");
  });
});

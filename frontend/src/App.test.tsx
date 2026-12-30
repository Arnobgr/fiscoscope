import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "./App";

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

describe("routes", () => {
  it("opens on the 1 000 €", () => {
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
  it("opens a new page at the top, but stays in place within a page", async () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderAt("/");
    await userEvent.click((await screen.findAllByRole("button", { name: /Santé/ }))[0]);
    expect(scroll).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("link", { name: "Tous les indicateurs" }));
    expect(scroll).toHaveBeenCalledExactlyOnceWith(0, 0);
    scroll.mockRestore();
  });
  it("shows a French 404 on an unknown route", () => {
    renderAt("/nimporte/quoi");
    expect(screen.getByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour à l’accueil" })).toHaveAttribute("href", "/");
  });
});

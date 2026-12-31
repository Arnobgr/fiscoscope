import { describe, it, expect, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, RouterProvider, createMemoryRouter } from "react-router-dom";
import App from "./App";
import * as api from "./data/api";

function renderAt(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
}

describe("routes", () => {
  it("opens on a finding about the 1 000 €", async () => {
    renderAt("/");
    expect(await screen.findByRole("heading", { level: 1, name: /^Sur 1\s000\s€ d’argent public, 235 partent aux retraites\.$/ })).toBeInTheDocument();
    expect(document.title.replace(/\s/g, " ")).toBe("Où vont 1 000 € d’argent public ? | Fiscoscope");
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
    await userEvent.click(screen.getByRole("button", { name: "D’où il vient" }));
    expect(scroll).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("link", { name: "Tous les indicateurs" }));
    expect(scroll).toHaveBeenCalledExactlyOnceWith(0, 0);
    scroll.mockRestore();
  });
  it("opens a deep link in its own colour", () => {
    renderAt("/kpi/debt_service?poste=dette");
    const shell = document.querySelector<HTMLElement>(".app-shell")!;
    expect(shell.style.getPropertyValue("--bg")).toBe("#62259d");
    expect(shell.style.getPropertyValue("--fg")).toBe("#ffffff");
    expect(document.querySelector<HTMLElement>(".flood")!.style.background).toBe("rgb(98, 37, 157)");
  });
  it("keeps the area when the reader asks for euros per inhabitant", async () => {
    renderAt("/kpi/debt_service?poste=dette");
    const bg = () => document.querySelector<HTMLElement>(".app-shell")!.style.getPropertyValue("--bg");
    await userEvent.click(await screen.findByRole("radio", { name: /par habitant/ }));
    expect(screen.getByRole("radio", { name: /par habitant/ })).toBeChecked();
    expect(bg()).toBe("#62259d");
    await userEvent.click(screen.getByRole("radio", { name: /% des recettes/ }));
    expect(screen.getByRole("radio", { name: /% des recettes/ })).toBeChecked();
    expect(bg()).toBe("#62259d");
  });
  it("ignores an unknown area", () => {
    renderAt("/questions/combien-coute-la-dette?poste=xyz");
    expect(document.querySelector<HTMLElement>(".app-shell")!.style.getPropertyValue("--bg")).toBe("var(--navy)");
  });
  it("moves focus to the title on a new page, not on the first one", async () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderAt("/methodologie");
    expect(document.body).toHaveFocus();
    await userEvent.click(screen.getByRole("link", { name: "Tous les indicateurs" }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveFocus());
    scroll.mockRestore();
  });
  it.each([["/kpi/debt_service", /^Charge de la dette/], ["/depenses", /^Où vont 1\s000\s€/]])("%s has its title before its data, and without it", async (path, name) => {
    api._resetCache();
    const down = vi.spyOn(api, "getKpi").mockRejectedValue(new Error("down"));
    renderAt(path);
    const title = screen.getByRole("heading", { level: 1, name });
    expect(await screen.findByText(/n’a pas pu être chargé/)).toBeInTheDocument();
    expect(title).toBeInTheDocument(); // the same element: it keeps the focus
    down.mockRestore();
  });
  it.each([["dette", "/postes/dette"], ["xyz", "/"]])("sends the old link /?flux=%s to %s, in place", async (flux, path) => {
    const router = createMemoryRouter([{ path: "*", element: <App /> }], { initialEntries: ["/methodologie", `/?flux=${flux}`], initialIndex: 1 });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(router.state.location.pathname + router.state.location.search).toBe(path));
    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe("/methodologie");
  });
  it("shows a French 404 on an unknown route", () => {
    renderAt("/nimporte/quoi");
    expect(screen.getByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour à l’accueil" })).toHaveAttribute("href", "/");
  });
});

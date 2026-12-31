import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AppShell } from "./AppShell";

describe("AppShell", () => {
  it("renders the title and a last-updated badge", () => {
    render(
      <MemoryRouter>
        <AppShell lastUpdated="2026-05-21T10:03:39Z">
          <p>contenu</p>
        </AppShell>
      </MemoryRouter>,
    );
    expect(screen.getByRole("banner")).toHaveTextContent(/Fiscoscope/i);
    expect(screen.getByText(/Dernière mise à jour/i)).toHaveTextContent(/21 mai 2026/);
    expect(screen.getByText("contenu")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toContainElement(screen.getByText(/Dernière mise à jour/i));
    const nav = within(screen.getByRole("navigation", { name: "Navigation principale" }));
    expect(nav.getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Explorer", "/"], ["Toutes les questions", "/questions"],
      ["Tous les indicateurs", "/indicateurs"], ["Près de chez vous", "/finances-locales"],
    ]);
    expect(nav.getByRole("link", { current: "page" })).toHaveTextContent("Explorer");
  });
  it("gives the page of local finances the width of the lens", () => {
    render(<MemoryRouter initialEntries={["/finances-locales?code=33"]}><AppShell>contenu</AppShell></MemoryRouter>);
    expect(screen.getByRole("main")).toHaveClass("is-wide");
  });
});

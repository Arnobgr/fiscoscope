import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import * as api from "../data/api";
import { QUESTIONS } from "../data/questions";

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const DEBT = "/questions/combien-coute-la-dette";

afterEach(() => vi.restoreAllMocks());

describe("QuestionPage", () => {
  it("answers, then situates, limits and sources the figure", async () => {
    const { container } = renderAt(DEBT);
    expect(await screen.findByText(/^En 2025, 4,20\s€ sur 100\s€ de recettes publiques/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: /^Combien coûte la dette\s\?$/ })).toBeInTheDocument();
    expect(document.title).toMatch(/^Combien coûte la dette\s\? \| Fiscoscope$/);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.replace(/\s/g, " "))).toEqual([
      "Intérêts payés, en € pour 100 € de recettes publiques", "Pour situer ce chiffre", "Ce que ce chiffre ne dit pas", "Vérifier par soi-même",
    ]);
    for (const figure of [/^3,78\s€/, /^4,08\s€/, /^953\s€/]) expect(screen.getByText(figure)).toBeInTheDocument();
    expect(container).toHaveTextContent(/pas le remboursement du capital/);
    expect(container).toHaveTextContent(/Sources : INSEE pour la France/);
    expect(screen.getByRole("link", { name: "Données et méthode" })).toHaveAttribute("href", "/kpi/debt_service");
    expect(screen.getByRole("link", { name: /Toutes les questions/ })).toHaveAttribute("href", "/questions");
  });
  it("shows the average at first and describes the chart in words", async () => {
    renderAt(DEBT);
    expect(await screen.findByRole("checkbox", { name: "Moyenne UE à 27" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Allemagne" })).not.toBeChecked();
    expect(screen.getByRole("figure")).toHaveTextContent(/France : 6,79\s€ en 1995, 2,43\s€ en 2020, 4,20\s€ en 2025\. Moyenne UE à 27 : 11,40\s€ en 1995, 2,91\s€ en 2021, 4,08\s€ en 2025\./);
  });
  it("links to the neighbouring questions of the theme", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {}); // not in jsdom
    const other = { ...QUESTIONS[0], slug: "autre", question: "Une autre question" };
    QUESTIONS.push(other, { ...other, slug: "ailleurs", theme: "recettes" });
    try {
      renderAt(DEBT);
      expect(screen.queryByRole("link", { name: /Question précédente/ })).toBeNull();
      await userEvent.click(screen.getByRole("link", { name: /Question suivante.*Une autre question/ }));
      expect(screen.getByRole("heading", { level: 1, name: "Une autre question" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Question précédente.*Combien coûte la dette/ })).toHaveAttribute("href", DEBT);
      expect(screen.queryByRole("link", { name: /Question suivante/ })).toBeNull();
    } finally { QUESTIONS.splice(-2); }
  });
  it("offers to retry when the data fails to load", async () => {
    vi.spyOn(api, "getKpi").mockRejectedValueOnce(new Error("down"));
    renderAt(DEBT);
    await userEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    expect(await screen.findByText(/^En 2025, 4,20\s€/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Réessayer" })).toBeNull();
  });
  it("shows the 404 page for an unknown question", () => {
    renderAt("/questions/inconnue");
    expect(screen.getByRole("heading", { level: 1, name: "Page introuvable" })).toBeInTheDocument();
  });
});

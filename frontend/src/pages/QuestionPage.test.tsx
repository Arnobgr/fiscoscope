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
    expect(screen.getByRole("link", { name: "← Toutes les questions" })).toHaveAttribute("href", "/questions");
  });
  it("shows the average at first and describes the chart in words", async () => {
    renderAt(DEBT);
    expect(await screen.findByRole("checkbox", { name: "Moyenne UE à 27" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Allemagne" })).not.toBeChecked();
    expect(screen.getByRole("figure")).toHaveTextContent(/France : 6,79\s€ en 1995, 2,43\s€ en 2020, 4,20\s€ en 2025\. Moyenne UE à 27 : 11,40\s€ en 1995, 2,91\s€ en 2021, 4,08\s€ en 2025\./);
  });
  it("links to the neighbouring questions of the theme", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {}); // not in jsdom
    renderAt(DEBT);
    expect(screen.getByRole("link", { name: /Question suivante.*Le déficit était-il prévu/ })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: /Question précédente.*D’où vient le déficit/ }));
    await userEvent.click(screen.getByRole("link", { name: /Question précédente.*L’État et les administrations/ }));
    expect(screen.getByRole("heading", { level: 1, name: /^L’État et les administrations dépensent-ils/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Question précédente/ })).toBeNull(); // first of its theme
  });
  it("shows the note on the ministry's error with the monthly budget", async () => {
    const { container } = renderAt("/questions/ou-en-est-le-budget-de-l-etat-cette-annee");
    expect(await screen.findByRole("img", { name: /^Dépenses\s: 383,9\sMd€\. Recettes\s: 311,5\sMd€\. Écart\s: 72,4\sMd€\.$/ })).toBeInTheDocument();
    expect(container).toHaveTextContent(/le total des recettes publié par le ministère \(219,1\sMd€\) ne correspond pas/);
  });
  it.each(QUESTIONS.map((q) => [q.slug, q] as const))("%s is complete", async (slug, q) => {
    const { container } = renderAt(`/questions/${slug}`);
    expect(await screen.findByRole("link", { name: "Données et méthode" })).toHaveAttribute("href", `/kpi/${q.kpiId}`);
    expect(screen.getByRole("figure")).toHaveTextContent(q.chartTitle.replace(/\s/g, " "));
    if (q.page !== "line") expect(screen.getByRole("img")).toHaveAccessibleName(/\d/);
    expect(container.textContent).not.toMatch(/undefined|NaN|\bnull\b/);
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

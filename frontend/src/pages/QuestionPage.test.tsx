import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import * as api from "../data/api";
import { QUESTIONS } from "../data/questions";

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const DEBT = "/questions/combien-coute-la-dette";

afterEach(() => vi.restoreAllMocks());

describe("QuestionPage", () => {
  it("answers in its title, then gives the yardstick, the references, the limits and the source", async () => {
    const { container } = renderAt(DEBT);
    const title = screen.getByRole("heading", { level: 1, name: /^Combien coûte la dette\s\?$/ }); // alone while loading
    await waitFor(() => expect(title).toHaveTextContent(/^Combien coûte la dette \? En 2025, 4,20 € sur 100 € .* depuis 2020\.$/));
    expect(document.title).toMatch(/^Combien coûte la dette\s\? \| Fiscoscope$/);
    expect(container).toHaveTextContent("Comparable à la moyenne de l’UE à 27 : 4,20 € contre 4,08 € en 2025.");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.replace(/\s/g, " "))).toEqual([
      "Intérêts payés, en € pour 100 € de recettes publiques", "À regarder ensuite", "Ce que ce chiffre ne dit pas",
    ]);
    for (const figure of [/^3,78\s€/, /^4,08\s€/, /^953\s€/]) expect(screen.getByText(figure)).toBeInTheDocument();
    expect(container).toHaveTextContent(/pas le remboursement du capital/);
    expect(container).toHaveTextContent(/Sources : INSEE pour la France/);
    expect(screen.getByRole("link", { name: "Voir les données et la méthode" })).toHaveAttribute("href", "/kpi/debt_service");
    expect(screen.queryByRole("link", { name: "← Toutes les questions" })).toBeNull(); // the header has it
  });
  it("shows the average on the chart, without checkboxes, and describes it in words", async () => {
    renderAt(DEBT);
    expect(await screen.findByRole("figure")).toHaveTextContent(/France : 6,79\s€ en 1995, 2,43\s€ en 2020, 4,20\s€ en 2025\. Moyenne UE à 27 : 11,40\s€ en 1995, 2,91\s€ en 2021, 4,08\s€ en 2025\./);
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
  it("puts the chart in the lens once it is there, and grey dots before", async () => {
    const { container } = renderAt(DEBT);
    expect(container.querySelector(".lens")).not.toHaveClass("is-plate");
    expect(container.querySelector(".lens")).toContainElement(await screen.findByRole("figure"));
    expect(container.querySelector(".lens")).toHaveClass("is-plate");
  });
  it("keeps the area on the links about it, and only on them", async () => {
    renderAt(`${DEBT}?poste=dette`);
    expect(await screen.findByRole("link", { name: "Voir les données et la méthode" })).toHaveAttribute("href", "/kpi/debt_service?poste=dette");
    const list = screen.getByRole("heading", { name: "À regarder ensuite" }).nextElementSibling as HTMLElement;
    expect(within(list).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/questions/depense-t-on-plus-qu-on-ne-recoit?poste=dette", "/questions/les-retraites-pesent-elles-plus-qu-avant",
    ]);
  });
  it("zooms out to the area, or to the view the question belongs to", () => {
    const scale = () => within(screen.getByRole("navigation", { name: "Grossissement" })).getAllByRole("link").map((a) => a.getAttribute("href"));
    const { unmount } = renderAt(`${DEBT}?poste=dette`);
    expect(scale().slice(0, 2)).toEqual(["/", "/postes/dette"]);
    unmount();
    renderAt("/questions/d-ou-vient-le-deficit");
    expect(scale()).toEqual(["/?vue=dou", "/questions/d-ou-vient-le-deficit", "/kpi/deficit_subsector"]);
  });
  it("gives no yardstick where there is no fair one", async () => {
    const { container } = renderAt("/questions/d-ou-vient-le-deficit");
    await screen.findByRole("figure");
    expect(container).not.toHaveTextContent(/Repère|moyenne|qu’en \d{4}\s:/);
  });
  it("draws the levels of education in pairs, the warning beside its bar", async () => {
    const { container } = renderAt("/questions/a-quel-niveau-va-l-argent-de-l-education?poste=education");
    const drawing = await screen.findByRole("img", { name: /Collège et lycée\s: France 43\s€, UE à 27 36\s€/ });
    expect(drawing.querySelectorAll(".visual-pair")).toHaveLength(5);
    const higher = [...drawing.querySelectorAll(".visual-pair")].find((p) => p.textContent!.startsWith("Enseignement supérieur"))!;
    expect(higher).toHaveTextContent(/8 €.*16 €.*À comparer avec prudence/);
    expect(container).toHaveTextContent("Plus qu’en Europe pour le collège et le lycée (43 € contre 36 €)");
    expect(container.querySelector(".references")).toBeNull();
  });
  it("writes the effort on education with one decimal, in words too", async () => {
    renderAt("/questions/depense-t-on-moins-qu-avant-pour-l-education");
    expect(await screen.findByRole("figure")).toHaveTextContent(/France : 5,8\s% en 1995, .*5,1\s% en 2024\./);
  });
  it("opens another question, whose data loads in its own page", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {}); // not in jsdom
    renderAt("/questions/combien-preleve-t-on-en-impots-et-cotisations");
    await userEvent.click(screen.getByRole("link", { name: /niches fiscales/ }));
    expect(await screen.findByRole("heading", { level: 1, name: /niches fiscales\s\? 88\smilliards\sd’euros en 2024/ })).toHaveFocus();
  });
  it("shows the note on the ministry's error with the monthly budget", async () => {
    const { container } = renderAt("/questions/ou-en-est-le-budget-de-l-etat-cette-annee");
    expect(await screen.findByRole("img", { name: /^Dépenses\s: 383,9\sMd€\. Recettes\s: 311,5\sMd€\. Écart\s: 72,4\sMd€\.$/ })).toBeInTheDocument();
    expect(container).toHaveTextContent(/le total des recettes publié par le ministère \(219,1\sMd€\) ne correspond pas/);
  });
  it.each(QUESTIONS.map((q) => [q.slug, q] as const))("%s is complete", async (slug, q) => {
    const { container } = renderAt(`/questions/${slug}`);
    expect(await screen.findByRole("link", { name: "Voir les données et la méthode" })).toHaveAttribute("href", `/kpi/${q.kpiId}`);
    expect(await screen.findByRole("figure")).toHaveTextContent(q.chartTitle.replace(/\s/g, " "));
    if (q.visual !== "line") expect(screen.getByRole("img")).toHaveAccessibleName(/\d/);
    expect(container.textContent).not.toMatch(/undefined|NaN|\bnull\b/);
  });
  it("offers to retry when the data fails to load", async () => {
    vi.spyOn(api, "getKpi").mockRejectedValueOnce(new Error("down"));
    renderAt(DEBT);
    await userEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    expect(await screen.findByRole("heading", { level: 1, name: /En 2025, 4,20\s€/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Réessayer" })).toBeNull();
  });
  it("shows the 404 page for an unknown question", () => {
    renderAt("/questions/inconnue");
    expect(screen.getByRole("heading", { level: 1, name: "Page introuvable" })).toBeInTheDocument();
  });
});

import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import raw from "../fixtures/spending_breakdown.json";
import * as api from "../data/api";
import type { SpendingBreakdownData } from "../data/types";
import { Trajet } from "./Trajet";

function Where() {
  return <span data-testid="search">{useLocation().search}</span>;
}
async function renderAt(url: string) {
  render(<MemoryRouter initialEntries={[url]}><Trajet /><Where /></MemoryRouter>);
  await screen.findByRole("heading", { name: "Où ils vont" });
}
const text = (el: Element = document.body) => el.textContent!.replace(/\s/g, " "); // no-break spaces
const section = (name: RegExp) => screen.getByRole("heading", { level: 2, name }).closest("section")!;
const pressed = (el: HTMLElement) => within(el).getAllByRole("button", { pressed: true }).map((b) => text(b));

function serve(change: (d: SpendingBreakdownData) => void) {
  const data = structuredClone(raw) as unknown as SpendingBreakdownData;
  change(data);
  vi.spyOn(api, "getKpi").mockResolvedValue(data);
}
beforeEach(() => api._resetCache());
afterEach(() => vi.restoreAllMocks());

describe("Trajet", () => {
  it("opens on the latest year, following the debt", async () => {
    await renderAt("/");
    expect(text()).toContain("En 2024, les administrations françaises ont dépensé 1 672 milliards d’euros.");
    expect(text()).toContain("Environ 900 € viennent des recettes");
    expect(text()).toContain("Environ 100 € sont empruntés.");
    expect(text()).toContain("En 2024, sur 1 000 €, on consacre plus aux retraites et à la santé qu’en 1995, et moins aux intérêts de la dette et aux autres aides sociales.");
    expect(text()).toContain("Vous avez suivi : Intérêts de la dette");
    expect(text()).toContain("57,3 % du PIB en France et 48,8 % en moyenne dans l’Union européenne");
    expect(screen.getByRole("link", { name: "Données et méthode" })).toHaveAttribute("href", "/depenses");
  });

  it("follows the stream of the URL in every section", async () => {
    await renderAt("/?flux=sante");
    expect(pressed(section(/Où ils vont/))).toEqual(["156 € Santé"]);
    expect(pressed(section(/Ce qui a changé/))[0]).toContain("Santé");
    expect(text(section(/voisins/))).toContain("En bleu : Santé.");
    expect(text()).toContain("Vous avez suivi : Santé");
  });

  it("lists what the stream contains, and says what is counted elsewhere", async () => {
    await renderAt("/?flux=sante");
    const box = () => document.querySelector<HTMLElement>(".trajet__covers")!;
    expect(within(box()).getAllByRole("listitem").map((li) => text(li))).toEqual([
      "Services hospitaliers 65 €", "Services ambulatoires 55 €", "Produits, appareils et matériels médicaux 26 €",
      "Services de santé publique 5 €", "R & D dans le domaine de la santé 4 €", "Autres 1 €",
    ]);
    expect(text(box())).toContain("Les aides liées à la maladie et au handicap (50 €), dont les arrêts de travail, sont comptées dans « Autres aides sociales ».");
    expect(within(box()).getByRole("link", { name: "Voir toutes les lignes" })).toHaveAttribute("href", "/depenses");
    fireEvent.click(within(section(/Où ils vont/)).getByRole("button", { name: /Retraites/ }));
    expect(within(box()).queryByRole("list")).toBeNull();
    expect(text(box())).toContain("Les pensions de réversion (24 €) sont comptées dans « Autres aides sociales ».");
  });

  it("writes the choice in the URL, from either list", async () => {
    await renderAt("/");
    fireEvent.click(within(section(/Où ils vont/)).getByRole("button", { name: /Éducation/ }));
    expect(screen.getByTestId("search")).toHaveTextContent("?flux=education");
    fireEvent.click(within(section(/Ce qui a changé/)).getByRole("button", { name: /Défense/ }));
    expect(screen.getByTestId("search")).toHaveTextContent("?flux=defense");
  });

  it("falls back to the debt on an unknown stream", async () => {
    await renderAt("/?flux=inconnu");
    expect(text()).toContain("Vous avez suivi : Intérêts de la dette");
  });

  it("moves through every year, against 1995", async () => {
    await renderAt("/?flux=dette");
    const slider = screen.getByRole("slider");
    expect([slider.getAttribute("min"), slider.getAttribute("max")]).toEqual(["1995", "2024"]);
    const row = () => text(within(section(/Ce qui a changé/)).getByRole("button", { name: /Intérêts/ }));
    expect(row()).toContain("35 €−30 €");
    fireEvent.change(slider, { target: { value: "1996" } });
    expect(row()).toMatch(/\d+ €(\+|−)\d+ €|stable/);
    expect(document.querySelectorAll("[aria-live]")).toHaveLength(1);
    expect(text(document.querySelector("[aria-live]")!)).toMatch(/^Intérêts de la dette : \d+ € sur 1 000 € en 1996\.$/);
    fireEvent.change(slider, { target: { value: "1995" } });
    expect(row()).toContain("65 €départ");
  });

  it("compares seven countries, per 1 000 € then per GDP", async () => {
    await renderAt("/?flux=dette");
    const neighbours = section(/voisins/);
    expect(within(neighbours).getAllByRole("listitem").map((li) => text(li))).toEqual([
      "France35 €sur 1 000 €", "UE à 2739 €sur 1 000 €", "Allemagne23 €sur 1 000 €", "Espagne55 €sur 1 000 €",
      "Italie79 €sur 1 000 €", "Pays-Bas16 €sur 1 000 €", "Suède16 €sur 1 000 €",
    ]);
    fireEvent.click(within(neighbours).getByRole("button", { name: /taille réelle/ }));
    expect(text(within(neighbours).getAllByRole("listitem")[0])).toBe("France2,0 %du PIB, sur 57,3 % au total");
  });

  it("leaves out a country without data for the latest year", async () => {
    serve((d) => { delete d.years["2024"].EU27_AVG; });
    await renderAt("/");
    expect(within(section(/voisins/)).getAllByRole("listitem")).toHaveLength(6);
    expect(text()).toContain("57,3 % du PIB en France.");
    expect(text()).toContain("Pas de données 2024 : UE à 27.");
  });

  it("stays on the last year with the detail the streams need", async () => {
    serve((d) => {
      const fra = structuredClone(d.years["2024"].FRA);
      fra.values = Object.fromEntries(Object.entries(fra.values).filter(([code]) => code.length === 4));
      d.years["2025"] = { FRA: fra };
    });
    await renderAt("/");
    expect(text()).toContain("En 2024, les administrations françaises");
    expect(text()).toContain("Intérêts de la dette, 35 €.");
    expect(screen.getByRole("slider")).toHaveAttribute("max", "2024");
  });

  it.each([0, null])("says nothing about borrowing when it is %s", async (borrowed) => {
    serve((d) => { d.years["2024"].FRA.borrowed = borrowed; });
    await renderAt("/");
    expect(text()).not.toContain("sont empruntés");
    expect(document.querySelector(".trajet-bar__borrowed")).toBeNull();
  });

  it("leads to a question, or to the list when the stream has none", async () => {
    await renderAt("/?flux=administration");
    expect(text()).toContain("Combien coûtent les salaires de l’administration générale ?");
    expect(screen.getByRole("link", { name: "Voir la réponse" })).toHaveAttribute("href", "/questions/combien-coutent-les-salaires-de-l-administration");
    fireEvent.click(within(section(/Où ils vont/)).getByRole("button", { name: /Éducation/ }));
    expect(text()).toContain("Continuez avec une autre question");
    expect(screen.queryByRole("link", { name: "Voir la réponse" })).toBeNull();
    expect(screen.getAllByRole("link", { name: "Toutes les questions" })).toHaveLength(1);
    fireEvent.click(within(section(/Où ils vont/)).getByRole("button", { name: /Cadre de vie/ }));
    expect(screen.getByRole("link", { name: "Voir les finances locales" })).toHaveAttribute("href", "/finances-locales");
  });

  it("offers to retry after a failure", async () => {
    vi.spyOn(api, "getKpi").mockRejectedValueOnce(new Error("down"));
    render(<MemoryRouter><Trajet /></MemoryRouter>);
    fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    expect(await screen.findByRole("heading", { name: "Où ils vont" })).toBeInTheDocument();
  });
});

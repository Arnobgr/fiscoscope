import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import raw from "../fixtures/spending_breakdown.json";
import App from "../App";
import * as api from "../data/api";
import type { SpendingBreakdownData } from "../data/types";

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const plain = (el: Element) => el.textContent!.replace(/\s/g, " ");
const title = () => plain(screen.getByRole("heading", { level: 1 }));
const lens = () => [...document.querySelectorAll(".lens__groups .sr-only")].map(plain);
const loaded = () => screen.findByRole("heading", { level: 2, name: /^Chez nos voisins/ });
const neighbours = async () => (await loaded()).closest("section")!;

function serve(change: (d: SpendingBreakdownData) => void) {
  const data = structuredClone(raw) as unknown as SpendingBreakdownData;
  change(data);
  vi.spyOn(api, "getKpi").mockResolvedValue(data);
}
beforeEach(() => api._resetCache());
afterEach(() => vi.restoreAllMocks());

describe("Area", () => {
  it("has its title before its data", () => {
    vi.spyOn(api, "getKpi").mockReturnValue(new Promise(() => {}));
    renderAt("/postes/education");
    expect(title()).toBe("Éducation");
    expect(document.title).toBe("Éducation | Fiscoscope");
  });
  it("gives the verdict and both yardsticks", async () => {
    renderAt("/postes/education");
    await loaded();
    expect(title()).toBe("Éducation Une plus petite part qu’en Europe, mais un effort plus grand.");
    const text = plain(document.querySelector("main")!);
    for (const words of ["dépensés en 2024", "89 €", "97 €", "5,1 %", "4,7 %", "Depuis 1995, la part a perdu 14 €.", "De la maternelle à l’université."])
      expect(text).toContain(words);
  });
  it("splits the area in the lens, or keeps one group", async () => {
    const { unmount } = renderAt("/postes/social");
    await loaded();
    expect(lens()).toHaveLength(6);
    expect(lens()[0]).toBe("Maladie et invalidité, 50 €");
    expect(within(screen.getByRole("list", { name: "Ce que contient ce poste" })).getAllByRole("listitem")).toHaveLength(6);
    unmount();
    renderAt("/postes/dette");
    await loaded();
    expect(lens()).toEqual(["Intérêts de la dette, 35 €"]);
    expect(screen.queryByRole("list", { name: "Ce que contient ce poste" })).toBeNull();
  });
  it("says what is counted elsewhere", async () => {
    renderAt("/postes/sante");
    await loaded();
    expect(plain(document.querySelector("main")!)).toContain("(50 €), dont les arrêts de travail, sont comptées dans « Autres aides sociales ».");
  });
  it("compares with the neighbours", async () => {
    renderAt("/postes/dette");
    const [share, effort] = within(await neighbours()).getAllByRole("figure");
    expect(within(share).getAllByRole("term").map(plain)).toEqual(["France", "Allemagne", "Espagne", "Italie", "Pays-Bas", "Suède"]);
    expect(within(share).getAllByRole("definition").map(plain)).toEqual(["35 €", "23 €", "55 €", "79 €", "16 €", "16 €"]);
    expect(within(effort).getAllByRole("definition").map(plain)[0]).toMatch(/^2,\d %$/);
    expect(within(effort).getAllByRole("term")).toHaveLength(6);
  });
  it("leaves out a neighbour without the detail", async () => {
    serve((d) => { delete d.years["2024"].DEU.values.GF1002; });
    renderAt("/postes/dette");
    expect(plain(await neighbours())).not.toContain("Allemagne");
  });
  it("leaves Europe out when it is not published", async () => {
    serve((d) => { delete d.years["2024"].EU27_AVG; });
    renderAt("/postes/education");
    await loaded();
    expect(title()).toBe("Éducation");
    expect(screen.queryAllByRole("term").map(plain)).not.toContain("UE à 27");
    expect(document.body.textContent).not.toMatch(/NaN|undefined/);
  });
  it("leaves the effort out without the GDP", async () => {
    serve((d) => { d.years["2024"].FRA.pct_gdp = null; });
    renderAt("/postes/education");
    await loaded();
    expect(title()).toBe("Éducation Une plus petite part qu’en Europe.");
    expect(document.body.textContent).not.toMatch(/L’effort|NaN/);
  });
  it("leads to the questions of the area, in its colour", async () => {
    renderAt("/postes/dette");
    const link = screen.getByRole("link", { name: /^Combien coûte la dette/ });
    expect(link).toHaveAttribute("href", "/questions/combien-coute-la-dette?poste=dette");
    expect(screen.getByRole("link", { name: /Les données/ })).toHaveAttribute("href", "/depenses");
    await loaded();
  });
  it("goes from one area to another by the bar", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    renderAt("/postes/dette");
    await loaded();
    await userEvent.click(screen.getByRole("link", { name: /^Santé, 156\s€$/ }));
    expect(title()).toMatch(/^Santé /);
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });
  it("offers to retry after a failure", async () => {
    const down = vi.spyOn(api, "getKpi").mockRejectedValue(new Error("down"));
    renderAt("/postes/education");
    const retry = await screen.findByRole("button", { name: "Réessayer" });
    expect(title()).toBe("Éducation");
    down.mockRestore();
    await userEvent.click(retry);
    await loaded();
  });
  it("names every provisional year on the page", async () => {
    renderAt("/postes/sante");
    await loaded();
    expect(plain(document.querySelector("main")!)).toContain("Données provisoires : France (2023, 2024), Allemagne (2024), Espagne (2024).");
  });
  it("says so when no year has the detail", async () => {
    serve((d) => { for (const year of Object.values(d.years)) delete year.FRA.values.GF1002; });
    renderAt("/postes/sante");
    expect(await screen.findByText(/n’ont pas pu être chargées/)).toBeInTheDocument();
    expect(title()).toBe("Santé");
    expect(screen.queryByText("Chargement…")).toBeNull();
  });
  it("shows the 404 page for an unknown area", () => {
    renderAt("/postes/xyz");
    expect(title()).toBe("Page introuvable");
  });
});

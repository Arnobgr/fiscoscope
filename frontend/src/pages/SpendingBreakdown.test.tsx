import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import * as api from "../data/api";
import { SpendingBreakdown } from "./SpendingBreakdown";

function Where() {
  const { search } = useLocation();
  return <output data-testid="search">{search}</output>;
}
function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/depenses" element={<><SpendingBreakdown /><Where /></>} /></Routes>
    </MemoryRouter>,
  );
}
const rowOf = (label: string) => within(screen.getByText(label).closest(".spend-row") as HTMLElement);
const text = () => document.body.textContent!.replace(/\s/g, " "); // fr-FR numbers use narrow no-break spaces

describe("SpendingBreakdown", () => {
  it("shows the 10 functions, largest first, next to the EU27", async () => {
    renderAt("/depenses?annee=2024");
    await screen.findByText("Protection sociale");
    const functions = [...document.querySelectorAll("details .perf-mission__name")].map((e) => e.textContent);
    expect(functions).toHaveLength(10);
    expect(functions.slice(0, 2)).toEqual(["Protection sociale", "Santé"]);
    expect(rowOf("Protection sociale").getByText("415 €")).toBeInTheDocument();
    expect(rowOf("Protection sociale").getByText("400 €")).toBeInTheDocument();
    expect(rowOf("Opérations concernant la dette publique").getByText("35 €")).toBeInTheDocument();
    expect(text()).toContain("environ 101 € de ces 1 000 € ont été financés par l’emprunt (Moyenne UE à 27 : 64 €)");
    expect(text()).toContain("1 671,8 Md€, soit 57,3 % du PIB (Moyenne UE à 27 : 48,8 %)");
    expect(text()).toContain("Données 2024 provisoires : France.");
  });

  it("keeps the choices in the URL and says when the comparator has no data", async () => {
    renderAt("/depenses");
    fireEvent.change(await screen.findByRole("combobox", { name: "Année" }), { target: { value: "2005" } });
    expect(text()).toContain("Moyenne UE à 27 : pas de données pour 2005.");
    fireEvent.change(screen.getByRole("combobox", { name: "Comparer avec" }), { target: { value: "DEU" } });
    expect(screen.getByTestId("search")).toHaveTextContent("?annee=2005&comparaison=DEU");
    expect(text()).not.toContain("pas de données");
  });

  it("shows France alone in the detail when the comparator only has functions", async () => {
    renderAt("/depenses?annee=1996&comparaison=ITA");
    await screen.findByText("Vieillesse");
    expect(rowOf("Protection sociale").getByText("Italie :")).toBeInTheDocument();
    expect(rowOf("Vieillesse").queryByText("Italie :")).toBeNull();
    expect(screen.getAllByText("Italie : détail non publié pour 1996.")).toHaveLength(10);
  });

  it("keeps its title when the data fails, and asks again", async () => {
    vi.spyOn(api, "getKpi").mockRejectedValueOnce(new Error("down"));
    renderAt("/depenses");
    fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(await screen.findByText("Protection sociale")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Réessayer" })).toBeNull();
  });
});

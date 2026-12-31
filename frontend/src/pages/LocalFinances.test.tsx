import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link, MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import * as api from "../data/api";
import type { LocalFinancesKpi } from "../data/types";
import { LocalFinances } from "./LocalFinances";

const drawn = vi.hoisted(() => vi.fn());
vi.mock("../components/TimeSeriesChart", () => ({ TimeSeriesChart: () => { drawn(); return null; } }));

function Where() {
  const { search } = useLocation();
  return <><output data-testid="search">{search}</output><Link to="/finances-locales">Près de chez vous (menu)</Link></>;
}
function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/finances-locales" element={<><LocalFinances /><Where /></>} /></Routes>
    </MemoryRouter>,
  );
}
const plain = (s?: string | null) => s?.replace(/[\u00a0\u202f]/g, " ");
const field = () => screen.getByRole("combobox");
// The field is there from the start, and usable once the places are known.
const ready = () => vi.waitFor(() => expect(field()).toBeEnabled());
const places = () => [...document.querySelectorAll("datalist option")].map((o) => o.getAttribute("value"));
const text = () => plain(document.querySelector("article")!.textContent)!;
const lame = /on change de lame, on ne zoome pas/;

afterEach(() => vi.restoreAllMocks());

describe("LocalFinances", () => {
  it("opens on a finding, lists the départements by code and asks for one", async () => {
    renderAt("/finances-locales");
    await ready();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Près de chez vous$/);
    expect(document.title).toBe("Près de chez vous | Fiscoscope");
    expect(screen.getByRole("combobox", { name: "Département" })).toHaveValue("");
    expect(places()).toHaveLength(97); // 95 départements + Métropole de Lyon + Paris
    expect(places()[0]).toBe("01 — Ain");
    expect(text()).toContain("En 2025, la moitié des départements pourraient rembourser leur dette en 4,9 ans ou moins.");
    expect(screen.getByText("Choisir un département pour afficher ses comptes.")).toBeInTheDocument();
    expect(text()).toMatch(lame);
  });

  it("puts the chosen département in the address and shows its verdict and nine charts", async () => {
    renderAt("/finances-locales");
    await ready();
    await userEvent.type(field(), "33 — Gironde");
    expect(screen.getByTestId("search")).toHaveTextContent("?niveau=departement&code=33");
    expect(field()).toHaveFocus();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Près de chez vous$/);
    expect(screen.getByRole("heading", { level: 2, name: "Gironde" })).toBeInTheDocument();
    expect(text()).toContain("Plus long que la moitié des départements : 106,7 ans pour rembourser la dette");
    expect(text()).toContain("En 2022 : 4,5 ans.");
    expect(text()).toContain("Chaque point est un euro sur 1 000 € dépensés en 2025.");
    expect(text()).toMatch(lame);
    expect(screen.getByText("Épargne brute négative en 2023 et 2024 : durée non calculée.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Les données" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(9);
    expect(screen.getByRole("heading", { name: "Impôts et taxes, en euros 2025 par habitant" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Grossissement" })).not.toBeInTheDocument();
  });

  it("accepts a name alone, whatever its accents, and completes it on leaving the field", async () => {
    renderAt("/finances-locales?niveau=region");
    await ready();
    await userEvent.type(field(), "ile de france");
    expect(screen.getByRole("heading", { name: "Île-de-France" })).toBeInTheDocument();
    expect(field()).toHaveValue("ile de france");
    await userEvent.tab();
    expect(field()).toHaveValue("Île-de-France");
  });

  it("ignores a text that matches no place", async () => {
    renderAt("/finances-locales?code=33");
    await ready();
    await userEvent.clear(field());
    await userEvent.type(field(), "Atlantide");
    expect(screen.getByTestId("search")).toHaveTextContent("?code=33");
    expect(screen.getByRole("heading", { name: "Gironde" })).toBeInTheDocument();
    await userEvent.tab();
    expect(field()).toHaveValue("33 — Gironde");
  });

  it("opens a région from a permalink, with its note", async () => {
    renderAt("/finances-locales?niveau=region&code=94");
    expect(await screen.findByRole("heading", { name: "Corse" })).toBeInTheDocument();
    expect(field()).toHaveValue("Corse");
    expect(screen.getByRole("combobox", { name: "Région" })).toBeInTheDocument();
    expect(screen.getByText(/réunit depuis 2018 la région et les deux départements/)).toBeInTheDocument();
    expect(places()).toHaveLength(17);
    expect(places()).toEqual([...places()].sort((a, b) => a!.localeCompare(b!, "fr")));
  });

  it("clears the choice and the field on a change of level, and on the menu's link", async () => {
    renderAt("/finances-locales?code=33");
    await screen.findByRole("heading", { name: "Gironde" });
    await userEvent.click(screen.getByRole("radio", { name: "Régions" }));
    expect(screen.getByTestId("search")).toHaveTextContent("?niveau=region");
    expect(await screen.findByText("Choisir une région pour afficher ses comptes.")).toBeInTheDocument();
    expect(field()).toHaveValue("");
    await userEvent.type(field(), "Corse");
    await userEvent.click(screen.getByRole("link", { name: /menu/ }));
    await ready();
    expect(field()).toHaveValue("");
  });

  // A tap does not always take the focus away from the field.
  it("clears the field even when it keeps the focus", async () => {
    renderAt("/finances-locales");
    await ready();
    await userEvent.type(field(), "Giro");
    fireEvent.click(screen.getByRole("radio", { name: "Régions" }));
    await ready();
    expect(field()).toHaveValue("");
    await userEvent.type(field(), "Corse");
    fireEvent.click(screen.getByRole("link", { name: /menu/ }));
    await ready();
    expect(field()).toHaveValue("");
  });

  it("accepts the number of a département alone, but not the code of a région", async () => {
    renderAt("/finances-locales");
    await ready();
    await userEvent.type(field(), "67a");
    expect(screen.getByRole("heading", { name: "Alsace" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "Régions" }));
    await ready();
    await userEvent.type(field(), "75"); // Paris for most people, Nouvelle-Aquitaine in the data
    expect(screen.getByTestId("search")).toHaveTextContent(/^\?niveau=region$/);
  });

  it("does not draw the charts again at each key", async () => {
    renderAt("/finances-locales?code=33");
    await screen.findByRole("heading", { name: "Gironde" });
    drawn.mockClear();
    await userEvent.type(field(), "Atl");
    expect(field()).toHaveValue("Atl");
    expect(drawn).not.toHaveBeenCalled();
  });

  it("explains negative savings instead of giving a verdict", async () => {
    const data = structuredClone(await api.getKpi("local_departements")) as LocalFinancesKpi;
    Object.assign(data.entities.find((e) => e.code === "33")!.debt_years.at(-1)!, { value: null, negative_savings: true });
    vi.spyOn(api, "getKpi").mockResolvedValue(data);
    renderAt("/finances-locales?code=33");
    await screen.findByRole("heading", { name: "Gironde" });
    expect(text()).toContain("En 2025, les dépenses de fonctionnement ont dépassé les recettes de fonctionnement : la durée de désendettement n’est pas calculée.");
    expect(text()).toContain("En 2022 : 4,5 ans.");
    expect(text()).not.toMatch(/que la moitié|Comparable/);
  });

  it("offers to retry after a failure", async () => {
    const down = vi.spyOn(api, "getKpi").mockRejectedValue(new Error("down"));
    renderAt("/finances-locales?code=33");
    const retry = await screen.findByRole("button", { name: "Réessayer" });
    down.mockRestore();
    fireEvent.click(retry);
    expect(await screen.findByRole("heading", { name: "Gironde" })).toBeInTheDocument();
  });
});

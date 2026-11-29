import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { LocalFinances } from "./LocalFinances";

function Where() {
  const { search } = useLocation();
  return <output data-testid="search">{search}</output>;
}
function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/finances-locales" element={<><LocalFinances /><Where /></>} /></Routes>
    </MemoryRouter>,
  );
}

describe("LocalFinances", () => {
  it("lists the départements by code and asks for one", async () => {
    renderAt("/finances-locales");
    const select = await screen.findByRole("combobox", { name: /Département/ });
    const options = within(select).getAllByRole("option");
    expect(options).toHaveLength(98); // placeholder + 95 départements + Métropole de Lyon + Paris
    expect(options[1]).toHaveTextContent("01 — Ain");
    expect(screen.getByText(/Choisir un département pour afficher ses comptes/)).toBeInTheDocument();
  });

  it("puts the chosen département in the URL and shows its headline and 9 charts", async () => {
    renderAt("/finances-locales");
    fireEvent.change(await screen.findByRole("combobox"), { target: { value: "33" } });
    expect(screen.getByTestId("search")).toHaveTextContent("?niveau=departement&code=33");
    expect(screen.getByRole("heading", { name: "Gironde" })).toBeInTheDocument();
    expect(screen.getByText("106,7 ans")).toBeInTheDocument();
    expect(screen.getByText("Épargne brute négative en 2023 et 2024 : durée non calculée.")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2, name: /par habitant|Durée de désendettement/ })).toHaveLength(9);
    expect(screen.getByRole("heading", { name: "Impôts et taxes, en euros 2025 par habitant" })).toBeInTheDocument();
  });

  it("opens a région from a permalink, with its note", async () => {
    renderAt("/finances-locales?niveau=region&code=94");
    expect(await screen.findByRole("heading", { name: "Corse" })).toBeInTheDocument();
    expect(screen.getByText(/réunit depuis 2018 la région et les deux départements/)).toBeInTheDocument();
    const names = within(screen.getByRole("combobox", { name: /Région/ })).getAllByRole("option").slice(1).map((o) => o.textContent);
    expect(names).toHaveLength(17);
    expect(names).toEqual([...names].sort((a, b) => a!.localeCompare(b!, "fr")));
  });

  it("switching level clears the selection", async () => {
    renderAt("/finances-locales?code=33");
    await screen.findByRole("heading", { name: "Gironde" });
    fireEvent.click(screen.getByRole("radio", { name: "Régions" }));
    expect(screen.getByTestId("search")).toHaveTextContent("?niveau=region");
    expect(await screen.findByText(/Choisir une région pour afficher ses comptes/)).toBeInTheDocument();
  });
});

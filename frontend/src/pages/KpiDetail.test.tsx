import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import * as api from "../data/api";
import { KpiDetail } from "./KpiDetail";

afterEach(() => vi.restoreAllMocks());

function renderAt(slug: string, query = "") {
  render(
    <MemoryRouter initialEntries={[`/kpi/${slug}${query}`]}>
      <Routes><Route path="/kpi/:slug" element={<KpiDetail />} /></Routes>
    </MemoryRouter>,
  );
}

describe("KpiDetail", () => {
  it("renders title, explainer, and methodology disclosure for a standard KPI", async () => {
    renderAt("overhead_rate");
    await waitFor(() => expect(screen.getByRole("heading", { name: /Part de la masse salariale publique/ })).toBeInTheDocument());
    expect(await screen.findByText(/comprend les enseignants, les soignants, les policiers/)).toBeInTheDocument();
    expect(screen.getByText(/Méthodologie & sources/i)).toBeInTheDocument();
  });
  it("renders the secondary block title for sustainability (debt)", async () => {
    renderAt("sustainability");
    await waitFor(() => expect(screen.getByRole("heading", { name: /Dette publique/i })).toBeInTheDocument());
  });
  it("switches to the € par habitant view and back", async () => {
    renderAt("debt_service");
    const perCapita = await screen.findByRole("radio", { name: /€ par habitant \(euros 2025\)/ });
    expect(screen.getByRole("radio", { name: "% des recettes" })).toBeChecked();
    fireEvent.click(perCapita);
    expect(await screen.findByRole("heading", { name: /Intérêts de la dette par habitant, en euros 2025/ })).toBeInTheDocument();
    expect(screen.getByText(/^France seule :/)).toBeInTheDocument();
    expect(screen.getByText(/^par habitant en \d{4}$/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "% des recettes" }));
    await waitFor(() => expect(screen.queryByText(/^France seule :/)).not.toBeInTheDocument());
  });
  it("opens directly on the € par habitant view from ?vue=habitant", async () => {
    renderAt("tax_burden", "?vue=habitant");
    expect(await screen.findByRole("heading", { name: /Impôts et cotisations par habitant/ })).toBeInTheDocument();
  });
  it("shows the correction notice of the monthly budget", async () => {
    renderAt("monthly_execution");
    expect(await screen.findByText(/^Pour septembre 2026, le total des recettes publié/)).toBeInTheDocument();
    expect(screen.getByText(/Méthodologie & sources/i)).toBeInTheDocument();
  });
  it("links to its question, when it has one", async () => {
    renderAt("debt_service");
    expect(await screen.findByRole("link", { name: /^Combien coûte la dette\s\?$/ })).toHaveAttribute("href", "/questions/combien-coute-la-dette");
  });
  it("keeps its area on the way to its question", async () => {
    renderAt("debt_service", "?poste=dette");
    expect(await screen.findByRole("link", { name: /^Combien coûte la dette\s\?$/ })).toHaveAttribute("href", "/questions/combien-coute-la-dette?poste=dette");
    expect(within(screen.getByRole("navigation", { name: "Grossissement" })).getByRole("link", { name: /100 Une question$/ }))
      .toHaveAttribute("href", "/questions/combien-coute-la-dette?poste=dette");
  });
  it("lists the values by year, newest first, in the view chosen", async () => {
    renderAt("debt_service");
    const table = () => within(screen.getByRole("table", { name: "Toutes les valeurs" })).getAllByRole("row")[1];
    await screen.findByRole("heading", { name: "Toutes les valeurs" });
    expect(table()).toHaveTextContent(/^20254,20 %4,08 %$/);
    fireEvent.click(screen.getByRole("radio", { name: /€ par habitant/ }));
    expect(table()).toHaveTextContent(/^2025953 €$/);
  });
  it("draws the main chart in the lens, with its comparisons", async () => {
    renderAt("debt_service");
    expect((await screen.findByRole("checkbox", { name: "Allemagne" })).closest(".lens__plate")).not.toBeNull();
  });
  it("puts the table in the lens for a KPI without a series", async () => {
    renderAt("education_levels", "?poste=education");
    const table = await screen.findByRole("table", { name: /^Dépense d’éducation par niveau, 2024/ });
    expect(table.closest(".lens__plate")).not.toBeNull();
    expect(screen.getAllByRole("table")).toEqual([table]);
    expect(screen.queryByRole("heading", { name: "Toutes les valeurs" })).toBeNull();
    expect(document.querySelector(".chart")).toBeNull();
    expect(screen.queryByRole("button", { name: "Réessayer" })).toBeNull();
    expect(screen.getByText(/^L’enseignement supérieur est à comparer avec prudence\s: la recherche/)).toBeInTheDocument();
    expect(screen.getByText(/Méthodologie & sources/i)).toBeInTheDocument();
  });
  it("shows the effort on education by year, the provisional ones marked", async () => {
    renderAt("education_effort");
    const table = await screen.findByRole("table", { name: "Toutes les valeurs" });
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent(/^20245,09 % \(provisoire\)4,74 %$/);
  });
  it("offers to retry when the data fails to load", async () => {
    vi.spyOn(api, "getKpi").mockRejectedValueOnce(new Error("down"));
    renderAt("debt_service");
    fireEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    expect(await screen.findByRole("heading", { name: "Toutes les valeurs" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Réessayer" })).toBeNull();
  });
  it("shows the 404 page for an unknown indicator", () => {
    renderAt("inconnu");
    expect(screen.getByRole("heading", { level: 1, name: "Page introuvable" })).toBeInTheDocument();
  });
  it("shows no view switch on a KPI without euro amounts", async () => {
    renderAt("overhead_rate");
    await screen.findByRole("heading", { name: /Part de la masse salariale publique/ });
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });
});

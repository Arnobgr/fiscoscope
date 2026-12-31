import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { KpiCard } from "./KpiCard";
import debt from "../fixtures/kpi_debt_service.json";
import outcomes from "../fixtures/kpi_outcomes.json";
import deficits from "../fixtures/kpi_deficit_subsector.json";
import monthly from "../fixtures/kpi_monthly_execution.json";
import spending from "../fixtures/spending_breakdown.json";
import overhead from "../fixtures/kpi_overhead_rate.json";
import { buildView } from "../data/registry";

function renderCard(raw: unknown, slug: string) {
  render(<MemoryRouter><KpiCard view={buildView(slug, raw)} /></MemoryRouter>);
}

describe("KpiCard", () => {
  it("shows the French title, formatted latest value, and links to detail", () => {
    renderCard(overhead, "overhead_rate");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/kpi/overhead_rate");
    expect(screen.getByText(/Part de la masse salariale publique/)).toBeInTheDocument();
    // latest overhead value 2025 formatted as fr percent
    expect(screen.getByTestId("kpi-latest").textContent).toMatch(/%/);
  });
  it("says what the figure is a share of", () => {
    renderCard(overhead, "overhead_rate");
    expect(screen.getByText("% de la dépense publique")).toBeInTheDocument();
  });
  it("compares with its yardstick, in the unit of the card, and names its areas", () => {
    renderCard(debt, "debt_service");
    expect(screen.getByRole("link")).toHaveTextContent("Comparable à la moyenne de l’UE à 27 : 4,20 % contre 4,08 % en 2025.");
    expect(screen.getByRole("link")).toHaveTextContent("Poste : Dette");
  });
  it("adds no decimal to a figure published with one", () => {
    renderCard(outcomes, "outcomes");
    expect(screen.getByTestId("kpi-latest").textContent).toMatch(/^8,9\s%$/);
    expect(screen.getByRole("link")).toHaveTextContent("8,9 % contre 8,3 %.");
  });
  it("adds none to the deficits by sub-sector either", () => {
    renderCard(deficits, "deficit_subsector");
    expect(screen.getByTestId("kpi-latest").textContent).toMatch(/^−\d,\d\s%$/);
  });
  it("shows neither yardstick nor area when there is none", () => {
    renderCard(monthly, "monthly_execution");
    expect(screen.getByRole("link")).not.toHaveTextContent(/moyenne|Repère|Plus qu’en|Moins qu’en|Poste/);
  });
  it("shows no curve for a KPI without a series, and keeps one unit", () => {
    renderCard(spending, "education_levels");
    expect(screen.getByTestId("kpi-latest").textContent).toMatch(/^42,91\s%$/);
    expect(screen.queryByTestId("kpi-yoy")).toBeNull();
    expect(screen.getByRole("link").querySelector("svg")).toBeNull();
    expect(screen.getByRole("link")).toHaveTextContent("Plus qu’en Europe pour le collège et le lycée (42,91 % contre 36,29 %), moins pour");
    expect(screen.getByRole("link")).toHaveTextContent("Poste : Éducation");
  });
  it("renders a YoY direction indicator, without judging it", () => {
    renderCard(overhead, "overhead_rate");
    expect(screen.getByTestId("kpi-yoy")).toHaveAttribute("data-dir");
    expect(screen.getByRole("link").innerHTML).not.toMatch(/favorable|yoy--(good|bad)/);
  });
});

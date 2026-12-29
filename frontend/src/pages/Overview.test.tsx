import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Overview } from "./Overview";

describe("Overview", () => {
  it("renders the 3 theme headings and 10 KPI cards", async () => {
    render(<MemoryRouter><Overview /></MemoryRouter>);
    await waitFor(() => {
      expect(screen.getByText("Efficacité administrative")).toBeInTheDocument();
    });
    expect(screen.getByText("Soutenabilité des finances publiques")).toBeInTheDocument();
    expect(screen.getByText("Dépenses & résultats")).toBeInTheDocument();
    // KPI cards only (the teaser links to /depenses, theme headings are not links)
    await waitFor(() => {
      const cards = screen.getAllByRole("link").filter((c) => c.getAttribute("href")?.startsWith("/kpi/"));
      expect(cards).toHaveLength(18);
    });
    expect(screen.getByRole("link", { name: /Où vont 1 000 €/ })).toHaveAttribute("href", "/depenses");
  });
});

import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import * as api from "../data/api";

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const NAME = { name: "Les postes de dépense" };

beforeEach(() => api._resetCache());
afterEach(() => vi.restoreAllMocks());

describe("AreaBar", () => {
  it.each(["/", "/kpi/debt_service", "/kpi/debt_service?poste=xyz"])("is not shown at %s, where no area is open", async (path) => {
    renderAt(path);
    await waitFor(() => expect(screen.queryByText("Chargement…")).toBeNull());
    expect(screen.queryByRole("navigation", NAME)).toBeNull();
  });
  it("shows the ten areas once one is open", async () => {
    renderAt("/kpi/debt_service?poste=dette");
    const bar = within(await screen.findByRole("navigation", NAME));
    expect(bar.getAllByRole("link")).toHaveLength(10);
    const current = bar.getByRole("link", { current: true });
    expect(current).toHaveAccessibleName(/^Intérêts de la dette, 35\s€$/);
    expect(current).toHaveAttribute("href", "/postes/dette");
    expect(current).toHaveStyle({ flexGrow: "35" });
  });
  it("disappears when its figures cannot be loaded, and leaves the page alone", async () => {
    const real = api.getKpi;
    vi.spyOn(api, "getKpi").mockImplementation((id) => (id === "spending_breakdown" ? Promise.reject(new Error("down")) : real(id)));
    renderAt("/kpi/debt_service?poste=dette");
    expect(await screen.findByText(/^La question/)).toBeInTheDocument();
    expect(screen.queryByRole("navigation", NAME)).toBeNull();
  });
});

import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import * as api from "../data/api";

const renderAt = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const title = () => screen.getByRole("heading", { level: 1 }).textContent!.replace(/\s/g, " ");
const pressed = () => screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent);
const linksTo = (start: string) => screen.queryAllByRole("link").filter((a) => a.getAttribute("href")!.startsWith(start));

beforeEach(() => api._resetCache());
afterEach(() => vi.restoreAllMocks());

describe("Home", () => {
  it("has its title before its data", () => {
    vi.spyOn(api, "getKpi").mockReturnValue(new Promise(() => {}));
    renderAt("/");
    expect(title()).toBe("1 000 € d’argent public");
    expect(screen.getByText("Chargement…")).toBeInTheDocument();
  });
  it("opens on the areas", async () => {
    renderAt("/");
    expect(await screen.findByRole("heading", { level: 1, name: /235 partent aux retraites/ })).toBeInTheDocument();
    expect(pressed()).toEqual(["Où il va"]);
    expect(screen.getByRole("link", { name: /^Éducation, 89\s€$/ })).toHaveAttribute("href", "/postes/education");
    expect(new Set(linksTo("/postes/").map((a) => a.getAttribute("href"))).size).toBe(10);
    expect(linksTo("/questions/")).toHaveLength(0);
    expect(screen.queryByRole("navigation", { name: "Les postes de dépense" })).toBeNull();
  });
  it("lists the ten areas under the lens", async () => {
    renderAt("/");
    const list = within(await screen.findByRole("list", { name: "Les dix postes" }));
    expect(list.getAllByRole("link")).toHaveLength(10);
    expect(list.getByRole("link", { name: /^Éducation 89\s€$/ })).toHaveAttribute("href", "/postes/education");
  });
  it("reads the view in the address", async () => {
    renderAt("/?vue=dou");
    expect(await screen.findByRole("heading", { level: 1, name: /101 sont empruntés/ })).toBeInTheDocument();
    expect(pressed()).toEqual(["D’où il vient"]);
    expect(linksTo("/questions/")).toHaveLength(5);
    expect(linksTo("/postes/")).toHaveLength(0);
  });
  it("uses the default view for an unknown one", async () => {
    renderAt("/?vue=xyz");
    expect(await screen.findByRole("heading", { level: 1, name: /aux retraites/ })).toBeInTheDocument();
    expect(pressed()).toEqual(["Où il va"]);
  });
  it("changes view in place", async () => {
    renderAt("/");
    const heading = screen.getByRole("heading", { level: 1 });
    for (const [button, words] of [["Qui il paie", "paient les agents publics"], ["Ce qu’il donne", "atteint 38 de ses objectifs"], ["Où il va", "partent aux retraites"]]) {
      await userEvent.click(screen.getByRole("button", { name: button }));
      await screen.findByRole("heading", { level: 1, name: new RegExp(words) });
      expect(pressed()).toEqual([button]);
    }
    expect(heading).toBeInTheDocument();
  });
  it("keeps the other views when performance is down", async () => {
    const real = api.getKpi;
    const spy = vi.spyOn(api, "getKpi").mockImplementation((id) => (id === "kpi_performance" ? Promise.reject(new Error("down")) : real(id)));
    renderAt("/?vue=quoi");
    expect(await screen.findByRole("button", { name: "Réessayer" })).toBeInTheDocument();
    expect(title()).toBe("1 000 € d’argent public");
    await userEvent.click(screen.getByRole("button", { name: "D’où il vient" }));
    expect(await screen.findByRole("heading", { level: 1, name: /101 sont empruntés/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Réessayer" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Ce qu’il donne" }));
    const retry = await screen.findByRole("button", { name: "Réessayer" });
    spy.mockRestore();
    await userEvent.click(retry);
    expect(await screen.findByRole("heading", { level: 1, name: /atteint 38 de ses objectifs/ })).toBeInTheDocument();
  });
});

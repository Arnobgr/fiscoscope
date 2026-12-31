import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import * as api from "../data/api";
import { QUESTIONS } from "../data/questions";
import { VIEWS } from "../data/views";

const open = () => render(<MemoryRouter initialEntries={["/questions"]}><App /></MemoryRouter>);
const questionLinks = (within_: HTMLElement = document.body) =>
  within(within_).getAllByRole("link").map((a) => a.getAttribute("href")!).filter((href) => href.startsWith("/questions/"));
const answers = (container: HTMLElement) => container.querySelectorAll(".entry strong");

afterEach(() => vi.restoreAllMocks());

describe("Questions", () => {
  it("lists every question once, under its first view", async () => {
    const { container } = open();
    expect(screen.getByRole("heading", { level: 1, name: "Toutes les questions" })).toBeInTheDocument();
    expect(document.title).toBe("Toutes les questions | Fiscoscope");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent!.replace(/\s/g, " "))).toEqual([
      "Où il va", "D’où il vient", "Qui il paie", "Ce qu’il donne", "Et près de chez moi ?",
    ]);
    expect(questionLinks()).toHaveLength(QUESTIONS.length);
    for (const { id, label } of VIEWS)
      expect(questionLinks(screen.getByRole("heading", { name: label }).closest("section")!))
        .toEqual(QUESTIONS.filter((q) => q.views[0] === id).map((q) => `/questions/${q.slug}`));
    expect(screen.getByRole("link", { name: /Trouver/ })).toHaveAttribute("href", "/finances-locales");
    await waitFor(() => expect(answers(container)).toHaveLength(QUESTIONS.length));
  });
  it("gives each question its answer and its areas, without a drawing", async () => {
    open();
    const entry = (await screen.findByText(/^19,12\s€ sur 100\s€ de recettes en 2024/)).closest("li")!;
    expect(entry).toHaveTextContent("Postes : Défense, Sécurité, Admin.");
    expect((await screen.findByText(/^21 travailleurs sur 100 en 2023/)).closest("li")).not.toHaveTextContent("Poste");
    expect(screen.queryByRole("img")).toBeNull();
  });
  it("keeps the others when one fails, and loads it again on request", async () => {
    const real = api.getKpi;
    const spy = vi.spyOn(api, "getKpi").mockImplementation((id) => id === "kpi_pensions" ? Promise.reject(new Error("down")) : real(id));
    const { container } = open();
    const retry = await screen.findByRole("button", { name: /Réessayer/ });
    await waitFor(() => expect(answers(container)).toHaveLength(QUESTIONS.length - 1));
    expect(questionLinks()).toHaveLength(QUESTIONS.length);
    spy.mockRestore();
    await userEvent.click(retry);
    expect(await screen.findByText(/^Oui\s: 23,45/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Réessayer/ })).toBeNull();
  });
});

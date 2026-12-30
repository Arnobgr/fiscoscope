import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import * as api from "../data/api";
import { QUESTIONS } from "../data/questions";

const open = () => render(<MemoryRouter initialEntries={["/questions"]}><App /></MemoryRouter>);
const questionLinks = () => screen.getAllByRole("link").filter((a) => a.getAttribute("href")!.startsWith("/questions/"));

afterEach(() => vi.restoreAllMocks());

describe("Questions", () => {
  it("lists the 18 questions once each, under five themes, with the debt first", async () => {
    open();
    expect(screen.getByRole("heading", { level: 1, name: "Vos questions sur l’argent public" })).toBeInTheDocument();
    expect(await screen.findAllByRole("img")).not.toHaveLength(0);
    expect(questionLinks().map((a) => a.getAttribute("href")).sort()).toEqual(QUESTIONS.map((q) => `/questions/${q.slug}`).sort());
    expect(questionLinks()[0]).toHaveAttribute("href", "/questions/combien-coute-la-dette");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent!.replace(/\s/g, " "))).toEqual([
      "Combien coûte la dette ?", "D’où vient l’argent ?", "À quoi sert-il ?", "Qui travaille pour le public ?",
      "Le déficit et la dette", "Le budget et les objectifs, suivis de près", "Et près de chez moi ?",
    ]);
    expect(screen.getByRole("link", { name: /Trouver/ })).toHaveAttribute("href", "/finances-locales");
  });
  it("gives each question its answer, visual and source", async () => {
    open();
    const entry = (await screen.findByText(/^21 travailleurs sur 100 en 2023/)).closest("article")!;
    expect(within(entry).getByRole("img", { name: /^21 points sur 100/ })).toBeInTheDocument();
    expect(entry).toHaveTextContent(/Source\s: OCDE/);
    expect(await screen.findAllByRole("img")).toHaveLength(18);
  });
  it("keeps the 17 others when one fails, and loads it again on request", async () => {
    const real = api.getKpi;
    const spy = vi.spyOn(api, "getKpi").mockImplementation((id) => id === "kpi_pensions" ? Promise.reject(new Error("down")) : real(id));
    open();
    const retry = await screen.findByRole("button", { name: /Réessayer/ });
    await screen.findByText(/^En 2025, 4,20/);
    expect(await screen.findAllByRole("img")).toHaveLength(17);
    expect(questionLinks()).toHaveLength(18);
    spy.mockRestore();
    await userEvent.click(retry);
    expect(await screen.findByText(/^Oui\s: 23,45/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Réessayer/ })).toBeNull();
  });
});

import { beforeEach, describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { resetDots, type Scene } from "./dots";
import { Lens } from "./Lens";

const scene: Scene = {
  key: "home", offset: 0, groups: [
    { id: "education", label: "Éducation", amount: "89\u00a0€", count: 89, color: "#007852", to: "/postes/education" },
    { id: "autres", label: "Autres", amount: "911\u00a0€", count: 911, color: "#0b1f4b" },
    { id: "vide", label: "Vide", amount: "0\u00a0€", count: 0, color: "#0b1f4b" },
  ],
};
const show = (props: Parameters<typeof Lens>[0]) => render(<MemoryRouter><Lens {...props} /></MemoryRouter>);

beforeEach(resetDots);

// jsdom has no canvas: getContext gives null, and nothing may throw.
describe("Lens", () => {
  it("names every group with its amount, as links when they lead somewhere", () => {
    show({ scene });
    expect(screen.getByRole("link", { name: /^Éducation, 89\s€$/ })).toHaveAttribute("href", "/postes/education");
    expect(screen.getByText(/^Autres, 911\s€$/)).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getAllByRole("listitem")).toHaveLength(2); // an empty group has no label
  });
  it("uses the short name of a large group when the full one would cover its dots", () => {
    const [education, others] = scene.groups;
    const long = { ...others, label: "Produits, appareils et matériels médicaux", short: "Produits médicaux" };
    show({ scene: { ...scene, key: "long", groups: [education, long] } });
    expect(document.querySelector("li:last-child .lens__full")).toHaveTextContent(/^Produits médicaux$/);
    expect(screen.getByText(/^Produits, appareils et matériels médicaux, 911\s€$/)).toBeInTheDocument();
  });
  it("hides the groups when it holds a plate", () => {
    show({ scene, children: <p>Une courbe</p> });
    expect(screen.getByText("Une courbe")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
  it("says it is loading", () => {
    show({ scene: null, loading: true });
    expect(screen.getByText("Chargement…")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

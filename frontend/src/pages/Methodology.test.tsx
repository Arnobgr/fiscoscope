import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { COMPARABLE } from "../data/verdict";
import { Methodology } from "./Methodology";

describe("Methodology", () => {
  it("explains how the verdicts work, with the threshold of the code", () => {
    render(<MemoryRouter><Methodology /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Comment Fiscoscope compare" })).toBeInTheDocument();
    const text = document.body.textContent!.replace(/\s/g, " ");
    expect(text).toContain(`moins de ${COMPARABLE * 100} %`);
    expect(text).toContain("moins de 6 %");
    expect(text).not.toContain("sans classement ni comparaison");
  });
});

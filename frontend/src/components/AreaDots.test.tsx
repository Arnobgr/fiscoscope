import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { AreaDots } from "./AreaDots";

describe("AreaDots", () => {
  it("draws one dot per area, in its colour, and names them", () => {
    const { container } = render(<AreaDots streams={["defense", "securite"]} />);
    expect([...container.querySelectorAll("i")].map((i) => [i.title, i.style.background])).toEqual([
      ["Défense", "rgb(112, 75, 28)"], ["Police, justice, secours", "rgb(250, 154, 186)"],
    ]);
    expect(container.textContent!.replace(/\s/g, " ")).toBe("Postes : Défense, Sécurité");
  });
  it("draws nothing for the whole budget", () => {
    expect(render(<AreaDots streams={[]} />).container).toBeEmptyDOMElement();
  });
});

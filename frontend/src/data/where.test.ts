import { describe, it, expect } from "vitest";
import { STREAMS } from "./streams";
import { scaleLinks, where, withArea } from "./where";

const dette = STREAMS.find((s) => s.id === "dette")!;
const question = { slug: "combien-coute-la-dette", kpiId: "debt_service" };

describe("where", () => {
  it.each([
    ["/", "", { level: 1, tone: "cream" }], ["/", "?vue=dou", { level: 1, tone: "cream" }],
    ["/questions/combien-coute-la-dette", "", { level: 3, tone: "navy" }],
    ["/questions/combien-coute-la-dette", "?poste=xyz", { level: 3, tone: "navy" }],
    ["/kpi/debt_service/", "", { level: 4, tone: "navy" }],
    ["/questions", "", { level: null, tone: "cream" }], ["/indicateurs", "", { level: null, tone: "cream" }],
    ["/postes/xyz", "", { level: null, tone: "cream" }], ["/finances-locales", "?code=33", { level: null, tone: "cream" }],
    ["/questions/xyz", "?poste=dette", { level: null, tone: "cream" }], ["/kpi/xyz", "", { level: null, tone: "cream" }],
  ])("%s%s", (path, search, expected) => expect(where(path, search)).toEqual(expected));
  it("knows the area of a page", () => {
    expect(where("/postes/dette", "")).toMatchObject({ level: 2, tone: "area", area: { id: "dette" } });
    expect(where("/kpi/debt_service", "?poste=dette&vue=habitant")).toMatchObject({ level: 4, tone: "area", area: { id: "dette" } });
  });
});

describe("links between levels", () => {
  it("links every level it can reach", () => {
    const to = (at: Parameters<typeof scaleLinks>[0]) => scaleLinks(at).map((l) => l.to);
    expect(to({ level: 1, view: "ou" })).toEqual(["/", undefined, undefined, undefined]);
    expect(to({ level: 2, area: dette })).toEqual(["/", "/postes/dette", undefined, "/depenses"]);
    expect(to({ level: 3, area: dette, question })).toEqual(["/", "/postes/dette", "/questions/combien-coute-la-dette?poste=dette", "/kpi/debt_service?poste=dette"]);
    expect(to({ level: 4, view: "dou", question })).toEqual(["/?vue=dou", undefined, "/questions/combien-coute-la-dette", "/kpi/debt_service"]);
  });
  it("names the four levels", () => {
    expect(scaleLinks({ level: 1 }).map((l) => [l.level, l.label])).toEqual([[1, "L’ensemble"], [2, "Un poste"], [3, "Une question"], [4, "Les données"]]);
  });
  it("remembers the area in the address", () => {
    expect(withArea("/kpi/debt_service", dette)).toBe("/kpi/debt_service?poste=dette");
    expect(withArea("/kpi/debt_service")).toBe("/kpi/debt_service");
  });
});

import { test, expect } from "@playwright/test";

test("overview loads and a card opens its detail", async ({ page }) => {
  await page.goto("/indicateurs");
  await expect(page.getByText("Efficacité administrative")).toBeVisible();
  await page.getByRole("link", { name: /Part de la masse salariale publique/ }).click();
  await expect(page).toHaveURL(/\/kpi\/overhead_rate/);
  await expect(page.getByRole("heading", { name: /Part de la masse salariale publique/ })).toBeVisible();
});

test("an area opens from the lens, and the bar stays whole while going to others", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Santé, / }).first().click();
  await expect(page).toHaveURL(/\/postes\/sante$/);
  const bar = page.getByRole("navigation", { name: "Les postes de dépense" });
  for (const name of [/^Intérêts de la dette, /, /^Autres aides sociales, /]) {
    await bar.getByRole("link", { name }).click();
    await expect(page.locator("h1")).toBeFocused();
    expect(await bar.evaluate((e) => [e.scrollTop, e.scrollHeight - e.clientHeight])).toEqual([0, 0]);
  }
});

// A frame of the moving dots can come after React has removed the canvas.
test("leaving a page while its dots move raises no error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  for (let i = 0; i < 10; i++) {
    await page.locator(".lens__groups").getByRole("link", { name: /^Santé, / }).click();
    await expect(page).toHaveURL(/\/postes\/sante$/);
    await page.locator(".brand").click();
    await expect(page).toHaveURL(/\/$/);
  }
  expect(errors).toEqual([]);
});

test("zoom from the money to its source, and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Intérêts de la dette, \d+\s€$/ }).first().click();
  await expect(page).toHaveURL("/postes/dette");
  await page.getByRole("link", { name: /Combien coûte la dette/ }).click();
  await expect(page).toHaveURL("/questions/combien-coute-la-dette?poste=dette");
  await page.getByRole("link", { name: "Voir les données et la méthode" }).click();
  await expect(page).toHaveURL("/kpi/debt_service?poste=dette");
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL("/postes/dette");
});

test("with reduced motion, the groups of the lens are there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const label = page.locator(".lens__label", { hasText: "Éducation" });
  await expect(label).toBeVisible();
  expect(await label.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).opacity])).toEqual(["none", "1"]);
});

test("the area bar never hides the link that takes the focus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/postes/retraites", { waitUntil: "networkidle" });
  const top = (await page.locator(".area-bar a[aria-current]").boundingBox())!.y;
  for (let i = await page.locator("a").count(); i > 0; i--) {
    await page.keyboard.press("Tab");
    const box = await page.evaluate(() => {
      const e = document.activeElement!;
      return e.closest("main, footer") && { text: e.textContent, bottom: e.getBoundingClientRect().bottom };
    });
    if (box) expect(box.bottom, box.text!).toBeLessThanOrEqual(top);
  }
});

const AREAS = ["retraites", "sante", "social", "education", "economie", "administration", "dette", "defense", "securite", "cadre-de-vie"];
const PATHS = [
  "/", "/?vue=dou", "/?vue=qui", "/?vue=quoi", ...AREAS.map((id) => `/postes/${id}`),
  "/questions", "/questions/combien-coute-la-dette", "/questions/combien-coute-la-dette?poste=dette",
  "/questions/depense-t-on-moins-qu-avant-pour-l-education", "/questions/a-quel-niveau-va-l-argent-de-l-education",
  "/indicateurs", "/kpi/debt_service", "/kpi/debt_service?vue=habitant", "/kpi/education_levels",
  "/finances-locales", "/finances-locales?niveau=departement&code=33", "/depenses", "/performance", "/methodologie", "/inconnue",
];
for (const width of [360, 768, 1280]) {
  test(`no page scrolls sideways at ${width} px, and each has one title`, async ({ page }) => {
    test.slow(); // 29 pages: too many for 30 seconds on a busy machine
    await page.setViewportSize({ width, height: 800 });
    for (const path of PATHS) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page.locator("h1"), path).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);
    }
  });
}

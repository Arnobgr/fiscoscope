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

test("no page scrolls sideways on a 360 px phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/", "/postes/sante", "/postes/dette", "/questions", "/questions/combien-coute-la-dette", "/questions/a-quel-niveau-va-l-argent-de-l-education",
    "/indicateurs", "/kpi/debt_service", "/kpi/education_levels",
    "/finances-locales", "/finances-locales?niveau=departement&code=33", "/depenses", "/performance", "/methodologie", "/inconnue"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(360);
  }
});

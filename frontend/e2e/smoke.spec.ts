import { test, expect } from "@playwright/test";

test("overview loads and a card opens its detail", async ({ page }) => {
  await page.goto("/indicateurs");
  await expect(page.getByText("Efficacité administrative")).toBeVisible();
  await page.getByRole("link", { name: /Part de la masse salariale publique/ }).click();
  await expect(page).toHaveURL(/\/kpi\/overhead_rate/);
  await expect(page.getByRole("heading", { name: /Part de la masse salariale publique/ })).toBeVisible();
});

test("no page scrolls sideways on a 360 px phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/", "/questions", "/questions/combien-coute-la-dette", "/indicateurs", "/kpi/debt_service",
    "/finances-locales?niveau=departement&code=33", "/depenses", "/performance", "/methodologie", "/inconnue"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(360);
  }
});

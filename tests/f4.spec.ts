import { expect, test } from "@playwright/test";

test("la ruta real exige sesión y no muestra inventario", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Productos y existencias")).toHaveCount(0);
});

test("la demostración no existe en producción", async ({ page }) => {
  const response = await page.goto("/demo");
  expect(response?.status()).toBe(404);
});

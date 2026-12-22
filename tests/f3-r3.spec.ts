import { expect, test } from "@playwright/test";

test("login solicita usuario y no ofrece recuperación por correo", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("Usuario")).toBeVisible();
  await expect(page.getByLabel("Correo electrónico")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Olvidé mi contraseña" })).toHaveCount(0);
});

test("contraseña exige sesión y rutas de correo no son públicas", async ({ page }) => {
  await page.goto("/auth/set-password");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/auth/forgot-password");
  await expect(page).toHaveURL(/\/login$/);
});

import { expect, test } from "@playwright/test";

test("enlace inválido muestra recuperación y limpia parámetros", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied&error_description=private");
  await expect(page.getByRole("status")).toContainText("inválido");
  await expect(page).toHaveURL(/\/auth\/callback$/);
  await expect(page.getByRole("link", { name: "Solicitar un enlace nuevo" })).toBeVisible();
});

test("contraseña exige sesión y formulario de recuperación no registra usuarios", async ({ page }) => {
  await page.goto("/auth/set-password");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("link", { name: "Olvidé mi contraseña" }).click();
  await expect(page.getByRole("heading", { name: "Recuperar contraseña" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Enviar enlace" })).toBeVisible();
  await expect(page.getByRole("link", { name: /registr/i })).toHaveCount(0);
});

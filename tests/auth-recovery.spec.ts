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

test("un rechazo de Supabase no se presenta como correo enviado", async ({ page }) => {
  await page.route("**/auth/v1/recover**", async route => {
    await route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ code: "over_email_send_rate_limit", msg: "rate limit" }) });
  });
  await page.goto("/auth/forgot-password");
  await page.getByLabel("Correo electrónico").fill("prueba@example.invalid");
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.locator(".auth-card [role='alert']")).toContainText("límite temporal");
  await expect(page.getByText("Revisa tu correo.")).toHaveCount(0);
});

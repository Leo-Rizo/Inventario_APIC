import { expect, test } from "@playwright/test";

test("sin sesión redirige al login y no expone la aplicación", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Accede al inventario" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Explorar demostración" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "Navegación principal" }),
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: /registr/i })).toHaveCount(0);
});

test("credenciales inválidas son rechazadas", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Correo electrónico").fill("nadie@example.invalid");
  await page.getByLabel("Contraseña").fill("ClaveDePruebaIncorrecta123!");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.locator(".alert.failure")).toContainText(
    "No se pudo iniciar sesión",
  );
  await expect(page).toHaveURL(/\/login$/);
});

test("login responsivo y modo oscuro", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/login");
  await expect(page.getByAltText("Constructora APIC")).toBeVisible();
  await page.getByRole("button", { name: "Cambiar tema" }).click();
  await expect(page.locator(".app.dark")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
});

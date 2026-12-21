import { test, expect } from "@playwright/test";

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`vistas y ancho ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByText("Este formulario no autentica")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: `tests/screenshots/login-${viewport.width}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Explorar demostración" }).click();
    await expect(
      page.getByRole("heading", { name: "Panel general" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    await page.screenshot({
      path: `tests/screenshots/dashboard-${viewport.width}.png`,
      fullPage: true,
    });
    if (viewport.width < 700)
      await page
        .getByRole("navigation", { name: "Navegación móvil" })
        .getByRole("button", { name: "Inventario" })
        .click();
    else
      await page
        .getByRole("navigation", { name: "Navegación principal" })
        .getByRole("button", { name: "Inventario" })
        .click();
    await expect(
      page.getByRole("heading", { name: "Inventario", exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `tests/screenshots/inventario-${viewport.width}.png`,
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
  });
}

test("formularios, filtros y operaciones locales", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explorar demostración" }).click();
  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("button", { name: "Inventario" })
    .click();
  await page
    .getByRole("textbox", { name: "Buscar productos" })
    .fill("inexistente");
  await expect(page.getByText("No hay resultados")).toBeVisible();
  await page.getByRole("textbox", { name: "Buscar productos" }).fill("");
  await page.getByRole("button", { name: "Nuevo producto" }).click();
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(page.locator(".alert.failure")).toContainText(
    "Completa el nombre",
  );
  await page
    .getByRole("textbox", { name: "Nombre del producto" })
    .fill("Producto sintético de prueba");
  await page.getByRole("button", { name: "Crear producto" }).click();
  await expect(
    page.getByRole("heading", { name: "Producto sintético de prueba" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Registrar entrada" }).click();
  await page
    .getByLabel("Producto *")
    .selectOption({ label: "Producto sintético de prueba" });
  await page.getByLabel("Cantidad *").fill("3");
  await page
    .getByRole("button", { name: "Confirmar registrar entrada" })
    .click();
  await expect(page.getByRole("status")).toContainText("registrada");
  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("button", { name: "Salidas" })
    .click();
  await page
    .getByLabel("Producto *")
    .selectOption({ label: "Producto sintético de prueba" });
  await page.getByLabel("Ubicación de origen *").selectOption("Oficina");
  await page.getByLabel("Cantidad *").fill("1");
  await page
    .getByRole("button", { name: "Confirmar registrar salida" })
    .click();
  await expect(page.locator(".alert.failure")).toContainText("motivo");
  await page.getByLabel("Motivo de salida *").fill("Uso de prueba");
  await page
    .getByRole("button", { name: "Confirmar registrar salida" })
    .click();
  await expect(page.getByRole("status")).toContainText("registrada");
  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("button", { name: "Historial" })
    .click();
  await expect(page.getByText("Uso de prueba")).toBeVisible();
  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("button", { name: "Transferencias" })
    .click();
  await page
    .getByLabel("Producto *")
    .selectOption({ label: "Producto sintético de prueba" });
  await page.getByLabel("Ubicación de origen *").selectOption("Oficina");
  await page.getByLabel("Ubicación de destino *").selectOption("Oficina");
  await page.getByRole("button", { name: "Confirmar transferencia" }).click();
  await expect(page.locator(".alert.failure")).toContainText("distintas");
  await page.getByLabel("Ubicación de destino *").selectOption("Pasillo");
  await page.getByRole("button", { name: "Confirmar transferencia" }).click();
  await expect(page.getByRole("status")).toContainText("registrada");
  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("button", { name: "Préstamos" })
    .click();
  await page
    .getByLabel("Producto *")
    .selectOption({ label: "Producto sintético de prueba" });
  await page.getByLabel("Ubicación de origen *").selectOption("Pasillo");
  await page.getByLabel("Responsable *").fill("Persona ficticia");
  await page.getByLabel("Destino *").fill("Obra ficticia");
  await page.getByRole("button", { name: "Confirmar préstamo" }).click();
  await expect(page.getByRole("status")).toContainText("registrada");
  await page
    .getByRole("navigation", { name: "Navegación principal" })
    .getByRole("button", { name: "Devoluciones" })
    .click();
  await page.getByLabel("Préstamo pendiente").selectOption({ index: 0 });
  await page.getByLabel("Ubicación de destino *").selectOption("Bodega");
  await page.getByRole("button", { name: "Confirmar devolución" }).click();
  await expect(page.getByRole("status")).toContainText("registrada");
});

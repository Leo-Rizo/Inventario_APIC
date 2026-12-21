# Progreso

## F0 — PASS

Documentados requerimientos, fases, arquitectura preliminar y reglas persistentes en `AGENTS.md`. Sin pruebas aplicables a documentación.

## F1 — PASS

Preparada base Next.js App Router con TypeScript estricto, Tailwind, ESLint, configuración de entorno sin secretos y scripts npm. Logo original PNG copiado sin modificaciones. El desarrollo local utiliza Node.js 24 LTS y npm. `package.json` exige Node.js 24.

F1-R1 retiró los archivos y referencias de Docker. Node.js 24.24.0 se descargó del sitio oficial y se verificó con SHA-256. Con esa versión, `npm run build`, `npm run typecheck` y `npm run lint` pasaron. `npm run dev` respondió HTTP 200 en `127.0.0.1:3108` con el texto «Inventario APIC». La primera compilación encontró un bloqueo temporal de OneDrive al eliminar `.next`; tras limpiar esa carpeta generada y repetir, pasó. El logo tiene la misma huella SHA-256 que el PNG adjunto.

Revisión del contenido público: archivos versionados inspeccionados para credenciales y datos empresariales. Solo contienen información del proyecto, nombres de usuarios previstos y variables vacías de ejemplo.

## Siguiente paso

## F2 — PASS

Interfaz visual responsiva implementada con datos sintéticos y estado local. Incluye acceso de demostración sin autenticación, menú lateral, navegación móvil, dashboard, inventario, ficha, alta y edición de producto, entradas, salidas, transferencias, préstamos, devoluciones, obras, historial, categorías y reportes. Incluye buscador, filtros, estados vacíos, validaciones, confirmaciones y modo claro y oscuro. El botón de exportación informa que esa función llegará en una fase posterior. El QR es opcional y no participa en el flujo.

Validaciones con Node.js 24.24.0: `npm run build` PASS, `npm run typecheck` PASS, `npm run lint` PASS y `npm run test:e2e` PASS, con 3 pruebas de navegador. Las pruebas cubren navegación, búsqueda sin resultados, validación y alta de producto, entrada, salida, transferencia, préstamo y devolución. Se comprobó `document.documentElement.scrollWidth <= window.innerWidth` en acceso, dashboard e inventario a 1440 y 390 px. Capturas de esas vistas en ambos tamaños están en `tests/screenshots/`. El SHA-256 del logo se verificó contra el PNG adjunto sin modificaciones.

No se conectaron servicios externos ni se implementó autenticación real. Los datos se reinician al recargar la página. Las operaciones son solo una simulación visual y no proporcionan persistencia ni seguridad.

## Siguiente paso

F3, Supabase, autenticación y políticas RLS, requiere autorización del usuario.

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

## F3-R1 — PARTIAL

Se inspeccionó el proyecto remoto `fxmjnaegvyctpqgyljdk` antes de modificarlo. El esquema existente se documentó en `REMOTE_SCHEMA.md`. Se instaló Supabase SSR con clientes tipados, sesión mediante cookies, protección de ruta y comprobación de membresía activa. El login usa Supabase Auth y se eliminó el acceso de demostración. El registro público se deshabilitó en Supabase. `.env.local` contiene solo la URL y la clave publicable y está ignorado por Git.

Se aplicó al proyecto la migración de `is_active` y seis políticas RLS/Storage sin recrear tablas ni sustituir políticas existentes. Se creó `product-images` privado. La migración idempotente está en `supabase/migrations/`; al haberse ejecutado en SQL Editor, la historia de migraciones de Supabase CLI aún debe reconciliarse antes de un futuro `db push`.

Supabase confirmó dos invitaciones y sus dos perfiles están activos en `apic_members` (recuento SQL: 2). Un tercer envío quedó sin confirmar; la revisión automática del navegador rechazó el reintento porque el campo de correo aparece oculto y no podía verificarse el destinatario. Las tres invitaciones restantes siguen pendientes, incluida una solicitada después por el usuario. Falta un sexto correo. No se almacenan correos de usuarios en el repositorio.

Validaciones: `npm run build`, `npm run typecheck`, `npm run lint` y `npm run test:e2e` pasaron con Node.js 24.24.0 (3 pruebas de navegador: redirección sin sesión, rechazo de contraseña inválida y login móvil). Consultas anónimas a las cuatro tablas privadas recibieron HTTP 401. Se verificaron RLS en las cuatro tablas, seis políticas nuevas y el bucket privado. No se pudo validar un inicio de sesión autorizado, permisos positivos de RLS ni carga de fotografías con usuario activo porque no se dispone de credenciales de prueba. La interfaz de inventario continúa con datos sintéticos y estado local.

Bloqueos: completar las invitaciones restantes, obtener el sexto correo, configurar redirecciones para una futura URL pública y verificar el alta/contraseña de un invitado. El destino actual de las invitaciones es `http://localhost:3000`; en Vercel habrá que actualizarlo y posiblemente reenviar enlaces. No se desplegó ni se avanzó a F4.

A petición del usuario se habilitó `/demo` solo en desarrollo local, con datos sintéticos. La ruta protegida `/` sigue exigiendo Auth y membresía activa. En producción `/demo` devuelve 404.

La vista local respondió HTTP 200 en `127.0.0.1:3000/demo` tras iniciar el servidor fuera del entorno aislado. También se comprobó en Chrome que muestra el dashboard y la etiqueta de datos sintéticos. La compilación de producción devuelve HTTP 404 en `/demo`. Build, typecheck y lint pasaron con Node.js 24.24.0; las tres pruebas Playwright pasaron, aunque el proceso de Playwright no cerró por sí solo en Windows y se interrumpió después de registrar las tres aprobaciones.

## Siguiente paso

Completar y verificar el acceso de los usuarios autorizados antes de cerrar F3 como PASS. F4 requiere autorización nueva.

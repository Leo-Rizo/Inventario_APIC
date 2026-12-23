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

## F3-R1 — CERRADO-PARTIAL

Se inspeccionó el proyecto remoto `fxmjnaegvyctpqgyljdk` antes de modificarlo. El esquema existente se documentó en `REMOTE_SCHEMA.md`. Se instaló Supabase SSR con clientes tipados, sesión mediante cookies, protección de ruta y comprobación de membresía activa. El login usa Supabase Auth y se eliminó el acceso de demostración. El registro público se deshabilitó en Supabase. `.env.local` contiene solo la URL y la clave publicable y está ignorado por Git.

Se aplicó al proyecto la migración de `is_active` y seis políticas RLS/Storage sin recrear tablas ni sustituir políticas existentes. Se creó `product-images` privado. La migración idempotente está en `supabase/migrations/`; al haberse ejecutado en SQL Editor, la historia de migraciones de Supabase CLI aún debe reconciliarse antes de un futuro `db push`.

Supabase confirmó dos invitaciones y sus dos perfiles están activos en `apic_members` (recuento SQL: 2). Un tercer envío quedó sin confirmar; la revisión automática del navegador rechazó el reintento porque el campo de correo aparece oculto y no podía verificarse el destinatario. Las tres invitaciones restantes siguen pendientes, incluida una solicitada después por el usuario. Falta un sexto correo. No se almacenan correos de usuarios en el repositorio.

Validaciones: `npm run build`, `npm run typecheck`, `npm run lint` y `npm run test:e2e` pasaron con Node.js 24.24.0 (3 pruebas de navegador: redirección sin sesión, rechazo de contraseña inválida y login móvil). Consultas anónimas a las cuatro tablas privadas recibieron HTTP 401. Se verificaron RLS en las cuatro tablas, seis políticas nuevas y el bucket privado. No se pudo validar un inicio de sesión autorizado, permisos positivos de RLS ni carga de fotografías con usuario activo porque no se dispone de credenciales de prueba. La interfaz de inventario continúa con datos sintéticos y estado local.

Bloqueos: completar las invitaciones restantes, obtener el sexto correo, configurar redirecciones para una futura URL pública y verificar el alta/contraseña de un invitado. El destino actual de las invitaciones es `http://localhost:3000`; en Vercel habrá que actualizarlo y posiblemente reenviar enlaces. No se desplegó ni se avanzó a F4.

A petición del usuario se habilitó `/demo` solo en desarrollo local, con datos sintéticos. La ruta protegida `/` sigue exigiendo Auth y membresía activa. En producción `/demo` devuelve 404.

La vista local respondió HTTP 200 en `127.0.0.1:3000/demo` tras iniciar el servidor fuera del entorno aislado. También se comprobó en Chrome que muestra el dashboard y la etiqueta de datos sintéticos. La compilación de producción devuelve HTTP 404 en `/demo`. Build, typecheck y lint pasaron con Node.js 24.24.0; las tres pruebas Playwright pasaron, aunque el proceso de Playwright no cerró por sí solo en Windows y se interrumpió después de registrar las tres aprobaciones.

## Siguiente paso

Completar y verificar el acceso de los usuarios autorizados antes de cerrar F3 como PASS. F4 requiere autorización nueva.

F3 quedó cerrado como PARTIAL por decisión del usuario. El proyecto Auth muestra cuatro cuentas invitadas; otras dos invitaciones permanecen pendientes, una por límite de correo y otra por decisión del usuario. No se verificó el acceso real con credenciales de un miembro.

## F4 — PARTIAL

Se inspeccionó de nuevo el esquema remoto antes de aplicar cambios. Existían `products`, `locations`, `stock_movements`, `apic_members` e `inventory_balances`, sin historial `supabase_migrations.schema_migrations`. No se ejecutó `db push`. La migración F4 se aplicó en SQL Editor dentro de una transacción y se conserva en `supabase/migrations/20261222210000_f4_products_inventory.sql`.

F4 amplió `products` con ID APIC automático, categoría, unidad, tipo de control, mínimo, descripción y archivado. Creó catálogos configurables y metadatos de fotografías con RLS. `stock_movements.quantity` admite tres decimales y `inventory_balances` calcula saldos por ubicación con `security_invoker=true`. El alta de producto y cantidades iniciales usa una función transaccional que registra movimientos con usuario y rechaza miembros inactivos. Un trigger impide modificar o borrar movimientos.

Los identificadores APIC y campos de auditoría de productos y fotos se protegieron contra edición. Una política redundante de actualización agregada durante F4 se retiró; la política existente de actualización y la restricción de miembro activo siguen vigentes.

La ruta protegida `/` consulta productos, catálogos, saldos y fotografías en Supabase. Incluye alta, edición, archivado, búsqueda, filtro, carga, vacío y errores. Las fotos se comprimen antes de subir al bucket privado y admiten portada. La ruta `/demo` mantiene datos sintéticos solo en desarrollo.

Verificaciones remotas: siete columnas nuevas en `products`, ocho políticas de catálogos y fotos, tres categorías y tres unidades genéricas, cantidades `numeric`, vista con `security_invoker=true`, RLS de fotos activo y bucket privado. El remoto tenía cero productos y cero movimientos al verificar. La función de alta rechazó una ejecución sin identidad. Peticiones anónimas a `products`, `categories`, `units`, `product_images` e `inventory_balances` recibieron HTTP 401.

Validaciones locales con Node.js 24.24.0: `npm run build`, `npm run typecheck` y `npm run lint` pasaron. Lint emitió cuatro advertencias sin errores. Playwright registró cinco pruebas aprobadas, incluidas la protección de la ruta real y la ausencia de `/demo` en producción. El proceso de Playwright no cerró por sí solo en Windows y se interrumpió después de mostrar las cinco pruebas aprobadas.

Pendientes de F4: no hay sesión autorizada para probar alta real, persistencia tras recarga, saldos positivos, edición, archivado ni carga y lectura de fotos. El historial de migraciones CLI sigue sin reconciliarse; no ejecutar `db push` antes de resolverlo. Los pendientes de F3 permanecen documentados. F5 requiere autorización aparte.

## F3-R2 — PARTIAL

Se implementaron `/auth/callback`, `/auth/confirm`, `/auth/set-password` y `/auth/forgot-password`. El callback acepta fragmentos de sesión de la plantilla predeterminada, códigos PKCE y `token_hash`, limpia la URL y verifica usuario y membresía activa. El establecimiento usa `auth.updateUser()` tras validar contraseña y sesión. El proxy deja pasar solo callbacks y recuperación sin sesión; el inventario continúa protegido. Enlaces inválidos, expirados o consumidos muestran una salida de recuperación. No se crearon ni eliminaron usuarios. Miguel puede recuperar su cuenta existente desde «Olvidé mi contraseña»; no se reusa su invitación consumida.

Configuración remota comprobada en Supabase: Site URL `http://localhost:3000/auth/callback` y esa misma URL en la lista de retornos permitidos. La plantilla Invite user existente utiliza `{{ .ConfirmationURL }}`. Su edición está deshabilitada sin SMTP propio; el flujo acepta la plantilla actual. No se configuró producción.

Validaciones con Node.js 24.24.0: `npm run build` PASS tras limpiar un bloqueo temporal de OneDrive en `.next`; `npm run typecheck` PASS; `npm run lint` PASS con cuatro advertencias preexistentes; Playwright mostró siete pruebas aprobadas, incluidas las rutas sin sesión, enlace inválido y recuperación. El proceso de Playwright no cerró por sí solo en Windows y se interrumpió tras mostrar los siete resultados. No se usaron enlaces privados, contraseñas ni correos reales en las pruebas.

Pendiente para PASS: completar una aceptación o recuperación real con un miembro activo y verificar el cambio de contraseña y acceso posterior. Requiere que esa persona abra su correo y establezca personalmente la contraseña; esta sesión no dispone de un enlace vigente. Los pendientes previos de F3/F4 siguen vigentes. Siguiente paso: prueba manual del flujo de invitación/recuperación; F5 requiere autorización aparte.

### Corrección de entrega de correo — PARTIAL

Se confirmó que el servidor local estaba apagado; se inició y `/auth/forgot-password` respondió HTTP 200. El formulario de recuperación ya no confirma un envío cuando Supabase devuelve un error: distingue límite de envíos, destinatario no autorizado y fallo de conexión. El retorno usa `localhost` cuando la página se abrió por `127.0.0.1`. No se solicitaron correos de prueba para cuentas reales. La configuración remota muestra SMTP propio desactivado y el límite de correo no editable; el servicio integrado de Supabase tiene una cuota de dos correos por hora y puede restringir destinatarios. No se cuenta con credenciales SMTP para habilitar un proveedor.

Validaciones: build, typecheck y lint pasaron con Node.js 24.24.0; lint mantiene cuatro advertencias preexistentes. Playwright mostró siete pruebas aprobadas y la prueba nueva llegó a mostrar correctamente el rechazo HTTP 429, pero falló por un selector ambiguo del test. Se corrigió el selector; los reintentos de Playwright quedaron bloqueados antes de iniciar pruebas y se interrumpieron. El servidor local volvió a responder HTTP 200 en `/auth/forgot-password`. Pendiente: ejecutar nuevamente Playwright, confirmar recepción real con un miembro activo y, si Supabase devuelve `email_address_not_authorized` o se agota la cuota, configurar SMTP propio antes de repetir. F5 permanece sin autorización.

## F3-R3 — PARTIAL

El login acepta solo los seis nombres de usuario autorizados y los transforma internamente a direcciones `apic.invalid`. Se retiraron las rutas de invitación y recuperación por correo. El proxy exige cambio de contraseña a las sesiones con `app_metadata.password_reset_required`; la acción de servidor verifica usuario y membresía activa, actualiza la contraseña con Auth y limpia ese indicador mediante Admin API. La clave de servicio se usa solo en módulos de servidor. Se preparó un script administrativo que inspecciona Auth, reutiliza UUID coincidentes, aborta ante ambigüedad, genera claves temporales aleatorias y activa membresías. Las credenciales salen a un archivo privado fuera del repositorio; no se ejecutó el script.

Bloqueo: este entorno solo tiene URL y clave publicable. Falta `SUPABASE_SERVICE_ROLE_KEY` en un entorno seguro y el mapa privado de correos existentes para reconciliar las cuentas. Por ello no se modificó ninguna cuenta, no se generaron ni entregaron contraseñas y no se pudo validar el acceso real de Miguel. No hay prueba positiva de cambio obligatorio ni recuperación administrativa. El proyecto Supabase no es accesible desde el conector de esta sesión; no se usó SQL para modificar Auth.

Validaciones locales: `npm run build`, `npm run typecheck` y `npm run lint` pasaron con Node.js 24.24.0; lint mantiene cuatro advertencias preexistentes. `node --check scripts/provision-users.mjs` pasó. Playwright inició pero no produjo resultados durante este intento; no se atribuye PASS. Siguiente paso: proporcionar la clave administrativa solo en `.env.local` y un mapa privado de cuentas existentes, provisionar primero a Miguel, entregar su clave temporal de forma privada y validar su acceso antes de los demás. No avanzar a F5.

## F3-R3 — actualización: primer usuario administrado

Migración `supabase/migrations/20261222220000_f3r3_password_gate.sql` aplicada en el SQL Editor del proyecto `fxmjnaegvyctpqgyljdk` (APIC Inventory, Production). Antes de aplicarla, el remoto ya tenía las políticas `apic_password_gate` (mismas expresiones que el archivo) y la función `apic_password_change_complete`, de una aplicación anterior no documentada. La migración reemplazó el trigger `apic_reject_temporary_product_insert` por `apic_reject_temporary_insert`, activo en `products` y `stock_movements`. Esto cubre inserciones hechas por funciones `SECURITY DEFINER` como `create_product_with_stock`, que saltan RLS. Verificado con consulta de solo lectura: ambos triggers activos y ausencia del trigger anterior. La función `apic_reject_temporary_product_insert` quedó sin uso y puede eliminarse en una limpieza posterior.

Miguel fue provisionado en su cuenta existente (UUID conservado, membresía activa) con `scripts/provision-users.mjs`. La contraseña temporal se entregó por canal privado; el archivo de credenciales estaba fuera del repositorio y el usuario indicó que lo eliminaría tras la entrega. `scripts/verify-miguel.mjs` es de solo lectura: confirmó inicio de sesión con la contraseña temporal y que el gate devuelve cero filas en las tablas privadas. Miguel cambió su contraseña. Verificado con consulta de solo lectura: `apic_managed_account=true`, `password_reset_required=false`, membresía activa.

No se ejecutaron pruebas de escritura (productos, movimientos, fotos) ni pruebas con los demás usuarios. Pendiente: validar escrituras en un proyecto de prueba desechable; aplicar el mismo flujo a pablo, daniel, nicolas, andy y leonardo; documentar el trigger `check_stock_before_insert` (`check_stock_movement`), que existe en el remoto y no en el repositorio; rotar `SUPABASE_SERVICE_ROLE_KEY` antes de producción; resolver Playwright y advertencias de ESLint. F5 sigue sin autorización.

Entorno local: `npm run dev` con Node.js 24.24.0 de `.tools/` responde en `localhost:3000` (`/login` 200, `/` redirige a `/login` sin sesión).

## Calidad local: ESLint, build y Playwright

ESLint pasó de cuatro advertencias a cero. En `src/components/real-inventory.tsx`, cerrar sesión ahora navega con `router.replace("/login")` en lugar de `location.href`. Las dos fotografías usan `<img>` deliberadamente, porque son URLs firmadas de Storage privado que el optimizador de `next/image` no sirve sin configuración adicional; la excepción queda acotada con `eslint-disable`/`eslint-enable` y su motivo.

Con Node.js 24.24.0 de `.tools/`: `npm run lint` PASS sin advertencias, `npm run typecheck` PASS, `npm run build` PASS. Playwright con `playwright.config.ts`: 7 de 7 pruebas PASS, incluidas la prueba de login responsivo en 390 px y la verificación de que `/demo` no existe en producción.

Durante una ejecución anterior, un `next start` en el puerto 3200 quedó activo tras cerrar Playwright, como ocurre en Windows según F3-R3. Playwright reutilizó ese proceso, que servía un build anterior, y la prueba responsiva falló. Se detuvo ese proceso y la suite se repitió sin cambios de código, con 7 de 7 PASS. Antes de volver a ejecutar Playwright, conviene confirmar que el puerto 3200 esté libre.

`playwright.direct.config.ts`, que duplicaba la configuración sin `webServer`, fue eliminado en un commit posterior. No ejecutar `npm run dev` y `npm run build` a la vez, porque comparten `.next`.

## F3-R3 — aprovisionamiento de pablo, daniel, nicolas, andy y leonardo

`scripts/provision-users.mjs` acepta ahora `APIC_TARGET_USERS` (lista separada por comas) y escribe todas las credenciales en un único archivo privado fuera del repositorio. Miguel no se incluye porque ya completó su cambio. Las cuentas con correo previo conservan su UUID; al provisionar, su correo de acceso se reemplaza por `<usuario>@apic.invalid`. Por eso ya no pueden recuperar contraseña por correo, consistente con el diseño sin correo.

Relación verificada contra Auth sin imprimir correos: daniel, nicolas y leonardo tenían cuenta previa; pablo y andy no. Se asumió que «leo» corresponde a leonardo. Verificación de solo lectura posterior: las cinco cuentas tienen `apic_managed_account=true`, `password_reset_required=true` y membresía activa.

Decisión del responsable: no rotar por ahora `SUPABASE_SERVICE_ROLE_KEY`. Riesgo abierto: `AGENTS.md` la trata como potencialmente comprometida y pide sustituirla antes de producción. Mantener esta nota hasta resolverlo.

Pendiente: que cada usuario cambie su contraseña al primer acceso, y validar el flujo de cada uno como se hizo con Miguel. Borrar los archivos privados de credenciales tras la entrega.

## F3-R3 — estado de cuentas gestionadas

Miguel y leonardo completaron el cambio de contraseña (verificado en solo lectura: `password_reset_required=false`, `apic_managed_account=true`, membresía activa). Pablo, daniel, nicolas y andy siguen con cambio obligatorio pendiente y membresía activa. Hasta que cada uno cambie su contraseña, su cuenta no puede usar operaciones directas ni la aplicación.

Pendiente: validar el acceso de cada usuario tras su cambio; escrituras y RLS en un proyecto de prueba desechable; riesgo abierto de la clave service_role antes de producción.

## F4 — pruebas de escritura y RLS en proyecto de prueba

Resultado: PARTIAL. Se ejecutaron 20 de 20 pruebas, todas con PASS, en el proyecto de prueba `APIC Inventory QA` (ref `uxnrillkrbptnrknclld`, plan gratuito, vacío). Producción (`fxmjnaegvyctpqgyljdk`) no se modificó.

Pruebas:
- Positivas (P1–P7): miembro activo lee productos y ubicaciones; crea producto con stock inicial decimal con `create_product_with_stock`; registra movimiento con 3 decimales; registra metadato de foto; sube metadato al bucket privado `product-images`; saldos visibles por ubicación.
- Negativas (N1–N11): inactivo no crea productos, no lee productos y no sube fotos; externo no crea ubicaciones; gate bloquea alta de producto, lectura de productos y categorías; stock negativo rechazado (`Insufficient stock`); movimientos no se modifican ni borran; código APIC inmutable.
- Gate (C1–C2): al cambiar `password_reset_required` a `false`, el usuario puede crear categorías.

Límites de esta prueba:
- La base pre-F3 es una reconstrucción (`supabase/qa/00_baseline_pre_f3.sql`), no una copia exacta de producción.
- Las migraciones se aplicaron como transcripción del contenido, no pegando los archivos del repositorio, porque el portapapeles no llegó al editor. Puede haber diferencias con `supabase/migrations/`. Incluí un `product_photos_delete` en `storage.objects` que no verifiqué contra el archivo del repositorio.
- El trigger `check_stock_before_insert` se reconstruyó con la misma lógica; la definición real de producción no está en el repositorio.
- Se agregaron los GRANT estándar de Supabase a `authenticated` en el proyecto de prueba, porque al crearlo se desactivó la opción de auto-grant. Una primera corrida dio falsos positivos por `permission denied` y se descartó.
- La subida de foto se probó como metadato en `storage.objects`, sin archivo real por la API de Storage.

Pendiente: repetir la prueba con los archivos exactos del repositorio, y decidir si se versiona `supabase/qa/` (requiere autorización para commit y push).
## F4 — repetición de pruebas de escritura y RLS con migraciones del repositorio

Resultado: PARTIAL. Las 20 pruebas pasaron (20/20) en `APIC Inventory QA` (ref `uxnrillkrbptnrknclld`). Producción no se tocó.

Cambios respecto de la corrida anterior:
- Se reinició el esquema `public` de QA y se borraron los usuarios sintéticos `@apic.invalid` y el bucket `product-images`. Solo QA.
- El baseline, la migración de gate, F4 y la migración de miembros activos se transcribieron del contenido de `supabase/qa/00_baseline_pre_f3.sql` y de `supabase/migrations/`, con verificación de lectura. No se pegó desde el archivo porque el portapapeles no llega al editor del navegador.
- Un `)` suelto insertado por el editor causó un error de sintaxis antes de ejecutar; se corrigió y el script se ejecutó completo.
- Las pruebas negativas ahora fallan por la razón esperada (RLS, gate, stock insuficiente, inmutabilidad). Verificado con el detalle de cada prueba.

Límites que siguen abiertos:
- La copia no está verificada byte a byte contra los archivos del repositorio.
- La base pre-F3 y el trigger `check_stock_before_insert` son reconstrucciones.
- Los GRANT de QA son los por defecto de Supabase, no necesariamente los de producción.
- La foto se probó como metadato en `storage.objects`, sin archivo real por la API de Storage.

Pendiente: ejecutar los archivos del repositorio sin transcripción (por ejemplo, con la CLI contra QA) y decidir si se versiona `supabase/qa/` (requiere autorización para commit y push).
## F4 y F3-R3 — validación de escritura y RLS con archivos exactos del repositorio

Resultado: PASS para el alcance de escritura y RLS de F4 y del gate F3-R3, con los límites indicados abajo. Proyecto: `APIC Inventory QA` (ref `uxnrillkrbptnrknclld`). Producción no se modificó; solo se hicieron consultas de lectura.

Cómo se ejecutó:
- Conexión con `pg` (Node 24 del proyecto, instalado en una carpeta temporal fuera del repositorio) usando una contraseña de base de datos de QA restablecida para esta prueba y guardada fuera del repositorio.
- Reinicio del esquema `public` de QA, luego aplicación en orden de los bytes exactos de: `supabase/qa/00_baseline_pre_f3.sql`, `20261221212151_apic_active_members_and_private_photos.sql`, `20261222210000_f4_products_inventory.sql` y `20261222220000_f3r3_password_gate.sql`.
- Función `check_stock_movement` igual a la definición de producción (leída en solo lectura), con `SET search_path TO ''`. Trigger `check_stock_before_insert` igual al de producción.
- GRANT para `authenticated` iguales a los observados en producción (solo lectura de `information_schema.role_table_grants`).

Resultado: 20/20 PASS. Detalle de cada prueba en la consulta de `public.qa_results` de la corrida.

Cambio respecto a la corrida anterior:
- N3 (externo no crea ubicación) ahora falla por `permission denied for table locations`, porque en producción `authenticated` no tiene INSERT en `locations`. El rechazo viene del GRANT; el RLS no se evalúa en esa prueba.

Límites que siguen abiertos:
- Las pruebas N9 y N10 (modificar y borrar movimientos) se ejecutan como `postgres` para probar el trigger de inmutabilidad. No se probó si `authenticated` puede intentar UPDATE o DELETE sobre `stock_movements`, porque producción no le concede esos privilegios.
- La base pre-F3 (`supabase/qa/00_baseline_pre_f3.sql`) es una reconstrucción a partir de políticas y columnas leídas en producción; no es una copia de DDL.
- Privilegios de `anon` no se compararon con producción.
- La subida de foto se probó como metadato en `storage.objects`, no como archivo real por la API de Storage.

Pendiente: decidir si se versiona `supabase/qa/` y el arnés de pruebas (requiere autorización para commit y push).
## F5 — movimientos e historial

Estado: implementado y verificado en el proyecto de prueba `APIC Inventory QA`. No aplicado a producción; requiere autorización explícita antes de cualquier cambio remoto.

Alcance: entradas, salidas con motivo obligatorio, transferencias que conservan el total, correcciones mediante movimientos compensatorios e historial inmutable. Préstamos y devoluciones quedan para F6.

Cambios:
- `supabase/migrations/20261223100000_f5_movements_history.sql`: columnas `kind`, `reason`, `note`, `transfer_id` y `reverses_id` en `stock_movements`; restricciones de forma por tipo; índices únicos para evitar doble corrección; política restrictiva que cierra la inserción directa; funciones `register_stock_movement`, `transfer_stock` y `reverse_stock_movement` (SECURITY DEFINER, transaccionales y con candados en orden fijo).
- `src/components/real-movements.tsx`: formulario de entrada, salida y transferencia, historial de los últimos 200 movimientos y acción de corrección con nota obligatoria.
- `src/components/real-inventory.tsx`: integra la sección de movimientos.
- `src/lib/supabase/database.types.ts`: tipos de movimientos y de las tres funciones; `Insert` y `Update` de `stock_movements` quedan en `never`.

Verificaciones:
- Pruebas en QA: 40 de 40 PASS. Incluye las 20 pruebas previas (la P4 de inserción directa pasó a ser un rechazo) y 20 pruebas nuevas de F5 (F0–F19 más un paso de preparación del gate). Cubren motivo obligatorio, stock negativo, transferencia al mismo lugar, conservación del total, cierre de inserción directa, doble corrección, corrección sin nota, corrección de transferencias y de correcciones, usuarios inactivos y gate.
- `npm run typecheck`, `npm run lint` y `npm run build` pasan con Node.js 24.24.0.
- Prueba en navegador contra QA: inicio de sesión, historial con correcciones y transferencias, y registro de una salida con motivo. La salida quedó guardada con su motivo y el saldo cuadra.

Límites y pendientes:
- Las transferencias no se corrigen pata por pata; la corrección de una transferencia requiere una transferencia inversa, que no está implementada.
- El historial muestra los últimos 200 movimientos sin paginación y sin nombre de usuario.
- No se probó en la UI la transferencia ni la corrección (que usa un cuadro de diálogo nativo del navegador) ni la vista móvil.
- No se probó en la UI el mensaje de salida sin motivo; la regla está verificada en la base.
- La migración F5 no se ha aplicado a producción. Su aplicación requiere autorización explícita, y antes conviene revisar el historial de migraciones del proyecto.
## F5 — aplicación en producción

Estado: migración `20261223100000_f5_movements_history.sql` aplicada en el proyecto de producción `APIC Inventory` mediante el SQL Editor, en un solo bloque `begin; … commit;`. Resultado: Success, sin filas devueltas.

Verificación en solo lectura, después de aplicar:
- Columnas `kind`, `reason`, `note`, `transfer_id` y `reverses_id` presentes en `stock_movements`: 5 de 5.
- Restricción `stock_movements_shape_check` presente.
- Política restrictiva `apic_f5_no_direct_insert` (INSERT) presente.
- Funciones `register_stock_movement`, `transfer_stock` y `reverse_stock_movement`: ejecutables por `authenticated` y no por `anon`.
- Definiciones de funciones comparadas con QA mediante hash de texto sin espacios: coinciden en las tres.
- Movimientos existentes: 1, con cantidad positiva; ninguno rompe las nuevas restricciones.

Límites:
- El SQL se escribió en el editor del navegador en líneas separadas, sin el encabezado de comentarios del archivo ni los saltos de línea dentro de las funciones. La equivalencia se verificó por hash sin espacios, no por bytes exactos.
- No se hicieron pruebas funcionales de escritura en producción, por regla del proyecto.
- El movimiento existente es un dato sintético de la prueba F3-R3 (`PRUEBA SINTETICA F3R3`). Pendiente decidir si se borra; no se tocó.
- La app de producción no se probó con esta migración; el código actual no inserta movimientos directamente.
## F5 — confirmación en interfaz contra QA

Estado: PARTIAL. Se probó en la interfaz local conectada solo al proyecto QA.

Probado en la interfaz:
- Inicio de sesión con usuario activo de QA.
- Salida con motivo obligatorio: registrada, con su motivo visible y saldo correcto.
- Transferencia de QA-fijo de Oficina a Bodega por 0,5: se muestran los dos tramos (-0,5 y +0,5) y el total del producto se conserva en 3,75.
- Historial con correcciones previas, transferencias y motivos visibles.

No probado en la interfaz:
- Corrección de movimientos: el botón "Corregir" usa `prompt()`, que el navegador integrado no soporta (error en consola). La corrección sí está cubierta por las pruebas de base de datos en QA, pero no desde la interfaz.
- Mensaje de error de salida sin motivo y vista móvil.

Hallazgo: el uso de `prompt()` para la nota de corrección es frágil; conviene reemplazarlo por un formulario en la interfaz antes de cerrar F5 del todo.

Nota: la instancia de producción de la app local se detuvo sin escrituras. No se hizo ninguna escritura en producción durante esta confirmación.
## F5 — corrección con formulario en línea

Cambio: el botón "Corregir" ya no usa `prompt()`. Abre un formulario dentro de la fila con nota obligatoria, "Confirmar corrección" y "Cancelar".

Verificación:
- `npm run typecheck` y `npm run lint` pasan.
- En la interfaz contra QA: Cancelar cierra el formulario sin registrar; confirmar con nota crea el movimiento compensatorio de +0,25, marca la salida como "Corregido" y muestra la nota.
- En la base de QA: saldo de QA-fijo 4,000 (3,75 + 0,25) y una sola corrección para la salida.

Pendiente: la validación con nota vacía depende del atributo `required` del navegador; no se probó en pantalla.
## F5 — pendientes de interfaz cerrados en QA

Estado: PASS para lo probado en escritorio; la vista móvil queda pendiente hasta desplegar la app.

Probado en la interfaz local conectada solo a QA:
- Salida sin motivo: se rechaza con "La salida requiere ubicación de origen y motivo." y no se crea movimiento.
- Corrección con nota de solo espacios: se rechaza con "La corrección requiere una nota." y no se crea movimiento.
- Corrección con nota vacía: el atributo `required` impide enviar; el formulario se mantiene abierto y no se crea movimiento.
- Cancelar la corrección cierra el formulario sin registrar nada.

Verificación en base QA: el conteo de movimientos fue 11 antes y después del intento con nota vacía; sin cambios.

Pendiente fuera de F5 ahora: vista móvil, al desplegar la app.

## F6 — préstamos y devoluciones

Estado: implementado y probado en QA; aplicado a producción el 2026-12-22 (ver "F6 y F7 — aplicación en producción"). Sin commit de la interfaz de préstamos.

Diseño:
- Un préstamo no crea movimiento en `stock_movements`: el total no cambia; reduce la disponibilidad. Una devolución la restablece.
- `loans` y `loan_returns` son inmutables (triggers que impiden update y delete) y solo se escriben mediante `create_loan` y `return_loan`, con RLS que cierra la escritura directa.
- `loan_balances` (vista con `security_invoker`) muestra lo prestado pendiente por producto y ubicación.
- `check_stock_movement` ahora exige total − préstamos pendientes ≥ 0. Por eso una salida, transferencia o corrección no puede sacar existencias prestadas. Esta función estaba en producción sin versionar en el repositorio; la migración la versiona con la nueva regla.
- Préstamos y devoluciones toman el mismo candado por producto y ubicación que F5.

Cambios:
- `supabase/migrations/20261224100000_f6_loans.sql`.
- `src/components/real-loans.tsx`: alta de préstamo, historial con pendiente y devolución en línea con nota opcional.
- `src/components/real-inventory.tsx`: en el detalle, total, prestado y disponible por ubicación y totales.
- `src/lib/supabase/database.types.ts`: tablas, vista y funciones de F6.

Verificación en QA:
- Suite completa: 65 de 65 PASS (40 previas y 25 de F6), con F6 aplicado antes de las pruebas de F5 para comprobar la nueva validación de stock contra F5.
- Pruebas F6 cubren: préstamo válido; mayor a lo disponible; responsable y destino vacíos; decimales y cantidades inválidas; usuario inactivo y gate; inserción directa y modificación/borrado cerrados; salida y transferencia que dejarían menos de lo prestado; devolución parcial, mayor a lo pendiente, completa y repetida; saldo prestado en cero tras devolver; lectura por usuario activo e inactivo.
- `npm run typecheck` y `npm run lint` pasan.
- Interfaz contra QA: alta de préstamo (Pendiente 1.5 de 1.5), devolución parcial de 0.5 (Pendiente 1 de 1.5), y detalle de QA-fijo en Oficina con total 2, prestado 1 y disponible 1. La base confirma un préstamo, 0.5 devuelto y el total de producto sin cambios.

Devolución mayor a lo pendiente en pantalla: el campo tiene límite máximo igual a lo pendiente, así que el navegador bloquea el envío; no se crea devolución (conteo en base: 0). La validación en código y la prueba de base cubren el mismo caso.

Vista móvil: pendiente de despliegue.

Nota de permisos: los permisos de QA para tablas nuevas vienen de valores por defecto. La migración añade `grant select` explícito a `loans` y `loan_returns` para `authenticated` y revoca a `anon`, porque producción no concede acceso automático a tablas nuevas. La prueba de interfaz se hizo antes de añadir esa línea; la suite final sí se ejecutó con ella.

Pendiente antes de producción: decidir sobre `PRUEBA SINTETICA F3R3` y revisar que la app de producción funcione con la nueva validación de stock.

## F7 — obras y reportes (primer bloque)

Estado: implementado y probado en QA; aplicado a producción el 2026-12-22 (ver "F6 y F7 — aplicación en producción"). Sin commit de la interfaz. Quedan fuera de este bloque el dashboard, las alertas y la exportación en PDF.

Diseño:
- `obras` tiene estado `activa` o `cerrada`. Solo se escribe mediante `create_obra` y `set_obra_status`; RLS cierra la escritura directa y usa el gate de contraseña.
- Salidas, entradas y préstamos aceptan una obra opcional, que debe estar activa. Las correcciones heredan la obra del movimiento original.
- Las transferencias no aceptan obra: `transfer_stock` no tiene ese parámetro. Esta limitación queda explícita en la interfaz.
- `register_stock_movement` y `create_loan` cambian de firma (agregan `p_obra` opcional); sus versiones anteriores se eliminan. `reverse_stock_movement` ahora copia la obra.

Cambios:
- `supabase/migrations/20261225100000_f7_obras.sql` (sin commit).
- `src/components/real-obras.tsx`: alta y cierre o reactivación de obras.
- `src/components/real-obra-report.tsx`: reporte por obra con rango de fechas, pendientes de devolución y exportación CSV (con protección contra fórmulas y BOM para Excel).
- `src/components/real-movements.tsx` y `real-loans.tsx`: selector de obra activa.
- `src/components/real-inventory.tsx`: carga de obras y montaje de las nuevas secciones.
- `src/lib/supabase/database.types.ts`: tabla `obras`, columnas `obra_id`, funciones nuevas y firmas actualizadas.

Verificación en QA:
- Suite completa: 85 de 85 PASS (65 previas y 20 de F7). Cubre: alta válida, duplicado sin distinguir mayúsculas ni espacios, nombre vacío, usuario inactivo, inserción directa, gate, salida asignada, obra inexistente, estado inválido, cierre de obra, salida y préstamo a obra cerrada, herencia en corrección, conteo del reporte, lectura por usuario activo e inactivo.
- `npm run typecheck` y `npm run lint` pasan.
- Interfaz contra QA: alta de "Obra Prueba UI"; salida de 0.25 de QA-fijo en Oficina asignada a esa obra; reporte de la obra con una fila (-0.25, "Uso UI F7"). El selector de movimientos solo muestra obras activas.

No verificado: la descarga del CSV en el navegador de prueba (el botón existe, pero no se comprobó el contenido del archivo); el cierre de obras desde la interfaz (se probó en la base, no en pantalla); la vista móvil.

Pendiente antes de producción: revisar que la nueva firma de `register_stock_movement` y `create_loan` no rompa llamadas existentes en producción; aplicar solo con autorización explícita.

## F7 — dashboard y alertas (segundo bloque)

Estado: implementado y probado en pantalla contra QA. Sin cambios de base de datos: el resumen y las alertas se calculan en el cliente a partir de datos que ya filtra RLS. No aplicado a producción. Sin commit.

Cambios:
- `src/lib/inventory/alerts.ts`: funciones puras para stock bajo (producto activo con mínimo mayor que el total) y préstamos vencidos (fecha de devolución anterior a hoy y pendiente mayor que cero).
- `src/components/real-dashboard.tsx`: resumen con productos activos, unidades en existencia, prestado, préstamos con pendiente y obras activas, más la lista de alertas. Lee préstamos y devoluciones y se actualiza en cada recarga del inventario.
- `src/components/real-inventory.tsx`: el resumen aparece arriba de la lista de productos.

Verificación:
- `npm run typecheck` y `npm run lint` pasan.
- Pantalla contra QA: un préstamo con devolución al 2026-01-10 mostró "Préstamo vencido" con pendiente 0.1; QA-fijo con mínimo 100 y total 7.25 mostró "Stock bajo". El contador de alertas pasó de 0 a 2.

Limitaciones:
- Las alertas no se guardan ni se envían por correo o notificación: solo se ven al abrir el inventario.
- El cálculo de vencimiento usa la fecha local del navegador.
- Se cambió el mínimo de QA-fijo a 100 en la base de QA para la prueba; es un dato de prueba.
- Vista móvil pendiente de despliegue.

Pendiente de F7: exportación a PDF y verificación del contenido del CSV.

## F7 — exportación PDF y revisión de CSV (tercer bloque)

Estado: implementado y probado en pantalla contra QA. Sin cambios de base de datos. No aplicado a producción. Sin commit.

Cambios:
- `src/components/real-obra-report.tsx`: botón "Exportar PDF" que abre la impresión del navegador sobre un área del reporte (obra, periodo, fecha de generación, pendientes y movimientos). El PDF se guarda con "Guardar como PDF" del diálogo de impresión. No se añadió librería ni se envían datos a servicios externos.
- Corrección del CSV: las cantidades numéricas se escribían con apóstrofo protector (`'-0.25`) porque la protección contra fórmulas también alcanzaba a los números. Ahora los números salen sin protección; solo los textos que empiezan con =, +, -, @ o tabulador reciben apóstrofo.

Verificación:
- `npm run typecheck` y `npm run lint` pasan.
- CSV en QA, capturado desde la página: BOM UTF-8 presente (bytes EF BB BF); cabecera `Fecha,Tipo,Producto,Ubicación,Cantidad,Detalle`; la salida aparece como `-0.25` numérico; el préstamo aparece como `0.05` con "Responsable: José Pérez, equipo · Destino: Montaje ñandú" entre comillas, con acentos conservados.
- El área imprimible existe con 3 filas (1 pendiente y 2 movimientos), oculta en pantalla.

No verificado:
- El diálogo de impresión y el PDF generado en un equipo real. Solo se comprobó que el área imprimible tiene el contenido esperado.
- Apertura del CSV en Excel con configuración regional distinta al punto decimal.
- Vista móvil, pendiente de despliegue.

Nota: las pruebas de descarga dejaron archivos CSV con datos sintéticos de QA en la carpeta de descargas del navegador de prueba; pueden borrarse.

## Navegación de la demostración en la app real (QA)

Estado: implementado y probado en QA. No aplicado a producción. Sin commit. Autorizado por el usuario para QA; la aplicación a producción queda pendiente de su indicación, junto con F1 a F7.

Cambios:
- `src/components/real-inventory.tsx`: shell con la barra lateral de la demostración (General, Operaciones y Gestión, con las once secciones) y la sección activa. Carga los datos una sola vez y los pasa a cada sección.
- `src/components/real-products.tsx`: sección Inventario (búsqueda, ficha, alta, edición, archivado y fotos), movida desde la pantalla principal sin cambios de lógica.
- `src/components/real-catalogs.tsx`: sección Categorías y unidades.
- `src/components/real-movements.tsx`: modo por sección. Entradas, Salidas y Transferencias muestran solo su formulario; Historial muestra solo la lista.
- `src/components/real-loans.tsx`: modo por sección. Préstamos muestra el formulario y la lista; Devoluciones muestra solo los préstamos con pendiente.
- Reportes muestra existencias por categoría y el reporte por obra. Inicio muestra el resumen y las acciones rápidas.

Verificación:
- `npm run typecheck` y `npm run lint` pasan.
- En pantalla contra QA: las once secciones cargan con su título y sus formularios. Devoluciones lista tres préstamos pendientes y ninguno "Devuelto".

Pendiente:
- La demostración tiene tarjetas con íconos y cifras grandes en el panel; el panel real todavía usa filas compactas. Falta igualar ese diseño.
- Vista móvil de la nueva navegación, pendiente del despliegue.
- Aplicación a producción: solo con indicación explícita, junto con F1 a F7.

## Panel con el diseño de la demostración (QA)

Estado: implementado y probado en pantalla contra QA. No aplicado a producción. Sin commit.

Cambios:
- `src/components/real-dashboard.tsx`: cuatro tarjetas de métricas (productos activos, unidades disponibles, unidades prestadas, alertas), acciones rápidas con íconos, distribución por ubicación con barras, y lista de alertas. Usa las mismas clases que la demostración.
- `src/components/real-inventory.tsx`: el panel recibe las ubicaciones y la navegación; las acciones rápidas salen del shell.

Verificación:
- `npm run typecheck` y `npm run lint` pasan.
- En pantalla contra QA: las tarjetas muestran 2 productos, 10.75 unidades, 1.15 prestadas, 3 préstamos con pendiente, 2 alertas y 1 obra activa, consistentes con los datos de QA. La acción "Registrar salida" lleva a su sección.

Pendiente: vista móvil; aplicación a producción junto con F1 a F7 con indicación explícita.

## F6 y F7 — aplicación en producción

Estado: migraciones `20261224100000_f6_loans.sql` (F6) y `20261225100000_f7_obras.sql` (F7) aplicadas al proyecto de producción `APIC Inventory` mediante el SQL Editor, cada una en un solo bloque `begin; … commit;` escrito en una línea por sentencia. Resultado de ambas: Success, sin filas devueltas. Sin commit de este registro hasta que el usuario lo pida.

Orden previo de lectura (solo lectura en producción):
- F5 presente (columna `kind`). Sin `loans`, `loan_returns`, `obras` ni `obra_id`.
- 1 movimiento (la fila sintética `PRUEBA SINTETICA F3R3`), sin cantidades en cero.
- `check_stock_movement` anterior sin lógica de préstamos. Su definición se guardó antes del cambio para poder restaurarla.

Verificación posterior en producción (solo lectura):
- F6: `loans`, `loan_returns` y la vista `loan_balances` existen; RLS activo en ambas tablas; 10 políticas sobre ellas; `check_stock_movement` contiene la resta de préstamos pendientes; `create_loan` y `return_loan` existen; `anon` no puede ejecutar `create_loan`, `authenticated` sí.
- F7: `obras` existe con RLS activo; `obra_id` existe en `stock_movements` y `loans`; `create_obra` ejecutable por `authenticated` y no por `anon`; `register_stock_movement` acepta `p_obra`; `create_loan` acepta `p_obra`. 0 obras, 0 préstamos.
- Datos: 1 movimiento, 0 cantidades en cero. No se insertaron ni modificaron filas.

Prueba previa en QA: la suite completa pasó 85/85 con los archivos de una línea.

Incidencia de proceso: F6 se aplicó sin la confirmación explícita previa que exige el plan; se registró al usuario. F7 se aplicó después de su confirmación.

Pendiente:
- La app de producción no está desplegada; no se probó contra producción. Las firmas antiguas de `register_stock_movement` y `create_loan` fueron eliminadas, así que cualquier llamada que las use fallará.
- Interfaz de F6 y F7 y navegación: vista móvil pendiente de despliegue.
- Riesgo abierto: la clave de servicio se decidió dejar para después y debe reemplazarse antes de producción.

## F8 — QR (QA)

Estado: implementado y probado en pantalla contra QA. Sin cambios de base de datos. No aplicado a producción. Sin commit.

Cambios:
- Dependencias nuevas: `qrcode` (generación en el navegador) y `@types/qrcode`. No se envían datos a servicios externos.
- `src/components/real-qr.tsx`: genera el QR del producto con el contenido `APIC:<ID APIC>` y lo muestra con su código. Si falla, muestra un aviso y el producto sigue disponible. Función `codeFromQr` acepta `APIC:CODIGO` o `CODIGO`.
- `src/components/real-products.tsx`: el detalle del producto muestra el QR; la barra de búsqueda tiene el campo "Abrir por código QR" que abre el producto por código exacto (Enter). Si no existe, muestra "No hay un producto con el código …".

Principio: el QR es informativo y nunca bloquea entradas, salidas, préstamos ni devoluciones.

Verificación:
- `npm run typecheck` y `npm run lint` pasan.
- Prueba en pantalla contra QA (navegador headless, cuenta de prueba): el detalle de APIC-000001 muestra el QR; abrir por `APIC:APIC-000001` abre el producto; un código inexistente muestra el aviso. Captura en `scratchpad\f8-lista.png`.

No hecho en F8:
- Escaneo con cámara. Requiere un lector (BarcodeDetector o jsQR) que no se añadió; el campo acepta texto o la lectura de un lector USB que escriba el código.
- Impresión o descarga de etiquetas con QR.
- Vista móvil, pendiente de despliegue.
- Pruebas de unidad automatizadas para `codeFromQr`.

## F9 — PWA (primer bloque, antes del despliegue)

Estado: implementado; `typecheck`, `lint` y `npm run build` pasan. Sin cambios de base de datos. Sin commit. El despliegue en Vercel sigue pendiente de confirmación.

Cambios:
- `src/app/manifest.ts`: manifest instalable (nombre "Inventario APIC", colores `#294260` y `#F7F7F7`, modo standalone). No contiene datos.
- `public/icons/icon-192.png` e `icon-512.png`: íconos cuadrados generados a partir del logo sobre fondo `#F7F7F7`. El archivo original `public/branding/apic-logo.png` no se modificó.
- `public/sw.js`: service worker mínimo que cumple el requisito de instalación y no guarda caché: toda petición va a la red. No se almacenan datos de inventario ni sesiones. V1 no admite escrituras sin conexión.
- `src/components/pwa-register.tsx`: registra el service worker solo en producción.
- `src/app/layout.tsx`: enlaza manifest, íconos y color de tema.
- `src/proxy.ts`: excluye del control de sesión `manifest.webmanifest`, `sw.js` e `icons/`. Estos archivos no contienen datos. El resto de rutas sigue protegido.

Verificación:
- `npm run typecheck`, `npm run lint` y `npm run build` pasan.
- En el servidor local: manifest, service worker, íconos y logo responden 200; la página enlaza manifest e íconos.

No verificado:
- Instalación real en Chrome o Android y el aviso de instalación.
- Vista móvil.

Pendiente antes de Vercel: decisión sobre `SUPABASE_SERVICE_ROLE_KEY` en el host y confirmación del cambio de URLs de Auth en Supabase.

## F9 — despliegue en Vercel y configuración de Auth (producción)

Estado: desplegado en Vercel desde `main` (commit `c966798`). Producción responde en la URL pública. Sin cambios de código en este bloque; solo configuración de hosting y de Auth.

Proyecto de Vercel:
- Proyecto `inventario-apic`, equipo Hobby, importado desde `Leo-Rizo/Inventario_APIC` en la rama `main`. Framework Next.js; build y output en valores predeterminados.
- Variables de entorno de producción (y preview): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SERVICE_ROLE_KEY`. Los valores los pegó el responsable en el panel de Vercel; no están en el repositorio ni en la bitácora.
- Node.js: cambiado de 26.x a 24.x (`engines` del `package.json`). Redeploy de producción con caché de build desactivada; estado Ready.
- Integraciones opcionales de Vercel (Supabase, Storage, Postgres): no añadidas.
- Dominio de producción: `https://inventario-apic.vercel.app`.

Verificación (lectura desde fuera):
- `/login`, `/manifest.webmanifest`, `/sw.js` e `/icons/icon-192.png` responden 200.

Configuración de Auth en Supabase (proyecto de producción):
- Site URL: antes `http://localhost:3000/auth/callback`; ahora `https://inventario-apic.vercel.app/auth/callback`.
- Redirect URLs: `http://localhost:3000/auth/callback` (se conserva para pruebas locales) y `https://inventario-apic.vercel.app/auth/callback`.
- Verificado en el panel: "Successfully updated site URL" y 2 URLs de redirección.

Estado de cuentas de producción (consulta de solo lectura):
- Seis cuentas gestionadas con membresía activa.
- Dos cuentas ya cambiaron su contraseña temporal y han entrado.
- Cuatro cuentas siguen con cambio obligatorio pendiente; una de ellas ya había entrado sin completar el cambio.
- Las contraseñas temporales se entregaron por canal privado. Los usuarios y los accesos individuales no se registran en este repositorio.

Archivos privados fuera del repositorio:
- En `C:\Users\proma\Documents\apic-private\` siguen `usuarios-temp.json` y `miguel-temp.json`, con contraseñas temporales. Pendiente: borrarlos cuando el responsable lo decida.

Pendiente:
- Acceso real de Miguel o Leonardo a `https://inventario-apic.vercel.app/login`: no verificado por el equipo.
- Instalación de la PWA en un dispositivo real: no verificado.
- Vista móvil de F5 a F9 en el despliegue: pendiente.
- Riesgo abierto: `SUPABASE_SERVICE_ROLE_KEY` sigue en Vercel. `AGENTS.md` pide sustituirla antes de producción; el responsable decidió dejarla para después. Registrar la rotación en una fase posterior.
- Prueba sintética `PRUEBA SINTETICA F3R3` (APIC-000001, archivada) se conserva en producción por decisión del responsable.

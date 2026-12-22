# Arquitectura

Next.js App Router y TypeScript estricto, con Node.js 24 LTS y npm. La interfaz utiliza Tailwind CSS y componentes locales. Supabase SSR mantiene la sesión en cookies; el proxy actualiza la sesión y protege la ruta principal. La página principal vuelve a comprobar el usuario y su membresía activa en `apic_members` antes de renderizar el inventario. No hay registro público ni acceso de demostración.

## Esquema existente

El proyecto remoto APIC ya contenía `apic_members`, `products`, `locations`, `stock_movements` e `inventory_balances`. La [inspección](REMOTE_SCHEMA.md) precedió a la migración. F3 añadió `is_active` y políticas restrictivas sin recrear tablas, borrar filas ni reemplazar políticas existentes. Todos los miembros activos tienen los mismos permisos. El bucket `product-images` es privado y permite lectura y carga a miembros activos; no se concedieron políticas de acceso público ni de eliminación.

El frontend de inventario sigue operando con datos sintéticos en estado local. La conexión de sus operaciones al esquema remoto y la ampliación del modelo pertenecen a fases posteriores. Los movimientos existentes conservan sus controles RLS; no se alteró su historial.

## Entorno y seguridad

La URL y la clave publicable se configuran en `.env.local`, ignorado por Git. El cliente nunca utiliza una clave de servicio. Supabase Auth tiene el registro público deshabilitado. Para usar la aplicación, un usuario invitado debe completar su contraseña y tener una fila activa en `apic_members`.

La ruta `/demo` está limitada a `NODE_ENV=development` y muestra solo estado sintético. En producción devuelve 404; no altera la protección de la ruta principal.

El destino actual de las invitaciones es `http://localhost:3000`. Antes de ofrecer acceso desde Vercel habrá que configurar la URL pública y los redireccionamientos de Auth, además de comprobar el flujo de invitación y contraseña. No hay despliegue en F3.

El logo original permanece en `public/branding/apic-logo.png` sin modificaciones.

## F3-R2: invitaciones y recuperación

La plantilla de invitación predeterminada de Supabase usa `{{ .ConfirmationURL }}`. En el proyecto APIC, la Site URL y la URL de retorno permitida son `http://localhost:3000/auth/callback`. El callback acepta el fragmento de sesión de la plantilla actual, códigos PKCE y `token_hash`; elimina credenciales de la URL antes de verificarlas. `/auth/confirm` admite una plantilla futura con `{{ .TokenHash }}` y `type=invite` o `type=recovery`. La personalización de plantillas está deshabilitada en el plan/configuración actual hasta habilitar SMTP propio.

El proxy permite `/auth/callback`, `/auth/confirm` y `/auth/forgot-password` sin sesión; `/auth/set-password` y el inventario exigen sesión. La página de contraseña comprueba membresía activa antes de `auth.updateUser()`. Los enlaces inválidos, expirados o ya utilizados llevan a recuperación; esta utiliza `resetPasswordForEmail` y no crea cuentas ni revela si el correo existe. Para Miguel, cuya invitación ya fue consumida, se debe solicitar un enlace desde «Olvidé mi contraseña» con su cuenta existente. Si no llega o su membresía no está activa, un administrador debe revisar la cuenta y el límite de correo sin duplicar al usuario.

Cuando exista una URL pública, configurar en Supabase Auth la Site URL y permitir `https://<dominio>/auth/callback`; actualizar allí las plantillas y `redirectTo` según el dominio. Verificar el flujo real con un invitado activo antes de usarlo en producción. No se han configurado redirecciones de producción ni desplegado la aplicación.

## F4

La ruta protegida `/` usa consultas reales a Supabase para productos, catálogos, existencias y fotografías. La ruta `/demo` conserva datos sintéticos y solo está disponible en desarrollo. El alta de producto y cantidades iniciales se ejecuta en una única función SQL transaccional. `inventory_balances` calcula el saldo por producto y ubicación a partir del historial de movimientos. Las fotografías se comprimen en el navegador y se guardan en el bucket privado con metadatos de portada.

La migración F4 amplía las tablas existentes, crea catálogos y metadatos de fotos, y vuelve a crear la vista derivada dentro de una transacción para admitir cantidades decimales. El historial de Supabase CLI no existe en el proyecto remoto inspeccionado, por lo que no se ha ejecutado `db push`.

## F3-R3: cuentas administradas

El login convierte los seis nombres autorizados a `<usuario>@apic.invalid` sin mostrar el identificador interno. Auth conserva el UUID de cada cuenta existente cuando el administrador la actualiza mediante Auth Admin API. `app_metadata.password_reset_required` solo se modifica desde el servidor con la clave de servicio. El proxy obliga a quien tenga ese indicador a visitar `/auth/set-password`; la acción de servidor comprueba sesión y membresía activa, actualiza la contraseña y después limpia el indicador. La ruta de inventario mantiene su control de membresía y RLS. Las rutas públicas de invitación y recuperación por correo se retiraron.

La clave `SUPABASE_SERVICE_ROLE_KEY` reside únicamente en `.env.local` o en un gestor de secretos del servidor; nunca lleva prefijo `NEXT_PUBLIC_`. Para provisionar o recuperar cuentas, un administrador ejecuta `scripts/provision-users.mjs` en un entorno de confianza con `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APIC_EXISTING_USER_MAP` (JSON con los seis nombres; correo anterior o `null`), `APIC_TARGET_USER` (primero `miguel`) y `APIC_CREDENTIAL_OUTPUT` (ruta privada fuera del repositorio). El script comprueba coincidencias antes de crear, reutiliza UUID, genera una contraseña aleatoria y activa la membresía del usuario objetivo. La salida contiene la contraseña temporal: entregarla por canal privado y borrar el archivo. Para recuperación, ejecutar solo la cuenta afectada después de verificar su identidad; no hay recuperación de autoservicio.

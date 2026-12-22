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

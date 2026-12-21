# Arquitectura propuesta

Next.js App Router y TypeScript estricto para la aplicación. Node.js 24 LTS y npm para desarrollo local. Tailwind CSS, shadcn/ui y Lucide para la interfaz desde F2. Supabase PostgreSQL, Auth y Storage desde F3. Vitest para lógica y Playwright para flujos cuando existan. Vercel es candidato de hosting en F9.

La base de F1 contiene `src/app`, `public/branding`, configuración de TypeScript y Tailwind, y scripts npm. No se conecta a servicios externos.

## Datos

Modelo preliminar con `profiles`, `products`, `categories`, `units`, `locations`, `inventory`, `movements`, `product_images`, `loans`, `loan_returns` y `projects`. UUID internos, relaciones y restricciones, cantidades `NUMERIC` e ID visible APIC automático. Las columnas, índices y políticas se definirán antes de las migraciones correspondientes.

## Integridad

Las mutaciones futuras se validarán en servidor y base de datos dentro de transacciones. Se verificará saldo y préstamo pendiente con control de concurrencia. La base rechazará saldos negativos. Los movimientos serán solo de inserción para usuarios. Las correcciones crearán movimientos compensatorios.

## Acceso y PWA

Auth identificará usuarios, con acceso restringido a los seis autorizados y sin registro público. RLS cubrirá tablas privadas y las fotos se almacenarán en un bucket privado. La clave de servicio permanecerá en servidor. La caché PWA se limitará a recursos públicos hasta definir controles para datos privados. Sin escrituras offline en V1.

El logo adjunto se guarda en su formato PNG original, sin recortes ni cambios.

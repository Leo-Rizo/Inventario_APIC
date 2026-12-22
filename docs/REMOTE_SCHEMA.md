# Esquema remoto APIC observado en F3-R1

Proyecto `fxmjnaegvyctpqgyljdk`. Inspección de metadatos, sin consultar registros empresariales.

- `apic_members`: `user_id` UUID, `created_at` timestamptz. Tabla vacía al inspeccionar. La migración añade `is_active` sin recrearla.
- `locations`: `id` UUID y `name` text.
- `products`: `id` UUID, `name` text, `created_at` timestamptz y `created_by` UUID.
- `stock_movements`: `id`, `product_id`, `location_id`, `quantity` integer, `created_at` y `created_by`.
- `inventory_balances`: vista de producto, ubicación y cantidad bigint, con `security_invoker=true`.

Las cuatro tablas tienen RLS activo. Ya existen políticas de lectura para miembros y de escritura en productos y movimientos. La migración agrega políticas restrictivas de miembro activo sin sustituir las existentes. No crea tablas de inventario ni elimina datos. El bucket `product-images` se creó privado y vacío.

El esquema existente es más pequeño que el modelo previsto en F0. En F3 solo se integra Auth y Storage. Las ampliaciones de inventario pertenecen a fases posteriores.

## F4

La inspección previa a F4 confirmó las mismas cinco relaciones públicas y ausencia de `supabase_migrations.schema_migrations`. Tras aplicar la migración, `products` tiene siete columnas adicionales, `stock_movements.quantity` es `numeric`, y la vista `inventory_balances` conserva `security_invoker=true`. Se añadieron `categories`, `units` y `product_images`. Las tablas nuevas usan RLS. El bucket `product-images` continúa privado. En la verificación había cero productos y cero movimientos.

## F3-R3: gate de cambio de contraseña

Políticas restrictivas `apic_password_gate` (`for all` a `authenticated`) en `apic_members`, `categories`, `units`, `locations`, `products`, `product_images`, `stock_movements` y `storage.objects` (solo bucket `product-images`). Dependen de `public.apic_password_change_complete()`, que exige `apic_managed_account=true` y `password_reset_required=false` en `auth.users.raw_app_meta_data`.

Triggers `BEFORE INSERT` `apic_reject_temporary_insert` en `products` y `stock_movements`, porque funciones `SECURITY DEFINER` omiten RLS.

Trigger `check_stock_before_insert` en `stock_movements`, función `check_stock_movement`: bloquea saldos negativos con un lock de asesoría por producto y ubicación. Existe en el remoto, no en el repositorio. Pendiente de documentar en una migración versionada. No modificar sin revisión.

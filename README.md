# Inventario APIC

Aplicación interna de inventario para Constructora APIC. F3 conecta el acceso a Supabase Auth; la interfaz de inventario aún usa datos sintéticos y estado local.

## Desarrollo local

Requiere Node.js 24 LTS y npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Completa `.env.local` con la URL, la clave publicable y la clave de servicio solo para el servidor. Ese archivo se ignora en Git. Abre [http://localhost:3000](http://localhost:3000). El registro público está deshabilitado y el acceso exige un usuario APIC con membresía activa en `apic_members`.

El acceso usa un nombre de usuario y contraseña temporal entregada de forma privada. El primer acceso exige cambiarla. La recuperación la realiza un administrador con Auth Admin API, sin correo ni SMTP. El procedimiento está en `docs/ARCHITECTURE.md`.

Para revisar las pantallas sin iniciar sesión durante el desarrollo, abre [http://localhost:3000/demo](http://localhost:3000/demo). Esta ruta solo existe en `npm run dev`, usa exclusivamente datos sintéticos y no concede acceso a Supabase. En compilaciones de producción responde 404.

Valida con `npm run build`, `npm run typecheck`, `npm run lint` y `npm run test:e2e`. Playwright utiliza Chrome instalado en Windows y un servidor local en el puerto 3200.

La ruta principal muestra el inventario persistente de Supabase a usuarios con membresía activa. Las altas usan una operación atómica para registrar cantidades iniciales. Los archivos del bucket `product-images` son privados. Las demás operaciones de movimiento quedan para fases posteriores.

Consulta [requerimientos](docs/REQUIREMENTS.md), [arquitectura](docs/ARCHITECTURE.md), [esquema remoto](docs/REMOTE_SCHEMA.md) y [progreso](docs/PROGRESS.md). No subas secretos ni datos empresariales a este repositorio público.

# Inventario APIC

Aplicación interna de inventario para Constructora APIC. F3 conecta el acceso a Supabase Auth; la interfaz de inventario aún usa datos sintéticos y estado local.

## Desarrollo local

Requiere Node.js 24 LTS y npm.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Completa `.env.local` con la URL y la clave publicable del proyecto APIC. Ese archivo se ignora en Git. Abre [http://localhost:3000](http://localhost:3000). El registro público está deshabilitado y el acceso exige una cuenta invitada con membresía activa en `apic_members`.

Las invitaciones llegan a `http://localhost:3000/auth/callback`. Quien ya haya consumido su enlace puede usar «Olvidé mi contraseña» en el acceso. El servidor local debe estar iniciado al abrir el enlace. La configuración futura de URL pública está documentada en `docs/ARCHITECTURE.md`.

Para revisar las pantallas sin iniciar sesión durante el desarrollo, abre [http://localhost:3000/demo](http://localhost:3000/demo). Esta ruta solo existe en `npm run dev`, usa exclusivamente datos sintéticos y no concede acceso a Supabase. En compilaciones de producción responde 404.

Valida con `npm run build`, `npm run typecheck`, `npm run lint` y `npm run test:e2e`. Playwright utiliza Chrome instalado en Windows y un servidor local en el puerto 3200.

La ruta principal muestra el inventario persistente de Supabase a usuarios con membresía activa. Las altas usan una operación atómica para registrar cantidades iniciales. Los archivos del bucket `product-images` son privados. Las demás operaciones de movimiento quedan para fases posteriores.

Consulta [requerimientos](docs/REQUIREMENTS.md), [arquitectura](docs/ARCHITECTURE.md), [esquema remoto](docs/REMOTE_SCHEMA.md) y [progreso](docs/PROGRESS.md). No subas secretos ni datos empresariales a este repositorio público.

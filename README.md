# Inventario APIC

Sistema interno de inventario para Constructora APIC. Actualmente se prepara la infraestructura local. Las funciones de inventario y Supabase llegarán en fases posteriores.

## Desarrollo

Requiere Node.js LTS y npm.

```bash
npm ci
npm run dev
```

Abre http://localhost:3000. Valida con `npm run lint`, `npm run typecheck` y `npm run build`.

Con Docker instalado, ejecuta `docker compose up --build`.

Consulta [requerimientos](docs/REQUIREMENTS.md), [arquitectura](docs/ARCHITECTURE.md) y [progreso](docs/PROGRESS.md). No subas secretos ni datos empresariales a este repositorio público.

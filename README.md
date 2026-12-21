# Inventario APIC

Sistema interno de inventario para Constructora APIC. La infraestructura local está preparada. Las funciones de inventario y Supabase llegarán en fases posteriores.

## Desarrollo

Requiere Node.js 24 LTS y npm.

```bash
npm ci
npm run dev
```

Abre http://localhost:3000. Valida con `npm run lint`, `npm run typecheck` y `npm run build`.

Consulta [requerimientos](docs/REQUIREMENTS.md), [arquitectura](docs/ARCHITECTURE.md) y [progreso](docs/PROGRESS.md). No subas secretos ni datos empresariales a este repositorio público.

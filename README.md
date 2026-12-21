# Inventario APIC

Sistema interno de inventario para Constructora APIC. La infraestructura local está preparada. Las funciones de inventario y Supabase llegarán en fases posteriores.

## Desarrollo

Requiere Node.js 24 LTS y npm.

```bash
npm ci
npm run dev
```

Abre http://localhost:3000. Valida con `npm run lint`, `npm run typecheck` y `npm run build`.

F2 ofrece una demostración visual. Pulsa **Explorar demostración** para revisar las pantallas y operar con datos sintéticos. Los cambios viven solo en el navegador y se reinician al recargar. El formulario de acceso no autentica usuarios.

Las pruebas de navegador se ejecutan con `npm run test:e2e` después de compilar con `npm run build`. Playwright utiliza Chrome instalado en Windows y un servidor local en el puerto 3200.

Consulta [requerimientos](docs/REQUIREMENTS.md), [arquitectura](docs/ARCHITECTURE.md) y [progreso](docs/PROGRESS.md). No subas secretos ni datos empresariales a este repositorio público.

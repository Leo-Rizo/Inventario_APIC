# Contexto de Inventario APIC

Sistema interno de Constructora APIC. Repositorio público con datos empresariales privados.

Consulta `docs/PROGRESS.md` para la fase autorizada y los documentos relevantes de `docs/` antes de cada cambio. No avances fases sin autorización del usuario. Al terminar una fase, registra cambios, pruebas ejecutadas, bloqueos y siguiente paso. Reporta PASS, PARTIAL o BLOCKED sin inventar resultados.

Mantén TypeScript estricto y código modular. No publiques secretos ni datos reales. Usa datos sintéticos. Conserva el logo original en `public/branding/apic-logo.png` sin alterarlo. En fases futuras, aplica RLS a todas las tablas privadas y conserva un historial inmutable de movimientos.

El entorno local utiliza Node.js 24 LTS y npm.

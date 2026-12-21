# Requerimientos

## Alcance

Sistema interno de inventario para Constructora APIC. Seis usuarios autorizados con permisos iguales, Pablo, Daniel, Nicolás, Andy, Miguel y Leonardo. Cada usuario tendrá identidad y trazabilidad. No habrá registro público. Las cuentas se crearán al configurar Supabase.

## Productos y existencias

CRUD sin eliminación destructiva. Cada producto tendrá nombre, ID APIC automático, categoría, unidad, tipo de control, fotos opcionales y mínimo opcional. Tipos consumible, retornable y mixto. Categorías y unidades configurables. Cantidades decimales cuando corresponda.

Ubicaciones iniciales Oficina, Pasillo y Bodega. Un producto podrá estar en varias ubicaciones con cantidades independientes. Se mostrarán existencias disponibles, prestadas y totales por producto y ubicación.

## Operaciones

Entradas, salidas, transferencias, préstamos y devoluciones parciales o completas. Salidas con motivo obligatorio. Observaciones y obra cuando corresponda. Catálogo de obras y asignación opcional de movimientos. Préstamos con responsable, destino, cantidad, fecha de salida, fecha estimada opcional y observaciones.

Historial inmutable con usuario, fecha, cantidades y ubicación. Correcciones mediante movimientos compensatorios. Operaciones atómicas sin saldos negativos, duplicaciones ni condiciones de carrera. Transferencias conservan el total. Préstamos reducen disponibilidad y devoluciones la restablecen.

## Consulta e interfaz

Buscador, filtros, alertas de mínimo, dashboard y exportación a Excel y PDF. Fotografías de cámara, galería o computadora, comprimidas antes de subir. QR opcional que nunca bloquee operaciones. Pantallas de acceso, inicio, inventario, producto, movimientos, préstamos, obras, historial, configuración y reportes. Interfaz responsiva en español y PWA para navegador y pantalla de inicio móvil, sin escrituras offline en V1.

## Seguridad

RLS en tablas privadas, Storage privado, validación en servidor y base de datos, acceso solo a usuarios autorizados y movimientos que no puedan modificarse ni borrarse. Sin secretos ni datos reales en el repositorio. Solo datos sintéticos durante desarrollo público. Sin caché PWA de información sensible hasta definir controles explícitos.

## Diseño

Estilo industrial y minimalista. Geist, bordes de 8 a 12 px, animaciones discretas, modo claro inicial y oscuro opcional. Colores `#294260`, `#848C9E`, `#C6C6CF`, `#B9B5B0`, `#F7F7F7`, `#FFFFFF`. Entradas `#15803D`, salidas `#B91C1C`, alertas `#D97706`. Logo original íntegro y proporcional sobre fondo claro.

## Fases

F0 documentación y arquitectura. F1 infraestructura local. F2 interfaz con datos ficticios. F3 Supabase, Auth, RLS y Storage. F4 productos y existencias. F5 movimientos e historial. F6 préstamos y devoluciones. F7 obras, dashboard, alertas y reportes. F8 QR. F9 PWA y despliegue. F10 validación integral, seguridad, concurrencia y respaldos.

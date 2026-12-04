# Reconstrucción del proyecto — fase 1

**Fecha:** 2026-11-07  
**Estado:** completada la organización inicial; no se ha tocado Supabase ni se han borrado archivos antiguos.

## Qué se ha creado

### `docs/`

Se ha reunido la documentación de producto, diseño, arquitectura, modelo de datos, auditorías y dudas pendientes. Los documentos antiguos se han separado en `04_HISTORICO/`.

Se ha rellenado el antiguo documento vacío `03_flujos.md` únicamente con una nota de estado. No se han inventado flujos.

### `frontend/`

Se ha copiado el frontend oficial de la raíz, incluyendo sus páginas, componentes, estilos, tipos, recursos públicos, configuración y tests.

No se copiaron `node_modules`, `.next`, `.vercel` ni `.env.local`.

Incidencias conservadas y anotadas:

- existen componentes vacíos para `JugadorOnce` y `Portero`;
- `mockTeam.ts` contiene un equipo de prueba;
- el módulo de eventos en directo envía el token en la URL.

### `backend/`

Se han copiado los módulos principales de servidor, servicios, configuración, autenticación, sincronización y puntuación.

No se copiaron bases SQLite, resultados, logs, `.env` real ni scripts de migración destructivos.

Correcciones hechas en la copia nueva:

- se añadió la dependencia `requests`, que `auto_sync.py` utiliza;
- se quitaron valores por defecto de Supabase y del secreto JWT;
- se eliminó la dependencia ejecutable de SQLite; la copia nueva exige Supabase y deja los puntos de compatibilidad pendientes documentados.

### `database/`

Se creó la zona de documentación de Supabase. El SQL antiguo no se convirtió en esquema activo porque no coincide con el modelo de datos comprobado.

### `tests/`

Se trasladó y adaptó la batería unitaria existente del motor de puntuación. No se trasladaron tests que dependan de SQLite, endpoints antiguos o peticiones reales a SofaScore.

## Qué no se ha hecho

- No se ha borrado ni movido ninguna carpeta antigua.
- No se ha ejecutado SQL en Supabase.
- No se ha cambiado el frontend oficial de la raíz.
- No se ha activado ningún sincronizador nuevo.
- No se ha afirmado que el backend copiado esté listo para producción.

## Siguiente fase

Revisar el backend módulo por módulo, separar definitivamente la lógica de Supabase de cualquier fallback SQLite y preparar una migración SQL nueva que se pueda revisar antes de ejecutarla.

## Primera corrección del acceso a datos

En la revisión siguiente se corrigió el adaptador de conexión: ya no puede caer silenciosamente a SQLite cuando Supabase falla. También se eliminó de la copia nueva el proyecto de Supabase y el secreto JWT codificados como valores por defecto.

Esto todavía no hace compatible todo el backend con PostgreSQL. Las consultas heredadas que usan sintaxis de SQLite quedan registradas como trabajo pendiente antes de poner el servidor en marcha.

## Sincronizador y puntuación

Se eliminó la segunda implementación de las reglas de puntuación de `auto_sync.py`: sus llamadas pasan ahora por `scoring_engine.py`, manteniendo la regla de portería a cero con 60 minutos.

También se corrigió la estructura básica del sincronizador para usar el endpoint histórico verificado de alineaciones (`/event/{id}/lineups`), guardar el id interno del partido y separar el id externo de SofaScore. Falta probarlo contra una respuesta actual y completar la migración de todas las columnas antiguas.

El servidor nuevo ya no tiene fallback local para las estadísticas en vivo, los partidos, la salud del servicio ni la sincronización de jugadores. Si Supabase no está configurado, debe fallar de forma visible.

El módulo `fantasy_db.py` se ha limpiado: ya no contiene el esquema SQLite heredado y ahora concentra solo conexión Supabase, transacciones, códigos de invitación y hashing PBKDF2 con compatibilidad temporal para hashes antiguos.

También se migraron los bloques de catálogo, imágenes, jugadores, estadísticas por jornada, calendario, clasificación, progreso de partidos e información de Supabase de `fantasy_services.py`. Se adaptaron las columnas de valor a `fantasy_market_value` y se añadió compatibilidad para JSONB.

La revisión posterior alineó los identificadores: SofaScore conserva sus ids en las tablas `sofascore_*`, mientras que `players`, `jugador_stats` e imágenes usan el id interno del catálogo. También se corrigió la indentación del sincronizador nocturno, se normalizaron posiciones cortas (`G`, `D`, `M`, `F`) y se calcula la portería a cero con la regla de 60 minutos.

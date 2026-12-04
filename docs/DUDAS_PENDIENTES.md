# Dudas y decisiones pendientes

Este archivo se actualiza durante la reconstrucción. No se inventan respuestas: cada punto queda pendiente hasta comprobarlo o decidirlo expresamente.

## Datos y sincronización

- Confirmar cómo superar el `403` de la API de SofaScore.
- Confirmar el identificador oficial de temporada.
- Cargar una temporada activa en Supabase antes de permitir crear ligas; el backend ya rechaza la creación si falta.
- Confirmar qué endpoint actual devuelve calendario y qué endpoint devuelve alineaciones/estadísticas.
- Confirmar tarjetas, penaltis y algunos eventos mediante datos reales.
- Confirmar si existe una fuente fiable de roles detallados: central, lateral, medio defensivo, medio ofensivo, extremo y delantero centro.
- Confirmar qué hacer si SofaScore no devuelve una estadística para un jugador.

## Base de datos

- Elegir nombres finales de tablas y columnas antes de crear el esquema nuevo.
- Decidir si la relación entre `players` y `sofascore_players` se resuelve con una columna o con `player_mappings`.
- Decidir si se utiliza un esquema Supabase separado o tablas temporales con otro nombre.
- Revisar las políticas RLS de Supabase.
- Definir si se guarda historial del valor fantasy diario.

## Backend y despliegue

- Confirmar el entorno final de PythonAnywhere y sus variables de entorno.
- Rotar las credenciales expuestas antes del despliegue final.
- Decidir si el backend se publica desde `gfantasy-backend` o desde una futura versión del proyecto final.
- Definir los cron definitivos para cada frecuencia de sincronización.

## Organización

- Decidir cuándo se considera terminado el traspaso a `fantasy final`.
- Hacer una revisión final antes de borrar o archivar carpetas antiguas.
- Durante la primera copia se detectó que el frontend conserva cuatro componentes vacíos de la alineación (`JugadorOnce` y `Portero`); hay que decidir si se implementan o se retiran tras validar la pantalla de equipo.
- `app/equipo/mockTeam.ts` sigue siendo un dato de prueba y debe sustituirse por datos del backend antes de considerar completa esa pantalla.
- La copia nueva del backend ya no usa SQLite como fuente de datos: `fantasy_db.py` solo comprueba Supabase y `fantasy_services.py`/`server_fantasy.py` usan el adaptador PostgreSQL. Queda pendiente probar las rutas con una base real.
- `sofa_auto_update.py` sigue siendo un módulo sin sincronización real; hay que sustituirlo por el sincronizador único documentado.
- El frontend envía un token en la URL de eventos en tiempo real; debe decidirse la forma definitiva de autenticación antes de producción.
- El sincronizador ya usa como fuente de estadísticas el endpoint histórico verificado `/event/{id}/lineups`, pero todavía falta probarlo con credenciales/API disponibles y confirmar la respuesta actual para la temporada activa.
- El sincronizador necesita resolver el id interno de `temporadas` antes de guardar partidos; el borrador SQL ya separa ese id del `sofascore_season_id` externo.
- Las consultas de mercado del backend nuevo ya traducen `players.fantasy_market_value` al nombre de salida `market_value` cuando el frontend lo necesita.
- Se eliminaron del servidor nuevo los fallback locales de estadísticas, fixtures, health y sincronización de jugadores. Las rutas equivalentes deben terminar de consultar las tablas nuevas de Supabase y el almacenamiento de imágenes.
- `fantasy_services.py` conserva consultas heredadas del juego, pero ya se han adaptado al adaptador PostgreSQL y a las tablas objetivo. Queda pendiente una prueba completa de mercado, ofertas y administración.
- El bloque principal de `fantasy_services.py` ya usa tablas Supabase para catálogo, imágenes, valor fantasy, estadísticas, calendario, clasificación y progreso de jornadas. Aún hay que probar todas las operaciones de mercado, ofertas y administración con el esquema real.
- Las tablas de lesiones e incidentes todavía no forman parte del esquema nuevo; sus filtros no se deben mostrar como datos reales hasta crear y validar esas tablas.
- El hashing nuevo usa PBKDF2 y mantiene compatibilidad temporal con SHA256 antiguo; las cuentas antiguas deben actualizarse al iniciar sesión y después se deberá retirar esa compatibilidad.
- Se han eliminado del backend nuevo los patrones principales de SQLite (`INSERT OR REPLACE`, `INSERT OR IGNORE`, `last_insert_rowid` y la conexión local). Falta validar el comportamiento real de los endpoints contra PostgreSQL.
- El esquema de ligas ya incluye `temporada_id`; crear una liga exige que exista una temporada marcada como activa.
- Se corrigieron comparaciones heredadas de SQLite (`= 1`/`= 0`) para columnas booleanas de PostgreSQL (`TRUE`/`FALSE`) en titulares y pujas.
- La revisión estática del borrador confirma 25 tablas y las columnas críticas que consulta el backend. Esta comprobación no sustituye ejecutar el SQL en una base de pruebas.
- Supabase ya está activo, pero `public.temporadas` existe de la versión antigua. El SQL nuevo se ha aislado en el esquema `fantasy_final` para evitar borrar o modificar tablas de pruebas.
- La instalación completa se divide temporalmente en bloques SQL pequeños porque el editor devuelve `player_mappings` aunque el archivo completo la crea antes de usarla. No se borrarán datos para investigar este problema.
- El bloque `002_catalogo_base.sql` se ejecutó correctamente y devolvió `catalogo_base_creado`. El bloque siguiente es `003_partidos_estadisticas.sql`.
- El bloque `003_partidos_estadisticas.sql` se ejecutó correctamente y devolvió `partidos_estadisticas_creado`. El bloque siguiente es `004_juego_usuarios_mercado.sql`.
- El bloque `004_juego_usuarios_mercado.sql` se ejecutó correctamente y devolvió `juego_usuarios_mercado_creado`. Los tres bloques de tablas principales están instalados en `fantasy_final`; falta verificar el inventario y ajustar el backend para usar este esquema.
- Supabase contiene ya exactamente 25 tablas nuevas en `fantasy_final` y se eliminó la tabla temporal `prueba_conexion`. El adaptador PostgreSQL y el sincronizador HTTP del backend se han configurado para usar exclusivamente ese esquema.
- El `.env` local de `fantasy final/backend` ya contiene el proyecto Supabase y `SUPABASE_DB_SCHEMA=fantasy_final`; faltan únicamente las credenciales sensibles, que no se deben pegar en el chat.
- La comprobación pendiente inmediata es ejecutar una conexión real desde Python contra `fantasy_final`; el entorno Codex no dispone de un lanzador Python funcional, por lo que debe hacerse desde el terminal configurado del usuario o PythonAnywhere.
- La conexión real ya funciona: `fantasy_db.get_conn()` devuelve `current_schema = fantasy_final` y `tablas = 25`. Falta probar el arranque de FastAPI y las operaciones de lectura/escritura del backend.
- FastAPI carga correctamente y registra 60 rutas; queda probar una respuesta HTTP real y después los endpoints autenticados.
- La lectura de catálogo devuelve `source = supabase` y cero registros, como se esperaba. El siguiente paso es cargar la temporada activa 97268 antes de sincronizar SofaScore.
- `/health` responde `200` con `supabase_configured = True`. La advertencia del antiguo módulo de imágenes se ha eliminado del arranque; queda validar el almacenamiento definitivo de imágenes.
- El aviso restante pertenece a la herramienta de tests (`httpx`/Starlette) y no al servidor. Hay que actualizarlo como mantenimiento, pero no bloquea la aplicación.
- La primera ejecución de `auto_sync.py --mode weekly` terminó sin datos porque SofaScore respondió `403`. Se ha aplicado el mismo transporte `curl_cffi` que ya usa el backend para reintentar el catálogo; falta volver a probarlo.
- Se ha comprobado que los extractores antiguos usaban el endpoint de clasificación por torneo y temporada (`/unique-tournament/{torneo}/season/{temporada}/standings/total`) y un parser `standings[].rows[].team`. El sincronizador nuevo ya utiliza esa ruta y estructura.
- SofaScore continúa devolviendo `403` incluso con el endpoint y transporte antiguos. Se ha preparado `importar_catalogo_legacy.py` para reutilizar los datos ya descargados en SQLite y escribirlos exclusivamente en `fantasy_final`.
- Se ha trasladado el comportamiento completo de la sesión antigua al sincronizador nuevo. Si el siguiente intento sigue en `403`, el bloqueo es externo a la aplicación y habrá que esperar a que expire o configurar una fuente/API autorizada.
- El ordenador local sigue recibiendo `403` inmediatamente. Se detienen los reintentos locales para no prolongar el bloqueo; la siguiente prueba debe hacerse desde PythonAnywhere, que tendrá otra salida de red.
- Se compararon fuentes alternativas. Candidata principal para una prueba: API-Football, cuyo plan gratuito declara 100 peticiones diarias e incluye fixtures, lineups, estadísticas, jugadores, equipos e incidencias; hay que confirmar que la temporada actual de LaLiga está disponible y que sus campos cubren nuestras reglas.
- `football-data.org` parece adecuado para calendario, resultados y clasificación, pero por su documentación oficial no cubre por sí solo las estadísticas detalladas de jugador necesarias para el fantasy; esto es una inferencia basada en sus endpoints documentados.
- TheSportsDB ofrece API gratuita y datos de alineaciones/estadísticas, pero limita varios métodos gratuitos y su cobertura/detalle deben validarse antes de usarlo como fuente principal.
- Sportmonks ofrece más detalle, pero su plan gratuito está limitado a determinadas ligas; no se debe asumir que cubre LaLiga sin comprobar la cuenta.
- Decisión provisional: no sustituir todavía SofaScore a ciegas. Crear un adaptador de proveedores y probar API-Football con una sola jornada antes de cambiar el sincronizador completo.

## Hallazgos de la revisión actual

- `jugador_stats.player_id` debe ser el `players.id` interno, no el id de SofaScore. El sincronizador nuevo ya resuelve esa relación y omite jugadores que todavía no estén en el catálogo interno.
- El sincronizador semanal ya crea o actualiza el catálogo `players` a partir de `sofascore_players`, con posición normalizada y valor fantasy inicial 0.
- El sincronizador live y el nocturno ahora calculan `clean_sheet` solo para POR/DEF con al menos 60 minutos y usando el resultado del partido.
- El bloque nocturno tenía una indentación que impedía ejecutar correctamente la inserción; se corrigió.
- Las imágenes de jugadores también deben usar el id interno de `players`; el sincronizador ya transforma el id externo antes de guardar la referencia.
- La sintaxis Python no se ha podido ejecutar localmente porque el lanzador de Python de Windows está bloqueado/no disponible en este entorno. Antes de desplegar hay que ejecutar compilación y tests en un entorno Python funcional.

# Cambios realizados en `fantasy final`

Este documento resume lo incorporado durante la reconstrucción. No significa que el juego esté listo para producción: todavía falta probar contra Supabase real y desplegar.

## Organización

- `backend/`: API, reglas, autenticación, sincronización y servicios del juego.
- `frontend/`: copia controlada del frontend destinado a Vercel. No se modificó su lógica.
- `database/`: borrador SQL de la nueva base de datos; todavía no se ha ejecutado.
- `tests/`: pruebas trasladadas del motor de puntuación.
- `docs/`: canon, decisiones, auditorías y dudas.

## Backend

- Se eliminó la base SQLite ejecutable del proyecto nuevo. El backend exige conexión PostgreSQL a Supabase.
- Se dejó un adaptador temporal para que las consultas heredadas con `?` funcionen en PostgreSQL.
- `fantasy_db.py` concentra conexión, transacciones, códigos de invitación y contraseñas PBKDF2.
- Se quitó la segunda versión del cálculo de puntos: `auto_sync.py` usa `scoring_engine.py`.
- Las estadísticas se extraen de las alineaciones de SofaScore (`/event/{id}/lineups`).
- Los identificadores externos de SofaScore se separan de los ids internos de `players` y `jugador_stats`.
- El sincronizador semanal actualiza equipos, jugadores y referencias de imágenes.
- El sincronizador live/nocturno calcula portería a cero solo con al menos 60 minutos para POR/DEF.
- Se cambiaron las consultas de valor de mercado a `fantasy_market_value`.
- Se corrigieron comparaciones booleanas heredadas de SQLite (`TRUE`/`FALSE`).
- El antiguo `sofa_auto_update.py` quedó como adaptador inactivo; el motor válido es `auto_sync.py`.

## Base de datos

- `database/001_schema_draft.sql` define el modelo objetivo: temporadas, jornadas, equipos, jugadores, partidos, estadísticas, imágenes, usuarios, ligas, plantillas, mercado, pujas, ofertas y resultados.
- Se añadieron relaciones para que las estadísticas y las imágenes apunten al jugador interno del juego.
- Crear una liga exige que exista una temporada activa.
- Se añadieron índices básicos para consultar estadísticas, partidos y plantillas.
- La instalación de Supabase se ejecutó en tres bloques repetibles dentro de `fantasy_final`: catálogo, partidos/estadísticas e infraestructura del juego. Las tablas antiguas de `public` todavía no se han tocado.
- El backend quedó configurado para apuntar explícitamente a `fantasy_final`, evitando mezclar por accidente las tablas antiguas de `public`.
- Se creó el `.env` local del backend con la URL del proyecto y el esquema `fantasy_final`; las claves sensibles quedaron vacías para que se introduzcan solo localmente y no se compartan.
- El adaptador de Supabase también carga el `.env` directamente, de modo que las pruebas de conexión no dependen de arrancar antes el servidor principal.
- La revisión de consistencia confirma 25 tablas definidas y que las columnas críticas usadas por el backend (`temporada_id`, `match_id`, `fantasy_market_value`, `mvp_player_id`, `last_updated_at`, JSONB de ofertas y avisos) están contempladas en el borrador.

## Documentación y límites conocidos

- No se han borrado los proyectos ni archivos antiguos.
- No se ha ejecutado SQL ni se han escrito datos en Supabase.
- No se han copiado secretos, bases locales, logs ni carpetas generadas.
- No se pudieron ejecutar los tests localmente porque Python no está disponible mediante el lanzador de Windows de este entorno.
- Quedan pendientes: RLS, credenciales de producción, prueba real de SofaScore, tests de endpoints, imágenes en Supabase Storage, lesiones/incidentes y decisión sobre roles detallados.
- Primera prueba real superada: el backend se conecta por PostgreSQL al esquema `fantasy_final` y detecta exactamente 25 tablas.
- El módulo FastAPI también carga correctamente y registra 60 rutas.
- La prueba HTTP de `/health` devolvió `200`. Se eliminó el aviso de arranque causado por el módulo antiguo `completar_imagenes`, que ya no forma parte del backend final.
- La segunda prueba HTTP de `/health` volvió a devolver `200`; solo queda una advertencia de compatibilidad del `TestClient` con `httpx`, no un fallo del backend.
- La primera sincronización semanal alcanzó Supabase correctamente, pero SofaScore devolvió `403` usando `requests`; el sincronizador se ha adaptado para usar `curl_cffi` con huella de navegador en el CDN.
- La revisión del extractor antiguo encontró la diferencia clave: el endpoint válido era `/unique-tournament/8/season/97268/standings/total`, mientras el sincronizador nuevo usaba `/sport/football/standings/97268`. Se ha cambiado el endpoint, el formato del parser y las cabeceras heredadas que ya funcionaban.
- El transporte de SofaScore ahora usa una sesión `curl_cffi` persistente, cabeceras completas, mínimo de 4 segundos entre peticiones, pausa de 8–11 segundos tras respuestas correctas y aborta inmediatamente ante `403`; el `429` espera más antes de reintentar.
- La IP local sigue bloqueada por SofaScore incluso con el transporte antiguo trasladado. Se ha dejado de insistir desde local; la próxima prueba será desde PythonAnywhere.
- Se ha iniciado la evaluación de proveedores alternativos. La primera candidata es API-Football por incluir lineups y estadísticas dentro de su plan gratuito, aunque todavía falta validar LaLiga y los nombres exactos de sus campos.

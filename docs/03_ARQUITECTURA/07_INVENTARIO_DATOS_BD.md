# Inventario de datos y bases de datos

**Fecha:** 2026-11-06  
**Estado:** Inventario inicial completado; no se ha borrado ninguna base.  
**Conclusión:** no es seguro eliminar todavía `pruebas_sofascore/` ni ninguna base SQLite.

---

## 1. Bases encontradas

| Ruta | Tamaño aproximado | Observación |
|---|---:|---|
| `backend/sofascore.db` | 91,75 MB | Copia en la raíz del backend; debe compararse con `backend/data/`. |
| `backend/data/sofascore.db` | 91,94 MB | Base de datos utilizada por la configuración actual del backend. |
| `backend/data/sofascore_backup.db` | 0,21 MB | Copia pequeña; puede ser parcial o antigua. |
| `backend/data/sofascore_compact.db` | 90,91 MB | Variante compactada; no se debe borrar sin comparar tablas. |
| `backend/data_fantasy/fantasy.db` | No existe actualmente | El backend oficial no tiene una base fantasy local creada en esta carpeta. |
| `gurutze_fantasy_web/data/sofascore.db` | 91,94 MB | Copia histórica. |
| `gurutze_fantasy_web/data_fantasy/fantasy.db.bak` | 0,29 MB | Copia histórica de la base fantasy. |
| `pruebas_sofascore/data/sofascore.db` | 91,94 MB | Base histórica utilizada por scripts de migración. |
| `pruebas_sofascore/data_fantasy/fantasy.db` | 0,29 MB | Base fantasy histórica con datos de prueba o migración. |
| `pruebas_sofascore/output/26-27/estadisticas_completas_todos_jugadores.json` | 7,09 MB | Exportación de estadísticas; posible fuente histórica. |

---

## 2. Comparación de copias SofaScore

Las bases grandes no son copias exactas. Sus SHA-256 son diferentes:

| Ruta | SHA-256 abreviado |
|---|---|
| `backend/sofascore.db` | `8085AEE7...17501EF57` |
| `backend/data/sofascore.db` | `EF28BA67...4E12E924` |
| `backend/data/sofascore_compact.db` | `EDEF3963...5217574C` |
| `gurutze_fantasy_web/data/sofascore.db` | `67231B29...4F4AEB` |
| `pruebas_sofascore/data/sofascore.db` | `FEF5F448...B94054` |

Esto significa que no se puede escoger una copia solo por el nombre o el tamaño. Hay que comparar sus tablas, fechas y número de filas antes de decidir cuál contiene los datos más completos.

---

## 3. Estado conocido de la migración a Supabase

El archivo `backend/migration_output.txt` registra una migración anterior con estos datos:

### Tablas fantasy registradas como migradas

- `users`: 7 filas.
- `leagues`: 2 filas.
- `user_leagues`: 7 filas.
- `players`: 603 filas.
- `squad_players`: 175 filas.
- `matchday_squad`: 2 filas.
- `matchday_lineup`: 36 filas.
- `market_players`: 260 filas.
- `transactions`: 28 filas.
- `password_reset_tokens`: 4 filas.

### Tablas fantasy que no aparecen en ese registro de migración

- `bids`.
- `user_offers`.
- `matchday_results`.
- `supertablon_entries`.
- `scoring_params`.
- `read_reminders`.

No se debe asumir que estén vacías o correctamente migradas sin consultarlas directamente.

### Tablas deportivas registradas como migradas

- `equipos` → `sofascore_teams`: 23 filas.
- `jugadores` → `sofascore_players`: 693 filas.
- `partidos` → `sofascore_match_events`: 763 filas.

La migración de `temporadas` tuvo un error porque Supabase no reconoció la columna `actualizado_en`. Por tanto, esa tabla no está confirmada como migrada correctamente.

El registro no confirma de forma fiable que `jugador_stats` esté correctamente migrada. Hay scripts posteriores que intentan completarla, pero utilizan una estructura de columnas distinta a la definida actualmente en `supabase_schema.sql`.

---

## 4. Scripts relacionados con datos

Estos scripts deben conservarse durante la migración, pero no deben ejecutarse sin revisión:

- `backend/migrate_to_supabase.py`.
- `backend/finish_migration.py`.
- `backend/fix_images_stats.py`.
- `backend/fix_temporadas.py`.
- `backend/verify_migration.py`.
- `backend/inspect_db.py`.
- `test_simulation.py`.

Problemas detectados:

- Varios scripts buscan las bases dentro de `pruebas_sofascore/`.
- Hay credenciales de Supabase escritas directamente en scripts.
- Algunos scripts realizan operaciones destructivas o de reemplazo.
- La estructura usada para `jugador_stats` no coincide completamente entre scripts y esquema.
- No se debe ejecutar otra migración hasta diseñar el esquema definitivo.

---

## 5. Datos que deben comprobarse antes de borrar

Antes de retirar cualquier SQLite hay que confirmar en Supabase:

- Número real de usuarios.
- Número real de ligas.
- Plantillas y jugadores asignados.
- Pujas.
- Ofertas.
- Resultados de jornadas.
- Transacciones.
- Entradas del Supertablón.
- Temporadas.
- Equipos.
- Jugadores.
- Partidos.
- Estadísticas de jugadores.
- Imágenes y rutas de imágenes.

También hay que comprobar que los datos puedan leerse desde el backend oficial sin consultar `pruebas_sofascore/`.

---

## 6. Decisión provisional

Por ahora:

- No borrar `backend/data/sofascore.db`.
- No borrar `backend/sofascore.db`.
- No borrar `backend/data/sofascore_compact.db`.
- No borrar `gurutze_fantasy_web/data/sofascore.db`.
- No borrar `pruebas_sofascore/data/sofascore.db`.
- No borrar ninguna base `fantasy.db` o `.bak`.
- No ejecutar scripts de migración ni scripts que borren tablas.

La siguiente tarea es comparar el contenido de las bases SQLite y después hacer una verificación directa de Supabase.

---

## 7. Resultado de la comparación real de SQLite

La inspección de las tablas ha confirmado que las bases no cumplen el mismo papel:

### `backend/data/sofascore.db`

Es una base híbrida. Contiene datos deportivos y también datos fantasy:

- Datos deportivos: 19.026 estadísticas de jugador-partido, 763 partidos, 693 jugadores, 23 equipos y 58 temporadas.
- Datos fantasy: 1 usuario, 3 ligas, 75 jugadores en plantillas, 20 jugadores de mercado, 3 alineaciones de jornada y 1 resultado de jornada.

### `pruebas_sofascore/data/sofascore.db`

También es híbrida, pero contiene otra versión de los datos fantasy:

- Datos deportivos equivalentes en cantidad a `backend/data/sofascore.db`.
- 1 usuario, 2 ligas, 50 jugadores en plantillas y 20 jugadores de mercado.

### `pruebas_sofascore/data_fantasy/fantasy.db`

Es la base fantasy local más completa encontrada:

- 7 usuarios.
- 2 ligas.
- 7 relaciones usuario-liga.
- 603 jugadores fantasy.
- 175 jugadores en plantillas.
- 260 jugadores de mercado.
- 28 transacciones.
- 4 tokens de recuperación.
- 1 resultado de jornada.

Esta base coincide con las cantidades anotadas en `backend/migration_output.txt` y es, por ahora, la candidata más completa para entender qué datos se intentaron migrar a Supabase.

### `gurutze_fantasy_web/data_fantasy/fantasy.db.bak`

Es una copia más antigua y menos completa:

- 1 usuario.
- 1 liga.
- 25 jugadores en plantilla.
- 603 jugadores.

No debe utilizarse como fuente principal.

### Conclusión técnica

El backend oficial apunta por defecto a `SOFASCORE_DB_PATH` para muchas operaciones de base de datos, aunque existe una variable separada llamada `FANTASY_DB_PATH`. Esto explica por qué los datos fantasy y los datos deportivos terminaron mezclados en `backend/data/sofascore.db`.

No se debe escoger una base SQLite para producción. La comparación sirve únicamente para reconstruir y verificar los datos antes de consolidarlos en Supabase.

---

## 8. Intento inicial de verificación de Supabase

Se intentó realizar una comprobación de solo lectura de las tablas de Supabase.

Resultado:

- El entorno Python local no tiene instalada la librería `supabase`.
- La consulta HTTP alternativa no pudo resolver el dominio de Supabase por DNS.
- No se ha modificado ni escrito ningún dato en Supabase.

Por tanto, las cantidades de Supabase que aparecen en los logs antiguos no se consideran una verificación actual. Deben comprobarse de nuevo desde un entorno con acceso a Supabase antes de ejecutar cualquier migración o borrar bases locales.

Este intento inicial quedó superado por la comprobación manual posterior realizada desde el SQL Editor. El resultado confirmado se recoge en la sección siguiente.

## 9. Recuento actual confirmado directamente en Supabase

La comprobación se realizó desde el SQL Editor de Supabase, después de reanudar el proyecto. Estos son los recuentos actuales:

| Grupo | Tabla | Filas |
|---|---|---:|
| Fantasy | `users` | 7 |
| Fantasy | `leagues` | 2 |
| Fantasy | `user_leagues` | 7 |
| Fantasy | `players` | 603 |
| Fantasy | `squad_players` | 175 |
| Fantasy | `market_players` | 260 |
| Fantasy | `matchday_squad` | 2 |
| Fantasy | `matchday_lineup` | 36 |
| Fantasy | `transactions` | 28 |
| Fantasy | `password_reset_tokens` | 4 |
| Fantasy | `achievements` | 0 |
| Fantasy | `bids` | 0 |
| Fantasy | `chat_messages` | 0 |
| Fantasy | `liga_config` | 0 |
| Fantasy | `liga_settings` | 0 |
| Fantasy | `matchday_results` | 0 |
| Fantasy | `read_reminders` | 0 |
| Fantasy | `scoring_params` | 0 |
| Fantasy | `supertablon_entries` | 0 |
| Fantasy | `user_offers` | 0 |
| Deporte | `sofascore_teams` | 23 |
| Deporte | `sofascore_players` | 693 |
| Deporte | `sofascore_match_events` | 763 |
| Deporte | `sofascore_matchdays` | 0 |
| Deporte | `jugador_stats` | 19.024 |
| Deporte | `jugadores_totales` | 0 |
| Deporte | `imagenes_equipos` | 23 |
| Deporte | `imagenes_jugadores` | 692 |
| Deporte | `temporadas` | 58 |

### Lectura inicial

- La parte principal de la migración fantasy sí está en Supabase y coincide con la base local fantasy más completa: 7 usuarios, 2 ligas, 175 jugadores en plantillas, 260 jugadores de mercado y 28 transacciones.
- Los datos deportivos principales también están presentes: 23 equipos, 693 jugadores, 763 partidos, 58 temporadas e imágenes.
- `jugador_stats` tiene 19.024 filas. La copia SQLite de referencia tenía 19.026, por lo que faltan 2 registros respecto a esa copia o existe una diferencia de criterio. Hay que localizar esos registros antes de considerar la tabla cerrada.
- `players` tiene 603 filas y `sofascore_players` tiene 693. No es necesariamente un error: parecen ser dos conjuntos distintos, uno ligado al juego fantasy y otro al catálogo completo de SofaScore. El backend debe dejar clara esta separación.
- Las tablas vacías no demuestran que estén mal. Algunas pueden corresponder a funciones todavía no usadas; otras pueden estar pendientes de migración o de conexión con el backend. Hay que comprobarlo contra el código.
- `liga_settings`, `scoring_params`, `matchday_results`, pujas, ofertas y chat están vacías. Son puntos importantes porque afectan a la configuración de cada liga, la puntuación y varias funciones del juego.

### Estado de seguridad

Este recuento solo ha leído datos. No se ha ejecutado ninguna migración, actualización ni borrado en Supabase.

La siguiente comprobación será revisar el contenido y las posiciones de `jugador_stats`, además de comparar sus estadísticas con las reglas de puntuación del backend.

## 10. Primer resultado de la auditoría de `jugador_stats`

La consulta realizada directamente en Supabase devuelve:

- 19.024 registros sin ninguna posición en la columna `posicion`.
- 19.024 registros con `goles` vacío.
- 19.024 registros con `asistencias` vacío.
- 19.024 registros con `minutos` vacío.
- 0 registros con `stats_json` vacío.

Esto indica que los datos recibidos no están guardados en las columnas individuales. Probablemente están dentro de `stats_json`, pero todavía hay que comprobar qué nombres y valores contiene ese JSON.

Por ahora no podemos afirmar que las reglas de puntuación funcionen correctamente. El backend tendría que leer `stats_json` y traducir sus valores, o bien rellenar las columnas individuales de forma controlada. Antes de elegir una solución hay que revisar el contenido real y compararlo con `fantasy_config.py` y `scoring_engine.py`.

### Confirmación posterior

La revisión del contenido de `stats_json` muestra que los ejemplos devuelven `{}`. Por tanto, no es solo un problema de columnas sin rellenar: las 19.024 filas parecen contener únicamente la relación entre jugador, jornada y temporada, sin estadísticas detalladas almacenadas.

Este es actualmente el punto crítico número uno. Hasta resolverlo no se puede validar la puntuación fantasy, los goles, las asistencias, los minutos ni las reglas dependientes de la posición.

### Datos adicionales confirmados

- `puntos` está informado en 13.066 de las 19.024 filas.
- Hay 5.958 filas sin puntos.
- Los puntos existentes van de 3 a 10.
- En `players` sí hay posiciones, pero solo en cuatro grupos generales: `MED` (240), `DEF` (194), `DEL` (109) y `POR` (60).
- En `sofascore_players`, las 693 posiciones están vacías.

Esto significa que actualmente no se pueden aplicar reglas que distingan, por ejemplo, extremo, delantero centro, mediocentro o lateral. Además, hay dos catálogos de jugadores con distinta calidad de datos: `players` conserva una posición general y `sofascore_players` no conserva ninguna.

Los puntos parecen haber sido importados parcialmente, pero no se puede saber si son correctos porque faltan los datos que deberían justificar esos puntos. Antes de corregir la puntuación hay que comprobar qué jugadores de `jugador_stats` existen también en `players` y cuántas filas quedan sin correspondencia.

### Relación entre `jugador_stats` y `players`

La comprobación de identificadores ha encontrado:

- 929 jugadores distintos dentro de `jugador_stats`.
- 589 jugadores de `players` aparecen en `jugador_stats`.
- 14 jugadores de `players` no aparecen en `jugador_stats`.
- 12.921 filas de `jugador_stats` tienen correspondencia con `players`.
- 6.103 filas de `jugador_stats` no tienen ningún jugador correspondiente en `players`.

Esto confirma que `jugador_stats` no está conectado completamente con el catálogo fantasy actual. Hay registros de estadísticas asociados a jugadores que no existen en `players`, probablemente por usar identificadores antiguos, otro catálogo o una importación mezclada de varias temporadas.

La cantidad de filas por jornada también cambia bastante: las primeras cuatro jornadas tienen alrededor de 900 registros y desde la jornada 5 bajan aproximadamente a 430-450. Esto debe revisarse porque puede representar una temporada incompleta, un cambio de fuente o una carga parcial de estadísticas.

### Comparación adicional con `sofascore_players`

- 645 jugadores distintos de `jugador_stats` sí aparecen en `sofascore_players`.
- 284 jugadores distintos de `jugador_stats` no aparecen en `sofascore_players`.
- 14.355 filas tienen un jugador reconocible en `sofascore_players`.
- 4.669 filas no tienen correspondencia en `sofascore_players`.
- `jugador_stats` contiene datos de 2 temporadas distintas.

La conclusión es que la tabla no está completamente perdida, pero sí está mezclada: una parte se puede relacionar con el catálogo SofaScore actual y otra parte usa identificadores que no existen en ninguno de los catálogos actuales. Hay que separar los datos por temporada e identificar sus valores de `temporada_id` antes de reparar o reemplazar la tabla.

### Distribución por temporada

La tabla contiene exactamente dos temporadas:

- `temporada_id=77559`: 16.937 filas, 747 jugadores, 38 jornadas y 11.785 filas con puntos. Es la única que cubre una temporada completa.
- `temporada_id=97268`: 2.087 filas, 544 jugadores, 6 jornadas y 1.281 filas con puntos. Es una carga parcial.

No se debe mezclar la temporada parcial con la completa al validar estadísticas o puntuaciones. Primero hay que confirmar el nombre y el año de cada una en `temporadas`.

La consulta de identificación muestra:

- `id=97268`: nombre `LaLiga 26/27`, sin año ni liga adicional informada.
- `id=77559`: nombre vacío y sin año ni liga informada.

La temporada de 38 jornadas está, por tanto, sin etiqueta legible. Esto no impide usar sus filas técnicamente, pero sí dificulta saber qué temporada se está puntuando y puede provocar errores al sincronizar nuevos datos.

### Incompatibilidad con los partidos

La tabla `sofascore_match_events` no utiliza los mismos identificadores de temporada que `jugador_stats`:

- `sofascore_match_events` contiene 763 partidos con `temporada_id=8`.
- `jugador_stats` utiliza `temporada_id=77559` y `temporada_id=97268`.
- Los partidos no aparecen asociados a jornadas reconocibles en la consulta realizada.
- `sofascore_matchdays` no devolvió registros.

Esto significa que actualmente no existe una relación fiable entre temporada, jornada, partido y estadísticas. Es un bloqueo importante para sincronizar datos nuevos y calcular puntuaciones por jornada. Antes de reparar código hay que decidir cuál será el identificador oficial de temporada y cómo se enlazarán partidos y jornadas.

La revisión de columnas confirma el problema:

- Hay 763 partidos.
- Los 763 tienen fecha.
- 0 tienen `matchday`.
- 0 tienen `evento_id`.
- Los ejemplos tienen identificadores como `14081789`, pero aparecen con `temporada_id=8` y sin jornada ni evento externo.

Por tanto, la tabla conserva fechas y un identificador local, pero no conserva los datos necesarios para enlazar cada partido con una jornada o con el evento original de SofaScore. Este hallazgo queda marcado como bloqueo crítico de sincronización y puntuación.

## 11. Auditoría del código del backend relacionada con estos datos

La revisión de los archivos del backend confirma que la aplicación y Supabase no están usando el mismo modelo de datos.

### 11.1 Temporada activa desalineada

- `backend/configuracion.py` fija como temporada activa `97268` (`LaLiga 26/27`).
- Los partidos existentes en Supabase usan `temporada_id=8`.
- Las estadísticas existentes usan `77559` y `97268`.

El backend no tiene una única temporada oficial coherente con los datos que ya existen.

### 11.2 `auto_sync.py` espera columnas que no están rellenadas o no coinciden

El sincronizador intenta leer los partidos por `evento_id`, pero los 763 partidos actuales tienen ese campo vacío y conservan el identificador en `id`.

También intenta trabajar con `ronda`, mientras que la tabla real muestra `matchday` y no tiene jornadas cargadas en `sofascore_matchdays`.

Al guardar estadísticas, `auto_sync.py` intenta escribir columnas como `match_id`, `fantasy_points`, `minutes_played` y `position_at_match`. La tabla real auditada contiene, en cambio, `matchday`, `puntos`, `minutos`, `posicion` y `stats_json`. Por tanto, el sincronizador actual no está alineado con la tabla que Supabase tiene realmente.

### 11.3 El cálculo de jornadas sigue leyendo SQLite

`backend/fantasy_services.py` usa directamente `SOFASCORE_DB_PATH` y consulta la tabla local `estadisticas_jugador_partido` para obtener las estadísticas de un jugador y determinar alineaciones confirmadas.

Eso contradice el objetivo acordado: Supabase debe ser la única fuente de datos. Aunque algunas partes del backend tengan cliente de Supabase, el flujo de puntuación principal sigue dependiendo de SQLite.

### 11.4 Hay dos modelos de puntuación

- `backend/auto_sync.py` calcula puntos a partir de datos descargados en directo.
- `backend/scoring_engine.py` y `fantasy_services.py` calculan puntos a partir de otra estructura local.

Esto puede producir resultados diferentes para el mismo jugador y jornada.

### 11.5 El wrapper de PostgreSQL no está terminado

`backend/supabase_wrapper.py` crea un cursor PostgreSQL, pero su método `SupabaseConnection.execute()` no llega a ejecutar la consulta recibida. Además, el resto del código usa sentencias propias de SQLite como `INSERT OR REPLACE`, `PRAGMA` y `lastrowid`.

Por tanto, activar Supabase mediante una variable de entorno no convierte automáticamente el backend en compatible con PostgreSQL.

### 11.6 El esquema SQL guardado en el backend está desactualizado

`backend/supabase_schema.sql` define columnas como `evento_id`, `ronda`, `match_id`, `fantasy_points` y `position_at_match`, pero la estructura observada actualmente en Supabase utiliza otra nomenclatura y otros campos JSON.

No se debe ejecutar ese archivo de nuevo sin diseñar antes un esquema único. Podría crear una tercera versión incompatible o intentar modificar tablas que ya contienen datos.

### Conclusión del bloque de código

El backend no puede hacerse responsable de todo de forma segura todavía porque existen tres capas incompatibles: el esquema real de Supabase, el esquema declarado en `supabase_schema.sql` y el esquema SQLite que usan los servicios. El siguiente paso correcto es crear una tabla de correspondencias y elegir una estructura oficial antes de modificar código o migrar datos.

## 12. Auditoría de endpoints

El backend expone rutas para autenticación, ligas, plantillas, mercado, ofertas, puntuación, administración y datos reales. La mayoría delega en `fantasy_services.py` y utiliza `get_conn()`.

### 12.1 Endpoints de usuarios, ligas y mercado

Las rutas de registro, login, ligas, plantillas, mercado, pujas, ofertas, presupuestos, transacciones, supertablón, clasificaciones y resultados usan consultas SQL genéricas mediante `get_conn()`.

En teoría podrían funcionar con SQLite. En modo Supabase, sin embargo, dependen del wrapper PostgreSQL incompleto y de sentencias SQLite (`?`, `INSERT OR REPLACE`, `INSERT OR IGNORE` y operaciones con `lastrowid`). Por eso no se pueden considerar endpoints realmente conectados a Supabase hasta corregir la capa de acceso.

### 12.2 Endpoints de datos reales

Las rutas de clasificación, partidos, jugadores, lesiones e información de SofaScore leen directamente la base local `SOFASCORE_DB_PATH`. No utilizan Supabase como fuente oficial.

El endpoint `/health` también informa de la existencia, tamaño y rutas de la base SQLite local. Esto confirma que el backend todavía depende operacionalmente de archivos locales.

### 12.3 Endpoints de puntuación en vivo

Las rutas `/matchday/{matchday}/live` y `/live/fixtures` intentan usar Supabase cuando detectan la variable de entorno correspondiente, pero consultan columnas que no coinciden con la base real:

- Buscan `fantasy_points`, `minutes_played`, `position_at_match`, `yellow_cards` y `red_cards`, mientras la tabla actual tiene `puntos`, `minutos`, `posicion` y `stats_json`.
- Buscan partidos por `ronda`, pero la tabla real no tiene jornadas cargadas.
- Devuelven `evento_id`, aunque los registros actuales tienen ese campo vacío.
- El endpoint de desarrollo vuelve a consultar `estadisticas_jugador_partido` y `partidos` en SQLite.

Estas rutas pueden responder sin error si no hay datos, pero no garantizan resultados correctos. El riesgo es que la aplicación muestre una plantilla sin puntos o partidos vacíos aunque existan datos parciales en Supabase.

### 12.4 Administración y sincronización

`/admin/sync-players`, `/admin/sofa-refresh`, `/admin/sofa-status`, mantenimiento nocturno y cierre automático siguen dependiendo de la base SQLite o de módulos que esperan su estructura. El cierre de jornadas consulta resultados locales y no una relación fiable entre partidos y jornadas en Supabase.

### Conclusión de endpoints

Actualmente no existe una separación clara entre endpoints oficiales y endpoints históricos. La mayoría de rutas fantasy usa una capa que intenta ocultar la base de datos, pero esa capa no está lista para PostgreSQL. Las rutas deportivas y algunas de puntuación leen SQLite directamente. Por ello, el backend aún no cumple el objetivo de ser el responsable único conectado a Supabase.

## 13. Auditoría de sincronización y scripts de migración

### 13.1 El auto-update del servidor no hace nada

`backend/sofa_auto_update.py` solo contiene funciones vacías de compatibilidad. `ejecutar()` y `ejecutar_imagenes()` devuelven `0` sin consultar SofaScore ni actualizar ninguna tabla.

El servidor importa ese módulo en su ciclo automático. Por tanto, aunque el servidor esté encendido, la actualización automática que aparenta existir no está funcionando desde ese módulo.

`backend/auto_sync.py` sí contiene lógica real, pero solo se ejecuta si alguien lanza el script manualmente o configura un cron que lo invoque. Además, sus columnas y relaciones no coinciden con la estructura actual de Supabase, como ya se documentó.

### 13.2 Hay varios scripts para la misma migración

Existen `migrate_to_supabase.py`, `finish_migration.py`, `fix_images_stats.py` y `fix_temporadas.py`. No forman un proceso único y ordenado:

- Los cuatro usan rutas dentro de `pruebas_sofascore/`.
- La mayoría espera columnas y tablas de una versión antigua.
- `migrate_to_supabase.py` no migra realmente las estadísticas completas; solo deja una nota para hacerlo después.
- `finish_migration.py` vuelve a migrar estadísticas con un formato mínimo.
- `fix_images_stats.py` contiene una primera parte completa y después otro bloque duplicado, lo que indica que el archivo fue pegado o ampliado sin limpiarse.
- `fix_temporadas.py` solo copia `id` y `nombre`, por lo que deja sin resolver la identificación de temporadas.

### 13.3 Riesgo de borrado y credenciales

`fix_images_stats.py` ejecuta `DELETE FROM imagenes_jugadores`, `DELETE FROM imagenes_equipos` y `DELETE FROM jugador_stats` antes de insertar datos. No debe ejecutarse hasta tener una copia y una migración validada.

Ese mismo archivo contiene una contraseña de PostgreSQL escrita directamente en el código. Aunque no se ha ejecutado, la credencial debe considerarse expuesta y sustituirse antes de cualquier trabajo posterior.

Otros scripts también contienen una clave pública de Supabase escrita directamente en el archivo en lugar de depender exclusivamente del entorno.

### 13.4 Fuentes duplicadas de datos

Los scripts pueden leer datos desde:

- `backend/data/sofascore.db`.
- `pruebas_sofascore/data/sofascore.db`.
- `pruebas_sofascore/data_fantasy/fantasy.db`.
- Exportaciones JSON de `gurutze_fantasy_web/` y `pruebas_sofascore/`.

No existe una fuente única declarada para la sincronización. Esto explica por qué las cantidades y los identificadores no coinciden entre SQLite y Supabase.

### Conclusión de sincronización

La sincronización automática no es fiable actualmente. Hay lógica útil en `auto_sync.py`, pero el módulo llamado por el servidor no actualiza datos, los scripts de migración están duplicados y algunos son destructivos. La futura sincronización debe quedar reducida a un único proceso controlado desde el backend, con Supabase como destino y sin rutas hacia `pruebas_sofascore/`.

## 14. Auditoría final de configuración, seguridad y despliegue

### 14.1 Aspectos correctos o parcialmente correctos

- Los archivos `.env` están incluidos en los `.gitignore` principales.
- No se han encontrado archivos `.env` o bases de datos incluidos en los archivos rastreados por el repositorio principal.
- El backend guarda tokens de recuperación como hash y aplica caducidad y un tiempo mínimo entre solicitudes.
- Las contraseñas no se guardan en texto plano.
- La mayoría de operaciones de administración de ligas comprueba que el usuario sea el creador.

Estos puntos son positivos, pero no compensan todavía las incompatibilidades de base de datos y despliegue.

### 14.2 Riesgos de seguridad encontrados

- `server_fantasy.py` utiliza un secreto JWT por defecto si `JWT_SECRET` no está configurado. Si el despliegue no define la variable, los tokens podrían ser falsificados por alguien que conozca el código.
- El script de despliegue crea un secreto JWT de ejemplo conocido. No debe utilizarse en producción.
- Las contraseñas se almacenan con SHA-256 simple y sin sal. Es mejor usar un método específico para contraseñas, como Argon2, bcrypt o PBKDF2.
- La cookie JWT se crea con `secure=False`, incluso cuando la aplicación se publica por HTTPS.
- También se acepta el token mediante el parámetro `?token=`. Esto puede dejar el token registrado en historiales, logs o herramientas de analítica.
- `/admin/sync-players` solo exige que haya un usuario autenticado; el propio código reconoce que debería restringirse a administradores, pero no existe una comprobación de rol.
- `/health` no exige autenticación y muestra información sobre la base local, rutas, tamaño de archivo e imágenes.
- Los scripts de migración contienen credenciales o claves dentro del código. La contraseña de PostgreSQL encontrada debe considerarse expuesta y cambiarse en Supabase.
- No se ha verificado todavía desde este entorno si las tablas de Supabase tienen políticas RLS adecuadas. Esa comprobación debe hacerse antes de permitir acceso directo desde cualquier cliente.

### 14.3 Configuración de despliegue incoherente

`setup_pythonanywhere.sh` dice que PythonAnywhere usará Supabase, pero también inicializa la base SQLite y comprueba `data/sofascore.db`. Esto mantiene dos modelos activos en el mismo despliegue.

El script instala cron para `auto_sync.py`, pero ese sincronizador espera columnas distintas a las reales y no puede arreglar por sí solo la falta de jornadas y eventos.

`wsgi_pyanywhere.py` inicializa el esquema mediante `init_db()`. En un sistema Supabase esto no debería crear ni modificar tablas automáticamente desde el arranque sin un mecanismo de migraciones controlado.

### 14.4 Esquema SQL incompleto respecto a Supabase

El archivo `backend/supabase_schema.sql` no representa todas las tablas observadas. Supabase tiene además tablas como `achievements`, `chat_messages`, `cron_runs`, `jugadores_totales`, `liga_config`, `liga_settings` y otras estructuras que no aparecen de forma equivalente en el esquema guardado.

Además, muchas tablas comparten nombre pero no columnas. Por ello, el archivo SQL actual no puede considerarse la definición oficial de la base.

### 14.5 Documentación y arranque antiguos

`SETUP.md`, `ARRANCAR_APP.md` e `INICIAR_JUEGO.bat` todavía presentan `pruebas_sofascore/` y `gurutze_fantasy_web/` como rutas de ejecución. El despliegue y la documentación no apuntan todavía de forma exclusiva a `backend/` y `frontend/`.

### Conclusión final de la auditoría

Hay bastante trabajo funcional aprovechable: autenticación, ligas, plantillas, mercado, pantallas del frontend, reglas de puntuación y scripts de extracción. El problema principal no es que falte todo, sino que hay varias versiones que no comparten el mismo contrato.

Antes de limpiar o borrar archivos hay que hacer cuatro cosas: elegir el esquema oficial de Supabase, decidir la temporada y los identificadores oficiales, convertir el backend en el único acceso a esa estructura y crear tests que comprueben el flujo real. Solo después será seguro retirar duplicados y bases antiguas.


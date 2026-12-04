# Modelo de datos objetivo

**Fecha:** 2026-11-07  
**Estado:** diseño aprobado como objetivo de trabajo; todavía no aplicado en Supabase.

## 1. Principio general

Supabase será la única fuente de datos de producción. El backend será el único responsable de leer, transformar y guardar datos.

Los datos externos de SofaScore y los datos propios del juego no se deben mezclar.

## 2. Temporadas

### Tabla: `temporadas`

Debe identificar de forma clara cada temporada:

- `id`: identificador interno o externo elegido como oficial.
- `sofascore_season_id`: identificador de SofaScore.
- `nombre`.
- `torneo_id`.
- `torneo_nombre`.
- `fecha_inicio`.
- `fecha_fin`.
- `activa`.
- `created_at`.
- `updated_at`.

Solo una temporada debe estar marcada como activa para la puntuación normal del juego.

## 3. Jornadas

### Tabla: `sofascore_matchdays`

Debe existir una fila por temporada y jornada:

- `id`.
- `temporada_id`.
- `matchday`.
- `fecha_inicio`.
- `fecha_fin`.
- `status`.
- `created_at`.
- `updated_at`.

Debe existir una restricción única para evitar dos veces la misma jornada dentro de una temporada.

## 4. Partidos

### Tabla: `sofascore_match_events`

Debe ser la fuente oficial del calendario y del estado de cada partido:

- `id` interno.
- `evento_id`: identificador estable del partido en SofaScore.
- `matchday_id` o relación equivalente con `sofascore_matchdays`.
- `temporada_id`.
- `matchday`.
- `fecha`.
- `home_team_id`.
- `away_team_id`.
- `home_goals`.
- `away_goals`.
- `status`.
- `incidents_json`.
- `last_stats_sync_at`.
- `stats_sync_status`.
- `stats_sync_attempts`.
- `processed_at`.
- `created_at`.
- `updated_at`.

`evento_id` debe ser obligatorio y único. No se debe aceptar un partido sin identificador externo.

## 5. Catálogo externo de jugadores

### Tabla: `sofascore_players`

Representa el catálogo deportivo externo:

- `id`: identificador de SofaScore.
- `name`.
- `short_name`.
- `position` general.
- `role` si SofaScore lo proporciona.
- `club_id`.
- `club_name`.
- `sofascore_market_value` como dato externo opcional.
- `imagen_path`.
- `updated_at`.

Se actualizará aproximadamente cada cuatro días.

## 6. Catálogo fantasy

### Tabla: `players`

Representa los jugadores utilizables en el juego:

- `id`.
- `sofascore_player_id` o relación mediante una tabla de equivalencias.
- `name`.
- `short_name`.
- `position` general: `POR`, `DEF`, `MED` o `DEL`.
- `role` detallado si se consigue de forma fiable.
- `club_id`.
- `club_name`.
- `fantasy_market_value`.
- `is_active`.
- `updated_at`.

El valor `fantasy_market_value` será propio del juego y podrá cambiar diariamente. Nunca se sobrescribirá automáticamente con el valor real de SofaScore.

## 7. Relación entre catálogos

Si los identificadores de `players` y `sofascore_players` no coinciden de forma completa, se creará:

### Tabla propuesta: `player_mappings`

- `id`.
- `fantasy_player_id`.
- `sofascore_player_id`.
- `confidence`.
- `source`.
- `verified_at`.

Esto permitirá conservar jugadores fantasy aunque SofaScore cambie el catálogo o el jugador cambie de equipo.

## 8. Estadísticas por jugador y partido

### Tabla: `jugador_stats`

Debe existir como máximo una fila por jugador y partido:

- `id`.
- `player_id`.
- `match_id`.
- `matchday`.
- `temporada_id`.
- `position_at_match`.
- `role_at_match`.
- `minutes_played`.
- `goals`.
- `assists`.
- `shots_on_target`.
- `shots_off_target`.
- `key_passes`.
- `dribbles_completed`.
- `aerials_won`.
- `interceptions`.
- `clearances`.
- `tackles_won`.
- `fouls_committed`.
- `fouls_suffered`.
- `yellow_cards`.
- `red_cards`.
- `second_yellow`.
- `penalties_scored`.
- `penalties_missed`.
- `penalties_conceded`.
- `penalties_saved`.
- `own_goals`.
- `saves`.
- `ball_recovery`.
- `blocked_scoring_attempt`.
- `clean_sheet`.
- `goals_conceded`.
- `rating`.
- `stats_json` con la respuesta original.
- `fantasy_points`.
- `scoring_version`.
- `updated_at`.

La combinación `player_id + match_id` debe ser única.

## 9. Flujo de actualización

### Partido en juego

1. Buscar partidos activos de la jornada actual.
2. Consultar únicamente esos partidos.
3. Guardar estadísticas provisionales.
4. Recalcular puntos provisionales.

### Partido finalizado

1. Detectar el estado final.
2. Repetir consultas con reintentos controlados.
3. Guardar estadísticas completas.
4. Calcular puntos definitivos usando el motor único.
5. Marcar el partido como procesado.

### Catálogo lento

Cada cuatro días:

- jugadores;
- equipos;
- posiciones generales;
- clubes;
- posibles cambios de catálogo;
- imágenes faltantes.

### Valor fantasy

Cada día:

- recalcular valores fantasy;
- guardar el historial de cambios si se necesita mostrar evolución;
- no modificar el valor externo de SofaScore.

## 10. Reglas que faltan confirmar

- Identificador oficial de temporada.
- Si se crea `player_mappings` o se añade directamente `sofascore_player_id` a `players`.
- Campos exactos para tarjetas y penaltis.
- Fuente de roles detallados.
- Historial de valores fantasy.
- Políticas RLS de Supabase.

Este documento describe el objetivo. No autoriza todavía cambios en las tablas actuales.

## 11. Estrategia de reconstrucción desde cero

Se acepta como estrategia preferente reconstruir las tablas deportivas y de puntuación porque las actuales no tienen relaciones ni columnas suficientemente fiables.

La reconstrucción no significa borrar inmediatamente. Se hará en paralelo:

1. Crear una zona nueva y limpia dentro del mismo proyecto Supabase.
2. Crear allí las tablas del modelo definitivo.
3. Copiar solo los datos validados.
4. Recuperar las estadísticas detalladas desde el JSON histórico y desde futuras sincronizaciones.
5. Probar el backend contra la zona nueva.
6. Comparar recuentos, relaciones y puntuaciones.
7. Cambiar el backend a la zona nueva.
8. Mantener las tablas antiguas como respaldo temporal.
9. Avisar y hacer una comprobación general antes de borrar nada antiguo.

### Qué se reconstruirá primero

- temporadas;
- jornadas;
- partidos;
- catálogo SofaScore de jugadores;
- catálogo fantasy de jugadores;
- relación entre catálogos si es necesaria;
- estadísticas por jugador y partido;
- control de sincronización;
- resultados y puntuaciones.

### Qué no conviene perder

Los usuarios, ligas, relaciones usuario-liga, plantillas, mercado y transacciones actuales contienen datos útiles y coinciden con la migración principal. Se conservarán y se trasladarán a la estructura nueva solo después de validar sus relaciones.

### Zona nueva recomendada

La primera versión se creará en un esquema separado de Supabase, por ejemplo `fantasy_new`, en lugar de mezclarla inmediatamente con `public`. Esto permite comparar la versión antigua y la nueva sin borrar información.

Cuando todo esté probado, el backend podrá usar la nueva zona y las tablas antiguas podrán quedar como respaldo hasta recibir autorización expresa para eliminarlas.

Esta estrategia requiere una migración inicial, pero evita intentar corregir una estructura que ya mezcla datos de temporadas, nombres de columnas y fuentes diferentes.

## 12. Decisión sobre los datos actuales

Se confirma que los usuarios, ligas, plantillas, mercado, transacciones y demás datos fantasy actuales son datos de prueba y no deben condicionar el nuevo diseño.

Por tanto:

- No es necesario migrar usuarios ni ligas actuales.
- No es necesario conservar plantillas, pujas, ofertas o transacciones de prueba para producción.
- Las tablas fantasy podrán empezar vacías en la nueva estructura.
- Los datos deportivos se tratarán como datos descargados por scripts y se volverán a cargar de forma controlada.
- Las bases y tablas antiguas se conservarán temporalmente solo como referencia técnica hasta completar la comprobación final.

Esto permite una reconstrucción mucho más limpia. El objetivo ya no es reparar una migración antigua, sino crear una primera versión coherente y comprobable del sistema.

## 13. Estado de actualización actual

La ausencia de datos posteriores a seis jornadas se explica por los problemas ya encontrados:

- el módulo automático del servidor no realiza actualizaciones;
- el sincronizador depende de columnas antiguas;
- los partidos no tienen jornadas ni eventos enlazados correctamente;
- la API actual devuelve `403` en la prueba realizada;
- no existe un proceso único que detecte partidos activos y repita estadísticas al finalizar.

Por tanto, no debemos intentar "ponernos al día" con el sistema actual. La solución correcta será construir el sincronizador nuevo junto con la base nueva y empezar a cargar datos desde una jornada validada.

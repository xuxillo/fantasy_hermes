# Mapa de normalización de datos y puntuación

**Fecha:** 2026-11-07  
**Estado:** mapa inicial basado en el JSON histórico; todavía no se ha escrito en Supabase.

## 1. Objetivo

Convertir una respuesta de SofaScore en un registro que el juego pueda entender:

`SofaScore → datos normalizados → motor de puntuación → Supabase`

## 2. Identificación del partido

| Campo normalizado | Campo de SofaScore | Estado |
|---|---|---|
| `match_id` | `evento_id` | Disponible |
| `temporada_id` | `temporada_id` | Disponible |
| `matchday` | `ronda` | Disponible |
| `fecha` | `marca_tiempo` | Disponible, convertir de Unix a fecha |
| `home_team_id` | `equipo_local_id` | Disponible |
| `away_team_id` | `equipo_visitante_id` | Disponible |
| `home_goals` | `marcador_local` | Disponible |
| `away_goals` | `marcador_visitante` | Disponible |
| `status` | `estado` / `descripcion_estado` | Disponible |

## 3. Identificación del jugador

| Campo normalizado | Campo de SofaScore | Estado |
|---|---|---|
| `player_id` | `jugador_id` | Disponible |
| `player_name` | `nombre_jugador` | Disponible |
| `position_at_match` | `posicion` | Disponible como posición general |
| `position_catalog` | `raw.player.position` | Disponible, pero puede diferir de la posición usada en el partido |
| `is_starter` | `titular` | Disponible |
| `is_substitute` | `suplente` | Disponible |
| `is_captain` | `capitan` | Disponible en la fuente deportiva |
| `role` | No aparece claramente en el JSON | No disponible de forma fiable |

## 4. Estadísticas normalizadas

| Campo del motor | Campo real | Tipo de transformación | Estado |
|---|---|---|---|
| `minutes` | `minutesPlayed` | Copiar como entero | Disponible |
| `goals` | `goals` | Copiar | Disponible cuando existe |
| `assists` | `goalAssist` | Renombrar | Disponible |
| `shots_on_target` | `onTargetScoringAttempt` | Renombrar | Disponible cuando existe |
| `shots_off_target` | `totalShots - onTargetScoringAttempt` | Calcular con mínimo 0 | Disponible si ambos valores existen |
| `key_passes` | `keyPass` | Renombrar | Disponible cuando existe |
| `dribbles_completed` | `dribbleWon` | Renombrar | Pendiente: aparece en el modelo antiguo, no en el ejemplo revisado |
| `aerials_won` | `aerialWon` | Renombrar | Disponible cuando existe |
| `interceptions` | `interceptionWon` | Renombrar | Disponible cuando existe |
| `clearances` | `totalClearance` | Renombrar | Disponible cuando existe |
| `tackles_won` | `wonTackle` | Renombrar | Disponible cuando existe |
| `fouls_committed` | `fouls` | Renombrar | Disponible cuando existe |
| `fouls_suffered` | `wasFouled` | Renombrar | Disponible cuando existe |
| `yellow_cards` | `yellowCard` o incidentes | Confirmar fuente | No confirmado en el JSON revisado |
| `red_cards` | `redCard` o incidentes | Confirmar fuente | No confirmado en el JSON revisado |
| `second_yellow` | `secondYellow` o incidentes | Confirmar fuente | No confirmado |
| `penalties_scored` | `penaltyScored` o incidentes | Confirmar fuente | No confirmado |
| `penalties_missed` | `penaltyMissed` o incidentes | Confirmar fuente | No confirmado |
| `penalties_conceded` | `penaltyConceded` o incidentes | Confirmar fuente | No confirmado |
| `penalties_saved` | `penaltySave` | Renombrar | Disponible en algunos registros |
| `own_goals` | `ownGoals` | Renombrar | Disponible en algunos registros |
| `saves` | `saves` | Copiar | Disponible en algunos registros |
| `ball_recovery` | `ballRecovery` | Copiar | Disponible en algunos registros |
| `blocked_scoring_attempt` | `outfielderBlock` o `blockedScoringAttempt` | Confirmar equivalencia | Pendiente |
| `rating` | `rating` | Copiar | Disponible |
| `clean_sheet` | Marcador + titularidad + minutos | Calcular | Disponible tras enlazar el partido |
| `goals_conceded` | Marcador del rival | Calcular | Disponible tras enlazar el partido |

## 5. Posiciones y roles

La fuente ofrece posiciones generales:

- `G` → `POR`.
- `D` → `DEF`.
- `M` → `MED`.
- `F` → `DEL`.

No hay datos fiables para distinguir `Central`, `Lateral`, `MedioDefensivo`, `MedioOfensivo`, `Extremo` y `DelanteroCentro`. Por tanto, las reglas que dependan de esos roles no deben activarse todavía o deben usar únicamente la posición general.

Además, la posición del jugador en el catálogo puede diferir de la posición utilizada en el partido. Esto debe conservarse en dos campos distintos y no sobrescribirse.

## 6. Reglas de puntuación que sí se pueden probar

Con los datos disponibles se pueden probar de forma razonable:

- goles;
- asistencias;
- minutos;
- rating;
- tiros a puerta cuando exista el campo;
- entradas, intercepciones, despejes y recuperaciones cuando existan;
- paradas y penaltis parados cuando existan;
- portería a cero y goles encajados a partir del marcador.

No se deben dar por válidas todavía las reglas de tarjetas y penaltis hasta confirmar si esos eventos vienen en las estadísticas o en la tabla de incidentes.

## 7. Decisiones pendientes

1. Elegir `posicion` del partido o `raw.player.position` como posición principal para puntuar.
2. Confirmar la equivalencia entre `outfielderBlock` y `blockedScoringAttempt`.
3. Confirmar tarjetas y penaltis mediante `incidents_json` o el endpoint de incidentes.
4. Decidir qué hacer cuando una estadística no aparece: tratarla como cero solo cuando la fuente indique que el dato es aplicable.
5. Definir cómo se calcula la portería a cero para suplentes y jugadores con menos de 60 minutos.
6. Crear tests con registros del JSON histórico antes de cargar datos reales.

## 8. Regla de seguridad de datos

El JSON original debe conservarse en un campo de trazabilidad, por ejemplo `stats_json`, pero los datos que usa el motor deben estar también normalizados en columnas claras. Así podremos revisar por qué un jugador recibió una puntuación concreta sin tener que volver a consultar SofaScore.

## 9. Resultado de la simulación local

Se procesaron los 2.087 registros históricos sin escribir en Supabase.

- 2.087 registros pudieron transformarse a la estructura del motor.
- 1.301 tienen minutos jugados.
- 1.253 reciben 0 puntos con la normalización exploratoria.
- 23 reciben puntos negativos.
- El rango observado fue de -6 a 20 puntos.

Después se compararon los dos motores existentes usando la misma fuente:

- `scoring_engine.py`: 2.650 puntos totales.
- `auto_sync.py`: 2.854 puntos totales.
- 102 registros producen una diferencia.
- La diferencia máxima fue de 2 puntos por registro.

La causa probable es la portería a cero: `scoring_engine.py` exige al menos 60 minutos, mientras que `auto_sync.py` puede sumar la portería a cero sin aplicar ese mismo límite. En la fuente hay 473 candidatos a portería a cero; 242 tienen menos de 60 minutos.

### Decisión

No se puede elegir todavía cuál resultado es el correcto sin fijar una única regla de negocio. Después habrá que conservar un solo motor y crear tests que obliguen a que ambos casos den exactamente el mismo resultado.

## 10. Decisión acordada sobre el motor de puntuación

Se establece como regla oficial que la portería a cero requiere un mínimo de 60 minutos jugados.

El motor oficial será `backend/scoring_engine.py`, porque ya contiene la estructura `PlayerMatchStats`, los parámetros de puntuación y la regla de los 60 minutos.

`backend/auto_sync.py` dejará de tener un cálculo de puntos propio. Su responsabilidad será únicamente:

1. Obtener datos de SofaScore.
2. Normalizarlos.
3. Convertirlos a `PlayerMatchStats`.
4. Llamar a `scoring_engine.calculate_points()`.
5. Guardar el resultado en Supabase.

`fantasy_services.py` deberá utilizar el mismo motor y no mantener una segunda implementación.

Los motores o copias históricas no se borrarán todavía. Primero se comprobará que no quedan llamadas a la función antigua, se ejecutarán los tests y se realizará una revisión final. Solo después se propondrá su eliminación o traslado al archivo histórico.

## 11. Lugares que habrá que actualizar

La búsqueda actual encuentra estas llamadas:

- `backend/auto_sync.py`: define y utiliza el cálculo antiguo en dos puntos.
- `backend/fantasy_services.py`: ya utiliza `scoring_engine.py` en el cierre y cálculo de jornadas.
- `backend/complete_test.py`: importa y prueba el cálculo antiguo.
- `backend/scoring_engine.py`: será la única implementación oficial.

La unificación tendrá que actualizar `auto_sync.py` y `complete_test.py`. `fantasy_services.py` servirá como referencia del uso correcto del motor, aunque después habrá que adaptar la obtención de datos para leer Supabase.

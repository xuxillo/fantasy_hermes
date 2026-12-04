# Matriz de migración y consolidación en Supabase

**Fecha:** 2026-11-06  
**Estado:** Preparación; no se ha ejecutado ninguna migración nueva.

Esta matriz sirve para decidir qué datos deben existir en Supabase y de qué fuente local se pueden reconstruir. No autoriza por sí sola ninguna escritura ni borrado.

---

## 1. Tablas fantasy

| Tabla Supabase | Fuente local candidata | Estado | Acción necesaria |
|---|---|---|---|
| `users` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Comparar con Supabase y preservar usuarios reales |
| `leagues` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Revisar `market_size` y propietario |
| `user_leagues` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Comprobar relaciones y presupuestos |
| `players` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Comparar con jugadores deportivos |
| `squad_players` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Preservar contratos y precios |
| `matchday_squad` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Revisar jornada y capitán |
| `matchday_lineup` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Revisar titulares, banquillo y posiciones |
| `market_players` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Revisar fechas y estado de mercado |
| `bids` | `pruebas_sofascore/data_fantasy/fantasy.db` | Vacía en la copia local | Confirmar que no existe información real pendiente |
| `user_offers` | `pruebas_sofascore/data_fantasy/fantasy.db` | Vacía en la copia local | Confirmar que no existe información real pendiente |
| `transactions` | `pruebas_sofascore/data_fantasy/fantasy.db` | Fuente identificada | Preservar historial económico |
| `matchday_results` | `pruebas_sofascore/data_fantasy/fantasy.db` | 1 registro | Confirmar si es dato real o de prueba |
| `supertablon_entries` | `pruebas_sofascore/data_fantasy/fantasy.db` | Vacía en la copia local | No inventar datos; confirmar Supabase |
| `scoring_params` | `pruebas_sofascore/data_fantasy/fantasy.db` | Vacía en la copia local | Usar configuración versionada inicialmente |
| `read_reminders` | `pruebas_sofascore/data_fantasy/fantasy.db` | Vacía en la copia local | Confirmar Supabase |
| `password_reset_tokens` | `pruebas_sofascore/data_fantasy/fantasy.db` | 4 registros | No migrar tokens caducados sin revisión de seguridad |

---

## 2. Tablas deportivas

| Tabla Supabase | Fuente local candidata | Estado | Acción necesaria |
|---|---|---|---|
| `temporadas` | `backend/data/sofascore.db` o `pruebas_sofascore/data/sofascore.db` | 58 registros | Resolver el error de columna `actualizado_en` |
| `sofascore_teams` | Base deportiva con 23 equipos | Fuente identificada | Normalizar nombres de columnas |
| `sofascore_players` | Base deportiva con 693 jugadores | Fuente identificada | Unificar posición y club |
| `sofascore_match_events` | Base deportiva con 763 partidos | Fuente identificada | Usar `evento_id` como identificador estable |
| `jugador_stats` | `estadisticas_jugador_partido` con 19.026 registros | No consolidada | Diseñar columnas definitivas y conservar JSON bruto |
| `imagenes_jugadores` | Base deportiva con 692 imágenes | Fuente identificada | Verificar rutas y duplicados |
| `imagenes_equipos` | Base deportiva con 23 escudos | Fuente identificada | Verificar rutas y duplicados |
| `clasificacion` | Base deportiva con 20 registros | Fuente identificada | Verificar temporada activa |
| `lesiones` | Base deportiva con 86 registros | Fuente identificada | Revisar fechas y estado |
| `incidentes_partido` | Base deportiva con 14.188 registros | Fuente identificada | Conservar eventos para puntuación y auditoría |

---

## 3. Decisiones pendientes antes de migrar

- [ ] Acceder a Supabase desde un entorno con DNS funcional.
- [ ] Obtener cantidades actuales reales de todas las tablas.
- [ ] Comparar claves e identificadores entre Supabase y SQLite.
- [ ] Decidir si los usuarios y ligas existentes se conservan o se reinicia la parte fantasy.
- [ ] Resolver la diferencia entre `temporadas.actualizado_en` y el esquema remoto.
- [ ] Diseñar `jugador_stats` definitivo.
- [ ] Definir qué datos históricos se conservan y cuáles son solo pruebas.
- [ ] Preparar una migración de prueba que no borre ni sobrescriba datos reales.
- [ ] Verificar la migración en una copia o proyecto Supabase de prueba.

---

## 4. Regla de no borrado

No se puede borrar ninguna base local hasta que:

1. La fuente de cada tabla esté decidida.
2. Los datos estén comprobados en Supabase.
3. Exista una copia de seguridad.
4. El backend pueda leer los datos desde Supabase.
5. Se haya realizado una prueba de recuperación.

---

## 5. Matriz definitiva basada en la auditoría real

Esta sección sustituye las suposiciones iniciales por lo que ya hemos confirmado directamente en Supabase y en el código.

### 5.1 Datos del juego

| Dato | Tabla oficial candidata | Estado actual | ¿Se puede usar ya? | Falta decidir o corregir |
|---|---|---|---|---|
| Usuarios | `users` | 7 filas | Sí, como datos de cuentas | Confirmar seguridad y no migrar contraseñas de prueba |
| Ligas | `leagues` | 2 filas | Parcialmente | Confirmar temporada y propietario |
| Usuarios dentro de ligas | `user_leagues` | 7 filas | Sí | Validar relaciones y presupuestos |
| Catálogo fantasy | `players` | 603 filas | Parcialmente | Mantener posición general y añadir relación al catálogo externo |
| Plantillas | `squad_players` | 175 filas | Sí | Confirmar que todos los jugadores existan en `players` |
| Alineaciones | `matchday_squad` / `matchday_lineup` | 2 / 36 filas | Sí, para datos existentes | Relacionarlas con una jornada oficial |
| Mercado | `market_players` | 260 filas | Sí, como historial actual | Validar fechas y estados |
| Transacciones | `transactions` | 28 filas | Sí | Preservar historial y comprobar importes |
| Resultados | `matchday_results` | 0 filas en Supabase | No | Decidir si el registro local de 1 fila era real o de prueba |
| Pujas | `bids` | 0 filas | No hay datos que conservar | Probar el flujo después de unificar el backend |
| Ofertas | `user_offers` | 0 filas | No hay datos que conservar | Probar el flujo después de unificar el backend |
| Configuración de liga | `liga_settings` | 0 filas | No | Crear valores por defecto o migrar configuración del código |
| Parámetros de puntuación | `scoring_params` | 0 filas | No | Decidir si la configuración vive en código o en Supabase |
| Recordatorios | `read_reminders` | 0 filas | No hay datos que conservar | Probar cuando existan ofertas, contratos y pujas |
| Supertablón | `supertablon_entries` | 0 filas | No hay datos que conservar | Probar generación desde transacciones y jornadas |
| Tokens de recuperación | `password_reset_tokens` | 4 filas | No sin revisión | Eliminar o invalidar tokens antiguos antes de producción |

### 5.2 Datos deportivos y extracción

| Dato | Tabla oficial candidata | Estado observado | ¿La extracción actual sirve? | Problema principal |
|---|---|---|---|---|
| Temporadas | `temporadas` | 58 filas; 77559 sin nombre y 97268 como LaLiga 26/27 | Parcialmente | No existe una temporada oficial coherente en todo el sistema |
| Equipos | `sofascore_teams` | 23 filas | Sí como catálogo | Validar nombres e imágenes |
| Jugadores externos | `sofascore_players` | 693 filas, todas con `position` vacía | No completamente | Faltan posiciones y roles |
| Jugadores fantasy | `players` | 603 filas; MED/DEF/DEL/POR | Sí como catálogo básico | No distingue extremo, lateral, central o delantero centro |
| Partidos | `sofascore_match_events` | 763 filas | No para jornadas | `temporada_id=8`, `matchday` vacío y `evento_id` vacío |
| Jornadas | `sofascore_matchdays` | 0 filas | No | Falta tabla de enlace entre temporada y jornada |
| Estadísticas | `jugador_stats` | 19.024 filas | No | Columnas vacías, `stats_json={}`, 6.103 filas sin jugador en `players` |
| Puntos | `jugador_stats.puntos` | 13.066 filas con puntos; 5.958 sin ellos | No para producción | No se pueden justificar los puntos sin estadísticas fuente |
| Imágenes de jugadores | `imagenes_jugadores` | 692 filas | Sí, pendiente de rutas | Verificar que 692 imágenes correspondan al catálogo elegido |
| Imágenes de equipos | `imagenes_equipos` | 23 filas | Sí, pendiente de rutas | Verificar nombres de campos y rutas |
| Incidentes | `sofascore_match_events.incidents_json` | Pendiente de contenido | No confirmado | Revisar si contiene eventos útiles para tarjetas, goles y penaltis |

### Decisión sobre valores y frecuencia del catálogo

- El valor de mercado fantasy será propio del juego y variará diariamente según reglas internas.
- El valor real de SofaScore no decidirá directamente el precio del jugador en el juego.
- Jugadores, equipos, posiciones generales y posibles altas/bajas se actualizarán aproximadamente cada cuatro días.
- Equipos y escudos no necesitan una sincronización frecuente; se actualizarán dentro de ese ciclo o cuando falte algún dato.

### Decisión sobre estadísticas en directo

- Solo se consultarán partidos activos o terminados recientemente.
- Las estadísticas se pedirán usando el identificador concreto del partido.
- No se actualizarán todos los jugadores ni toda la temporada en cada pasada.
- Al finalizar un partido se repetirán las consultas con reintentos controlados para completar estadísticas.
- La puntuación final se calculará cuando el partido esté suficientemente completo y se registrará el estado de procesamiento.
- Si faltan datos después de los reintentos, el partido quedará pendiente y se conservará un registro del problema.

### 5.3 Relación real necesaria para puntuar

La puntuación necesita que cada registro pueda seguir esta cadena:

`temporada → jornada → partido → jugador → estadísticas → posición/rol → puntos`

En el estado actual:

- La temporada de estadísticas sí existe, pero hay dos identificadores distintos.
- La jornada existe en `jugador_stats`, pero no en `sofascore_match_events`.
- El partido tiene fecha, pero no tiene jornada ni `evento_id` fiable.
- El jugador coincide solo parcialmente con los catálogos.
- La posición detallada no está guardada.
- Las estadísticas detalladas no están guardadas.
- Los puntos están incompletos y no son auditables.

Por eso la puntuación no debe repararse todavía en el backend. Primero hay que reconstruir esta cadena con una muestra pequeña y verificable.

## 6. Comprobación de extracción antes de diseñar tablas

La extracción debe validarse con una sola jornada antes de cargar grandes cantidades. La prueba deberá obtener y comprobar:

1. Identificador del partido.
2. Temporada.
3. Número de jornada.
4. Fecha y estado.
5. Equipos local y visitante.
6. Jugadores que participaron.
7. Posición general y posición/rol detallado.
8. Minutos, goles, asistencias, tarjetas y estadísticas adicionales.
9. Incidentes del partido.
10. Puntuación calculada y desglose.

La prueba será válida solo si todos esos datos se pueden guardar y consultar desde Supabase sin leer SQLite.

## 7. Decisión provisional de diseño

Hasta completar la prueba de extracción, la propuesta provisional es:

- `players`: catálogo fantasy estable usado por plantillas y mercado.
- `sofascore_players`: catálogo externo de SofaScore, con el identificador externo.
- `player_mappings`: tabla de relación entre ambos catálogos si los identificadores no coinciden.
- `sofascore_matchdays`: una fila por temporada y jornada.
- `sofascore_match_events`: una fila por partido, enlazada a `sofascore_matchdays`.
- `jugador_stats`: una fila por jugador y partido, con jornada y temporada derivadas del partido.
- Columnas numéricas para las estadísticas que puntúan.
- `stats_json` para guardar la respuesta original de SofaScore y poder auditarla.
- `position` para la posición general y `role` para el rol detallado.

Esta propuesta no se debe aplicar todavía. Primero hay que confirmar que SofaScore devuelve todos los campos necesarios.

## 8. Próxima acción exacta

La siguiente acción será revisar el extractor real y hacer una prueba de lectura de una jornada, sin insertar datos. El resultado se anotará aquí con los campos que realmente devuelve. Solo después se decidirá la estructura final de `jugador_stats` y de las tablas de partidos y jornadas.

## 9. Resultado de la prueba de extracción con datos conservados

La consulta directa a la API pública de SofaScore devolvió `403 Forbidden`, por lo que no se hizo ninguna descarga nueva. Como alternativa segura, se revisó el JSON histórico que el proyecto conserva en:

`pruebas_sofascore/output/26-27/estadisticas_completas_todos_jugadores.json`

El archivo contiene:

- 2.087 registros.
- 51 partidos distintos.
- Temporada `97268`.
- Jornadas 1 a 6.
- Identificador de partido (`evento_id`).
- Identificador de jugador (`jugador_id`).
- Equipos local y visitante.
- Fecha Unix del partido.
- Jornada (`ronda`).
- Estado y marcador.
- Posición usada en el partido (`G`, `D`, `M`, `F`).
- Titularidad y suplencia.
- Rating.
- Objeto `estadisticas` con datos detallados.
- Campo `raw` con la respuesta original del jugador.

### Estadísticas que sí aparecen en el JSON

El archivo contiene, entre otros, minutos, goles, asistencias, pases clave, entradas, intercepciones, despejes, recuperaciones, paradas, penaltis, autogoles, faltas, tiros a puerta, duelos aéreos y errores.

La presencia no es igual en todas las filas porque SofaScore solo devuelve algunas estadísticas cuando tienen sentido para el jugador. Eso no debe convertirse automáticamente en error: el valor ausente debe interpretarse de acuerdo con la fuente y la regla de puntuación.

### Hallazgo decisivo

Los 2.087 registros del JSON coinciden con la cantidad de filas de la temporada `97268` en Supabase. Sin embargo, la migración solo copió identificadores, jornada, temporada y rating hacia `jugador_stats`. No copió el objeto `estadisticas` ni las columnas derivadas.

Por eso Supabase tiene ahora filas identificables pero con `stats_json={}` y con las estadísticas individuales vacías. La información detallada sí existía en el proyecto, pero se perdió durante la migración lógica, no necesariamente durante la extracción original.

### Límites encontrados

- Las posiciones del archivo solo son generales (`G=211`, `D=699`, `M=742`, `F=435`); no aparecen de forma fiable roles como extremo, lateral o delantero centro.
- En 220 registros la posición usada en el partido no coincide con la posición del jugador dentro del campo original guardado en `raw`. Hay que decidir cuál se utiliza para puntuar.
- La llamada actual a la API devuelve `403`, así que no se ha confirmado que el extractor pueda obtener hoy los mismos datos sin ajustar sus peticiones o límites.
- Este JSON solo cubre 6 jornadas de `97268`; no resuelve por sí solo la temporada completa de 38 jornadas `77559`.

### Decisión provisional actualizada

La fuente histórica JSON es la mejor candidata para recuperar la temporada parcial `97268`, pero no debe cargarse directamente. Primero hay que convertir una única jornada de prueba a la estructura definitiva y verificar que el cálculo de puntos coincide con las reglas.

## 10. Comparación entre el extractor y el motor de puntuación

La prueba de lectura también ha descubierto que el extractor oficial actual no transforma el mismo formato que utilizó el extractor histórico:

| Necesidad | JSON histórico | `auto_sync.py` actual | Resultado |
|---|---|---|---|
| Obtener jugadores | `/event/{id}/lineups`, dentro de `home.players` y `away.players` | `/match/{id}/statistics`, espera otra estructura | Debe confirmarse cuál endpoint será oficial |
| Estadísticas | Dentro de `jugador.statistics` y también en `estadisticas` | Lee campos directamente del objeto `player` | Puede obtener muchos ceros |
| Asistencias | `goalAssist` | Busca `assists` | No coincide el nombre |
| Minutos | `minutesPlayed` | Busca `minutesPlayed` | Coincide si la respuesta tiene ese nivel |
| Tiros a puerta | `onTargetScoringAttempt` | Busca `shotsOnTarget` | No coincide el nombre |
| Entradas | `wonTackle` / `totalTackle` | Busca `tacklesWon` | No coincide el nombre |
| Intercepciones | `interceptionWon` | Busca `interceptions` | No coincide el nombre |
| Despejes | `totalClearance` | Busca `clearances` | No coincide el nombre |
| Paradas | `saves` | Busca `saves` | Coincide en principio |
| Duelos aéreos | `aerialWon` | Busca `aerialsWon` | No coincide el nombre |
| Autogoles | `ownGoals` | Busca `ownGoals` | Coincide en principio |
| Faltas | `fouls` | Busca `foulsCommitted` | No coincide el nombre |
| Penalti parado | `penaltySave` | Busca `penaltiesSaved` | No coincide el nombre |

La conclusión es que aunque se arreglaran las tablas de Supabase, el sincronizador actual podría guardar estadísticas vacías o incompletas porque no está traduciendo los nombres reales de SofaScore al modelo de puntuación.

Antes de programar la carga definitiva hay que crear un traductor único:

`respuesta SofaScore → campos normalizados → cálculo de puntos → registro Supabase`

Ese traductor debe tener tests con el JSON histórico, sin realizar llamadas externas.


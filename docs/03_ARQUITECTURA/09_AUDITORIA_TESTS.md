# Auditoría de tests

**Fecha:** 2026-11-07  
**Estado:** revisión realizada; no se han modificado tests ni código.

## 1. Resumen

El proyecto tiene tests, pero están repartidos entre el frontend oficial, un test manual del backend y copias históricas dentro de carpetas antiguas. No existe todavía una batería de tests del backend oficial que compruebe el flujo real `endpoint → Supabase → puntuación`.

## 2. Tests del frontend oficial

En `frontend/` hay cuatro archivos de test con aproximadamente 63 casos:

- `frontend/app/page.test.tsx`: 9 casos.
- `frontend/app/mercado/page.test.tsx`: 14 casos.
- `frontend/components/PlayerCard/PlayerCard.test.tsx`: 5 casos.
- `frontend/lib/api.test.ts`: 35 casos.

Cubren principalmente renderizado de pantallas, filtros, botones, llamadas simuladas a la API y formatos de respuesta. No prueban que el backend real responda ni que Supabase guarde correctamente los datos.

### Resultado de ejecución

Se intentó ejecutar `npm test -- --runInBand` dentro de `frontend/`.

Resultado: no se pudo iniciar porque el comando `jest` no está disponible en ese entorno. Aunque existe una carpeta `node_modules`, no existe el ejecutable local de Jest. Además, `frontend/` no tiene `package-lock.json`, por lo que no queda fijada una instalación reproducible de dependencias.

## 3. Test del backend oficial

El backend oficial solo contiene `backend/complete_test.py` como prueba principal. Es un script manual, no una suite normal de `pytest`.

Comprueba seis cosas previstas:

1. Conexión HTTP con Supabase.
2. Conexión con SofaScore.
3. Cálculo de puntos.
4. Sincronización en vivo.
5. Registro de endpoints.
6. Lectura de una tabla de estadísticas.

### Problemas encontrados en `complete_test.py`

- Consulta columnas antiguas de `jugador_stats`: `fantasy_points` y `match_id`, que no coinciden con la tabla real (`puntos`, `matchday`, `temporada_id`, `stats_json`).
- Ejecuta `live_scoring_sync`, que también espera la estructura antigua y partidos con `evento_id` rellenado.
- La parte de esquema consulta `sqlite_master`, aunque el objetivo del test dice comprobar Supabase.
- El resumen final usa las claves `✅` y `❌`, pero el diccionario inicial tiene `PASS` y `FAIL`. El resumen fallaría incluso después de completar las pruebas.
- No comprueba que los puntos guardados correspondan a estadísticas reales.
- No comprueba que una jornada, un partido y una estadística estén correctamente relacionados.
- No prueba autenticación, mercado, plantillas, ofertas, transacciones ni cierre de jornadas contra la base real.

## 4. Tests históricos

Hay copias de tests en `gurutze_fantasy_web/archiv_antiguos/`, `gurutze_fantasy_web/tests/` y `pruebas_sofascore/`. Son útiles como referencia, pero no deben considerarse tests oficiales mientras sigan dependiendo de copias antiguas del proyecto.

El test histórico de `scoring_engine.py` no pudo ni siquiera recopilarse: falla porque su copia de `scoring_engine.py` importa un `fantasy_config` que no existe en esa carpeta.

También hay muchos scripts de investigación manual (`test_api.py`, `test_yamal.py`, `test_raw.py`, etc.) que parecen pruebas puntuales o consultas, no una validación automática repetible.

## 5. Script incompleto

El archivo raíz `test_simulation.py` contiene únicamente imports y la descripción del flujo. No llega a insertar datos, ejecutar la simulación ni limpiar registros. Por tanto, no es una prueba ejecutable completa.

## 6. Conclusión

Los tests actuales dan una falsa sensación de cobertura porque prueban varias pantallas del frontend y contienen lógica de puntuación histórica, pero no verifican el sistema que queremos tener.

La carencia más importante es la ausencia de tests de integración para:

- conexión real del backend con Supabase;
- lectura y escritura con el esquema definitivo;
- sincronización de partidos y jornadas;
- estadísticas reales de jugadores;
- cálculo y almacenamiento de puntos;
- funcionamiento de endpoints críticos.

Antes de limpiar archivos o borrar copias históricas conviene conservar los tests como referencia, pero después habrá que crear una suite oficial dentro de `backend/` y otra instalación reproducible para `frontend/`.

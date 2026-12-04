# Plan de acción para unificar Gurutze Fantasy

**Fecha:** 2026-11-07  
**Objetivo:** frontend en Vercel, backend responsable de la lógica en PythonAnywhere y Supabase como única fuente oficial de datos.

## Estado actual en una frase

Hay bastante funcionalidad construida, pero el proyecto tiene tres versiones incompatibles de los datos: el esquema real de Supabase, el esquema SQL declarado en el backend y varias bases SQLite históricas.

## Reglas del plan

- El frontend no se modifica durante la primera fase.
- No se borra ninguna carpeta, base ni script hasta superar el punto de control.
- Supabase será la única base oficial de producción.
- SQLite se conservará temporalmente solo como fuente de comparación y recuperación.
- Cada cambio de estructura se hará mediante una migración explicada y verificable.
- Los tests se ejecutarán contra una base de pruebas separada, nunca contra los datos reales.

## Prioridad 0: proteger y congelar el estado

1. Cambiar la contraseña de PostgreSQL que aparece expuesta en los scripts.
2. Generar un `JWT_SECRET` nuevo y largo en PythonAnywhere.
3. Revisar las claves de Supabase y dejar su uso únicamente en variables de entorno.
4. Hacer una copia de seguridad de los datos actuales de Supabase.
5. No ejecutar `fix_images_stats.py` ni ningún script con `DELETE`.

## Prioridad 1: decidir el contrato oficial de datos

1. Elegir el identificador oficial de temporada.
2. Confirmar si `77559` es la temporada completa histórica y si `97268` es la temporada `LaLiga 26/27` parcial.
3. Definir un único modelo para partidos:
   - identificador del partido;
   - temporada;
   - jornada;
   - fecha;
   - equipos;
   - estado.
4. Definir un único modelo para estadísticas:
   - jugador;
   - partido;
   - jornada;
   - temporada;
   - posición general;
   - rol detallado;
   - estadísticas numéricas;
   - puntos fantasy.
5. Decidir si se conservan columnas numéricas, `stats_json` o ambas. La recomendación es conservar columnas numéricas para consultas y un JSON original para trazabilidad.

## Prioridad 2: corregir Supabase antes del backend

1. Crear la definición SQL oficial basada en las tablas existentes, no en el archivo antiguo.
2. Añadir claves únicas y relaciones necesarias para evitar duplicados.
3. Rellenar correctamente partidos, jornadas y temporadas.
4. Separar claramente `players` como catálogo fantasy y `sofascore_players` como catálogo externo, o unificarlos si se decide que solo debe existir uno.
5. Recuperar las estadísticas reales desde la mejor fuente local identificada, validando primero una jornada de prueba.
6. Resolver los 6.103 registros de `jugador_stats` sin correspondencia y los 284 jugadores sin catálogo.
7. Validar posiciones y roles antes de recalcular puntos.
8. Revisar las políticas RLS de Supabase.

## Prioridad 3: convertir el backend en la única puerta de acceso

1. Sustituir las lecturas directas de SQLite en `fantasy_services.py` y `server_fantasy.py`.
2. Eliminar la dependencia del wrapper incompleto o rehacerlo correctamente para PostgreSQL.
3. Reemplazar SQL específico de SQLite (`INSERT OR REPLACE`, `INSERT OR IGNORE`, `PRAGMA`, `lastrowid`).
4. Elegir un solo motor de puntuación.
5. Hacer que `auto_sync.py` escriba exactamente el esquema oficial.
6. Reemplazar el `sofa_auto_update.py` vacío por un proceso real o dejar toda la sincronización en un único cron controlado.
7. Hacer que `/health` compruebe Supabase y no dependa de rutas locales.
8. Proteger las rutas administrativas con un rol real.

## Prioridad 4: pruebas y despliegue

1. Crear una suite oficial de tests del backend.
2. Añadir tests de integración contra una base de pruebas.
3. Corregir `complete_test.py` o sustituirlo por pytest.
4. Reparar la instalación de Jest y crear un `package-lock.json` en el frontend cuando se decida tocar esa parte.
5. Probar el flujo completo:
   `registro → liga → plantilla → mercado → jornada → sincronización → puntuación → clasificación`.
6. Actualizar WSGI, cron y documentación para que solo apunten al repositorio oficial.

## Punto de control antes de limpiar

No se podrá borrar ni mover `pruebas_sofascore/`, `gurutze_fantasy_web/`, `fanty/` ni ninguna base SQLite hasta que se cumplan todas estas condiciones:

- Supabase tiene copia de seguridad.
- El esquema oficial está aprobado.
- El backend lee y escribe Supabase sin SQLite.
- La sincronización funciona con una jornada real.
- Las estadísticas y posiciones están validadas.
- Los tests principales pasan.
- Se ha hecho una comprobación final de rutas y archivos duplicados.

## Primer trabajo recomendado

El primer cambio técnico debería ser preparar una matriz definitiva de columnas y relaciones para `temporadas`, `sofascore_match_events`, `sofascore_matchdays`, `sofascore_players`, `players` y `jugador_stats`. No conviene empezar arreglando endpoints o borrando archivos hasta completar esa matriz.

## Arquitectura de sincronización por frecuencia

La sincronización no debe tratar todas las tablas igual. El objetivo será reducir peticiones y actualizar cada tipo de dato con la frecuencia que necesita.

### Nivel rápido: partidos y puntuación

Durante las horas en las que hay partidos se actualizarán únicamente:

- estado de los partidos de la jornada activa;
- marcador y fecha de finalización;
- alineaciones y jugadores que participan;
- estadísticas individuales;
- incidentes que afectan a la puntuación;
- puntos fantasy calculados.

Este proceso podrá ejecutarse cada 10-15 minutos, pero solo consultará los identificadores de los partidos que estén jugando o que hayan terminado recientemente. La petición de estadísticas se hará por partido, no por todos los jugadores ni por toda la temporada.

Cuando un partido termine, el backend repetirá la consulta varias veces con una espera progresiva hasta que las estadísticas estén completas. Después calculará la puntuación final una sola vez, marcará el partido como procesado y dejará de pedirlo.

Si SofaScore no devuelve todos los datos después de varios intentos, el partido quedará marcado como pendiente de revisión y no se dará por definitiva una puntuación incompleta sin dejar constancia.

### Nivel medio: calendario

El calendario de próximas jornadas se actualizará aproximadamente dos veces por semana y también cuando se detecte una jornada nueva. Su trabajo será guardar partidos, fechas, equipos, jornada y estado inicial.

### Nivel lento: catálogo deportivo

Jugadores, equipos y posiciones generales se actualizarán aproximadamente cada cuatro días. No se seguirá el mercado de fichajes real como un proceso independiente. Si aparece una alta o baja de equipo, quedará recogida en la siguiente actualización normal.

El valor de mercado fantasy será independiente del valor real de SofaScore. El juego calculará su propio valor y podrá variarlo diariamente según sus reglas internas. El valor de SofaScore, si se conserva, será únicamente un dato externo de referencia y no sobrescribirá el valor fantasy.

### Nivel lento: imágenes

Fotos de jugadores y escudos de equipos se revisarán semanalmente o solo cuando falte una imagen. No deben descargarse en cada actualización de puntuaciones.

### Nivel de mantenimiento

Las tareas de limpieza, comprobación de datos, contratos, mercado fantasy y generación del Supertablón se ejecutarán por separado, normalmente una vez al día. No deben mezclarse con las peticiones rápidas de SofaScore.

### Regla común

Todos los niveles deben registrar sus ejecuciones en `cron_runs`, respetar límites de peticiones, evitar repetir datos ya completos y poder reintentarse sin duplicar registros.

La recomendación provisional es mantener varios módulos especializados, pero compartir una única capa de conexión, límites, registro y normalización. Separar responsabilidades no significa duplicar la lógica de acceso a SofaScore.

## Nuevo espacio de trabajo

Se crea `fantasy final/` como proyecto limpio de reconstrucción dentro de `app fantasy`.

Su estructura inicial será:

- `fantasy final/backend/`: API, lógica, sincronización y acceso a Supabase.
- `fantasy final/frontend/`: aplicación web para Vercel.
- `fantasy final/database/`: esquema y migraciones de Supabase.
- `fantasy final/tests/`: tests unitarios, de integración, sincronización, API y flujo completo.
- `fantasy final/docs/`: documentación específica del proyecto final.

Los archivos antiguos no se copiarán automáticamente. Se incorporarán uno a uno después de comprobar sus dependencias y adaptarlos al modelo definitivo.

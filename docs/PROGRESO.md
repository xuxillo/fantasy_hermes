# Progreso del proyecto — Gurutze Fantasy (fantasy nemo)

**Propósito:** diario de trabajo compartido. Cada sesión de desarrollo se anota aquí lo que se ha hecho, lo que falta y las decisiones tomadas.  
**Regla:** nunca borrar entradas antiguas; añadir siempre al final con fecha.

---

## Estado actual (resumen de lo ya hecho)

Esta sección se rellena con la información de los documentos existentes y se va actualizando.

### ✅ Completado (según `CAMBIOS_REALIZADOS.md`, `RECONSTRUCCION_FASE_1.md` y `DUDAS_PENDIENTES.md`)

- Estructura del proyecto final organizada: `backend/`, `frontend/`, `database/`, `tests/`, `docs/`.
- Backend conectado a Supabase (esquema `fantasy_final`), 25 tablas detectadas, sin fallback silencioso a SQLite.
- `fantasy_db.py` limpia: solo conexión Supabase, transacciones, códigos de invitación y hash PBKDF2.
- `auto_sync.py` usa `scoring_engine.py` para el cálculo de puntos.
- Estadísticas extraídas de alineaciones de SofaScore (`/event/{id}/lineups`).
- IDs internos del juego separados de IDs externos de SofaScore.
- Sincronizador semanal actualiza equipos, jugadores y referencias de imágenes.
- Sincronizador live/nocturno calcula portería a cero solo para POR/DEF con ≥ 60 minutos.
- Consultas de valor de mercado usan `fantasy_market_value`.
- Endpoint de clasificación corregido: `/unique-tournament/8/season/97268/standings/total`.
- Transporte de SofaScore adaptado con `curl_cffi` (huella de navegador, pausas, aborto ante 403).
- Backend registra ~60 rutas y `/health` responde 200.
- Documentación reunida en `docs/` (canon, diseño, arquitectura, dudas pendientes).

---

## 🔲 Hoja de ruta paso a paso (orden obligatorio)

**Regla de oro:** no pasar al paso N+1 hasta que el paso N esté 100% cerrado y verificado.

---

### Paso 1 — Base de datos en Supabase (fundamento)

Sin esto nada funciona, porque el backend ya no usa SQLite.

- [x] 1.1 Ejecutar el SQL del esquema en Supabase.
- [x] 1.2 Verificar que se crean las 25 tablas y que las columnas críticas existen (`temporada_id`, `match_id`, `fantasy_market_value`, `mvp_player_id`, etc.).
- [x] 1.3 Configurar las políticas RLS (Row Level Security) de Supabase.
- [x] 1.4 Cargar la temporada activa (ID 97268) en Supabase — sin esto no se pueden crear ligas.
- [x] 1.5 Verificar que el backend se conecta a Supabase y detecta las tablas.

**Criterio de cierre del Paso 1:** El backend hace `/health` y responde `200` con `supabase_configured = True`, y puedes consultar tablas desde el backend. ✅ **CUMPLIDO**

---

### Paso 2 — Backend: conexión y rutas básicas

El backend es el cerebro; el frontend depende de él.

- [x] 2.1 Resolver el problema de Python local migrando de PythonAnywhere a Railway (PythonAnywhere free tier bloquea puertos PostgreSQL 5432/6543).
- [x] 2.2 Probar todas las rutas del backend con la base de datos real de Supabase (no fallbacks locales).
- [x] 2.3 Verificar autenticación JWT, registro, login, creación de ligas.
- [x] 2.4 Verificar operaciones de mercado, ofertas y administración.
- [x] 2.5 Rotar credenciales expuestas (JWT_SECRET, claves de Supabase) antes del despliegue final.

**Criterio de cierre del Paso 2:** Puedes crear un usuario, crear una liga y consultar endpoints autenticados contra Supabase real. ✅ **CUMPLIDO**

---

### Paso 3 — Sincronización de datos deportivos (SofaScore o alternativa)

Sin datos de jugadores y partidos, el juego está vacío.

- [ ] 3.1 Resolver el bloqueo `403` de SofaScore desde la IP local (probar desde PythonAnywhere o cambiar de proveedor: API-Football, TheSportsDB, etc.).
- [ ] 3.2 Sincronizar catálogo de jugadores, equipos y referencias de imágenes.
- [ ] 3.3 Sincronizar calendario y partidos de la temporada activa.
- [ ] 3.4 Probar el cálculo de puntuación con datos reales de alineaciones (`/event/{id}/lineups`).
- [ ] 3.5 Configurar el sincronizador automático (cron) con las frecuencias definidas.

**Criterio de cierre del Paso 3:** Hay jugadores, equipos y partidos en Supabase, y el scoring calcula puntos con datos reales.

---

### Paso 4 — Backend: lógica completa del juego

Ahora que hay datos, hay que terminar la lógica de negocio.

- [ ] 4.1 Probar flujo completo: registro → liga → plantilla → mercado → pujas → ofertas → scoring → clasificación.
- [ ] 4.2 Verificar las 3 reglas de cambios por jornada, capitán (+2), portería a cero, etc.
- [ ] 4.3 Implementar el mantenimiento nocturno y el cierre automático de jornadas.
- [ ] 4.4 Verificar que el backend ya no tiene fallbacks locales a SQLite (debe fallar visible si Supabase no responde).

**Criterio de cierre del Paso 4:** Puedes jugar una jornada completa: alinear, puntuar y ver clasificación.

---

### Paso 5 — Frontend: conexión y pulido (último paso de desarrollo)

El frontend es la cara, pero depende de que el backend y los datos ya funcionen.

- [ ] 5.1 Sustituir `mockTeam.ts` por datos reales del backend en la pantalla de equipo.
- [ ] 5.2 Conectar el frontend con el backend de PythonAnywhere/Vercel (no localhost).
- [ ] 5.3 Decidir e implementar (o retirar) los componentes vacíos: `JugadorOnce`, `Portero`.
- [ ] 5.4 Definir y aplicar la autenticación definitiva para eventos en tiempo real (token en URL).
- [ ] 5.5 Probar el frontend desplegado en Vercel contra el backend de PythonAnywhere.

**Criterio de cierre del Paso 5:** El frontend en Vercel funciona completamente con el backend real.

---

### Paso 6 — Despliegue final y cierre

- [ ] 6.1 Desplegar backend en PythonAnywhere con variables de entorno correctas.
- [ ] 6.2 Desplegar frontend en Vercel.
- [ ] 6.3 Pruebas end-to-end: registro, liga, mercado, scoring desde navegador real.
- [ ] 6.4 Revisión final antes de borrar o archivar carpetas antiguas (`pruebas_sofascore/`, `gurutze_fantasy_web/`, etc.).
- [ ] 6.5 Marcar el proyecto como listo para producción.

**Criterio de cierre del Paso 6:** Un amigo puede registrarse, crear una liga y jugar sin que tú intervenga manualmente.


---

### [Fecha de inicio] — Inicio del uso del archivo de progreso

**Hecho:**
- Creado archivo `progreso.md` con hoja de ruta ordenada (6 pasos).
- Actualizado `.agents/AGENTS.md` con contexto del proyecto y reglas de trabajo.

**Pendiente:**
- Empezar Paso 1: Base de datos en Supabase.

**Decisiones tomadas:**
- Seguir el orden estricto de los 6 pasos; no pasar al siguiente sin cerrar el anterior.
- No usar carpetas antiguas (`pruebas_sofascore/`, `gurutze_fantasy_web/`).
- Probar en PythonAnywhere y Vercel, no en local.

**Dudas nuevas / pendientes:**
- Ninguna por ahora.
---

### ¿Por qué este orden?

1. **Primero Supabase** porque el backend nuevo exige PostgreSQL y no tiene fallback silencioso a SQLite.
2. **Luego el backend** porque el frontend solo es una ventana; sin API no puede hacer nada.
3. **Luego los datos** porque sin jugadores y partidos no hay fantasy.
4. **Luego la lógica completa** porque los datos sueltos no son juego.
5. **El frontend al final** porque es lo que el usuario ve, pero es inútil si detrás no funciona nada.
6. **Despliegue al final** porque no tiene sentido subir algo que no está probado paso a paso.

---

## ❓ Dudas abiertas (no inventar respuestas)

Copiado de `DUDAS_PENDIENTES.md`. Cada punto queda abierto hasta comprobarlo o decidirlo expresamente.

- ¿Cómo superar el `403` de SofaScore?
- ¿Cuál es el identificador oficial de temporada?
- ¿Qué endpoint devuelve calendario y cuál devuelve alineaciones/estadísticas?
- ¿Existe fuente fiable de roles detallados?
- ¿Qué hacer si SofaScore no devuelve una estadística de un jugador?
- ¿Usar columna directa o `player_mappings` entre `players` y `sofascore_players`?
- ¿Esquema Supabase separado o tablas temporales?
- ¿Cuáles son las políticas RLS definitivas?
- ¿Se guarda historial del valor fantasy diario?
- ¿Qué proveedor usar si SofaScore sigue bloqueado (API-Football, TheSportsDB, Sportmonks)?

---

## 📓 Registro de sesiones (diario de trabajo)

Añadir cada sesión al final con este formato:

### [Fecha] — [Resumen breve de la sesión]

**Hecho:**
- Tarea 1
- Tarea 2

**Pendiente:**
- Tarea 3
- Tarea 4

**Decisiones tomadas:**
- Decisión 1
- Decisión 2

**Dudas nuevas / pendientes:**
- Dudas 1
- Dudas 2

---

*Primera entrada pendiente: escribir aquí cuando terminéis la primera sesión de trabajo usando este archivo.*

---

### 21/11/2026 — Migración completa a Railway y conexión a Supabase real

**Hecho:**
- Ejecutado el esquema SQL completo (25 tablas) en Supabase proyecto `iyabirkdmqzheiemkhvc` (región eu-west-1).
- Configuradas políticas RLS y cargada temporada activa (ID 97268).
- **Abandonado PythonAnywhere** (plan free bloquea puertos 5432/6543 → imposible conexión PostgreSQL).
- **Migración a Railway** (free tier, permite outbound PostgreSQL):
  - Creados `railway.json` (NIXPACKS + start command), `Procfile`, `.python-version` (3.11).
  - Subidos a GitHub repo `xuxillo/backend_fanta` (carpeta `fantasy nemo/backend`).
  - Configurado Root Directory en Railway a `fantasy nemo/backend`.
- Configuradas variables de entorno en Railway:
  - `SUPABASE_URL`, `SUPABASE_KEY`, `DB_PASSWORD` (nueva generada en Supabase)
  - `SUPABASE_DB_HOST=aws-1-eu-west-1.pooler.supabase.com` (pooler Supabase)
  - `SUPABASE_DB_PORT=5432`, `SUPABASE_DB_USER=postgres.iyabirkdmqzheiemkhvc`
  - `SUPABASE_DB_NAME=postgres`, `SUPABASE_DB_SCHEMA=fantasy_final`
  - `JWT_SECRET` rotado.
- Deploy exitoso en Railway: `/health` responde **200 OK** con `supabase_configured: true`.
- Verificado que el backend usa conexión real a Supabase (sin fallback a SQLite).

**Pendiente:**
- Probar registro de usuario real contra Supabase (`/auth/register`).
- Actualizar Vercel (frontend) para apuntar al nuevo backend de Railway.
- Probar flujo completo: registro → login → crear liga → mercado.

**Decisiones tomadas:**
- Migrar de PythonAnywhere a Railway por bloqueo de puertos PostgreSQL en plan free.
- Usar connection pooler de Supabase (`aws-1-eu-west-1.pooler.supabase.com:5432`) con usuario `postgres.<project-ref>`.
- Mantener `supabase_wrapper.py` actualizado con fallback pooler → directo.
- Rotar `JWT_SECRET` y `DB_PASSWORD` antes de producción.

**Dudas nuevas / pendientes:**
- Verificar que el módulo `extraer_imagenes_incidentes` (warning en logs) no sea crítico; añadir a requirements si hace falta.
- Confirmar que el frontend en Vercel funciona contra el nuevo backend Railway tras actualizar la URL.

---

### 21/11/2026 — Frontend de Vercel apuntando al backend de Railway

**Hecho:**
- Configurada variable de entorno en Vercel (`NEXT_PUBLIC_BACKEND_URL` → `https://backendfanta-production.up.railway.app`). El despliegue `frontend-fanta.vercel.app` ya enruta `/api/fantasy/*` hacia Railway (verificado en `/api/fantasy/health`: responde 200 con `supabase_configured: true`). PythonAnywhere queda abandonado (da 500 en `/health`).

**Pendiente:**
- Probar registro de usuario real contra Supabase (`/auth/register`).
- Probar flujo completo: registro → login → crear liga → mercado → scoring.

**Decisiones tomadas:**
- Priorizar `NEXT_PUBLIC_BACKEND_URL` en Vercel en vez del fallback por defecto (`xuxillo.pythonanywhere.com`).

**Dudas nuevas / pendientes:**
**Dudas nuevas / pendientes:**
- Ninguna por ahora.

---

### 21/11/2026 — Scripts de pobla desde API-Football (punto de partida)

**Hecho:**
- Creados `database/scripts/config.py` (config: Supabase + API-Football).
- Creado `database/scripts/01_poblar_equipos_jugadores.py` (pobla equipos, jugadores, fotos en tablas `sofascore_*` + `imagenes_*`).
- Creado `database/scripts/02_poblar_fixtures.py` (pobla fixtures/calendario en `sofascore_match_events`).

**Pendiente:**
- Conseguir API key de RapidAPI (API-Football) y setearla en entorno.
- Ejecutar script 01 para poblar equipos/jugadores/fotos.
- Ejecutar script 02 para poblar fixtures.
- Crear script 03 (stats por partido) para cuando haya partidos jugados.

**Decisiones tomadas:**
- Scripts en `database/scripts/` (no en backend, para no liar Railway).
- Usar tablas `sofascore_*` ya existentes en Supabase (con IDs de API-Football) para no romper backend/frontend.
- Renombrado a nombres `api_football_*` queda como mejora futura (requeriría migración + update de backend).

**Dudas nuevas / pendientes:**
- Confirmar naming de temporada en API-Football (season=2026 vs 2027).
- Limitación API-Football gratis: 100 req/día (el plan stats por partido puede agotarse con muchos partidos).
- Ninguna por ahora.


---

### 30/11/2026 — Correccion del cliente del descargador nuevo y prueba de cinco partidos

**Hecho:**
- Corregido `_ssc_ref/sofascore_scraper/client/profiles.py`: se utilizan los perfiles preferidos que soporte la biblioteca instalada, sin exigir tres perfiles Chrome. Solo se usa la lista antigua si no hay perfiles preferidos compatibles.
- Añadidas tres comprobaciones de regresion y adaptadas las comprobaciones antiguas que exigian Chrome o un minimo arbitrario de perfiles.
- Pruebas del cliente: **22 superadas**, con dos avisos de compatibilidad del bucle de eventos de Windows, sin fallos.
- Prueba real del descargador completo, sin sustituir la seleccion de perfiles en memoria: **5 partidos descargados, 0 fallidos**, en una carpeta temporal separada.
- Partidos: Alaves–Villarreal (16416290), Deportivo de A Coruña–Valencia (16416291), Levante–Racing (16421127), Betis–Rayo (16421120) y Real Sociedad–Villarreal (16462672).
- Verificadas fechas, jornadas, nombres, estados y marcadores. Los cuatro terminados incluyen alineaciones e incidencias. El pendiente conserva marcador nulo y no tiene jugadores ni incidencias de partido.
- Segunda ejecucion sobre los mismos cinco partidos: cero errores, los registros existentes se omiten y permanecen exactamente cinco identificadores unicos. Esto verifica ausencia de duplicados; no demuestra la actualizacion futura de estados.
- Sin activar resolucion de verificaciones del proveedor durante las pruebas.
- Comprobadas las huellas de los catalogos originales y de los modulos antiguos revisados: permanecen iguales. No se conecto ni escribio en Supabase; no se modificaron Railway ni Vercel.

**Pendiente:**
- Validar refresco de un partido cuyo estado o estadisticas cambien y la programacion automatica.
- Completar la traduccion de campos al modelo del juego antes de cargar Supabase.
- Mantener el descargador antiguo hasta verificar su sustitucion completa.
- Una muestra correcta no garantiza disponibilidad continua del proveedor.


---

### 01/12/2026 — Refresco de estadisticas e incidencias sin cambios de marcador

**Hecho:**
- El refresco del descargador nuevo vuelve a consultar `statistics`, `lineups` e `incidents` para partidos de futbol en juego o terminados, aunque el marcador no haya cambiado. Se respeta la seleccion de datos configurada.
- Los datos recibidos se guardan sobre el mismo identificador de partido. Repetir datos identicos no duplica partidos ni reescribe los archivos de contenido que no cambian.
- Una consulta fallida conserva su ultima copia valida, pero el resultado del refresco se informa como fallido/incompleto. La planificacion de la siguiente sincronizacion incluye los bloques con error aunque exista una copia anterior valida.
- Añadidas ocho pruebas de regresion y adaptada la prueba anterior que exigia consultar solo el evento.
- Validacion: **134 pruebas superadas** de refresco, planificacion y pipeline. Un aviso de obsolescencia de una dependencia de tests, sin fallos.
- Prueba real aislada con Betis–Rayo (16421120): descarga inicial correcta; se alteraron solo copias temporales de minutos, asistencias, estadisticas de equipo e incidencias; el refresco real recupero los valores del proveedor, conservando el evento/marcador y un unico registro.
- Sin activar resolucion de verificaciones del proveedor durante la prueba real.
- Supabase no se consulto ni modifico. No se modificaron el descargador antiguo, Railway, Vercel ni las descargas originales revisadas (comprobacion por huellas).

**Limites y pendientes:**
- Este cambio corrige el contenido del refresco; no cambia su ventana, frecuencia ni programacion automatica.
- El contador de cambios de marcador/estado mantiene su significado: las correcciones de detalles pueden guardarse sin cambios en ese contador.
- Falta conectar la salida validada con las tablas del juego y completar la traduccion de campos antes de cargar Supabase.


---

### 01/12/2026 — Comprobacion de frecuencia y programacion automatica

**Comprobado, sin activar nada:**
- Configuracion efectiva de la copia local `_ssc_ref`: `schedule.enabled=false`, ninguna tarea definida y ninguna liga en la tabla de seguimientos. No existen `.env`, `sofascore.toml` ni `config/overrides.json` en esta instalacion.
- No se encontraron procesos locales del descargador ni tareas de Windows relacionadas. El historial local tiene cinco sincronizaciones de origen CLI, fechadas el 24/11/2026; no se encontraron ejecuciones de origen scheduler.
- Politica predeterminada de correcciones: al menos 6 horas entre revisiones; ventana de 72 horas desde el inicio del partido. Si la ultima observacion aun era provisional, se permite una ultima revision al cerrar la ventana y despues se consolida.
- Seguimiento en directo: es un servicio distinto (`watch`). Sus valores por defecto son 30 segundos para la lista de partidos y 20 segundos para detalles, pero la lista de detalles esta vacia. Esos valores no implican que haya un servicio activo ni que se descarguen estadisticas de jugadores en directo.
- **160 pruebas superadas** de programador, refresco y planificacion, con un aviso de dependencia de tests sin fallos.
- Simulacion integrada aislada con programador, gestor de tareas, servicio de sincronizacion y pipeline reales, reloj simulado y proveedor ficticio: ninguna consulta antes de 6 horas; al cumplirlas se corrigieron minutos de 80 a 90 y asistencias de 0 a 1 sin cambiar el marcador; repetir el instante no duplico tareas; el intervalo siguiente funciono; tras la revision final de la ventana el partido dejo de generar consultas.
- Pruebas guardadas exclusivamente en carpetas temporales. Descargas originales y descargador antiguo revisados por huellas, sin cambios. No se conecto a Supabase ni se cambiaron Railway o Vercel.

**Conclusion y pendiente:**
- El motor de programacion funciona en pruebas, pero la copia local no tiene actualizacion automatica activa.
- Falta decidir donde se ejecutara continuamente, definir las tareas y ligas y configurar por separado los detalles del seguimiento en directo. No se ha inspeccionado una posible tarea externa independiente en Railway en esta comprobacion.

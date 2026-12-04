# Plan de unificación: Backend + Supabase

**Proyecto:** Gurutze Fantasy  
**Fecha de inicio:** 2026-11-06  
**Estado:** Plan aprobado; todavía no se ha modificado la lógica del backend.  
**Alcance actual:** ordenar el backend y convertir Supabase en la única fuente oficial de datos. El frontend queda fuera de esta fase.

---

## 1. Decisión principal

La arquitectura oficial del proyecto será:

```text
Frontend Next.js / Vercel
              ↓
Backend FastAPI / PythonAnywhere
              ↓
Supabase / PostgreSQL
```

Reglas:

- El frontend solo hablará con el backend.
- El backend será responsable de toda la lógica del juego.
- Supabase será la única fuente oficial de usuarios, ligas, plantillas, mercado, estadísticas y puntuaciones.
- SQLite dejará de utilizarse como base de datos de producción.
- Las bases SQLite podrán conservarse temporalmente como copias de migración, investigación o pruebas aisladas.
- No se modificará el frontend hasta que el backend tenga una base de datos coherente y comprobada.

---

## 2. Situación actual resumida

Actualmente hay varias fuentes de datos y varias versiones del proyecto:

- `frontend/`: frontend actual.
- `backend/`: backend actual que debemos ordenar.
- `gurutze_fantasy_web/`: copia anterior o alternativa.
- `pruebas_sofascore/`: versión histórica con datos y pruebas antiguas.
- `cosas_inservibles/`: archivos retirados o legacy.
- `documentacion/`: documentación funcional y técnica.

Dentro del backend actual:

- `fantasy_db.py` contiene un esquema SQLite y muchas operaciones SQL pensadas para SQLite.
- `fantasy_services.py` contiene gran parte de la lógica del juego, pero depende de `fantasy_db.py` y también abre SQLite directamente para datos de SofaScore.
- `auto_sync.py` escribe datos deportivos en Supabase mediante el cliente oficial.
- `supabase_wrapper.py` intenta hacer compatible PostgreSQL con SQLite, pero no cubre correctamente las operaciones utilizadas por el backend.
- `supabase_schema.sql` no coincide completamente con las columnas que utiliza el código.
- Hay dos motores de puntuación: `auto_sync.py` y `scoring_engine.py`.

---

## 3. Objetivo técnico final

El flujo de datos debe quedar así:

```text
Proveedor deportivo
        ↓
Sincronización de SofaScore
        ↓
Tablas deportivas de Supabase
        ↓
Backend Fantasy
        ↓
Tablas fantasy de Supabase
        ↓
API FastAPI
        ↓
Frontend
```

El backend no debe tener una segunda versión local de los datos fantasy.

La puntuación debe utilizar una sola cadena:

```text
jugador_stats
        ↓
scoring_engine.py
        ↓
matchday_results
        ↓
clasificación y estadísticas del usuario
```

---

## 4. Fases de trabajo

### Fase 0 — Orden y seguridad

Objetivo: saber qué código es oficial y proteger los datos.

Lista:

- [ ] Confirmar que `backend/`, `frontend/` y `documentacion/` son las carpetas oficiales.
- [ ] Marcar `gurutze_fantasy_web/`, `pruebas_sofascore/` y `cosas_inservibles/` como históricos.
- [ ] Hacer una copia de seguridad de Supabase.
- [ ] Rotar las claves que aparecen escritas en el repositorio.
- [ ] Crear un archivo de variables de entorno seguro para desarrollo y producción.
- [ ] No ejecutar scripts de migración o limpieza sin copia de seguridad y revisión previa.

### Fase 1 — Inventario del esquema

Objetivo: definir la estructura PostgreSQL real.

Lista:

- [ ] Comparar `fantasy_db.py` con `supabase_schema.sql`.
- [ ] Anotar todas las tablas utilizadas por el backend.
- [ ] Anotar todas las columnas utilizadas en consultas e inserciones.
- [ ] Añadir al esquema PostgreSQL las columnas necesarias.
- [ ] Definir claves primarias, claves únicas y relaciones.
- [ ] Definir índices para mercado, plantillas, jornadas y estadísticas.
- [ ] Crear un esquema/migración PostgreSQL versionado.

### Fase 2 — Acceso real a Supabase

Objetivo: eliminar la falsa compatibilidad SQLite/PostgreSQL.

Lista:

- [ ] Decidir si el backend usará `psycopg2` directamente o el cliente oficial de Supabase.
- [ ] Eliminar la dependencia de `supabase_wrapper.py` como adaptador SQLite.
- [ ] Sustituir consultas SQLite no compatibles.
- [ ] Sustituir `lastrowid` por inserciones PostgreSQL que devuelvan el identificador creado.
- [ ] Sustituir `INSERT OR REPLACE` y `INSERT OR IGNORE` por `ON CONFLICT`.
- [ ] Revisar las transacciones.
- [ ] Verificar que un error hace rollback correctamente.
- [ ] Probar conexión, lectura, inserción, actualización y borrado controlado.

### Fase 3 — Usuarios, ligas y plantillas

Objetivo: que el núcleo del juego funcione completamente en Supabase.

Lista:

- [ ] Registro y login.
- [ ] Recuperación de contraseña.
- [ ] Crear liga.
- [ ] Unirse mediante invitación.
- [ ] Crear plantilla inicial.
- [ ] Mantener exclusividad de jugadores dentro de la liga.
- [ ] Guardar alineación y capitán.
- [ ] Probar con varios usuarios y varias ligas.

### Fase 4 — Mercado y economía

Objetivo: mover toda la economía a Supabase.

Lista:

- [ ] Mercado diario.
- [ ] Pujas.
- [ ] Resolución de pujas.
- [ ] Ofertas entre usuarios.
- [ ] Aceptar y rechazar ofertas.
- [ ] Contraofertas.
- [ ] Contratos.
- [ ] Presupuesto y descubierto.
- [ ] Transacciones y trazabilidad económica.

### Fase 5 — Datos deportivos y puntuación

Objetivo: que las estadísticas y los puntos procedan de una única fuente.

Lista:

- [ ] Definir el formato definitivo de `jugador_stats`.
- [ ] Guardar estadísticas completas recibidas del proveedor.
- [ ] Guardar posición general y rol detallado.
- [ ] Elegir un único motor de puntuación.
- [ ] Hacer que el cierre de jornada use `jugador_stats` de Supabase.
- [ ] Eliminar la lectura de tablas legacy de SofaScore para puntuar.
- [ ] Guardar desglose y resultado de la puntuación.
- [ ] Probar varios perfiles: portero, central, lateral, medio defensivo, extremo y delantero.

### Fase 6 — Validación final del backend

Objetivo: demostrar que el backend funciona sin SQLite de producción.

Lista:

- [ ] Tests de esquema.
- [ ] Tests de usuarios y ligas.
- [ ] Tests de mercado.
- [ ] Tests de alineaciones.
- [ ] Tests de sincronización.
- [ ] Tests de puntuación.
- [ ] Tests de cierre de jornada.
- [ ] Prueba completa contra Supabase de prueba.
- [ ] Despliegue controlado en PythonAnywhere.
- [ ] Verificación de endpoints desde el frontend sin cambiar el frontend.

---

## 5. Primer trabajo aprobado

El primer trabajo será la **Fase 1: inventario del esquema**.

Antes de tocar la conexión o migrar datos hay que crear una tabla definitiva de correspondencias:

| Elemento | Situación actual | Decisión pendiente |
|---|---|---|
| `users` | Existe en SQLite y Supabase | Mantener en Supabase |
| `leagues` | Falta alinear columnas | Revisar y completar |
| `user_leagues` | Se usa desde muchos servicios | Revisar campos faltantes |
| `players` | Se rellena desde SofaScore | Unificar origen y formato |
| `jugador_stats` | Incompleta para las reglas | Diseñar versión definitiva |
| `matchday_results` | Guarda resultados fantasy | Conectar al motor único |
| `market_players` | Depende de SQLite | Pasar completamente a Supabase |
| `bids` | Tiene migraciones SQLite | Crear esquema PostgreSQL equivalente |
| `user_offers` | Aceptar/rechazar funciona parcialmente | Revisar transacciones |
| `transactions` | Registra movimientos | Convertir en historial fiable |

No se debe comenzar una migración de datos hasta cerrar esta tabla.

---

## 6. Criterio para saber que Supabase está correctamente unificado

Consideraremos terminada la unificación cuando se cumpla todo esto:

- El backend puede arrancar sin depender de una base fantasy SQLite.
- Crear un usuario escribe en Supabase.
- Crear una liga escribe en Supabase.
- La plantilla inicial se guarda en Supabase.
- El mercado se genera y resuelve en Supabase.
- Las ofertas y transacciones se guardan en Supabase.
- `auto_sync.py` y el backend consultan las mismas tablas deportivas.
- El cierre de jornada usa las estadísticas de Supabase.
- Existe un único motor de puntuación.
- Las pruebas pasan contra una base PostgreSQL/Supabase de prueba.
- El frontend sigue funcionando sin cambios.

---

## 7. Regla de trabajo para no volver a desordenar el proyecto

Cada cambio futuro debe indicar:

1. Qué parte del Canon implementa.
2. Qué tabla de Supabase utiliza.
3. Qué endpoint del backend afecta.
4. Qué test lo verifica.
5. Si modifica la arquitectura o solo una función.

No se añadirán nuevas funciones al frontend mientras una función equivalente del backend no tenga una fuente de datos única y una prueba mínima.

---

## 8. Registro de decisiones

### 2026-11-06

- Se decide mantener el frontend sin cambios durante esta etapa.
- Se decide que el backend será responsable de toda la lógica.
- Se decide que Supabase será la única base de datos oficial.
- Se decide trabajar por fases y documentar el progreso en este archivo.
- La siguiente tarea es auditar y cerrar el esquema definitivo de Supabase.


# Plan de limpieza profunda del proyecto

**Fecha:** 2026-11-06  
**Estado:** Fase de inventario y clasificación. No se ha borrado ni movido ningún archivo importante.  
**Objetivo final:** conservar únicamente el código oficial, la documentación, las migraciones, los tests y las copias de seguridad necesarias.

---

## 1. Estructura final deseada

```text
app-fantasy/
├── gfantasy-backend/   # Backend oficial
├── gfweb/              # Frontend oficial
├── documentacion/      # Canon y documentación del proyecto
└── backups/            # Copias controladas, fuera del código activo
```

En el espacio de trabajo actual, las carpetas oficiales equivalentes son:

```text
backend/    → gfantasy-backend
frontend/   → gfweb
```

No se cambiarán todavía los nombres físicos de estas carpetas porque contienen repositorios Git independientes y el despliegue actual puede depender de sus rutas.

---

## 2. Regla de seguridad

Antes de borrar o mover cualquier elemento se debe cumplir lo siguiente:

- Saber exactamente qué archivo se va a tocar.
- Comprobar si está referenciado por código, documentación o despliegue.
- Confirmar si contiene datos que todavía no están en Supabase.
- Mantener una copia recuperable cuando sea importante.
- No borrar bases de datos, imágenes, migraciones ni scripts de sincronización sin revisión.
- No ejecutar scripts que borren tablas o datos durante esta limpieza.

---

## 3. Clasificación de carpetas

### Conservar como código oficial

- `backend/`
- `frontend/`
- `documentacion/`

### Conservar temporalmente para migración o revisión

- `pruebas_sofascore/`: contiene datos, scripts y copias históricas que pueden ser necesarios para completar Supabase.
- `gurutze_fantasy_web/`: contiene otra copia del frontend/backend y debe compararse antes de retirar cualquier archivo que sea más reciente.
- `cosas_inservibles/`: conservar hasta revisar si alguna función antigua contiene lógica que falte en el backend oficial.

### Candidatas a archivo o eliminación posterior

- Builds generados (`.next`, logs y caches).
- Archivos temporales (`output.txt`, `temp_read.txt`, `.tmp_*.py`).
- Copias comprimidas grandes.
- HTML de depuración.
- JSON de pruebas personales.
- Bases SQLite una vez verificado que sus datos están migrados o respaldados.
- Carpetas históricas después de confirmar que no contienen código o datos únicos.

### No borrar sin revisión explícita

- `supabase_schema.sql`.
- Scripts `migrate_to_supabase.py`, `verify_migration.py` y similares.
- `auto_sync.py`.
- `fantasy_config.py`.
- `scoring_engine.py`.
- Bases `sofascore.db` y `fantasy.db` antes de revisar su contenido.
- Imágenes de jugadores y clubes.
- Variables de entorno y configuraciones de despliegue.

---

## 4. Orden de ejecución

### Paso A — Inventario de referencias

- [x] Localizar las carpetas principales.
- [x] Identificar los repositorios Git anidados.
- [x] Identificar los repositorios oficiales actuales.
- [x] Buscar referencias a `pruebas_sofascore/` y `gurutze_fantasy_web/` en scripts y documentación.
- [ ] Confirmar qué archivos se usan en PythonAnywhere y Vercel.

### Paso B — Inventario de datos

- [ ] Revisar las tablas y cantidades de las bases SQLite.
- [ ] Compararlas con las tablas de Supabase.
- [ ] Identificar datos que todavía no estén migrados.
- [ ] Separar datos migrables, datos históricos y datos prescindibles.

### Paso C — Copia de seguridad

- [ ] Crear una copia controlada de las bases y scripts importantes.
- [ ] Guardar un inventario de la copia.
- [ ] No incluir secretos sin proteger.

### Paso D — Limpieza de archivos generados

- [ ] Retirar caches y builds regenerables.
- [ ] Retirar logs antiguos.
- [ ] Retirar temporales.
- [ ] Mantener los logs necesarios para diagnosticar el despliegue.

### Paso E — Archivo de proyectos antiguos

- [ ] Crear una zona histórica fuera del código activo.
- [ ] Mover o archivar las copias antiguas solo después de la verificación.
- [ ] Actualizar la documentación para que nadie vuelva a utilizarlas por error.

### Paso F — Estructura final

- [ ] Dejar claro cuál es el backend oficial.
- [ ] Dejar claro cuál es el frontend oficial.
- [ ] Dejar claro que Supabase es la base oficial.
- [ ] Actualizar las instrucciones de arranque y despliegue.
- [ ] Ejecutar pruebas finales.

---

## 5. Criterio de limpieza terminada

La limpieza se considerará terminada cuando:

- No haya dudas sobre qué código se despliega.
- El backend oficial no dependa de carpetas históricas.
- El frontend oficial no dependa de copias antiguas.
- No haya bases SQLite utilizadas como fuente de producción.
- Los datos necesarios estén en Supabase o en una copia identificada.
- Los archivos temporales y duplicados estén archivados o retirados.
- La documentación apunte solo a las rutas oficiales.
- El proyecto pueda recuperarse desde las copias de seguridad.

---

## 6. Estado actual

Hallazgos del inventario:

- `frontend/` es el repositorio local conectado a `gfweb`.
- `backend/` es el repositorio local conectado a `gfantasy-backend`.
- `pruebas_sofascore/` está conectado a `fanty`, no a `pruebasof`.
- `ARRANCAR_APP.md`, `SETUP.md` e `INICIAR_JUEGO.bat` todavía arrancan el proyecto desde las copias antiguas.
- `backend/migrate_to_supabase.py`, `backend/finish_migration.py`, `backend/fix_temporadas.py`, `backend/fix_images_stats.py` y `backend/inspect_db.py` todavía buscan datos dentro de `pruebas_sofascore/`.
- `gurutze_fantasy_web/` contiene otra copia del backend y del frontend, además de builds, logs y datos locales.
- `cosas_inservibles/` contiene código obsoleto, pero no debe eliminarse hasta comprobar que no contiene lógica útil ausente en `backend/`.

Por ahora solo se ha hecho inventario y documentación. No se han realizado acciones destructivas.

El inventario de referencias está completado. El siguiente trabajo técnico es el **Paso B: inventario de datos**, seguido de la actualización de scripts y documentación para que apunten exclusivamente a `backend/` y `frontend/`. Hasta completar ambos no se debe borrar `pruebas_sofascore/`, `gurutze_fantasy_web/` ni ninguna base de datos.


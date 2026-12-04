# Mapa de organización del proyecto

**Fecha de revisión:** 2026-11-06  
**Estado:** Inventario realizado; no se han movido ni borrado archivos.  
**Objetivo:** identificar la versión oficial antes de unificar el backend con Supabase.

---

## 1. Estructura oficial propuesta

Estas son las carpetas que deben considerarse oficiales para el trabajo actual:

```text
app fantasy/
├── frontend/          # Frontend oficial para Vercel
├── backend/           # Backend oficial para PythonAnywhere
├── documentacion/     # Canon, arquitectura, pantallas y planes
├── imagenes/          # Referencias y materiales del proyecto
└── videos/            # Material audiovisual de referencia
```

### `frontend/`

Repositorio Git: `https://github.com/xuxillo/gfweb.git`

Es el frontend que se debe mantener sin cambios durante la fase de unificación del backend.

Contiene:

- Next.js.
- App Router.
- Componentes React.
- Cliente de API.
- Tipos compartidos del frontend.
- Tests de interfaz.
- Configuración de proxy hacia PythonAnywhere.

### `backend/`

Repositorio Git: `https://github.com/xuxillo/gfantasy-backend.git`

Es el backend que se debe ordenar y convertir en responsable de toda la lógica del juego.

Contiene:

- API FastAPI.
- Servicios de usuarios, ligas, plantillas y mercado.
- Sincronización con SofaScore.
- Motor de puntuación.
- Esquema de Supabase.
- Adaptador WSGI para PythonAnywhere.
- Scripts de migración y verificación.

### `documentacion/`

Es la fuente funcional del proyecto:

- Canon del juego.
- Roadmap.
- Pantallas.
- Arquitectura.
- Flujos.
- Componentes.
- Plan de unificación con Supabase.

---

## 2. Carpetas históricas o no oficiales

### `gurutze_fantasy_web/`

Clasificación: **copia histórica o alternativa**.

Motivos:

- Comparte el repositorio Git del frontend.
- Contiene otra copia del backend y del frontend.
- Tiene una versión diferente de Next.js y React.
- Incluye `archiv_antiguos/`, logs, builds y datos locales.
- La documentación de arranque antigua todavía la utiliza como carpeta frontend.

No debe utilizarse para nuevos cambios ni para decidir cuál es el código actual.

### `pruebas_sofascore/`

Clasificación: **versión histórica de pruebas e investigación**.

Motivos:

- Tiene otro repositorio Git: `https://github.com/xuxillo/fanty.git`.
- Contiene otra copia del backend y del frontend.
- Tiene datos locales, tests antiguos y una versión diferente de Next.js.
- Muchos documentos antiguos indican que esta era la carpeta principal.

Debe conservarse como referencia hasta completar la migración, pero no debe ser la fuente oficial.

### `cosas_inservibles/`

Clasificación: **legacy explícito**.

Contiene servidores obsoletos, servicios antiguos y scripts retirados. No debe utilizarse en producción.

### `fanty/`

Clasificación: **repositorio auxiliar o histórico**.

Su origen coincide con el repositorio utilizado por `pruebas_sofascore/`, pero no contiene el código principal actual.

### `app fantasy/`

Clasificación: **repositorio Git anidado sin función clara dentro del proyecto raíz**.

No se debe modificar ni eliminar hasta comprobar su uso externo.

---

## 3. Archivos de la raíz que necesitan revisión posterior

Estos archivos no deben borrarse todavía, pero tampoco deben considerarse parte del backend oficial:

- `SETUP.md`: contiene instrucciones antiguas basadas en `pruebas_sofascore/`.
- `ARRANCAR_APP.md`: contiene rutas antiguas de arranque.
- `DEPLOYMENT_GUIDE.md`: describe el despliegue actual, pero todavía menciona SQLite.
- `resumen_tareas_app.md`: resumen histórico de trabajo.
- `check_equipo.py`: script auxiliar.
- `debug_equipo.py`: script auxiliar.
- `test_simulation.py`: simulación de estadísticas y Supabase.
- `equipo_response.html`: respuesta guardada para depuración.
- `login.json`: datos de prueba; debe revisarse por seguridad.
- `_vercel_deploy.log`: log de despliegue.
- `output.txt` y `temp_read.txt`: archivos temporales.
- `gurutze_fantasy_web.zip`: copia comprimida histórica.

En una fase posterior se decidirá si se archivan en una carpeta histórica o se eliminan, siempre después de comprobar que no se utilizan.

---

## 4. Situación de los repositorios Git

Actualmente hay varios repositorios anidados:

| Carpeta | Repositorio | Clasificación |
|---|---|---|
| raíz | `app-fantasy.git` | Contenedor del proyecto/documentación |
| `frontend/` | `gfweb.git` | Frontend oficial |
| `backend/` | `gfantasy-backend.git` | Backend oficial |
| `gurutze_fantasy_web/` | `gfweb.git` | Copia histórica del frontend/backend |
| `pruebas_sofascore/` | `fanty.git` | Proyecto histórico de pruebas |
| `fanty/` | `fanty.git` | Repositorio auxiliar |
| `app fantasy/` | `app-fantasy.git` | Repositorio anidado sin aclarar |

Esto explica por qué es fácil confundir qué versión se está editando o desplegando.

Decisión provisional:

- Trabajar en `frontend/` solo si se autoriza una tarea específica de frontend.
- Trabajar en `backend/` para toda la unificación.
- Trabajar en `documentacion/` para registrar decisiones.
- No hacer cambios en los repositorios históricos.

---

## 5. Documentación que debe actualizarse más adelante

Cuando el backend esté unificado, habrá que actualizar:

- `SETUP.md` para dejar de presentar `pruebas_sofascore/` como backend principal.
- `ARRANCAR_APP.md` para usar `backend/` y `frontend/`.
- `DEPLOYMENT_GUIDE.md` para describir Supabase como única base oficial.
- `documentacion/01_PROYECTO/ROADMAP.md` con el estado real.
- `documentacion/05_ARQUITECTURA/01_arquitectura_app.md` con la arquitectura definitiva.
- `documentacion/05_ARQUITECTURA/03_flujos.md` con el flujo único de datos.

No se actualizan todavía porque primero hay que terminar el inventario y cerrar las decisiones de base de datos.

---

## 6. Siguiente paso seguro

El siguiente paso será revisar exclusivamente `backend/` y crear un inventario de:

1. Tablas que utiliza cada módulo.
2. Consultas que todavía dependen de SQLite.
3. Consultas que ya utilizan Supabase.
4. Scripts de migración que deben conservarse.
5. Scripts peligrosos o que no deben ejecutarse de nuevo.

Después de esa revisión se podrá preparar la reorganización física, si fuese necesaria, con copia de seguridad y sin tocar el frontend.


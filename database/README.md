# Base de datos del juego final

Supabase será la única fuente de datos del proyecto final. El backend será el único componente autorizado para leer, transformar y guardar información.

## Estado actual

Todavía no se ha ejecutado ningún cambio en Supabase desde esta carpeta.

El SQL antiguo de `backend/supabase_schema.sql` no se ha copiado como esquema activo porque contiene nombres y relaciones que no coinciden con el modelo comprobado. Se conserva fuera de `fantasy final` hasta completar la comparación.

El modelo objetivo está documentado en:

- `../docs/03_ARQUITECTURA/12_MODELO_DATOS_DEFINITIVO.md`
- `../docs/03_ARQUITECTURA/08_MATRIZ_MIGRACION_SUPABASE.md`

El archivo `001_schema_draft.sql` es el primer borrador basado en ese modelo. Ahora crea el esquema aislado `fantasy_final`, porque las tablas antiguas todavía existen en `public`. Así podemos probar el juego nuevo sin borrar ni modificar los datos anteriores. Todavía requiere revisar nombres, políticas RLS, tablas opcionales y compatibilidad exacta con el backend antes de ejecutarse.

Como el editor estaba devolviendo un error ambiguo al ejecutar todo de una vez, se añadió `002_catalogo_base.sql`. Es el primer bloque pequeño y repetible de instalación; crea únicamente el catálogo deportivo y usa nombres totalmente cualificados (`fantasy_final.tabla`).

El segundo bloque es `003_partidos_estadisticas.sql`. Depende del catálogo y crea partidos, estadísticas normalizadas, JSON original e imágenes.

El tercer bloque es `004_juego_usuarios_mercado.sql`. Crea usuarios, ligas, plantillas, resultados, mercado, pujas, ofertas, transacciones y recordatorios.

El bloque `005_temporada_activa.sql` carga la temporada `97268` (`LaLiga 26/27`) que ya utiliza la configuración del backend. Es necesaria para que el sincronizador pueda relacionar partidos y jugadores con una temporada interna.

El borrador incluye también mercado, pujas, ofertas, transacciones, recordatorios, recuperación de contraseña y Supertablón porque el backend los utiliza. Lesiones e incidentes siguen pendientes de modelo validado.

## Orden previsto

1. Cerrar el modelo y los nombres definitivos.
2. Preparar una migración nueva y revisarla sin ejecutarla.
3. Crear las tablas nuevas dentro del esquema aislado `fantasy_final`.
4. Cargar únicamente datos validados.
5. Probar el backend contra esa zona.
6. Mantener las tablas antiguas como respaldo hasta una comprobación general.

No se borrará ninguna tabla antigua sin avisar y sin una revisión final.

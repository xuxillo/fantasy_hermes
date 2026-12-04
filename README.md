# Gurutze Fantasy — Proyecto final

Este es el nuevo proyecto limpio de Gurutze Fantasy.

## Objetivo

- `backend/`: API, reglas del juego y sincronización.
- `frontend/`: aplicación web para Vercel.
- `database/`: esquema, migraciones y documentación de Supabase.
- `tests/`: pruebas unitarias, de integración y de flujo completo.
- `docs/`: decisiones y documentación técnica del proyecto final.

## Regla de trabajo

Este proyecto no debe copiar archivos antiguos automáticamente. Cada archivo se incorporará después de comprobar que pertenece al diseño final y que no depende de SQLite, rutas históricas o estructuras antiguas.

Supabase será la fuente oficial de datos de producción. El backend será la única puerta de acceso a esos datos.

## Estado

Primera migración de organización completada. Se han copiado el frontend oficial, los módulos de backend seleccionados, los tests unitarios del motor de puntuación y la documentación auditada. Todavía no se han creado tablas nuevas ni se ha modificado Supabase.

La copia de código es una base de migración revisada, no una versión lista para producción: falta ejecutar pruebas con Python y Supabase reales, revisar RLS, validar las respuestas actuales de SofaScore y sustituir el proxy local de imágenes por almacenamiento gestionado.

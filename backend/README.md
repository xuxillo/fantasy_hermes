# Backend

API, autenticación, reglas fantasy, sincronización con SofaScore y acceso a Supabase.

El backend será responsable de toda la lógica. El frontend no accederá directamente a Supabase.
# Backend del juego final

Esta carpeta contiene la primera copia de trabajo del backend oficial de la raíz. Se han trasladado los módulos de servidor, servicios, autenticación, configuración, puntuación y sincronización que todavía pueden servir como material de migración.

## Regla de arquitectura

El backend será el responsable de la lógica del juego. Supabase será la única fuente de datos. El frontend no debe consultar SofaScore ni una base local directamente.

## Revisión de la copia

- No se han copiado bases SQLite, resultados, logs ni carpetas de datos.
- No se ha copiado el archivo `.env` real.
- `.env.example` contiene solo marcadores de posición; hay que rellenarlo únicamente en el entorno de despliegue.
- Se eliminaron de esta copia los valores por defecto de Supabase y JWT; deben existir en las variables de entorno del despliegue.
- Se añadió `requests` a las dependencias porque `auto_sync.py` lo importa.
- `scoring_engine.py` queda identificado como motor de puntuación candidato único.

## Problemas heredados que deben corregirse antes de usar este backend

- `fantasy_services.py` y algunos flujos antiguos todavía leen SQLite; `fantasy_db.py` ya se ha limpiado y solo conecta con Supabase.
- `supabase_wrapper.py` conserva una compatibilidad temporal con el SQL heredado, pero ahora exige Supabase y no permite volver silenciosamente a SQLite.
- `auto_sync.py` todavía necesita pruebas reales; ya se ha corregido la lectura básica para usar `/event/{id}/lineups` y sus estadísticas anidadas.
- `sofa_auto_update.py` es solo un adaptador de compatibilidad: no sincroniza datos y devuelve explícitamente que el motor válido es `auto_sync.py`.
- El backend final usa el esquema `fantasy_final` de Supabase de forma explícita, tanto en la conexión PostgreSQL como en el cliente HTTP de sincronización. No debe consultar las tablas antiguas de `public`.
- `importar_catalogo_legacy.py` permite importar de forma controlada equipos, jugadores e imágenes de `pruebas_sofascore/data/sofascore.db` a `fantasy_final`, sin importar automáticamente el esquema antiguo ni usar sus valores de mercado reales.
- Hay lógica duplicada de puntuación que debe retirarse después de migrar sus llamadas al motor único.
- La autenticación todavía tiene decisiones pendientes de seguridad, documentadas en `../docs/DUDAS_PENDIENTES.md`.

Esta carpeta es, por tanto, una base ordenada de migración, no una afirmación de que el backend ya esté listo para producción.

## Cambio realizado en la fase siguiente

Se ha eliminado el fallback silencioso a SQLite del adaptador de base de datos. Si faltan las variables de Supabase o la conexión falla, el backend debe detenerse y mostrar el problema. Esto evita que el juego parezca funcionar mientras guarda datos en una base local equivocada.

El sincronizador también ha dejado de mantener una segunda lógica de puntuación: ahora delega en `scoring_engine.py`, incluido el requisito de 60 minutos para portería a cero.

`fantasy_db.py` se ha reducido a conexión Supabase, transacciones, códigos de invitación y hashing PBKDF2. El esquema SQLite heredado ya no está dentro del módulo ejecutable.

# Tests

Los tests se separarán por objetivo:

- `unit/`: reglas de puntuación y funciones pequeñas.
- `integration/`: backend conectado a una base de pruebas.
- `sync/`: normalización y sincronización de SofaScore.
- `api/`: endpoints principales.
- `e2e/`: flujo completo del juego cuando el backend esté estable.

## Estado actual

- `unit/test_scoring_engine.py` es la primera batería trasladada y adaptada desde los tests antiguos del motor de puntuación.
- No se han trasladado los tests que dependen de SQLite, endpoints antiguos o SofaScore real porque probarían una arquitectura que estamos retirando.
- Antes de añadir tests de integración hay que terminar el acceso único a Supabase y crear una base de pruebas aislada.

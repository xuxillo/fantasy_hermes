-- Bloque 4 de instalación — temporada activa del juego.
-- Datos tomados de la configuración ya auditada del backend.

INSERT INTO fantasy_final.temporadas (
    sofascore_season_id,
    nombre,
    torneo_id,
    torneo_nombre,
    activa
)
VALUES (97268, 'LaLiga 26/27', 8, 'LaLiga', TRUE)
ON CONFLICT (sofascore_season_id) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    torneo_id = EXCLUDED.torneo_id,
    torneo_nombre = EXCLUDED.torneo_nombre,
    activa = TRUE,
    updated_at = NOW();

SELECT id, sofascore_season_id, nombre, torneo_id, activa
FROM fantasy_final.temporadas
WHERE sofascore_season_id = 97268;

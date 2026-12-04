#!/usr/bin/env python3
"""
Tests unitarios para scoring_engine.py
Cubre: PlayerMatchStats, ScoringParams, calculate_points, edge cases
"""

import sys
from pathlib import Path

import pytest

# Permite ejecutar estos tests desde la raíz de `fantasy final` sin instalar
# todavía el backend como paquete.
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))

from scoring_engine import PlayerMatchStats, ScoringParams, calculate_points


class TestScoringParams:
    """Tests para ScoringParams"""

    def test_default_params(self):
        params = ScoringParams.default()
        assert params.goal == {"DEL": 4, "MED": 5, "DEF": 6, "POR": 7}
        assert params.assist == {"DEL": 3, "MED": 4, "DEF": 5, "POR": 6}
        # Canon §3: el capitán suma +2 puntos (no multiplica)
        assert params.captain_bonus == 2
        assert params.yellow_card == -2
        assert params.red_card == -6

    def test_from_base_custom(self):
        custom = {
            "goal": {"DEL": 5, "MED": 6, "DEF": 7, "POR": 8},
        }
        params = ScoringParams.from_base(custom)
        assert params.goal == {"DEL": 5, "MED": 6, "DEF": 7, "POR": 8}
        # captain_bonus no está en el dict base, usa el default de la clase
        assert params.captain_bonus == 2
        # El resto toma valores por defecto
        assert params.yellow_card == -2


class TestCalculatePoints:
    """Tests para calculate_points - motor de puntuación"""

    def setup_method(self):
        self.params = ScoringParams.default()

    # Helper to create stats with minutes=90 (required for points)
    def stats(self, position="DEL", role="DelanteroCentro", **kwargs):
        return PlayerMatchStats(player_id=1, position=position, role=role, minutes=90, **kwargs)

    # --- GOLES ---
    def test_goal_delantero(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", goals=1)
        assert calculate_points(stats, self.params) == 4  # DEL goal = 4

    def test_goal_medio(self):
        stats = self.stats(position="MED", role="MedioOfensivo", goals=1)
        assert calculate_points(stats, self.params) == 5  # MED goal = 5

    def test_goal_defensa(self):
        stats = self.stats(position="DEF", role="Central", goals=1)
        assert calculate_points(stats, self.params) == 6  # DEF goal = 6

    def test_goal_portero(self):
        stats = self.stats(position="POR", role="Portero", goals=1)
        assert calculate_points(stats, self.params) == 7  # POR goal = 7

    def test_multiple_goals(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", goals=2)
        assert calculate_points(stats, self.params) == 8  # 2 * 4

    # --- ASISTENCIAS ---
    def test_assist_delantero(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", assists=1)
        assert calculate_points(stats, self.params) == 3  # DEL assist = 3

    def test_assist_medio(self):
        stats = self.stats(position="MED", role="MedioOfensivo", assists=1)
        assert calculate_points(stats, self.params) == 4  # MED assist = 4

    # --- PENALTIS ---
    def test_penalty_scored(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", penalties_scored=1)
        assert calculate_points(stats, self.params) == 3

    def test_penalty_missed(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", penalties_missed=1)
        assert calculate_points(stats, self.params) == -2

    def test_penalty_conceded(self):
        stats = self.stats(position="DEF", role="Central", penalties_conceded=1)
        assert calculate_points(stats, self.params) == -2

    # --- DISCIPLINARIO ---
    def test_yellow_card(self):
        stats = self.stats(position="MED", role="MedioDefensivo", yellow_cards=1)
        assert calculate_points(stats, self.params) == -2

    def test_two_yellow_cards(self):
        stats = self.stats(position="MED", role="MedioDefensivo", yellow_cards=2)
        assert calculate_points(stats, self.params) == -4

    def test_second_yellow(self):
        stats = self.stats(position="MED", role="MedioDefensivo", yellow_cards=1, second_yellow=True)
        assert calculate_points(stats, self.params) == -6  # -2 yellow + -4 double

    def test_red_card(self):
        stats = self.stats(position="DEF", role="Central", red_cards=1)
        assert calculate_points(stats, self.params) == -6

    # --- PORTERÍA A CERO (Canon §4.3: POR=2, DEF=2, MED=0, DEL=0) ---
    def test_clean_sheet_portero(self):
        stats = self.stats(position="POR", role="Portero", clean_sheet=True)
        assert calculate_points(stats, self.params) == 2  # POR clean sheet = 2

    def test_clean_sheet_defensa(self):
        stats = self.stats(position="DEF", role="Central", clean_sheet=True)
        assert calculate_points(stats, self.params) == 2  # DEF clean sheet = 2

    def test_clean_sheet_medio(self):
        stats = self.stats(position="MED", role="MedioDefensivo", clean_sheet=True)
        assert calculate_points(stats, self.params) == 0  # MED no tiene portería a cero

    def test_clean_sheet_delantero(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", clean_sheet=True)
        assert calculate_points(stats, self.params) == 0  # DEL clean sheet = 0

    def test_clean_sheet_insufficient_minutes(self):
        stats = PlayerMatchStats(player_id=1, position="POR", role="Portero", minutes=45, clean_sheet=True)
        assert calculate_points(stats, self.params) == 0  # < 60 min = no points

    # --- PENALTIS PARADOS ---
    def test_penalty_saved(self):
        stats = self.stats(position="POR", role="Portero", penalties_saved=1)
        assert calculate_points(stats, self.params) == 4

    # --- AUTOGOL ---
    def test_own_goal(self):
        stats = self.stats(position="DEF", role="Central", own_goals=1)
        assert calculate_points(stats, self.params) == -6

    # --- GOLES EN CONTRA (config: POR=0, DEF=0, MED=0, DEL=0) ---
    def test_goals_conceded_portero(self):
        stats = self.stats(position="POR", role="Portero", goals_conceded=2)
        assert calculate_points(stats, self.params) == 0  # config has 0 for all roles

    def test_goals_conceded_defensa(self):
        stats = self.stats(position="DEF", role="Central", goals_conceded=2)
        assert calculate_points(stats, self.params) == 0  # config has 0 for all roles

    def test_goals_conceded_medio_delantero(self):
        stats = self.stats(position="MED", role="MedioOfensivo", goals_conceded=2)
        assert calculate_points(stats, self.params) == 0

    # --- BONUS POR ROL ---
    def test_interceptions_bonus(self):
        stats = self.stats(position="MED", role="MedioDefensivo", interceptions=7)
        assert calculate_points(stats, self.params) == 1  # 7//5 = 1 * 1

    def test_clearances_bonus(self):
        stats = self.stats(position="DEF", role="Central", clearances=10)
        assert calculate_points(stats, self.params) == 2  # 10//5 = 2 * 1

    def test_key_passes_bonus(self):
        stats = self.stats(position="MED", role="MedioOfensivo", key_passes=5)
        assert calculate_points(stats, self.params) == 2  # 5//2 = 2 * 1

    def test_dribbles_completed(self):
        stats = self.stats(position="DEL", role="Extremo", dribbles_completed=3)
        assert calculate_points(stats, self.params) == 3  # 3 * 1

    def test_aerials_won(self):
        stats = self.stats(position="DEF", role="Central", aerials_won=4)
        assert calculate_points(stats, self.params) == 4  # 4 * 1

    def test_shots_on_target(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", shots_on_target=3)
        assert calculate_points(stats, self.params) == 3  # 3 * 1

    def test_shots_off_target(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", shots_off_target=2)
        assert calculate_points(stats, self.params) == 0  # shots_off_target = 0 puntos

    def test_saves_bonus(self):
        stats = self.stats(position="POR", role="Portero", saves=7)
        assert calculate_points(stats, self.params) == 2  # 7//3 = 2 * 1

    def test_tackles_won_bonus(self):
        stats = self.stats(position="MED", role="MedioDefensivo", tackles_won=6)
        assert calculate_points(stats, self.params) == 2  # 6//3 = 2 * 1

    def test_fouls_suffered_no_bonus(self):
        # Canon §4.3: recibir faltas no está entre los bonus reconocidos
        stats = self.stats(position="DEL", role="DelanteroCentro", fouls_suffered=5)
        assert calculate_points(stats, self.params) == 0

    def test_fouls_committed_penalty(self):
        stats = self.stats(position="MED", role="MedioDefensivo", fouls_committed=6)
        assert calculate_points(stats, self.params) == -2  # 6//3 = 2 * -1

    def test_ball_recovery_bonus(self):
        stats = self.stats(position="MED", role="MedioDefensivo", ball_recovery=12)
        assert calculate_points(stats, self.params) == 2  # 12//5 = 2 * 1

    def test_blocked_scoring_attempt(self):
        stats = self.stats(position="DEF", role="Central", blocked_scoring_attempt=2)
        assert calculate_points(stats, self.params) == 2  # 2 * 1

    # --- BONUS SOLO EN SU POSICIÓN (Canon §4.3) ---
    def test_clearances_no_puntuan_a_delantero(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", clearances=10)
        assert calculate_points(stats, self.params) == 0

    def test_aerials_no_puntuan_a_portero(self):
        stats = self.stats(position="POR", role="Portero", aerials_won=4)
        assert calculate_points(stats, self.params) == 0

    def test_dribbles_no_puntuan_a_central(self):
        stats = self.stats(position="DEF", role="Central", dribbles_completed=3)
        assert calculate_points(stats, self.params) == 0

    def test_regates_si_puntuan_a_extremo(self):
        stats = self.stats(position="DEL", role="Extremo", dribbles_completed=3)
        assert calculate_points(stats, self.params) == 3

    # --- CAPITÁN (Canon §3: +2 puntos) ---
    def test_captain_bonus(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", goals=1, is_captain=True)
        # goal(4) + capitán(2) = 6
        assert calculate_points(stats, self.params) == 6

    def test_captain_with_multiple_stats(self):
        stats = self.stats(position="MED", role="MedioOfensivo", goals=1, assists=1, is_captain=True)
        # goal(5) + assist(4) + capitán(2) = 11
        assert calculate_points(stats, self.params) == 11

    def test_captain_no_multiplica(self):
        stats = self.stats(position="DEL", role="DelanteroCentro", goals=3, is_captain=True)
        # goal(4 * 3 = 12) + capitán(2) = 14  (con multiplicador habría sido 24)
        assert calculate_points(stats, self.params) == 14

    # --- EDGE CASES ---
    def test_zero_minutes(self):
        stats = PlayerMatchStats(player_id=1, position="DEL", role="DelanteroCentro", goals=1, minutes=0)
        assert calculate_points(stats, self.params) == 0  # No jugó = 0 puntos

    def test_floor_minus_20(self):
        # Muchas tarjetas rojas
        stats = self.stats(position="DEF", role="Central", red_cards=4)
        # 4 * -6 = -24 -> floor -20
        assert calculate_points(stats, self.params) == -20

    def test_unknown_position_defaults_zero(self):
        stats = self.stats(position="XXX", role="Unknown", goals=1)
        assert calculate_points(stats, self.params) == 0  # Posición desconocida = 0 por gol

    def test_combined_scenario_realistic(self):
        """Escenario realista: delantero marca 1 gol, da 1 asistencia, 2 tiros a puerta, 1 falta sufrida"""
        stats = self.stats(
            position="DEL",
            role="DelanteroCentro",
            goals=1,
            assists=1,
            shots_on_target=2,
            fouls_suffered=2,
        )
        # goal(4) + assist(3) + shots_on_target(2) = 9
        # (recibir faltas no puntúa: Canon §4.3)
        assert calculate_points(stats, self.params) == 9


class TestPlayerMatchStats:
    """Tests para el dataclass PlayerMatchStats"""

    def test_defaults(self):
        stats = PlayerMatchStats(player_id=1, position="DEL", role="DelanteroCentro")
        assert stats.minutes == 0
        assert stats.goals == 0
        assert stats.is_captain is False
        assert stats.second_yellow is False


if __name__ == "__main__":
    pytest.main([__file__, "-v"])

import type { Squad } from "@/types";
import { FORMACION_433 } from "@/components/PaginaEquipo/11_Titular/formaciones";

/**
 * Mock de plantilla (tema Real Sociedad). Reemplazable por datos reales del
 * motor cuando el backend esté listo (canon §2: 25 plantilla, 18 convocatoria).
 */
export const MOCK_SQUAD: Squad = {
  starters: [
    { id: "p1", name: "Álvaro", position: "POR", role: "Portero", club: "Real Sociedad", value: 5_000_000, points: 42 },
    { id: "d1", name: "Dani", position: "DEF", role: "Lateral", club: "Real Sociedad", value: 7_000_000, points: 38 },
    { id: "d2", name: "Zubieta", position: "DEF", role: "Central", club: "Real Sociedad", value: 12_000_000, points: 41 },
    { id: "d3", name: "Aritz", position: "DEF", role: "Central", club: "Real Sociedad", value: 9_500_000, points: 37 },
    { id: "d4", name: "Latorre", position: "DEF", role: "Lateral", club: "Real Sociedad", value: 6_800_000, points: 33 },
    { id: "m1", name: "Mikel", position: "MED", role: "MedioDefensivo", club: "Real Sociedad", value: 8_200_000, points: 40 },
    { id: "m2", name: "Zubimendi", position: "MED", role: "MedioOfensivo", club: "Real Sociedad", value: 22_000_000, points: 52, isCaptain: true },
    { id: "m3", name: "Mikel", position: "MED", role: "MedioOfensivo", club: "Real Sociedad", value: 7_600_000, points: 35 },
    { id: "f1", name: "Dani", position: "DEL", role: "Extremo", club: "Real Sociedad", value: 15_000_000, points: 48 },
    { id: "f2", name: "Sergio", position: "DEL", role: "DelanteroCentro", club: "Real Sociedad", value: 18_000_000, points: 55 },
    { id: "f3", name: "Álvaro", position: "DEL", role: "Extremo", club: "Real Sociedad", value: 11_000_000, points: 39 },
  ],
  bench: [
    { id: "b1", name: "Manu", position: "POR", role: "Portero", club: "Real Sociedad", value: 2_200_000, points: 12 },
    { id: "b2", name: "Jon", position: "DEF", role: "Central", club: "Real Sociedad", value: 4_800_000, points: 20 },
    { id: "b3", name: "Iker", position: "MED", role: "MedioDefensivo", club: "Real Sociedad", value: 3_900_000, points: 22 },
    { id: "b4", name: "Asier", position: "DEL", role: "DelanteroCentro", club: "Real Sociedad", value: 5_600_000, points: 28 },
    { id: "b5", name: "Unai", position: "DEL", role: "Extremo", club: "Real Sociedad", value: 3_400_000, points: 18 },
    { id: "b6", name: "Bea", position: "DEF", role: "Lateral", club: "Real Sociedad", value: 2_900_000, points: 15 },
  ],
  standbys: [
    { id: "s1", name: "Iñaki", position: "MED", role: "MedioOfensivo", club: "Real Sociedad", value: 6_100_000, points: 31 },
    { id: "s2", name: "Mikel", position: "DEF", role: "Lateral", club: "Real Sociedad", value: 4_300_000, points: 19 },
  ],
};

export const FORMACION_ACTUAL = FORMACION_433;

import type { Formation } from "@/types";

export type { Formation };

/**
 * Coordenadas de los 11 titulares (canon §3), definidas en el sistema de
 * referencia de un campo VERTICAL: origen en la esquina superior izquierda
 * (0,0), el portero abajo (y ≈ 92) y los delanteros arriba (y ≈ 24).
 * Valores en %. El campo que se dibuja es horizontal (16:9), así que
 * `CampoFutbol` rota el once 90° al renderizar: portero a la izquierda y
 * delanteros a la derecha.
 * El orden respeta posición general: POR, defensas, medios, delanteros.
 *
 * CAJA SEGURA: tras rotar 90° (ver CampoFutbol) las coordenadas pasan a
 * pantalla con y_pantalla = x_formación y x_pantalla = 100 − y_formación.
 * El campo visible (trapecio) ocupa y ≈ 11–81% y laterales x ≈ 3.5–96.5%,
 * así que las formaciones se mantienen en x ∈ [19, 73] y y ∈ [24, 90] para
 * que ninguna ficha se salga del campo.
 *
 * REPARTO POR LÍNEA: el eje central del once es x = 45 (un paso por debajo
 * del portero, que queda en 44 por petición expresa: "baja todos menos el
 * portero"). Reglas:
 *  - Portero en (44, 86), centrado con la portería y un poco a la derecha.
 *    NO se mueve.
 *  - MEDIANA VISUAL (3D): por la perspectiva, el hueco de la mediana hacia
 *    arriba es menor que hacia abajo; la mitad inferior va algo más amplia.
 *  - BAJADA GENERAL: la ficha (≈80px) se centra sobre su punto, así que el
 *    círculo de la foto asoma ~40px por encima de cada posición. Para que
 *    los de arriba no toquen la línea, todo el once baja un paso y la banda
 *    superior baja dos: 21→23, 28→29, 30→31, 34→35, 44→45, 55→56, 60→61,
 *    62→63. La banda de abajo (70) queda fija: ya roza la línea inferior.
 *  - 4 defensas: laterales en 23/70 (y = 74) y los 2 centrales un poco
 *    más atrás (y = 80), en 35/56.
 *  - 3 defensas: los 2 laterales en 23/70 (y = 72) y el central un poco
 *    más atrás (y = 78) en el medio (45).
 *  - 3 medios: triángulo (29/45/63).
 *  - 4 medios: rombo — 2 en bandas (23/70, y = 52) + 1 central detrás
 *    (45, y = 58) + 1 central delante (45, y = 44).
 *  - 5 medios: 2 atrás (31/61, y = 58) + 2 en bandas (23/70, y = 50)
 *    + 1 en medio pero delante de todos (45, y = 44).
 *  - Delanteros: repartidos y centrados en el mismo eje (45).
 */
export const FORMACION_433: Formation = {
  name: "4-3-3",
  positions: [
    { role: "Portero", x: 44, y: 86 },
    { role: "Lateral", x: 70, y: 74 },
    { role: "Central", x: 56, y: 80 },
    { role: "Central", x: 35, y: 80 },
    { role: "Lateral", x: 23, y: 74 },
    { role: "MedioDefensivo", x: 45, y: 54 },
    { role: "MedioOfensivo", x: 63, y: 52 },
    { role: "MedioOfensivo", x: 29, y: 52 },
    { role: "Extremo", x: 23, y: 32 },
    { role: "DelanteroCentro", x: 45, y: 24 },
    { role: "Extremo", x: 70, y: 32 },
  ],
};

export const FORMACION_442: Formation = {
  name: "4-4-2",
  positions: [
    { role: "Portero", x: 44, y: 86 },
    { role: "Lateral", x: 70, y: 74 },
    { role: "Central", x: 56, y: 80 },
    { role: "Central", x: 35, y: 80 },
    { role: "Lateral", x: 23, y: 74 },
    { role: "MedioDefensivo", x: 45, y: 58 },
    { role: "MedioOfensivo", x: 70, y: 52 },
    { role: "MedioOfensivo", x: 45, y: 44 },
    { role: "Extremo", x: 23, y: 52 },
    { role: "DelanteroCentro", x: 61, y: 24 },
    { role: "DelanteroCentro", x: 31, y: 24 },
  ],
};

export const FORMACION_352: Formation = {
  name: "3-5-2",
  positions: [
    { role: "Portero", x: 44, y: 86 },
    { role: "Central", x: 70, y: 72 },
    { role: "Central", x: 45, y: 78 },
    { role: "Central", x: 23, y: 72 },
    { role: "MedioDefensivo", x: 61, y: 58 },
    { role: "MedioOfensivo", x: 70, y: 50 },
    { role: "MedioOfensivo", x: 45, y: 44 },
    { role: "MedioOfensivo", x: 31, y: 58 },
    { role: "Extremo", x: 23, y: 50 },
    { role: "DelanteroCentro", x: 61, y: 24 },
    { role: "DelanteroCentro", x: 31, y: 24 },
  ],
};

export const FORMACION_451: Formation = {
  name: "4-5-1",
  positions: [
    { role: "Portero", x: 44, y: 86 },
    { role: "Lateral", x: 70, y: 74 },
    { role: "Central", x: 56, y: 80 },
    { role: "Central", x: 35, y: 80 },
    { role: "Lateral", x: 23, y: 74 },
    { role: "MedioDefensivo", x: 61, y: 58 },
    { role: "MedioOfensivo", x: 70, y: 50 },
    { role: "MedioOfensivo", x: 45, y: 44 },
    { role: "MedioOfensivo", x: 31, y: 58 },
    { role: "Extremo", x: 23, y: 50 },
    { role: "DelanteroCentro", x: 45, y: 24 },
  ],
};

export const FORMACION_343: Formation = {
  name: "3-4-3",
  positions: [
    { role: "Portero", x: 44, y: 86 },
    { role: "Central", x: 70, y: 72 },
    { role: "Central", x: 45, y: 78 },
    { role: "Central", x: 23, y: 72 },
    { role: "MedioDefensivo", x: 45, y: 58 },
    { role: "MedioOfensivo", x: 45, y: 44 },
    { role: "Extremo", x: 23, y: 52 },
    { role: "Extremo", x: 70, y: 52 },
    { role: "DelanteroCentro", x: 45, y: 24 },
    { role: "Extremo", x: 23, y: 32 },
    { role: "Extremo", x: 70, y: 32 },
  ],
};

export const FORMACION_4231: Formation = {
  name: "4-2-3-1",
  positions: [
    { role: "Portero", x: 44, y: 86 },
    { role: "Lateral", x: 70, y: 74 },
    { role: "Central", x: 56, y: 80 },
    { role: "Central", x: 35, y: 80 },
    { role: "Lateral", x: 23, y: 74 },
    { role: "MedioDefensivo", x: 61, y: 58 },
    { role: "MedioDefensivo", x: 31, y: 58 },
    { role: "Extremo", x: 23, y: 42 },
    { role: "MedioOfensivo", x: 45, y: 42 },
    { role: "Extremo", x: 70, y: 42 },
    { role: "DelanteroCentro", x: 45, y: 24 },
  ],
};

export const FORMACIONES: Record<string, Formation> = {
  "4-3-3": FORMACION_433,
  "4-4-2": FORMACION_442,
  "3-5-2": FORMACION_352,
  "4-5-1": FORMACION_451,
  "3-4-3": FORMACION_343,
  "4-2-3-1": FORMACION_4231,
};
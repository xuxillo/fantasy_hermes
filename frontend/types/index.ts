/**
 * Tipos compartidos de Gurutze Fantasy.
 *
 * Fuente de verdad: documentacion/01_PROYECTO/Gurutze_Fantasy_Canon_Consolidado.md
 *
 * Estos tipos definen el contrato entre el frontend (Next.js) y el backend
 * (el prototipo histórico / motor fantasy). El frontend está construido sobre
 * presentacionales que reciben estos shapes; el backend deberá servirlos.
 */

/* =========================
   POSICIONES
   ========================= */

/** Posiciones generales visibles en UI (canon §9). */
export type PositionCode = "POR" | "DEF" | "MED" | "DEL";

/**
 * Roles de puntuación (canon §2).
 * La posición general agrupa varios roles; el rol define cómo se puntúa.
 */
export type PlayerRole =
  | "Portero"
  | "Central"
  | "Lateral"
  | "MedioDefensivo"
  | "MedioOfensivo"
  | "Extremo"
  | "DelanteroCentro";

/** Mapeo posición general -> roles pertenecientes (canon §2). */
export const POSITIONS: Record<PositionCode, PlayerRole[]> = {
  POR: ["Portero"],
  DEF: ["Central", "Lateral"],
  MED: ["MedioDefensivo", "MedioOfensivo", "Extremo"],
  DEL: ["Extremo", "DelanteroCentro"],
};

/* =========================
   JUGADOR
   ========================= */

export type Player = {
  /** Identificador único (proviene del proveedor de datos). */
  id: string;
  name: string;
  /** Posición general visible. */
  position: PositionCode;
  /** Rol usado para puntuación. */
  role: PlayerRole;
  club: string;
  /** Escudo / foto (URLs o placeholders). */
  shieldUrl?: string;
  photoUrl?: string;
  /** Valor de mercado en euros. */
  value: number;
  /** Puntos totales de temporada. */
  points: number;
  /** ¿Es el/la lanzador de penalti del equipo? (canon §10). */
  penaltyTaker?: boolean;
  /** ¿Es titular posible / confirmado / no convocado? (canon §9 Equipo). */
  status?: "TitularPosible" | "TitularConfirmado" | "Suplente" | "NoConvocado";
  /** Razón del no convocado (lesión, sanción, decisión técnica). */
  scratchReason?: string;
  /** Contrato restante en jornadas (canon §7: 10 jornadas). */
  contractWeeks?: number;
  /** Capitán marca +2 puntos (canon §3). */
  isCaptain?: boolean;
};

/* =========================
   EQUIPO / FORMACIÓN
   ========================= */

/** Posición de un titular dentro del campo, en % (0..100) respecto al área
 *  de juego. Origen: esquina superior izquierda. */
export type PitchPosition = {
  role: PlayerRole;
  x: number;
  y: number;
};

/** Una alineación con las coordenadas de los 11 en el campo. */
export type Formation = {
  /** Sistema, ej. "4-3-3". */
  name: string;
  /** Orden: portero, defensas, medios, delanteros. */
  positions: PitchPosition[];
};

/** El once titular (11 jugadores ordenados por posición en el campo). */
export type StartingXI = Player[];

/** El banquillo (hasta 7 suplentes según canon §2: plantilla 25, convocatoria 18). */
export type Bench = Player[];

/** Jugadores convocados que no están en el once ni en el banquillo. */
export type Standbys = Player[];

export type Squad = {
  starters: StartingXI;
  bench: Bench;
  standbys: Standbys;
};

/** El usuario con su contexto económico (canon §5). */
export type UserContext = {
  name: string;
  budget: number;
  /** Negativo permitido parcialmente (canon §5.1, hasta ~20%). */
  negativeAllowed: number;
  available: number;
};

/* =========================
   LIGA / CLASIFICACIÓN
   ========================= */

export type Standing = {
  position: number;
  name: string;
  points: number;
  squadValue: number;
  /** El dinero de un rival es privado (canon §9 Liga). */
  isSelf: boolean;
  avatarUrl?: string;
};

export type MatchdayRow = {
  position: number;
  name: string;
  points: number;
  elevenValue: number;
  avatarUrl?: string;
};

export type Hazaña = {
  label: string;
  value: string;
};

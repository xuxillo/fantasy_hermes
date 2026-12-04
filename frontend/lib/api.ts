export type SofaStanding = {
  team_id: number;
  team: string;
  position: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
};

export type PlayerSummary = {
  id: number;
  name: string;
  short_name: string | null;
  slug: string | null;
  team_id: number | null;
  team: string | null;
  matches: number;
  minutes: number;
  goals: number;
  assists: number;
  shots: number;
  rating: number;
};

export type MatchStat = {
  round: number;
  timestamp: number;
  rival: string | null;
  venue: "home" | "away";
  result: string | null;
  rating: number;
  minutes: number;
  goals: number;
  assists: number;
  shots: number;
  stats: Record<string, unknown>;
};

export type PlayerDetail = {
  id: number;
  name: string;
  short_name: string | null;
  slug: string | null;
  team_id: number | null;
  team: string | null;
  raw: Record<string, unknown>;
  aggregate: {
    matches: number;
    minutes: number;
    goals: number;
    assists: number;
    shots: number;
    avg_rating: number;
  };
  matches: MatchStat[];
};

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "/sofascore";

export async function getStandings(torneoId?: number, temporadaId?: number): Promise<SofaStanding[]> {
  const params = new URLSearchParams();
  if (torneoId) params.set("torneo_id", String(torneoId));
  if (temporadaId) params.set("temporada_id", String(temporadaId));
  const qs = params.toString();
  const res = await fetch(`${API_URL}/api/standings${qs ? `?${qs}` : ""}`);
  if (!res.ok) throw new Error(`Standings API error: ${res.status}`);
  const data = await res.json();
  return data.standings as SofaStanding[];
}

export async function getPlayers(query?: string): Promise<PlayerSummary[]> {
  const res = await fetch(`${API_URL}/api/players${query ? `?q=${encodeURIComponent(query)}` : ""}`);
  if (!res.ok) throw new Error(`Players API error: ${res.status}`);
  const data = await res.json();
  return data.players as PlayerSummary[];
}

export type Match = {
  id: number;
  fecha: string | null;
  local_id: number;
  local: string | null;
  visitante_id: number;
  visitante: string | null;
  score_local: number;
  score_visitante: number;
  estado: string | null;
  tipo_estado: string | null;
  ronda: number;
};

export async function getPlayer(id: number): Promise<PlayerDetail> {
  const res = await fetch(`${API_URL}/api/player/${id}`);
  if (!res.ok) throw new Error(`Player API error: ${res.status}`);
  return res.json() as Promise<PlayerDetail>;
}

export async function getMatches(limit: number = 50): Promise<Match[]> {
  const res = await fetch(`${API_URL}/api/matches?limite=${limit}`);
  if (!res.ok) throw new Error(`Matches API error: ${res.status}`);
  const data = await res.json();
  return data.partidos as Match[];
}

// Fantasy API - usa URLs relativas (/api/fantasy/*) → proxy de Vercel → 0 CORS
const FANTASY_BASE = "/api/fantasy";

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fantasyFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const res = await fetch(`${FANTASY_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...options.headers,
    },
    credentials: "include",
  });
  return res;
}

// ---------- Cuenta (Pantalla 06: Configuración) ----------
async function readDetailError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return typeof data?.detail === "string" ? data.detail : fallback;
  } catch {
    return fallback;
  }
}

/** Cambia el correo de la cuenta (exige la contraseña actual). */
export async function updateEmail(
  newEmail: string,
  currentPassword: string
): Promise<{ ok: boolean; email: string }> {
  const res = await fantasyFetch("/auth/email", {
    method: "PUT",
    body: JSON.stringify({ new_email: newEmail, current_password: currentPassword }),
  });
  if (!res.ok) throw new Error(await readDetailError(res, "Error al cambiar el correo"));
  return res.json();
}

/** Cambia la contraseña de la cuenta (exige la contraseña actual). */
export async function updatePassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean }> {
  const res = await fantasyFetch("/auth/password", {
    method: "PUT",
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  });
  if (!res.ok) throw new Error(await readDetailError(res, "Error al cambiar la contraseña"));
  return res.json();
}

/** Pide el correo de recuperación de contraseña por email.
 *  El backend siempre responde ok (no revela si el email está registrado). */
export async function requestPasswordReset(email: string): Promise<{ ok: boolean }> {
  const res = await fantasyFetch("/auth/request-reset", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  if (!res.ok) throw new Error(await readDetailError(res, "Error al solicitar el enlace de recuperación"));
  return res.json();
}

/** Cambia la contraseña usando el token del enlace del correo. */
export async function resetPassword(
  token: string,
  newPassword: string
): Promise<{ ok: boolean; username: string }> {
  const res = await fantasyFetch("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, new_password: newPassword }),
  });
  if (!res.ok) throw new Error(await readDetailError(res, "Error al cambiar la contraseña"));
  return res.json();
}

export type BudgetInfo = {
  saldo: number;
  pufo_permitido: number;
  disponible_para_pujas: number;
  comprometido_en_pujas: number;
  en_negativo: boolean;
};

export type Offer = {
  id: number;
  from_user_league_id: number;
  to_user_league_id: number;
  target_player_id: number;
  offered_cash: number;
  offered_player_ids: number[];
  status: string;
  created_at: string;
  responded_at: string | null;
  // Joined fields
  from_username?: string;
  from_team?: string;
  to_username?: string;
  to_team?: string;
  player_name?: string;
  player_position?: string;
  player_market_value?: number;
};

export type SupertablaoEntry = {
  id: number;
  league_id: number;
  type: string;
  title: string;
  content: string;
  related_user_league_ids: number[] | string;
  related_player_ids: number[] | string;
  matchday: number | null;
  created_at: string;
  read_by: string; // JSON string from DB
};

export async function getBudget(leagueId: number): Promise<BudgetInfo> {
  const res = await fantasyFetch(`/leagues/${leagueId}/budget`);
  if (!res.ok) throw new Error(`Budget API error: ${res.status}`);
  return res.json();
}

export async function getOffers(leagueId: number): Promise<{ received: Offer[]; sent: Offer[] }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/offers`);
  if (!res.ok) throw new Error(`Offers API error: ${res.status}`);
  return res.json();
}

export interface Reminder {
  key: string;
  tipo: string;
  texto: string;
}

export async function getReminders(leagueId: number): Promise<Reminder[]> {
  const res = await fantasyFetch(`/leagues/${leagueId}/me/reminders`);
  if (!res.ok) throw new Error(`Reminders API error: ${res.status}`);
  const data = await res.json();
  return data.reminders ?? [];
}

export async function createUserOffer(leagueId: number, targetPlayerId: number, cash: number, playerIds: number[]): Promise<{ id: number; status: string }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/offers`, {
    method: "POST",
    body: JSON.stringify({ target_player_id: targetPlayerId, cash, player_ids: playerIds }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Error creando oferta");
  }
  return res.json();
}

export async function respondToOffer(leagueId: number, offerId: number, action: "accept" | "reject" | "counter"): Promise<{ success: boolean; action: string }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/offers/${offerId}/respond`, {
    method: "POST",
    body: JSON.stringify({ action }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || "Error respondiendo oferta");
  }
  return res.json();
}

export async function getSupertablao(leagueId: number, limit: number = 20): Promise<SupertablaoEntry[]> {
  const res = await fantasyFetch(`/leagues/${leagueId}/supertablon?limit=${limit}`);
  if (!res.ok) throw new Error(`Supertablao API error: ${res.status}`);
  const data = await res.json();
  return data.entries;
}

export async function getTransactions(leagueId: number, limit: number = 50): Promise<any[]> {
  const res = await fantasyFetch(`/leagues/${leagueId}/transactions?limit=${limit}`);
  if (!res.ok) throw new Error(`Transactions API error: ${res.status}`);
  const data = await res.json();
  return data.transactions;
}

export type SquadPlayer = {
  id: number;
  player_id: number;
  contract_weeks: number;
  purchase_price: number | null;
  purchased_at: string;
  status: string;
  name: string;
  short_name: string | null;
  position: string;
  role: string | null;
  club_id: number | null;
  club_name: string | null;
  market_value: number;
  photo_url: string | null;
  club_crest_url: string | null;
};

export type MatchdayLineup = {
  id: number;
  matchday_squad_id: number;
  player_id: number;
  position_slot: string;
  is_starter: number;
  slot_order: number;
  /** 1 si el equipo ha confirmado su alineación y está dentro (Canon §3). */
  titular_confirmado?: number;
  /** Jornadas restantes de contrato (Canon §7). */
  contract_weeks?: number | null;
  name: string;
  short_name: string | null;
  position: string;
  role: string | null;
  club_id: number | null;
  club_name: string | null;
  market_value: number;
  photo_url: string | null;
  club_crest_url: string | null;
};

export type MatchdaySquad = {
  id: number;
  user_league_id: number;
  matchday: number;
  formation: string;
  captain_player_id: number | null;
  created_at: string;
  updated_at: string;
  lineup: MatchdayLineup[];
};

export type RealStanding = {
  id: number;
  equipo_id: number;
  equipo_nombre: string;
  posicion: number;
  jugados: number;
  victorias: number;
  empates: number;
  derrotas: number;
  goles_favor: number;
  goles_contra: number;
  diferencia_goles: number;
  puntos: number;
  /** Últimos 5 resultados reales ('V'/'E'/'D') en orden cronológico. */
  forma: string[];
};

export type RealFixture = {
  id: number;
  fecha: string | null;
  equipo_local_nombre: string;
  equipo_visitante_nombre: string;
  marcador_local: number | null;
  marcador_visitante: number | null;
  tipo_estado: string;
  descripcion_estado: string | null;
};

export type RealPlayer = {
  id: number;
  nombre: string;
  equipo_nombre: string | null;
  /** Posición real del proveedor: G/D/M/F. */
  posicion: string | null;
  lesionado: number;
};

export async function getRealStandings(leagueId: number): Promise<RealStanding[]> {
  const res = await fantasyFetch(`/leagues/${leagueId}/datos/clasificacion`);
  if (!res.ok) throw new Error(`Real standings API error: ${res.status}`);
  return res.json().then((d) => d.standings);
}

export async function getRealFixtures(
  leagueId: number,
  ronda?: number
): Promise<{ ronda: number; fixtures: RealFixture[] }> {
  const qs = ronda ? `?ronda=${ronda}` : "";
  const res = await fantasyFetch(`/leagues/${leagueId}/datos/partidos${qs}`);
  if (!res.ok) throw new Error(`Real fixtures API error: ${res.status}`);
  return res.json();
}

export async function searchRealPlayers(
  leagueId: number,
  params: { q?: string; pos?: string; equipo?: string; lesionado?: boolean } = {}
): Promise<RealPlayer[]> {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.pos) sp.set("pos", params.pos);
  if (params.equipo) sp.set("equipo", params.equipo);
  if (params.lesionado !== undefined && params.lesionado !== null) {
    sp.set("lesionado", String(params.lesionado));
  }
  const qs = sp.toString();
  const res = await fantasyFetch(`/leagues/${leagueId}/datos/jugadores${qs ? `?${qs}` : ""}`);
  if (!res.ok) throw new Error(`Real players API error: ${res.status}`);
  return res.json().then((d) => d.players);
}

export async function getSquad(leagueId: number): Promise<SquadPlayer[]> {
  const res = await fantasyFetch(`/leagues/${leagueId}/squad`);
  if (!res.ok) throw new Error(`Squad API error: ${res.status}`);
  return res.json().then((d) => d.squad);
}

export async function getMatchdaySquad(leagueId: number, matchday: number): Promise<MatchdaySquad> {
  const res = await fantasyFetch(`/leagues/${leagueId}/matchday/${matchday}`);
  if (!res.ok) throw new Error(`Matchday Squad API error: ${res.status}`);
  return res.json();
}

export async function updateMatchdaySquad(leagueId: number, matchday: number, data: { formation: string; lineup: any[]; captain_id: number }): Promise<any> {
  const res = await fantasyFetch(`/leagues/${leagueId}/matchday/${matchday}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Update Matchday Squad API error: ${res.status}`);
  return res.json();
}

export type MarketPlayer = {
  id: number;
  league_id: number;
  player_id: number;
  listed_date: string;
  expires_at: string;
  status: string;
  name: string;
  short_name: string | null;
  position: string;
  role: string | null;
  club_id: number | null;
  club_name: string | null;
  market_value: number;
  photo_url: string | null;
  club_crest_url: string | null;
};

export type Bid = {
  id: number;
  market_player_id: number;
  user_league_id: number;
  amount: number;
  created_at: string;
  is_winning: number;
  player_id: number;
  listed_date: string;
  expires_at: string;
  name: string;
  short_name: string | null;
  position: string;
  club_name: string | null;
  market_value: number;
  photo_url: string | null;
  club_crest_url: string | null;
};

export async function getMarket(leagueId: number): Promise<{ market: MarketPlayer[]; date: string }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/market`);
  if (!res.ok) throw new Error(`Market API error: ${res.status}`);
  return res.json();
}

export async function refreshMarket(leagueId: number): Promise<{ market: MarketPlayer[]; date: string }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/market/refresh`, { method: "POST" });
  if (!res.ok) throw new Error(`Market Refresh API error: ${res.status}`);
  return res.json();
}

export async function placeBid(leagueId: number, marketPlayerId: number, amount: number): Promise<any> {
  const res = await fantasyFetch(`/leagues/${leagueId}/market/${marketPlayerId}/bid`, {
    method: "POST",
    body: JSON.stringify({ amount }),
  });
  if (!res.ok) throw new Error(`Bid API error: ${res.status}`);
  return res.json();
}

export async function getMyBids(leagueId: number): Promise<{ bids: Bid[] }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/my-bids`);
  if (!res.ok) throw new Error(`My Bids API error: ${res.status}`);
  return res.json();
}

export async function cancelBid(leagueId: number, bidId: number): Promise<{ success: boolean }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/my-bids/${bidId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`Cancel bid API error: ${res.status}`);
  return res.json();
}

export type Standing = {
  user_league_id: number;
  username: string;
  team_name: string;
  points: number;
  goals: number;
  assists: number;
  squad_value: number;
};

export type Achievement = {
  type: string;
  title: string;
  owner: string;
  value: string | number;
};

export async function getFantasyStandings(leagueId: number, matchday?: number): Promise<Standing[]> {
  const params = matchday ? `?matchday=${matchday}` : "";
  const res = await fantasyFetch(`/leagues/${leagueId}/standings${params}`);
  if (!res.ok) throw new Error(`Standings API error: ${res.status}`);
  const data = await res.json();
  return data.standings;
}

export async function getAchievements(leagueId: number): Promise<Achievement[]> {
  const res = await fantasyFetch(`/leagues/${leagueId}/achievements`);
  if (!res.ok) throw new Error(`Achievements API error: ${res.status}`);
  const data = await res.json();
  return data.achievements;
}

export async function getLeague(leagueId: number): Promise<any> {
  const res = await fantasyFetch(`/leagues/${leagueId}`);
  if (!res.ok) throw new Error(`League API error: ${res.status}`);
  return res.json();
}

export type MatchdayScoreResult = {
  matchday: number;
  results: Record<string, number>;
  advanced_to: number | null;
};

/** Cierra una jornada (solo el dueño): puntúa a todos y avanza la jornada actual. */
export async function scoreMatchday(
  leagueId: number,
  matchday: number
): Promise<MatchdayScoreResult> {
  const res = await fantasyFetch(`/leagues/${leagueId}/matchday/${matchday}/score`, {
    method: "POST",
  });
  if (!res.ok) {
    let detail = `Score API error: ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") detail = data.detail;
    } catch {
      /* sin cuerpo */
    }
    throw new Error(detail);
  }
  return res.json();
}

export interface LeagueStatus {
  league_id: number;
  current_matchday: number;
  results_available: boolean;
}

/** Estado en vivo de la liga (jornada actual + si ya hay resultados de SofaScore). */
export async function getLeagueStatus(leagueId: number): Promise<LeagueStatus> {
  const res = await fantasyFetch(`/leagues/${leagueId}/status`);
  if (!res.ok) throw new Error(`League status API error: ${res.status}`);
  return res.json();
}

// ---------- Datos: estadísticas y evolución del usuario ----------
export type MySeasonStats = {
  totals: {
    points: number;
    goals: number;
    assists: number;
    clean_sheets: number;
    mvp_count: number;
    matchdays_played: number;
    position: number;
    total_teams: number;
  };
  economic: {
    total_spent: number;
    total_received: number;
    beneficio: number;
    compras: number;
    ventas: number;
  };
  records: {
    mejor_jornada: { matchday: number; points: number } | null;
    peor_jornada: { matchday: number; points: number } | null;
    mejor_goleada: { matchday: number; goals: number } | null;
    mejor_racha: number;
    mejor_compra: {
      player_name: string;
      purchased_for: number;
      current_value: number;
      gain: number;
    } | null;
  };
};

export async function getMySeasonStats(leagueId: number): Promise<MySeasonStats> {
  const res = await fantasyFetch(`/leagues/${leagueId}/me/season`);
  if (!res.ok) throw new Error(`Season stats API error: ${res.status}`);
  return res.json();
}

export type EvolutionPoint = {
  matchday: number;
  points: number;
  goals: number;
  assists: number;
  clean_sheets: number;
  cumulative_points: number;
  position: number;
};

export async function getMyEvolution(leagueId: number): Promise<EvolutionPoint[]> {
  const res = await fantasyFetch(`/leagues/${leagueId}/me/evolution`);
  if (!res.ok) throw new Error(`Evolution API error: ${res.status}`);
  const data: { evolution: EvolutionPoint[] } = await res.json();
  return data.evolution;
}

// ===== Administración de la liga (solo el creador) =====

async function readApiError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return typeof data?.detail === "string" ? data.detail : fallback;
  } catch {
    return fallback;
  }
}

export type AdminPurchase = {
  /** id de la transacción 'purchase' (para cancelarla). */
  id: number;
  player: string;
  team_name: string;
  /** Cantidad pagada (negativa en la transacción). */
  amount: number;
  created_at: string;
};

export type AdminOffer = {
  /** id de la oferta (para cancelarla). */
  id: number;
  target_player: string;
  offered_players: string[];
  offered_cash: number;
  offerer_team: string;
  target_team: string;
  responded_at: string | null;
};

export type LeagueTransfers = {
  purchases: AdminPurchase[];
  offers: AdminOffer[];
};

/** Reinicia la liga desde la jornada indicada (solo el creador): 0 puntos y
 *  plantillas nuevas. Sin `fromMatchday` usa la jornada real en curso. */
export async function resetLeague(
  leagueId: number,
  fromMatchday?: number
): Promise<{ league_id: number; from_matchday: number; teams: number }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/reset`, {
    method: "POST",
    body: JSON.stringify({ from_matchday: fromMatchday ?? null }),
  });
  if (!res.ok) throw new Error(await readApiError(res, `Reset API error: ${res.status}`));
  return res.json();
}

/** El creador da (o quita, con cantidad negativa) dinero a un equipo. */
export async function grantLeagueBudget(
  leagueId: number,
  userLeagueId: number,
  amount: number,
  description?: string
): Promise<{ user_league_id: number; amount: number; budget: number }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/admin/budget`, {
    method: "POST",
    body: JSON.stringify({ user_league_id: userLeagueId, amount, description: description ?? null }),
  });
  if (!res.ok) throw new Error(await readApiError(res, `Budget admin API error: ${res.status}`));
  return res.json();
}

/** El creador cambia el nº de jugadores publicados por el mercado (5-60). */
export async function setLeagueMarketSize(
  leagueId: number,
  marketSize: number
): Promise<{ market_size: number }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/admin/market`, {
    method: "POST",
    body: JSON.stringify({ market_size: marketSize }),
  });
  if (!res.ok) throw new Error(await readApiError(res, `Market admin API error: ${res.status}`));
  return res.json();
}

/** Últimos fichajes cancelables: pujas ganadas del mercado y ofertas aceptadas. */
export async function getLeagueTransfers(leagueId: number): Promise<LeagueTransfers> {
  const res = await fantasyFetch(`/leagues/${leagueId}/admin/transfers`);
  if (!res.ok) throw new Error(`Transfers API error: ${res.status}`);
  return res.json();
}

/** El creador deshace un fichaje mal hecho.
 *  kind: "purchase" (id de transacción) o "offer" (id de oferta). */
export async function cancelLeagueTransfer(
  leagueId: number,
  kind: "purchase" | "offer",
  refId: number
): Promise<{ kind: string; cancelled: boolean; player_id: number }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/admin/transfers/cancel`, {
    method: "POST",
    body: JSON.stringify({ kind, ref_id: refId }),
  });
  if (!res.ok) throw new Error(await readApiError(res, `Cancel transfer API error: ${res.status}`));
  return res.json();
}

// ---------- Datos de SofaScore (auto-update; solo el creador) ----------

export type SofaRonda = {
  ronda: number;
  partidos: number;
  finalizados: number;
  en_juego: number;
  eventos_con_stats: number;
  registros_stats: number;
};

export type SofaUpdateStatus = {
  /** Hay una pasada del auto-update en marcha en el servidor. */
  en_progreso: boolean;
  /** Pasadas consecutivas falladas por bloqueo 403/429 de SofaScore
   * (el intervalo entre intentos se duplica en cada una, hasta 2 h). */
  fallos_bloqueo?: number;
  /** Resumen de la última pasada (null si aún no ha habido ninguna). */
  ultimo: {
    ok?: boolean;
    error?: string | null;
    inicio?: string;
    duracion_s?: number;
  } | null;
  /** Estado actual de la BD de SofaScore para la temporada activa. */
  datos: {
    total_partidos: number;
    por_categoria: Record<string, number>;
    rondas: SofaRonda[];
    /** Jornadas que tienen estadísticas descargadas. */
    rondas_con_stats: number[];
  };
};

/** Estado del auto-update de SofaScore (solo el creador de la liga). */
export async function getLeagueSofaStatus(leagueId: number): Promise<SofaUpdateStatus> {
  const res = await fantasyFetch(`/leagues/${leagueId}/admin/sofa-status`);
  if (!res.ok) throw new Error(`Sofa status API error: ${res.status}`);
  return res.json();
}

/** El creador fuerza un refresco de SofaScore ahora. Corre en segundo
 *  plano: devuelve `lanzado=false` si ya hay una pasada en marcha. */
export async function refreshLeagueSofa(
  leagueId: number
): Promise<{ en_progreso: boolean; lanzado: boolean; ultimo: unknown }> {
  const res = await fantasyFetch(`/leagues/${leagueId}/admin/sofa-refresh`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(await readApiError(res, `Sofa refresh API error: ${res.status}`));
  return res.json();
}

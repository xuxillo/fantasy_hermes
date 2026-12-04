"use client";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import MainNavigation from "@/components/MainNavigation/MainNavigation";
import { useAuth } from "@/lib/auth";
import {
  getFantasyStandings,
  getBudget,
  getSquad,
  getMyBids,
  getAchievements,
  getMySeasonStats,
  getMyEvolution,
  getRealStandings,
  getRealFixtures,
  searchRealPlayers,
  type BudgetInfo,
  type Achievement,
  type MySeasonStats,
  type EvolutionPoint,
  type RealStanding,
  type RealFixture,
  type RealPlayer,
} from "@/lib/api";

type TabKey = "resumen" | "estadisticas" | "graficos" | "recordos" | "laliga" | "jugadores";

const TABS: { key: TabKey; label: string }[] = [
  { key: "resumen", label: "Resumen" },
  { key: "estadisticas", label: "Estadísticas" },
  { key: "graficos", label: "Gráficos" },
  { key: "recordos", label: "Récords" },
  { key: "laliga", label: "LaLiga" },
  { key: "jugadores", label: "Jugadores" },
];

const formatMoney = (n: number | null | undefined) =>
  n == null ? "—" : `${new Intl.NumberFormat("es-ES").format(Math.round(n))} €`;

type DataItem = { label: string; value: string; hint?: string };

// ---------- Mini-gráficos SVG (sin dependencias externas) ----------
function TrendChart({
  values,
  color,
  invert = false,
}: {
  values: number[];
  color: string;
  invert?: boolean;
}) {
  if (values.length === 0) return null;
  const W = 300;
  const H = 130;
  const pad = 12;
  const max = Math.max(...values, invert ? 1 : 0);
  const min = invert ? Math.min(...values, 1) : 0;
  const range = max - min || 1;
  const x = (i: number) =>
    values.length === 1 ? W / 2 : pad + (i / (values.length - 1)) * (W - pad * 2);
  const y = (v: number) =>
    invert
      ? pad + ((v - min) / range) * (H - pad * 2)
      : H - pad - ((v - min) / range) * (H - pad * 2);
  const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const area = `${pad},${H - pad} ${pts} ${x(values.length - 1)},${H - pad}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role="img">
      <polygon points={area} fill={color} opacity={0.12} />
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {values.map((_, i) => (
        <circle key={i} cx={x(i)} cy={y(values[i])} r={3} fill={color} />
      ))}
    </svg>
  );
}

function BarsChart({ goals, assists }: { goals: number[]; assists: number[] }) {
  if (goals.length === 0) return null;
  const W = 300;
  const H = 130;
  const pad = 12;
  const n = goals.length;
  const maxV = Math.max(...goals, ...assists, 1);
  const groupW = (W - pad * 2) / n;
  const barW = Math.min(9, groupW * 0.32);
  const scale = (v: number) => (v / maxV) * (H - pad * 2 - 4);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role="img">
      <line
        x1={pad}
        y1={H - pad}
        x2={W - pad}
        y2={H - pad}
        stroke="#d5e8d2"
        strokeWidth={1}
      />
      {goals.map((g, i) => {
        const cx = pad + i * groupW + groupW / 2;
        const gh = scale(g);
        const ah = scale(assists[i] || 0);
        return (
          <g key={i}>
            <rect
              x={cx - barW - 1}
              y={H - pad - gh}
              width={barW}
              height={gh}
              fill="#43a047"
              rx={2}
            />
            <rect
              x={cx + 1}
              y={H - pad - ah}
              width={barW}
              height={ah}
              fill="#8bc34a"
              rx={2}
            />
          </g>
        );
      })}
    </svg>
  );
}

export default function DatosPage() {
  const { user, loading: authLoading, leagueId } = useAuth();
  const [tab, setTab] = useState<TabKey>("resumen");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Resumen de temporada
  const [points, setPoints] = useState<number | null>(null);
  const [position, setPosition] = useState<number | null>(null);
  const [totalTeams, setTotalTeams] = useState(0);
  const [squadValue, setSquadValue] = useState<number | null>(null);
  const [budget, setBudget] = useState<BudgetInfo | null>(null);

  // Estadísticas del equipo
  const [teamGoals, setTeamGoals] = useState<number | null>(null);
  const [teamAssists, setTeamAssists] = useState<number | null>(null);
  const [squadSize, setSquadSize] = useState<number | null>(null);
  const [activeBids, setActiveBids] = useState<number | null>(null);

  // Récords
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  // Datos personales (estadísticas, economía y evolución por jornada)
  const [season, setSeason] = useState<MySeasonStats | null>(null);
  const [evolution, setEvolution] = useState<EvolutionPoint[] | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!leagueId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const [standings, b, squad, myBids, ach, seasonRes, evo] = await Promise.all([
          getFantasyStandings(leagueId),
          getBudget(leagueId),
          getSquad(leagueId),
          getMyBids(leagueId),
          getAchievements(leagueId),
          getMySeasonStats(leagueId).catch(() => null),
          getMyEvolution(leagueId).catch(() => null),
        ]);
        if (cancelled) return;

        const me = standings.find(
          (s) => s.team_name === user?.team_name || s.username === user?.username
        );
        const myIndex = me ? standings.indexOf(me) : -1;

        setPoints(me ? me.points : null);
        setPosition(myIndex >= 0 ? myIndex + 1 : null);
        setTotalTeams(standings.length);
        setSquadValue(me ? me.squad_value : null);
        setTeamGoals(me ? me.goals : null);
        setTeamAssists(me ? me.assists : null);
        setBudget(b);
        setSquadSize(squad.length);
        setActiveBids(myBids.bids.length);
        setAchievements(ach);
        setSeason(seasonRes);
        setEvolution(evo ?? []);
      } catch (e: any) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [leagueId, authLoading, user?.team_name, user?.username]);

  // ---------- Fútbol real (Canon §9: pantalla Datos) ----------
  const [realStandings, setRealStandings] = useState<RealStanding[] | null>(null);
  const [realFixtures, setRealFixtures] = useState<{ ronda: number; fixtures: RealFixture[] } | null>(null);
  const [selectedClub, setSelectedClub] = useState<number | null>(null);

  const [playerQ, setPlayerQ] = useState("");
  const [playerPos, setPlayerPos] = useState("");
  const [playerLesionado, setPlayerLesionado] = useState<"todos" | "si" | "no">("todos");
  const [realPlayers, setRealPlayers] = useState<RealPlayer[] | null>(null);
  const [playersLoading, setPlayersLoading] = useState(false);

  // LaLiga: clasificación real + partidos de la jornada (carga perezosa)
  useEffect(() => {
    if (tab !== "laliga" || !leagueId || authLoading || realStandings !== null) return;
    let cancelled = false;
    Promise.all([getRealStandings(leagueId), getRealFixtures(leagueId)])
      .then(([s, f]) => {
        if (!cancelled) {
          setRealStandings(s);
          setRealFixtures(f);
        }
      })
      .catch(() => {
        if (!cancelled) setRealStandings([]);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, leagueId, authLoading, realStandings]);

  // Jugadores: primera visita trae la lista base; la búsqueda reemplaza
  useEffect(() => {
    if (tab !== "jugadores" || !leagueId || authLoading || realPlayers !== null) return;
    let cancelled = false;
    setPlayersLoading(true);
    searchRealPlayers(leagueId)
      .then((p) => {
        if (!cancelled) setRealPlayers(p);
      })
      .catch(() => {
        if (!cancelled) setRealPlayers([]);
      })
      .finally(() => {
        if (!cancelled) setPlayersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, leagueId, authLoading, realPlayers]);

  const buscarJugadores = () => {
    if (!leagueId) return;
    setPlayersLoading(true);
    searchRealPlayers(leagueId, {
      q: playerQ.trim(),
      pos: playerPos,
      lesionado:
        playerLesionado === "si" ? true : playerLesionado === "no" ? false : undefined,
    })
      .then(setRealPlayers)
      .catch(() => setRealPlayers([]))
      .finally(() => setPlayersLoading(false));
  };

  const resumen: DataItem[] = [
    { label: "Puntos", value: points == null ? "—" : String(points), hint: "Total de la temporada" },
    {
      label: "Posición",
      value: position == null ? "—" : `${position}º`,
      hint: totalTeams ? `de ${totalTeams} equipos` : undefined,
    },
    { label: "Valor de plantilla", value: formatMoney(squadValue), hint: "Valor de mercado actual" },
    { label: "Saldo", value: formatMoney(budget?.saldo), hint: "Presupuesto del equipo" },
    {
      label: "Disponible para pujas",
      value: formatMoney(budget?.disponible_para_pujas),
    },
    { label: "Comprometido en pujas", value: formatMoney(budget?.comprometido_en_pujas) },
    {
      label: "Dinero recibido",
      value: season ? formatMoney(season.economic.total_received) : "—",
      hint: "Ventas y compensaciones",
    },
    {
      label: "Beneficio neto",
      value: season ? formatMoney(season.economic.beneficio) : "—",
      hint: "Recibido − invertido",
    },
    {
      label: "Compras / Ventas",
      value: season ? `${season.economic.compras} / ${season.economic.ventas}` : "—",
    },
  ];

  const estadisticas: DataItem[] = [
    { label: "Goles del equipo", value: teamGoals == null ? "—" : String(teamGoals) },
    { label: "Asistencias del equipo", value: teamAssists == null ? "—" : String(teamAssists) },
    {
      label: "Porterías a cero",
      value: season ? String(season.totals.clean_sheets) : "—",
      hint: "defensas con ≥ 60 min",
    },
    {
      label: "Jugadores MVP",
      value: season ? String(season.totals.mvp_count) : "—",
      hint: "capitán destacado por jornada",
    },
    {
      label: "Jornadas puntuadas",
      value: season ? String(season.totals.matchdays_played) : "—",
      hint: "alineaciones cerradas",
    },
    { label: "Jugadores en plantilla", value: squadSize == null ? "—" : String(squadSize) },
    { label: "Pujas activas", value: activeBids == null ? "—" : String(activeBids) },
    { label: "Jornada actual", value: user?.current_matchday ? String(user.current_matchday) : "—" },
    {
      label: "Tarjetas / Lesiones",
      value: "Próximamente",
      hint: "El backend aún no lo expone",
    },
  ];

  const personalRecords: DataItem[] = season
    ? [
        {
          label: "Mejor jornada",
          value: season.records.mejor_jornada ? `${season.records.mejor_jornada.points} pts` : "—",
          hint: season.records.mejor_jornada ? `Jornada ${season.records.mejor_jornada.matchday}` : "Sin jornadas jugadas",
        },
        {
          label: "Peor jornada",
          value: season.records.peor_jornada ? `${season.records.peor_jornada.points} pts` : "—",
          hint: season.records.peor_jornada ? `Jornada ${season.records.peor_jornada.matchday}` : "Sin jornadas jugadas",
        },
        {
          label: "Mejor goleada",
          value: season.records.mejor_goleada ? `${season.records.mejor_goleada.goals} goles` : "—",
          hint: season.records.mejor_goleada ? `Jornada ${season.records.mejor_goleada.matchday}` : "Sin goles aún",
        },
        {
          label: "Mejor racha",
          value: season.records.mejor_racha ? `${season.records.mejor_racha} jornadas` : "—",
          hint: "con puntos",
        },
        {
          label: "Mejor compra",
          value: season.records.mejor_compra ? `+${formatMoney(season.records.mejor_compra.gain)}` : "—",
          hint: season.records.mejor_compra ? `${season.records.mejor_compra.player_name} (valor actual ${formatMoney(season.records.mejor_compra.current_value)})` : "Sin valoraciones",
        },
      ]
    : [];

  return (
    <main className={styles.page}>
      {/* CABECERA */}
      <header className={styles.header}>
        <h1>Datos</h1>
        <p>Toda tu temporada en cifras</p>
      </header>

      {/* NAVEGACIÓN */}
      <MainNavigation />

      {/* PESTAÑAS */}
      <section className={styles.tabs}>
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={tab === t.key ? styles.activeTab : undefined}
          >
            {t.label}
          </button>
        ))}
      </section>

      {error && <div className={styles.errorBox}>Error: {error}</div>}
      {loading && <p className={styles.muted}>Cargando tus datos…</p>}

      {!loading && !error && (
        <>
          {tab === "resumen" && (
            <section className={styles.section}>
              <h2>Resumen de temporada</h2>
              <div className={styles.summaryGrid}>
                {resumen.map((item) => (
                  <div key={item.label} className={styles.summaryCard}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    {item.hint && <em className={styles.hint}>{item.hint}</em>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === "estadisticas" && (
            <section className={styles.section}>
              <h2>Estadísticas de tu equipo</h2>
              <div className={styles.statsGrid}>
                {estadisticas.map((item) => (
                  <div key={item.label} className={styles.statCard}>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
              <p className={styles.sectionNote}>
                MVP, porterías a cero, tarjetas y lesiones se activarán en próximas
                versiones.
              </p>
            </section>
          )}

          {tab === "graficos" && (
            <section className={styles.section}>
              <h2>Gráficos</h2>
              {evolution && evolution.length >= 2 ? (
                <div className={styles.graphGrid}>
                  <div className={styles.graphCard}>
                    <span className={styles.graphIcon}>📈</span>
                    <div className={styles.graphTitle}>Evolución de puntos</div>
                    <TrendChart
                      values={evolution.map((e) => e.cumulative_points)}
                      color="#43a047"
                    />
                    <p className={styles.chartCaption}>
                      J.{evolution[0].matchday} → J.
                      {evolution[evolution.length - 1].matchday} ·{" "}
                      {evolution[evolution.length - 1].cumulative_points} pts acumulados
                    </p>
                  </div>
                  <div className={styles.graphCard}>
                    <span className={styles.graphIcon}>🏆</span>
                    <div className={styles.graphTitle}>
                      Evolución de la posición
                    </div>
                    <TrendChart
                      values={evolution.map((e) => e.position)}
                      color="#e69500"
                      invert
                    />
                    <p className={styles.chartCaption}>
                      Posición actual: {evolution[evolution.length - 1].position}º de{" "}
                      {totalTeams || "—"} equipos
                    </p>
                  </div>
                  <div className={styles.graphCard}>
                    <span className={styles.graphIcon}>📊</span>
                    <div className={styles.graphTitle}>
                      Goles y asistencias por jornada
                    </div>
                    <BarsChart
                      goals={evolution.map((e) => e.goals)}
                      assists={evolution.map((e) => e.assists)}
                    />
                    <p className={styles.chartCaption}>
                      {evolution.reduce((a, e) => a + e.goals, 0)} goles ·{" "}
                      {evolution.reduce((a, e) => a + e.assists, 0)} asistencias
                    </p>
                  </div>
                </div>
              ) : (
                <div className={styles.graphGrid}>
                  {[
                    { icon: "📈", title: "Evolución de puntos" },
                    { icon: "🏆", title: "Evolución de la posición" },
                    { icon: "📊", title: "Goles y asistencias por jornada" },
                  ].map((g) => (
                    <div key={g.title} className={styles.graphCard}>
                      <span className={styles.graphIcon}>{g.icon}</span>
                      <div className={styles.graphTitle}>{g.title}</div>
                      <p className={styles.graphNote}>
                        Aparecerá a partir de la 2ª jornada jugada.
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === "recordos" && (
            <section className={styles.section}>
              <h2>Récords</h2>
              {season && personalRecords.length > 0 && (
                <>
                  <h3 className={styles.subHeading}>Tus récords</h3>
                  <div className={styles.statsGrid}>
                    {personalRecords.map((item) => (
                      <div key={item.label} className={styles.statCard}>
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                        {item.hint && <em className={styles.hint}>{item.hint}</em>}
                      </div>
                    ))}
                  </div>
                </>
              )}
              <h3 className={styles.subHeading}>Récords de la liga</h3>
              {achievements.length === 0 ? (
                <div className={styles.emptyNote}>
                  Aún no hay récords. ¡Que empiece la liga!
                </div>
              ) : (
                <div className={styles.recordsGrid}>
                  {achievements.map((a, i) => {
                    const isMine =
                      !!user?.team_name && a.owner === user.team_name;
                    return (
                      <div key={i} className={styles.recordCard}>
                        <span className={styles.recordTitle}>{a.title}</span>
                        <strong className={styles.recordValue}>{a.value}</strong>
                        <span className={styles.recordOwner}>
                          {isMine ? "👑 " : ""}
                          {a.owner}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === "laliga" && (
            <section className={styles.section}>
              <h2>LaLiga · Clasificación real</h2>
              {realStandings === null ? (
                <p className={styles.muted}>Cargando datos reales…</p>
              ) : realStandings.length === 0 ? (
                <div className={styles.emptyNote}>
                  Sin datos reales disponibles en este momento.
                </div>
              ) : (
                <>
                  <div className={styles.ligaTableWrap}>
                    <table className={styles.ligaTable}>
                      <thead>
                        <tr>
                          <th>Pos</th>
                          <th>Club</th>
                          <th>PJ</th>
                          <th>G</th>
                          <th>E</th>
                          <th>P</th>
                          <th>GF</th>
                          <th>GC</th>
                          <th>Dif</th>
                          <th>Pts</th>
                          <th>Últimos 5</th>
                        </tr>
                      </thead>
                      <tbody>
                        {realStandings.map((s) => (
                          <tr
                            key={s.id}
                            className={
                              selectedClub === s.equipo_id ? styles.ligaRowSelected : undefined
                            }
                            onClick={() =>
                              setSelectedClub(selectedClub === s.equipo_id ? null : s.equipo_id)
                            }
                          >
                            <td>{s.posicion}</td>
                            <td>{s.equipo_nombre}</td>
                            <td>{s.jugados}</td>
                            <td>{s.victorias}</td>
                            <td>{s.empates}</td>
                            <td>{s.derrotas}</td>
                            <td>{s.goles_favor}</td>
                            <td>{s.goles_contra}</td>
                            <td>
                              {s.diferencia_goles > 0 ? `+${s.diferencia_goles}` : s.diferencia_goles}
                            </td>
                            <td>{s.puntos}</td>
                            <td>
                              {s.forma.map((f, i) => (
                                <span
                                  key={i}
                                  className={`${styles.formBadge} ${
                                    f === "V" ? styles.formV : f === "E" ? styles.formE : styles.formD
                                  }`}
                                >
                                  {f}
                                </span>
                              ))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className={styles.muted}>Toca un club para ver su resumen.</p>
                  {selectedClub !== null &&
                    (() => {
                      const c = realStandings.find((x) => x.equipo_id === selectedClub);
                      if (!c) return null;
                      return (
                        <div className={styles.clubCard}>
                          <h3>{c.equipo_nombre}</h3>
                          <div className={styles.summaryGrid}>
                            <div className={styles.summaryCard}>
                              <span>Puntos</span>
                              <strong>{c.puntos}</strong>
                            </div>
                            <div className={styles.summaryCard}>
                              <span>V · E · D</span>
                              <strong>
                                {c.victorias} · {c.empates} · {c.derrotas}
                              </strong>
                            </div>
                            <div className={styles.summaryCard}>
                              <span>Goles</span>
                              <strong>
                                {c.goles_favor} – {c.goles_contra}
                              </strong>
                            </div>
                            <div className={styles.summaryCard}>
                              <span>Diferencia</span>
                              <strong>
                                {c.diferencia_goles > 0 ? `+${c.diferencia_goles}` : c.diferencia_goles}
                              </strong>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  <h3 className={styles.subHeading}>
                    Partidos de la jornada {realFixtures?.ronda ?? "—"}
                  </h3>
                  {realFixtures && realFixtures.fixtures.length > 0 ? (
                    <div className={styles.fixtureList}>
                      {realFixtures.fixtures.map((f) => (
                        <div key={f.id} className={styles.fixtureRow}>
                          <span>{f.equipo_local_nombre}</span>
                          <strong className={styles.fixtureScore}>
                            {f.marcador_local != null && f.marcador_visitante != null
                              ? `${f.marcador_local} – ${f.marcador_visitante}`
                              : "vs"}
                          </strong>
                          <span>{f.equipo_visitante_nombre}</span>
                          <em className={styles.muted}>
                            {f.tipo_estado === "finished"
                              ? "Finalizado"
                              : f.tipo_estado === "postponed"
                                ? "Aposentado"
                                : "Por jugar"}
                          </em>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={styles.emptyNote}>Sin partidos para esta jornada.</div>
                  )}
                </>
              )}
            </section>
          )}

          {tab === "jugadores" && (
            <section className={styles.section}>
              <h2>Jugadores reales</h2>
              <div className={styles.searchControls}>
                <input
                  className={styles.searchInput}
                  placeholder="Buscar por nombre…"
                  value={playerQ}
                  onChange={(e) => setPlayerQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && buscarJugadores()}
                />
                <select value={playerPos} onChange={(e) => setPlayerPos(e.target.value)}>
                  <option value="">Posición</option>
                  <option value="G">Portero</option>
                  <option value="D">Defensa</option>
                  <option value="M">Mediocampista</option>
                  <option value="F">Delantero</option>
                </select>
                <select
                  value={playerLesionado}
                  onChange={(e) => setPlayerLesionado(e.target.value as "todos" | "si" | "no")}
                >
                  <option value="todos">Todos</option>
                  <option value="si">Lesionados</option>
                  <option value="no">No lesionados</option>
                </select>
                <button className={styles.searchBtn} onClick={buscarJugadores}>
                  Buscar
                </button>
              </div>
              {playersLoading ? (
                <p className={styles.muted}>Buscando jugadores…</p>
              ) : (
                <div className={styles.playerList}>
                  {(realPlayers ?? []).map((p) => (
                    <div key={p.id} className={styles.playerSearchRow}>
                      <strong>{p.nombre}</strong>
                      <span>{p.equipo_nombre ?? "—"}</span>
                      <span>{p.posicion ?? "—"}</span>
                      {p.lesionado ? <span className={styles.injuryBadge}>Lesionado</span> : null}
                    </div>
                  ))}
                  {realPlayers?.length === 0 && (
                    <div className={styles.emptyNote}>Sin resultados.</div>
                  )}
                </div>
              )}
              <p className={styles.sectionNote}>
                Datos reales de LaLiga: posición del proveedor (G/D/M/F) y estado de
                lesión activo.
              </p>
            </section>
          )}
        </>
      )}
    </main>
  );
}

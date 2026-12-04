"use client";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import MainNavigation from "@/components/MainNavigation/MainNavigation";
import {
  getFantasyStandings, getAchievements, getLeague, scoreMatchday,
  type Standing, type Achievement,
} from "@/lib/api";

import { useAuth } from "@/lib/auth";
import { useLeagueLive } from "@/lib/league-live";

const formatearValor = (v: number) => new Intl.NumberFormat("es-ES").format(v) + " €";

export default function LigaPage() {
  const { user, loading: authLoading, leagueId, userLeagueId } = useAuth();
  const [generalStandings, setGeneralStandings] = useState<Standing[]>([]);
  const [matchdayStandings, setMatchdayStandings] = useState<Standing[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [activeTab, setActiveTab] = useState<"general" | "jornada">("general");
  const [selectedMatchday, setSelectedMatchday] = useState<number | null>(null);
  const [currentMatchday, setCurrentMatchday] = useState(1);
  const [isOwner, setIsOwner] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [scoringMsg, setScoringMsg] = useState<string | null>(null);
  const [scoringError, setScoringError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMatchday, setLoadingMatchday] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { resultsAvailable, refreshNow } = useLeagueLive();
  const myUserLeagueId = userLeagueId;

  useEffect(() => {
    if (authLoading) return;
    if (!user || !leagueId) {
      setLoading(false);
      return;
    }

    Promise.all([
      getFantasyStandings(leagueId),
      getFantasyStandings(leagueId, 1),
      getAchievements(leagueId),
      getLeague(leagueId),
    ])
      .then(([general, jornada, ach, leagueData]) => {
        setGeneralStandings(general);
        setMatchdayStandings(jornada);
        setAchievements(ach);
        setCurrentMatchday(leagueData.league?.current_matchday || 1);
        setIsOwner(user?.id != null && leagueData.league?.owner_id === user.id);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [authLoading, leagueId, user]);

  const handleMatchdayChange = (md: number | null) => {
    if (!leagueId) return;
    setSelectedMatchday(md);
    if (md && activeTab === "jornada") {
      setLoadingMatchday(true);
      getFantasyStandings(leagueId, md)
        .then((data) => setMatchdayStandings(data))
        .catch((e) => setError(e.message))
        .finally(() => setLoadingMatchday(false));
    }
  };

  const handleScoreMatchday = async () => {
    if (!leagueId || !user || !isOwner || scoring) return;
    setScoring(true);
    setScoringError(null);
    setScoringMsg(null);
    try {
      const out = await scoreMatchday(leagueId, currentMatchday);
      const n = Object.keys(out.results ?? {}).length;
      setScoringMsg(
        out.advanced_to
          ? `Jornada ${currentMatchday} cerrada y puntuada (${n} equipos). La liga pasa a la jornada ${out.advanced_to}.`
          : `Jornada ${currentMatchday} puntuada (${n} equipos).`
      );
      // La vigía global detecta el cambio y actualiza la sesión + esta pantalla.
      refreshNow();
    } catch (e) {
      setScoringError(e instanceof Error ? e.message : "No se pudo cerrar la jornada.");
    } finally {
      setScoring(false);
    }
  };




  const currentStandings = activeTab === "general" ? generalStandings : matchdayStandings;

  if (loading || authLoading) return <div className={styles.page}>Cargando liga...</div>;
  if (!user) {
    return (
      <main className={styles.page}>
        <header className={styles.header}>
          <h1>Liga</h1>
          <p>Inicia sesión para ver la clasificación</p>
        </header>
        <MainNavigation />
      </main>
    );
  }

  return (
    <main className={styles.page}>

      {/* CABECERA */}
      <header className={styles.header}>
        <h1>Liga</h1>
        <p>Clasificación y hazañas de la competición</p>
      </header>

      <MainNavigation />

      {/* ESTADO EN VIVO de la jornada */}
      <section className={styles.statusBar} aria-live="polite">
        <span className={styles.liveDot} aria-hidden="true" />
        <span className={styles.statusText}>
          {resultsAvailable
            ? `Jornada ${currentMatchday}: ya hay resultados de SofaScore — cierre automático en marcha`
            : `Jornada actual ${currentMatchday} — vigilando resultados de SofaScore`}
        </span>
      </section>

      {/* CONTROL DE JORNADA (solo el dueño de la liga) */}
      {isOwner && (
        <section className={styles.control}>
          <button
            className={styles.controlBtn}
            onClick={handleScoreMatchday}
            disabled={scoring}
          >
            {scoring ? "Cerrando jornada..." : `⚽ Cerrar jornada ${currentMatchday}`}
          </button>
          {scoringMsg && <p className={styles.controlSuccess}>{scoringMsg}</p>}
          {scoringError && <p className={styles.controlError}>{scoringError}</p>}

        </section>
      )}

      {/* PESTAÑAS */}
      <section className={styles.tabs}>
        <button
          className={activeTab === "general" ? styles.activeTab : ""}
          onClick={() => setActiveTab("general")}
        >
          Clasificación general
        </button>
        <button
          className={activeTab === "jornada" ? styles.activeTab : ""}
          onClick={() => setActiveTab("jornada")}
        >
          Jornada
        </button>
      </section>

      {/* FILTRO JORNADA - dinámico según current_matchday */}
      {activeTab === "jornada" && (
        <section className={styles.selector}>
          <label>Jornada</label>
          <select
            value={selectedMatchday || ""}
            onChange={(e) => handleMatchdayChange(e.target.value ? parseInt(e.target.value) : null)}
            disabled={loadingMatchday}
          >
            <option value="">Actual (J{currentMatchday})</option>
            {Array.from({ length: currentMatchday }, (_, i) => i + 1).map((md) => (
              <option key={md} value={md}>Jornada {md}</option>
            ))}
          </select>
          {loadingMatchday && <span className={styles.loadingSmall}>Cargando...</span>}
        </section>
      )}

      {/* CLASIFICACIÓN */}
      <section className={styles.classification}>
        <h2>
          {activeTab === "general" ? "Clasificación general" : `Clasificación jornada ${selectedMatchday || currentMatchday}`}
        </h2>

        <div className={styles.table}>
          {error && <p className={styles.error}>Error: {error}</p>}
          {!loading && !error && currentStandings.length === 0 && (
            <p className={styles.empty}>No hay datos de clasificación disponibles.</p>
          )}
          {!loading && !error && currentStandings.length > 0 && (
            currentStandings.map((team, index) => {
              const isMe = team.user_league_id === myUserLeagueId;
              return (
                <div
                  key={team.user_league_id}
                  className={`${styles.row} ${isMe ? styles.myRow : ""}`}
                >
                  <span className={styles.position}>
                    {index + 1}
                  </span>
                  <div className={styles.avatar} title={team.team_name}>
                    {isMe ? "👑" : team.team_name?.trim().charAt(0).toUpperCase() || "👤"}
                  </div>
                  <strong className={isMe ? styles.myTeam : ""}>
                    {team.team_name} {isMe && <span className={styles.meBadge}>(Tú)</span>}
                  </strong>
                  <span className={styles.points}>
                    {team.points} pts
                  </span>
                  <span className={styles.squadValue}>
                    {formatearValor(team.squad_value)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* HAZAÑAS */}
      <section className={styles.records}>
        <h2>
          🏅 Hazañas
        </h2>

        <div className={styles.recordGrid}>
          {achievements.length > 0 ? (
            achievements.map((ach, i) => (
              <div key={`${ach.type}-${i}`} className={styles.recordCard}>
                <div className={styles.recordTitle}>{ach.title}</div>
                <div className={styles.recordOwner}>{ach.owner}</div>
                <div className={styles.recordValue}>
                  {typeof ach.value === "number" ? formatearValor(ach.value) : ach.value}
                </div>
              </div>
            ))
          ) : (
            <>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>🔥 Mejor racha</div>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>💰 Mejor rendimiento económico</div>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>💸 Once más barato</div>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>⭐ Mayor puntuación</div>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>⚽ Más goles</div>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>👑 Más MVP</div>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>🟥 Más expulsados</div>
              <div className={`${styles.recordCard} ${styles.emptyCard}`}>👟 Once más caro</div>
            </>
          )}
        </div>
      </section>

    </main>
  );
}
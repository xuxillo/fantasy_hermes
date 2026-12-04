"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";
import MainNavigation from "@/components/MainNavigation/MainNavigation";
import { useAuth } from "@/lib/auth";
import {
  getAchievements, getLeague,
  resetLeague, grantLeagueBudget, setLeagueMarketSize,
  getLeagueTransfers, cancelLeagueTransfer,
  getLeagueSofaStatus, refreshLeagueSofa,
  type Achievement, type LeagueTransfers, type SofaUpdateStatus,
} from "@/lib/api";
import { useLeagueLive } from "@/lib/league-live";

type LeagueMember = {
  user_league_id: number;
  username: string;
  team_name: string;
  budget: number;
};

const formatearValor = (v: number) => new Intl.NumberFormat("es-ES").format(v) + " €";

export default function PerfilPage() {
  const { user, logout, leagueId } = useAuth();
  const router = useRouter();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loadingAch, setLoadingAch] = useState(true);
  // Herramientas del creador (solo el dueño de la liga)
  const [isOwner, setIsOwner] = useState(false);
  const [members, setMembers] = useState<LeagueMember[]>([]);
  const [realMatchday, setRealMatchday] = useState(1);
  const [resetFrom, setResetFrom] = useState("");
  const [grantTeam, setGrantTeam] = useState("");
  const [grantAmount, setGrantAmount] = useState("");
  const [marketSize, setMarketSize] = useState("20");
  const [transfers, setTransfers] = useState<LeagueTransfers | null>(null);
  const [sofa, setSofa] = useState<SofaUpdateStatus | null>(null);
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);
  const { refreshNow } = useLeagueLive();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  const refreshAdminData = async (id: number) => {
    try {
      setTransfers(await getLeagueTransfers(id));
    } catch {
      /* la lista de fichajes es un extra no crítico */
    }
  };

  /** Reinicia la liga: 0 puntos, presupuestos iniciales y plantillas nuevas. */
  const handleResetLeague = async () => {
    if (!leagueId || adminBusy) return;
    let from: number | undefined;
    if (resetFrom.trim() !== "") {
      from = parseInt(resetFrom, 10);
      if (isNaN(from) || from < 1 || from > 39) {
        setAdminError("La jornada de inicio debe estar entre 1 y 39.");
        return;
      }
    }
    const ok = window.confirm(
      `Se va a REINICIAR la liga: se borran todos los puntos, pujas, ofertas y movimientos,\n` +
        `y los equipos vuelven al presupuesto inicial con plantilla nueva.\n` +
        `Jornada de inicio: ${from ?? `la real en curso (J${realMatchday})`}.\n\n¿Continuar?`
    );
    if (!ok) return;
    setAdminBusy(true);
    setAdminError(null);
    setAdminMsg(null);
    try {
      const out = await resetLeague(leagueId, from);
      setAdminMsg(`Liga reiniciada: empieza en la jornada ${out.from_matchday} (${out.teams} equipos, 0 puntos).`);
      // La vigía global detecta el cambio y actualiza la sesión (nueva jornada).
      refreshNow();
    } catch (e) {
      setAdminError(e instanceof Error ? e.message : "No se pudo reiniciar la liga.");
    } finally {
      setAdminBusy(false);
    }
  };

  /** El creador da (o quita) dinero a un equipo. */
  const handleGrantBudget = async () => {
    if (!leagueId || adminBusy) return;
    const teamId = parseInt(grantTeam, 10);
    const amount = parseInt(grantAmount, 10);
    if (isNaN(teamId) || isNaN(amount) || amount === 0) {
      setAdminError("Elige un equipo y una cantidad distinta de 0.");
      return;
    }
    setAdminBusy(true);
    setAdminError(null);
    setAdminMsg(null);
    try {
      const out = await grantLeagueBudget(leagueId, teamId, amount);
      setAdminMsg(`Dinero aplicado: el equipo queda con ${formatearValor(out.budget)}.`);
      setGrantAmount("");
    } catch (e) {
      setAdminError(e instanceof Error ? e.message : "No se pudo aplicar el dinero.");
    } finally {
      setAdminBusy(false);
    }
  };

  /** El creador cambia el nº de jugadores del mercado. */
  const handleSetMarketSize = async () => {
    if (!leagueId || adminBusy) return;
    const size = parseInt(marketSize, 10);
    if (isNaN(size) || size < 5 || size > 60) {
      setAdminError("El tamaño del mercado debe estar entre 5 y 60.");
      return;
    }
    setAdminBusy(true);
    setAdminError(null);
    setAdminMsg(null);
    try {
      const out = await setLeagueMarketSize(leagueId, size);
      setAdminMsg(`Mercado actualizado: se publicarán ${out.market_size} jugadores por jornada.`);
    } catch (e) {
      setAdminError(e instanceof Error ? e.message : "No se pudo actualizar el mercado.");
    } finally {
      setAdminBusy(false);
    }
  };

  /** El creador deshace un fichaje mal hecho. */
  const handleCancelTransfer = async (kind: "purchase" | "offer", refId: number) => {
    if (!leagueId || adminBusy) return;
    const ok = window.confirm("¿Cancelar este fichaje? El jugador y el dinero volverán a su equipo.");
    if (!ok) return;
    setAdminBusy(true);
    setAdminError(null);
    setAdminMsg(null);
    try {
      await cancelLeagueTransfer(leagueId, kind, refId);
      setAdminMsg("Fichaje cancelado: jugador y dinero devueltos.");
      await refreshAdminData(leagueId);
    } catch (e) {
      setAdminError(e instanceof Error ? e.message : "No se pudo cancelar el fichaje.");
    } finally {
      setAdminBusy(false);
    }
  };

  /** El creador fuerza un refresco de SofaScore (corre en segundo plano). */
  const handleSofaRefresh = async () => {
    if (!leagueId || adminBusy) return;
    setAdminBusy(true);
    setAdminError(null);
    setAdminMsg(null);
    try {
      const out = await refreshLeagueSofa(leagueId);
      setAdminMsg(
        out.lanzado
          ? "Refresco de SofaScore arrancando en segundo plano…"
          : "Ya hay un refresco de SofaScore en marcha…"
      );
      // Sonda el estado cada 30 s hasta que el refresco termina (máx. ~20 min).
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 30_000));
        try {
          const s = await getLeagueSofaStatus(leagueId);
          setSofa(s);
          if (!s.en_progreso) {
            setAdminMsg("Datos de SofaScore actualizados.");
            break;
          }
        } catch {
          /* sigo sondeando hasta que el server responda */
        }
      }
    } catch (e) {
      setAdminError(e instanceof Error ? e.message : "No se pudo lanzar el refresco.");
    } finally {
      setAdminBusy(false);
    }
  };

  useEffect(() => {
    if (!user || !leagueId) {
      setLoadingAch(false);
      return;
    }
    getAchievements(leagueId)
      .then((all) => setAchievements(all.filter((a) => a.owner === user.username)))
      .catch(() => setAchievements([]))
      .finally(() => setLoadingAch(false));
  }, [user, leagueId]);

  // Herramientas del creador: solo el dueño ve el panel; se cargan sus datos extra.
  useEffect(() => {
    if (!user || !leagueId) return;
    getLeague(leagueId)
      .then((data) => {
        const owner = user?.id != null && data.league?.owner_id === user.id;
        setIsOwner(owner);
        setMembers(data.members ?? []);
        setRealMatchday(data.league?.real_current_matchday || 1);
        setMarketSize(String(data.league?.market_size || 20));
        if (owner) {
          Promise.all([getLeagueTransfers(leagueId), getLeagueSofaStatus(leagueId)])
            .then(([tr, sf]) => {
              setTransfers(tr);
              setSofa(sf);
            })
            .catch(() => {
              /* Fichajes y estado de SofaScore son extras no críticos */
            });
        }
      })
      .catch(() => setIsOwner(false));
  }, [user, leagueId]);

  return (
    <main className={styles.page}>
      {/* CABECERA */}
      <header className={styles.header}>
        <h1>Perfil</h1>
        <p>Tu historia en Gurutze Fantasy</p>
      </header>

      {/* NAVEGACIÓN */}
      <MainNavigation />

      {/* PERFIL */}
      <section className={styles.profile}>
        <div className={styles.avatar}>
          {user?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatar_url} alt="" />
          ) : (
            "👤"
          )}
        </div>
        <h2>{user?.username ?? "—"}</h2>
        <p>
          {user?.team_name ?? "—"} · {user?.league_name ?? "—"}
        </p>
        <div className={styles.profileInfo}>
          <div>
            <span>Liga</span>
            <strong>{user?.league_id ?? "—"}</strong>
          </div>
          <div>
            <span>Jornada</span>
            <strong>{user?.current_matchday ?? "—"}</strong>
          </div>
          <div>
            <span>Temporadas</span>
            <strong>{user?.leagues_count ?? 1}</strong>
          </div>
          <div>
            <span>Entrada</span>
            <strong>
              {user?.created_at
                ? new Date(user.created_at + (user.created_at.includes("T") ? "" : "Z")).toLocaleDateString("es-ES")
                : "—"}
            </strong>
          </div>
        </div>
      </section>

      {/* CONFIGURACIÓN (Pantalla 06: secundaria) */}
      <section className={styles.settingsRow}>
        <button onClick={() => router.push("/configuracion")}>⚙️ Configuración</button>
      </section>

      {/* HERRAMIENTAS DEL CREADOR (solo el dueño de la liga) */}
      {isOwner && (
        <section className={styles.section}>
          <div className={styles.adminPanel}>
            <h3 className={styles.adminTitle}>⚙️ Herramientas del creador</h3>
            <div className={styles.adminGrid}>
              <div className={styles.adminItem}>
                <label className={styles.adminLabel}>🔄 Reiniciar la liga</label>
                <div className={styles.adminInline}>
                  <input
                    className={styles.adminInput}
                    type="number"
                    min={1}
                    max={39}
                    value={resetFrom}
                    onChange={(e) => setResetFrom(e.target.value)}
                    placeholder={`J${realMatchday}`}
                    title="Jornada de inicio (vacío = la jornada real en curso)"
                  />
                  <button
                    className={styles.adminBtn}
                    onClick={handleResetLeague}
                    disabled={adminBusy}
                  >
                    Reiniciar
                  </button>
                </div>
                <p className={styles.adminHint}>
                  Borra puntos, pujas y ofertas; los equipos vuelven al presupuesto
                  inicial. Jornada vacía = empieza donde va la liga real (J{realMatchday}).
                </p>
              </div>

              <div className={styles.adminItem}>
                <label className={styles.adminLabel}>💰 Dar / quitar dinero</label>
                <div className={styles.adminInline}>
                  <select
                    className={styles.adminInput}
                    value={grantTeam}
                    onChange={(e) => setGrantTeam(e.target.value)}
                  >
                    <option value="">Equipo…</option>
                    {members.map((m) => (
                      <option key={m.user_league_id} value={m.user_league_id}>
                        {m.team_name}
                      </option>
                    ))}
                  </select>
                  <input
                    className={styles.adminInput}
                    type="number"
                    value={grantAmount}
                    onChange={(e) => setGrantAmount(e.target.value)}
                    placeholder="± € (negativo = quitar)"
                  />
                  <button
                    className={styles.adminBtn}
                    onClick={handleGrantBudget}
                    disabled={adminBusy}
                  >
                    Aplicar
                  </button>
                </div>
              </div>

              <div className={styles.adminItem}>
                <label className={styles.adminLabel}>🛒 Jugadores del mercado</label>
                <div className={styles.adminInline}>
                  <input
                    className={styles.adminInput}
                    type="number"
                    min={5}
                    max={60}
                    value={marketSize}
                    onChange={(e) => setMarketSize(e.target.value)}
                  />
                  <button
                    className={styles.adminBtn}
                    onClick={handleSetMarketSize}
                    disabled={adminBusy}
                  >
                    Guardar
                  </button>
                </div>
                <p className={styles.adminHint}>
                  Nº de jugadores publicados en cada cambio de mercado (5–60).
                </p>
              </div>

              <div className={styles.adminItem}>
                <label className={styles.adminLabel}>⚽ Datos de SofaScore (auto)</label>
                <div className={styles.adminInline}>
                  <button
                    className={styles.adminBtn}
                    onClick={handleSofaRefresh}
                    disabled={adminBusy || (sofa?.en_progreso ?? false)}
                  >
                    {sofa?.en_progreso ? "Actualizando…" : "Actualizar ahora"}
                  </button>
                </div>
                <p className={styles.adminHint}>
                  {sofa ? (
                    <>
                      La BD se refresca sola cada ~15 min: baja partidos y stats
                      nuevas sin repetir lo ya descargado. Stats hasta la jornada{" "}
                      {sofa.datos.rondas_con_stats.length > 0
                        ? sofa.datos.rondas_con_stats[sofa.datos.rondas_con_stats.length - 1]
                        : "—"}
                      {" "}({sofa.datos.rondas_con_stats.length} con datos).
                      {sofa.ultimo?.inicio &&
                        ` Última pasada: ${sofa.ultimo.inicio} ($
                        {sofa.ultimo.duracion_s ?? 0}s).`}
                      {sofa.ultimo?.error && (
                        <span className={styles.controlError}>
                          {" "}
                          Último aviso: {sofa.ultimo.error}
                        </span>
                      )}
                      {(sofa.fallos_bloqueo ?? 0) > 0 && (
                        <span className={styles.controlError}>
                          {" "}
                          La IP sigue bloqueada por SofaScore: los reintentos se
                          espacian solos (cada vez el doble, hasta 2 h) y se
                          reanudan al normal cuando el bloqueo se levante.
                        </span>
                      )}
                    </>
                  ) : (
                    "Consultando el estado de los datos…"
                  )}
                </p>
              </div>

              <div className={styles.adminItem}>
                <label className={styles.adminLabel}>
                  🧾 Fichajes recientes (cancelables)
                </label>
                {transfers &&
                transfers.purchases.length + transfers.offers.length > 0 ? (
                  <ul className={styles.transferList}>
                    {transfers.purchases.map((p) => (
                      <li key={`p-${p.id}`}>
                        <span className={styles.transferText}>
                          {p.team_name} fichó a <strong>{p.player}</strong> por{" "}
                          {formatearValor(Math.abs(p.amount))}
                        </span>
                        <button
                          className={styles.cancelBtn}
                          onClick={() => handleCancelTransfer("purchase", p.id)}
                          disabled={adminBusy}
                        >
                          Cancelar
                        </button>
                      </li>
                    ))}
                    {transfers.offers.map((o) => (
                      <li key={`o-${o.id}`}>
                        <span className={styles.transferText}>
                          <strong>{o.target_player}</strong>: {o.offerer_team} ←{" "}
                          {o.target_team}
                          {o.offered_players.length > 0 &&
                            ` (+ ${o.offered_players.join(", ")})`}
                          {o.offered_cash > 0 && ` · ${formatearValor(o.offered_cash)}`}
                        </span>
                        <button
                          className={styles.cancelBtn}
                          onClick={() => handleCancelTransfer("offer", o.id)}
                          disabled={adminBusy}
                        >
                          Cancelar
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={styles.adminHint}>Sin fichajes que cancelar.</p>
                )}
              </div>
            </div>

            {adminMsg && <p className={styles.controlSuccess}>{adminMsg}</p>}
            {adminError && <p className={styles.controlError}>{adminError}</p>}
          </div>
        </section>
      )}

      {/* LOGROS */}
      <section className={styles.section}>
        <h2>🏆 Logros</h2>
        <div className={styles.achievementGrid}>
          {!loadingAch && achievements.length === 0 ? (
            <div className={styles.emptyNote}>
              Aún no has desbloqueado ningún logro. ¡Juega y verás tus medallas aquí!
            </div>
          ) : (
            achievements.map((a, i) => (
              <div key={i} className={styles.achievementCard}>
                {a.title}
                {a.value ? <small> · {String(a.value)}</small> : null}
              </div>
            ))
          )}
        </div>
      </section>

      {/* RÉCORDS */}
      <section className={styles.section}>
        <h2>📖 Récords personales</h2>
        <div className={styles.recordsGrid}>
          <div className={styles.emptyNote}>
            Aún no hay récords. Se irán calculando a medida que avances en la liga.
          </div>
        </div>
      </section>

      {/* CONFIGURACIÓN */}
      <section className={styles.section}>
        <button className={styles.settingsButton} onClick={handleLogout}>
          🚪 Cerrar sesión
        </button>
      </section>
    </main>
  );
}

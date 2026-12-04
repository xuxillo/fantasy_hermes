"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./page.module.css";
import MainNavigation from "@/components/MainNavigation/MainNavigation";
import { useAuth } from "@/lib/auth";
import { getBudget, getReminders, getSupertablao, getRealFixtures, type BudgetInfo, type Reminder, type SupertablaoEntry, type RealFixture } from "@/lib/api";

const formatMoney = (n: number) => new Intl.NumberFormat("es-ES").format(n) + " €";

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(hours / 24);
  if (hours < 1) return "Hace un momento";
  if (hours < 24) return `Hace ${hours}h`;
  if (days < 7) return `Hace ${days}d`;
  return new Date(dateStr).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
};

const typeConfig: Record<string, { icon: string; label: string; color: string; bg: string }> = {
  mercado: { icon: "💰", label: "MERCADO", color: "#1976d2", bg: "#e3f2fd" },
  salseo: { icon: "🤝", label: "SALSEO", color: "#7b1fa2", bg: "#f3e5f5" },
  jornada: { icon: "⚽", label: "JORNADA", color: "#388e3c", bg: "#e8f5e9" },
  clasificacion: { icon: "🏆", label: "CLASIFICACIÓN", color: "#f57f17", bg: "#fff8e1" },
  goles: { icon: "🥅", label: "GOLES", color: "#d32f2f", bg: "#fbe9e7" },
  record: { icon: "📊", label: "RÉCORD", color: "#00695c", bg: "#e0f2f1" },
  economia: { icon: "💸", label: "ECONOMÍA", color: "#5d4037", bg: "#efebe9" },
};

function SupertablaoCard({ entry, index }: { entry: SupertablaoEntry; index: number }) {
  const config = typeConfig[entry.type] || typeConfig.mercado;
  const isNew = JSON.parse(entry.read_by || "[]").length === 0;

  return (
    <article
      key={entry.id}
      className={`${styles.superCard} ${entry.type} ${isNew ? styles.unread : ""}`}
      style={{
        "--accent-color": config.color,
        "--card-bg": config.bg,
        animationDelay: `${index * 0.08}s`,
      } as React.CSSProperties}
    >
      <div className={styles.cardHeader}>
        <span className={styles.typeBadge} style={{ backgroundColor: config.color }}>
          {config.icon} {config.label}
        </span>
        <time className={styles.timestamp} dateTime={entry.created_at}>
          {timeAgo(entry.created_at)}
        </time>
      </div>

      <div className={styles.cardBody}>
        <h3 className={styles.cardTitle}>{entry.title}</h3>
        <p className={styles.cardContent}>{entry.content}</p>
      </div>

      {entry.related_player_ids && (
        <div className={styles.cardFooter}>
          <button className={styles.actionBtn} onClick={() => window.location.href = `/mercado`}>
            🔍 Ver en Mercado
          </button>
        </div>
      )}
    </article>
  );
}

export default function Home() {
  const { leagueId, user, loading: authLoading } = useAuth();
  const [budget, setBudget] = useState<BudgetInfo | null>(null);
  const [supertablao, setSupertablao] = useState<SupertablaoEntry[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [fixtures, setFixtures] = useState<{ ronda: number; fixtures: RealFixture[] } | null>(null);
  const [countdownS, setCountdownS] = useState<number | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const remindersLoaded = useRef(false);

  useEffect(() => {
    if (authLoading) return;
    if (!leagueId) {
      setLoading(false);
      return;
    }
    Promise.all([
      getBudget(leagueId),
      getSupertablao(leagueId, 20),
    ])
      .then(([b, s]) => {
        setBudget(b);
        setSupertablao(s);
      })
      .catch((e) => console.error("Home load error:", e))
      .finally(() => setLoading(false));
  }, [authLoading, leagueId]);

  // Recordatorios (Canon §9): el endpoint es de una sola lectura, así que lo
  // leemos una única vez por mount (el ref evita el doble fetch de StrictMode).
  useEffect(() => {
    if (authLoading || !leagueId || remindersLoaded.current) return;
    remindersLoaded.current = true;
    getReminders(leagueId)
      .then(setReminders)
      .catch((e) => console.error("Reminders load error:", e));
  }, [authLoading, leagueId]);

  // PRÓXIMA JORNADA: fetch fixtures + countdown
  useEffect(() => {
    if (authLoading || !leagueId) return;
    let mounted = true;
    const fetchFixtures = async (ronda: number) => {
      try {
        const data = await getRealFixtures(leagueId, ronda);
        if (!mounted) return;
        setFixtures(data);
        // Calcular countdown al primer partido no empezado
        const now = Date.now();
        const upcoming = data.fixtures
          .filter((f) => f.fecha && f.tipo_estado !== "finished")
          .sort((a, b) => new Date(a.fecha!).getTime() - new Date(b.fecha!).getTime())[0];
        if (upcoming) {
          const kickoff = new Date(upcoming.fecha!).getTime();
          const diff = Math.max(0, Math.floor((kickoff - now) / 1000));
          setCountdownS(diff);
          if (countdownTimer.current) clearInterval(countdownTimer.current);
          countdownTimer.current = setInterval(() => {
            setCountdownS((prev) => (prev && prev > 0 ? prev - 1 : 0));
          }, 1000);
        } else {
          // Todos terminados: fetch siguiente jornada
          if (data.ronda < 38) {
            const next = await getRealFixtures(leagueId, data.ronda + 1);
            if (mounted) setFixtures(next);
          }
          setCountdownS(null);
        }
      } catch (e) {
        console.error("Fixtures load error:", e);
      }
    };
    // Usar current_matchday de la liga (o user.current_matchday si no hay liga)
    // Aquí asumimos que getLeaguesStatus o similar da la jornada actual
    // Por simplicidad usamos 1 como fallback; en producción leerlo del contexto
    // TODO: obtener current_matchday real del backend
    // fetchFixtures(user?.current_matchday ?? 1);
    // Como no tenemos current_matchday directo, usamos league status endpoint
    // Fetch directo: la jornada "en curso" suele ser la del usuario
    const md = user?.current_matchday ?? 1;
    fetchFixtures(md);
    return () => {
      mounted = false;
      if (countdownTimer.current) clearInterval(countdownTimer.current);
    };
  }, [authLoading, leagueId, user?.current_matchday]);

  const reminderIcons: Record<string, string> = {
    oferta: "📨",
    contrato: "⏳",
    pujas: "💰",
    lesion: "🏥",
  };

  const visibleEntries = showMore ? supertablao : supertablao.slice(0, 5);

  if (loading) return <div className={styles.page}>Cargando...</div>;

  return (
    <main className={styles.page}>

      {/* CABECERA */}
      <header className={styles.header}>
        <h1 className={styles.title}>Gurutze Fantasy</h1>
        <p className={styles.subtitle}>La liga que se narra sola</p>
        {user?.invite_code && (
          <p className={styles.subtitle}>
            Liga: <strong>{user.league_name ?? "—"}</strong> · Código de invitación:{" "}
            <strong>{user.invite_code}</strong>
          </p>
        )}
      </header>

      <MainNavigation />

      {/* PRESUPUESTO - Compacto en la parte superior */}
      <section className={styles.budgetSection}>
        <div className={styles.budgetCard}>
          <div className={styles.budgetHeader}>💰 Tu poder de fuego</div>
          <div className={styles.money}>{budget ? formatMoney(budget.disponible_para_pujas) : "—"}</div>
          {budget && (
            <div className={styles.budgetDetails}>
              <div><span>Saldo</span><strong style={{ color: budget.en_negativo ? "#c62828" : "#2e7d32" }}>{formatMoney(budget.saldo)}</strong></div>
              <div><span>Pufo</span><strong>{formatMoney(budget.pufo_permitido)}</strong></div>
              <div><span>Comprometido</span><strong>{formatMoney(budget.comprometido_en_pujas)}</strong></div>
            </div>
          )}
        </div>
      </section>

      {/* RECORDATORIOS */}
      {reminders.length > 0 && (
        <section className={styles.reminderSection}>
          <div className={styles.reminderCard}>
            <div className={styles.reminderHeader}>🔔 Tienes {reminders.length} aviso{reminders.length > 1 ? "s" : ""}</div>
            <ul className={styles.list}>
              {reminders.map((r) => (
                <li key={r.key}>
                  <span aria-hidden>{reminderIcons[r.tipo] || "🔔"}</span> {r.texto}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* PRÓXIMA JORNADA - Calendario + Countdown */}
      {fixtures && (
        <section className={styles.fixturesSection}>
          <header className={styles.fixturesHeader}>
            <span className={styles.fixturesIcon}>📅</span>
            <h2 className={styles.fixturesTitle}>
              {countdownS !== null && countdownS > 0 ? (
                <>
                  Próxima jornada (J{fixtures.ronda}) —
                  <span className={styles.countdown}>
                    {Math.floor(countdownS / 3600)}h {Math.floor((countdownS % 3600) / 60)}m
                  </span>
                </>
              ) : (
                <>
                  Jornada {fixtures.ronda}
                  {fixtures.fixtures.some((f) => f.tipo_estado === "finished") && (
                    <span className={styles.badgeFinished}>Terminada</span>
                  )}
                </>
              )}
            </h2>
          </header>
          <div className={styles.fixturesList}>
            {fixtures.fixtures.slice(0, 5).map((f) => (
              <div key={f.id} className={styles.fixtureCard}>
                <div className={styles.fixtureTeams}>
                  <span className={styles.fixtureHome}>{f.equipo_local_nombre}</span>
                  <span className={styles.fixtureVs}>vs</span>
                  <span className={styles.fixtureAway}>{f.equipo_visitante_nombre}</span>
                </div>
                <div className={styles.fixtureMeta}>
                  {f.fecha && (
                    <time className={styles.fixtureTime} dateTime={f.fecha}>
                      {new Date(f.fecha).toLocaleString("es-ES", { weekday: "short", hour: "2-digit", minute: "2-digit" })}
                    </time>
                  )}
                  <span className={`fixture-status ${f.tipo_estado.toLowerCase()}`}>
                    {f.tipo_estado === "finished"
                      ? `✅ ${f.marcador_local} - ${f.marcador_visitante}`
                      : f.tipo_estado === "in_progress"
                      ? "🔴 EN JUEGO"
                      : "⏳ Pendiente"}
                  </span>
                </div>
              </div>
            ))}
            {fixtures.fixtures.length > 5 && (
              <a href={`/datos?ronda=${fixtures.ronda}`} className={styles.fixturesMore}>
                Ver los {fixtures.fixtures.length - 5} partidos restantes →
              </a>
            )}
          </div>
        </section>
      )}

      {/* SUPERTABLÓN - PROTAGONISTA */}
      <section className={styles.superSection}>
        <header className={styles.superHeader}>
          <div className={styles.superTitleWrapper}>
            <span className={styles.superIcon}>📰</span>
            <h2 className={styles.superTitle}>SUPERTABLÓN</h2>
          </div>
          <p className={styles.superSubtitle}>La crónica de tu liga, escrita con intención</p>
        </header>

        {supertablao.length > 0 ? (
          <>
            <div className={styles.superFeed}>
              {visibleEntries.map((entry, idx) => (
                <SupertablaoCard key={entry.id} entry={entry} index={idx} />
              ))}
            </div>

            {supertablao.length > 5 && (
              <button
                className={styles.loadMoreBtn}
                onClick={() => setShowMore(!showMore)}
              >
                {showMore ? (
                  <>
                    <span>⬆</span> Mostrar menos
                  </>
                ) : (
                  <>
                    <span>⬇</span> Ver más historias ({supertablao.length - 5} más)
                  </>
                )}
              </button>
            )}
          </>
        ) : (
          <div className={styles.emptySuper}>
            <span className={styles.emptyIcon}>📭</span>
            <h3>El Supertablón está en silencio</h3>
            <p>Cuando haya fichajes, ofertas, goles o salseo... aparecerá aquí.</p>
            <p className={styles.emptyHint}>La liga acaba de empezar. ¡Dale tiempo!</p>
          </div>
        )}

      </section>

    </main>
  );
}
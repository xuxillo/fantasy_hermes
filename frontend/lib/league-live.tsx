"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getLeagueStatus, type LeagueStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import styles from "./league-live.module.css";

const POLL_MS = 30000;
const TOAST_MS = 6000;

interface LeagueLiveContextValue {
  /** Jornada actual (null si aún no hay sesión/liga). */
  currentMatchday: number | null;
  /** ¿Ya hay resultados de la jornada actual en SofaScore? */
  resultsAvailable: boolean;
  /** Jornada más recientemente cerrada detectada (null si ninguna aún). */
  lastClosed: number | null;
  /** Cambia en cada cierre detectado → útil para reaccionar. */
  version: number;
  /** Aviso global temporal (null si no hay). */
  toast: string | null;
  /** Fuerza un sondeo inmediato del estado. */
  refreshNow: () => void;
  /** Cierra el aviso manualmente. */
  dismissToast: () => void;
}

const LeagueLiveContext = createContext<LeagueLiveContextValue | undefined>(undefined);

/**
 * Vigía global de la jornada.
 *
 * Sonda `GET /leagues/{id}/status` cada POLL_MS. Cuando detecta que la
 * jornada se ha cerrado (actual o manual): muestra un aviso global (en todas
 * las pantallas), sube `version` y refresca la sesión (auth.refresh) para que
 * Equipo/Datos/Liga vean la nueva `current_matchday`.
 */
export function LeagueLiveProvider({ children }: { children: ReactNode }) {
  const { user, leagueId, refresh } = useAuth();

  const [currentMatchday, setCurrentMatchday] = useState<number | null>(null);
  const [resultsAvailable, setResultsAvailable] = useState(false);
  const [lastClosed, setLastClosed] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const lastSeenRef = useRef<number | null>(null);
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  const applyStatus = useCallback((status: LeagueStatus) => {
    setResultsAvailable(status.results_available);
    const last = lastSeenRef.current;
    const changed = last != null && status.current_matchday !== last;
    if (changed) {
      setLastClosed(last);
      setVersion((v) => v + 1);
      setToast(`Jornada ${last} cerrada. Clasificación actualizada.`);
      // Refresca la sesión global (Equipo lee user.current_matchday, etc.).
      refreshRef.current();
    }
    setCurrentMatchday(status.current_matchday);
    lastSeenRef.current = status.current_matchday;
  }, []);

  const poll = useCallback(async () => {
    if (!leagueId) return;
    try {
      const status = await getLeagueStatus(leagueId);
      applyStatus(status);
    } catch {
      /* silencioso: un fallo del sondeo no debe romper la app */
    }
  }, [leagueId, applyStatus]);

  useEffect(() => {
    if (!user || !leagueId) {
      lastSeenRef.current = null;
      setCurrentMatchday(null);
      setResultsAvailable(false);
      return;
    }
    void poll();
    const id = setInterval(() => {
      void poll();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [user, leagueId, poll]);

  // Canal en tiempo real (SSE): el backend emite un evento al cerrar una
  // jornada (auto o manual). Al recibirlo, re-sincronizamos de inmediato. El
  // `EventSource` reconecta solo si se corta; el polling de 30 s es la red de
  // seguridad (si SSE no está disponible, el estado se actualiza igualmente).
  useEffect(() => {
    if (!user || !leagueId) return;
    let source: EventSource | null = null;
    let disposed = false;

    const BACKEND_BASE = "/api/fantasy";
    const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;

    const open = () => {
      if (disposed) return;
      try {
        const url = `${BACKEND_BASE}/leagues/${leagueId}/events?token=${token || ""}`;
        source = new EventSource(url);
      } catch {
        // Si el navegador no soporta EventSource, nos quedamos con el polling.
        return;
      }
      source.addEventListener("message", () => {
        // Cualquier evento relevante → sincronizar el estado ahora mismo.
        void poll();
      });
      // 'error': el EventSource reintenta por su cuenta; no hace falta actuar.
    };

    open();
    return () => {
      disposed = true;
      if (source) source.close();
    };
  }, [user, leagueId, poll]);

  // El aviso global se autocierra.
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const refreshNow = useCallback(() => {
    void poll();
  }, [poll]);

  return (
    <LeagueLiveContext.Provider
      value={{
        currentMatchday,
        resultsAvailable,
        lastClosed,
        version,
        toast,
        refreshNow,
        dismissToast: () => setToast(null),
      }}
    >
      {toast && (
        <div className={styles.globalToast} role="status" aria-live="polite">
          {toast}
        </div>
      )}
      {children}
    </LeagueLiveContext.Provider>
  );
}

export function useLeagueLive() {
  const context = useContext(LeagueLiveContext);
  if (!context) {
    throw new Error("useLeagueLive must be used within a LeagueLiveProvider");
  }
  return context;
}
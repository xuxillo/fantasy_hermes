"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";

// En producción usamos URLs relativas (/api/fantasy/*) que pasan por el proxy
// de Vercel → mismo origin → 0 CORS. Funciona tanto en localhost como en producción.
const API_BASE = "/api/fantasy";

/** Helper: devuelve los headers de autenticación (Bearer token). */
function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export interface User {
  id: number;
  username: string;
  email: string;
  avatar_url?: string | null;
  /** Fecha de entrada en la app (ISO). */
  created_at?: string | null;
  /** Ligas/seasons a las que ha pertenecido. */
  leagues_count?: number;
  user_league_id?: number;
  league_id?: number;
  league_name?: string;
  invite_code?: string;
  team_name?: string;
  budget?: number;
  current_matchday?: number;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  /** Liga activa del usuario (la usa el resto de pantallas). */
  leagueId: number | null;
  /** Identificador del usuario dentro de la liga. */
  userLeagueId: number | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Refresca la sesión actual (p. ej. tras cerrar una jornada). */
  refresh: () => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
    teamName: string,
    inviteCode?: string
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function post(path: string, body?: unknown, includeAuth = true): Promise<Response> {
  return fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(includeAuth ? getAuthHeaders() : {}) },
    credentials: "include",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    return typeof data?.detail === "string" ? data.detail : fallback;
  } catch {
    return fallback;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, { ...getAuthHeaders() });
      setUser(res.ok ? await res.json() : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const login = async (username: string, password: string) => {
    const res = await post("/auth/login", { username, password }, false);
    if (!res.ok) {
      throw new Error(await readError(res, "Error de autenticación"));
    }
    const data = await res.json();
    if (data.token) localStorage.setItem("auth_token", data.token);
    setUser(data);
  };

  const logout = async () => {
    try {
      await post("/auth/logout");
    } finally {
      localStorage.removeItem("auth_token");
      setUser(null);
    }
  };

  const register = async (
    username: string,
    email: string,
    password: string,
    teamName: string,
    inviteCode?: string
  ) => {
    const res = await post("/auth/register", {
      username,
      email,
      password,
      team_name: teamName,
      invite_code: inviteCode ? inviteCode.trim() : undefined,
    }, false);
    if (!res.ok) {
      throw new Error(await readError(res, "Error de registro"));
    }
    const data = await res.json();
    if (data.token) localStorage.setItem("auth_token", data.token);
    setUser(data);
  };

  const leagueId = user?.league_id ?? null;
  const userLeagueId = user?.user_league_id ?? null;

  return (
    <AuthContext.Provider
      value={{ user, loading, leagueId, userLeagueId, login, logout, refresh: checkAuth, register }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Re-export helper no necesario; el contexto ya expone refresh vía checkAuth.
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

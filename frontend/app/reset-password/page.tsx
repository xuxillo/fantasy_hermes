"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { requestPasswordReset, resetPassword } from "@/lib/api";
import styles from "./page.module.css";

function ResetPassword() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<"sent" | "changed" | null>(null);

  // 1) Pedir el enlace por correo (sin token en la URL)
  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setDone("sent");
    } catch (err: any) {
      setError(err.message || "Error al solicitar el enlace de recuperación");
    } finally {
      setLoading(false);
    }
  };

  // 2) Cambiar la contraseña con el token del enlace (con ?token=...)
  const handleChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (newPassword.length < 4) {
      setError("La contraseña debe tener al menos 4 caracteres");
      return;
    }
    if (newPassword !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setDone("changed");
    } catch (err: any) {
      setError(err.message || "Error al cambiar la contraseña");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Recuperar contraseña</h1>
        <p className={styles.subtitle}>
          {done === "sent"
            ? "Revisa tu bandeja de entrada"
            : done === "changed"
              ? "Todo listo"
              : token
                ? "Elige una contraseña nueva para tu cuenta"
                : "Te enviaremos un enlace a tu correo"}
        </p>

        {error && <div className={styles.error}>{error}</div>}

        {done === "sent" && (
          <div className={styles.success}>
            <p>Hemos enviado un enlace de recuperación a <b>{email}</b>.</p>
            <p>Pulsa el botón del correo para elegir una contraseña nueva (el enlace caduca en 30 minutos).</p>
            <p>¿No llegas a verlo? Revisa la carpeta de spam.</p>
            <button type="button" className={styles.link} onClick={() => router.push("/login")}>
              Volver a iniciar sesión
            </button>
          </div>
        )}

        {done === "changed" && (
          <div className={styles.success}>
            <p>✅ ¡Contraseña cambiada!</p>
            <p>Puedes iniciar sesión con tu nueva contraseña.</p>
            <button type="button" className={styles.submit} onClick={() => router.push("/login")}>
              Ir a iniciar sesión
            </button>
          </div>
        )}

        {!done && !token && (
          <form onSubmit={handleRequest} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="email">Email de tu cuenta</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
              <small>Escríbelo tal y como lo usas para iniciar sesión.</small>
            </div>
            <button type="submit" className={styles.submit} disabled={loading}>
              {loading ? "Enviando..." : "Enviar enlace de recuperación"}
            </button>
          </form>
        )}

        {!done && token && (
          <form onSubmit={handleChange} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="newPassword">Nueva contraseña</label>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={4}
                autoComplete="new-password"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="confirmPassword">Repite la contraseña</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
            <button type="submit" className={styles.submit} disabled={loading}>
              {loading ? "Guardando..." : "Cambiar contraseña"}
            </button>
          </form>
        )}

        {!done && (
          <p className={styles.switch}>
            <button type="button" onClick={() => router.push("/login")} className={styles.link}>
              Volver a iniciar sesión
            </button>
          </p>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  // useSearchParams exige un boundary de Suspense en páginas cliente
  return (
    <Suspense fallback={null}>
      <ResetPassword />
    </Suspense>
  );
}

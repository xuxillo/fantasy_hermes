"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";
import MainNavigation from "@/components/MainNavigation/MainNavigation";
import { useAuth } from "@/lib/auth";
import { updateEmail, updatePassword } from "@/lib/api";

export default function ConfiguracionPage() {
  const { user, logout, refresh } = useAuth();
  const router = useRouter();

  // Correo
  const [newEmail, setNewEmail] = useState("");
  const [emailPassword, setEmailPassword] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Contraseña
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passBusy, setPassBusy] = useState(false);
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const cambiarEmail = async () => {
    if (!newEmail.trim() || !emailPassword) return;
    setEmailBusy(true);
    setEmailMsg(null);
    try {
      const r = await updateEmail(newEmail.trim(), emailPassword);
      setEmailMsg({ ok: true, text: `Correo actualizado a ${r.email}.` });
      setNewEmail("");
      setEmailPassword("");
      await refresh();
    } catch (e: any) {
      setEmailMsg({ ok: false, text: e.message ?? "No se pudo cambiar el correo." });
    } finally {
      setEmailBusy(false);
    }
  };

  const cambiarPassword = async () => {
    if (!currentPassword || !newPassword) return;
    setPassBusy(true);
    setPassMsg(null);
    try {
      await updatePassword(currentPassword, newPassword);
      setPassMsg({ ok: true, text: "Contraseña cambiada correctamente." });
      setCurrentPassword("");
      setNewPassword("");
    } catch (e: any) {
      setPassMsg({ ok: false, text: e.message ?? "No se pudo cambiar la contraseña." });
    } finally {
      setPassBusy(false);
    }
  };

  const cerrarSesion = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <main className={styles.page}>
      {/* CABECERA */}
      <header className={styles.header}>
        <h1>Configuración</h1>
        <p>Gestión de tu cuenta</p>
      </header>

      <MainNavigation />

      {/* CORREO */}
      <section className={styles.block}>
        <h2>Correo electrónico</h2>
        <p className={styles.muted}>
          Correo actual: <strong>{user?.email ?? "—"}</strong>
        </p>
        <div className={styles.row}>
          <input
            type="email"
            placeholder="Nuevo correo"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Contraseña actual"
            value={emailPassword}
            onChange={(e) => setEmailPassword(e.target.value)}
          />
          <button onClick={cambiarEmail} disabled={emailBusy}>
            {emailBusy ? "Guardando…" : "Cambiar"}
          </button>
        </div>
        {emailMsg && (
          <p className={emailMsg.ok ? styles.ok : styles.error}>{emailMsg.text}</p>
        )}
      </section>

      {/* CONTRASEÑA */}
      <section className={styles.block}>
        <h2>Cambio de contraseña</h2>
        <div className={styles.row}>
          <input
            type="password"
            placeholder="Contraseña actual"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <input
            type="password"
            placeholder="Nueva contraseña"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <button onClick={cambiarPassword} disabled={passBusy}>
            {passBusy ? "Guardando…" : "Cambiar"}
          </button>
        </div>
        {passMsg && <p className={passMsg.ok ? styles.ok : styles.error}>{passMsg.text}</p>}
        <p className={styles.note}>
          La recuperación de contraseña por email requiere infraestructura de envío
          de correo, aún no disponible en esta versión.
        </p>
      </section>

      {/* SESIÓN */}
      <section className={styles.block}>
        <h2>Sesión</h2>
        <p className={styles.muted}>
          Sesión actual de <strong>{user?.username ?? "—"}</strong>.
        </p>
        <button className={styles.danger} onClick={cerrarSesion}>
          Cerrar sesión
        </button>
      </section>

      {/* APLICACIÓN */}
      <section className={styles.block}>
        <h2>Aplicación</h2>
        <div className={styles.appInfo}>
          <div>
            <span>Nombre</span>
            <strong>Gurutze Fantasy</strong>
          </div>
          <div>
            <span>Entorno</span>
            <strong>Web</strong>
          </div>
          <div>
            <span>Fuente de datos</span>
            <strong>SofaScore</strong>
          </div>
        </div>
      </section>

      {/* LEGAL */}
      <section className={styles.block}>
        <h2>Aspectos legales</h2>
        <p className={styles.muted}>
          Los textos legales (privacidad y términos de uso) se publicarán cuando la
          aplicación salga a producción.
        </p>
      </section>
    </main>
  );
}

"use client";

import { useState } from "react";
import styles from "./media.module.css";

type PlayerPhotoProps = {
  src?: string | null;
  name?: string;
  size?: number;
};

/**
 * Foto de jugador en forma circular. Si no hay foto (o falla la carga)
 * muestra sus iniciales sobre un fondo verde.
 */
export default function PlayerPhoto({ src, name, size = 48 }: PlayerPhotoProps) {
  const [failed, setFailed] = useState(false);
  const initials = (name ?? "?").trim().charAt(0).toUpperCase();

  return (
    <div className={`${styles.media} ${styles.photo}`} style={{ width: size, height: size }}>
      {src && !failed ? (
        <img src={src} alt={name ?? "Jugador"} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <div className={styles.fallback} style={{ fontSize: size * 0.4 }}>
          {initials}
        </div>
      )}
    </div>
  );
}

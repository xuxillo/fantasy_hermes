"use client";

import { useState } from "react";
import styles from "./media.module.css";

type ClubCrestProps = {
  src?: string | null;
  club?: string | null;
  size?: number;
};

/**
 * Escudo de club en forma circular. Si no hay escudo (o falla la carga)
 * muestra la primera letra del club sobre un fondo claro.
 */
export default function ClubCrest({ src, club, size = 34 }: ClubCrestProps) {
  const [failed, setFailed] = useState(false);
  const letter = (club ?? "C").trim().charAt(0).toUpperCase();

  return (
    <div
      className={`${styles.media} ${styles.crest}`}
      style={{ width: size, height: size }}
      title={club ?? undefined}
    >
      {src && !failed ? (
        <img src={src} alt={club ?? "Club"} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <div className={`${styles.fallback} ${styles.crestFallback}`} style={{ fontSize: size * 0.45 }}>
          {letter}
        </div>
      )}
    </div>
  );
}

"use client";

import styles from "./JugadorCampo.module.css";
import type { Player } from "@/types";
import PlayerPhoto from "@/components/media/PlayerPhoto";

type JugadorCampoProps = {
  player?: Player;
  /**
   * Nota: la ficha se centra en el "slot" de posición que la contenga
   * (CampoFutbol posiciona cada slot con left/top en %). Las coordenadas
   * ya no se aplican aquí.
   */
  isSelected?: boolean;
  isDragging?: boolean;
  /** Iluminado como destino válido de un cambio entre zonas (Canon M343). */
  isSwapTarget?: boolean;
  /** Atenuado mientras hay un cambio en curso y no es opción válida. */
  isDimmed?: boolean;
  onClick?: () => void;
};

export default function JugadorCampo({
  player,
  isSelected,
  isDragging,
  isSwapTarget,
  isDimmed,
  onClick,
}: JugadorCampoProps) {
  if (!player) {
    return null;
  }

  const posicionClase = /^(POR)$/.test(player.position) ? styles.portero :
    /^(DEF)$/.test(player.position) ? styles.defensa :
    /^(MED)$/.test(player.position) ? styles.medio :
    styles.delantero;

  return (
    <div
      className={`${styles.chip} ${posicionClase} ${player.isCaptain ? styles.captain : ""} ${isSelected ? styles.selected : ""} ${isDragging ? styles.dragging : ""} ${isSwapTarget ? styles.swapTarget : ""} ${isDimmed ? styles.dimmed : ""}`}
      title={player.isCaptain ? "Capitán" : undefined}
      onClick={onClick}
    >
      <span className={styles.photoWrap}>
        <PlayerPhoto src={player.photoUrl} name={player.name} size={50} />
        {player.shieldUrl ? (
          <img src={player.shieldUrl} alt={player.club} className={styles.shield} />
        ) : (
          <span className={styles.shield}>🛡️</span>
        )}
        {player.status === "TitularConfirmado" && (
          <span className={styles.confirmedBadge} title="Titular confirmado" aria-label="Titular confirmado">
            ✔
          </span>
        )}
      </span>
      <span className={styles.name}>{player.name}</span>
      <span className={styles.position}>{player.position}</span>
    </div>
  );
}
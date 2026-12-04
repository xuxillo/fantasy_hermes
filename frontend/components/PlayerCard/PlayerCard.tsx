import styles from "./PlayerCard.module.css";
import GraficoRendimiento from "./GraficoRendimiento/GraficoRendimiento";
import GraficoValor from "./GraficoValor/GraficoValor";
import PlayerPhoto from "@/components/media/PlayerPhoto";
import ClubCrest from "@/components/media/ClubCrest";

type PlayerCardProps = {
  name: string;
  position: string;
  points: number;
  value: number;
  onClose: () => void;
  photoUrl?: string | null;
  shieldUrl?: string | null;
  clubName?: string;
};

export default function PlayerCard({
  name,
  position,
  points,
  value,
  onClose,
  photoUrl,
  shieldUrl,
  clubName,
}: PlayerCardProps) {
  return (
    <article className={styles.card}>
  <header className={styles.cardHeader}>
  <div className={styles.playerIdentity}>

    <PlayerPhoto src={photoUrl} name={name} size={120} />

    <div className={styles.playerClub}>
      <ClubCrest src={shieldUrl} club={clubName} size={56} />
    </div>

    <div className={styles.playerMainInfo}>
      <h2>{name}</h2>

      <p>{position}</p>

      <div className={styles.playerStats}>
        <strong>{value} €</strong>
        <strong>{points} puntos</strong>
      </div>
    </div>

  </div>

  <button onClick={onClose}>✕</button>
</header>

<section className={styles.marketInfo}>
  <h4>Situación</h4>

  <div className={styles.marketCard}>
    <div className={styles.marketDetails}>
      <strong>🏠 Propietario: Tú</strong>
      <span>📄 Contrato: 8 jornadas</span>
    </div>

    <button>
      Hacer oferta
    </button>
  </div>
</section>

<section className={styles.playerStatus}>
  <h4>Información del jugador</h4>

  <div className={styles.mainStatus}>
    <strong>🟢 Posible titular</strong>
  </div>

  <div className={styles.statusList}>
    <p>🥅 Posible lanzador de penaltis</p>
    <p>🎯 Posible lanzador de faltas</p>
    <p>🚩 Posible lanzador de córners</p>
  </div>
</section>


<GraficoRendimiento />

<section className={styles.valueEvolution}>
  <h4>Evolución del valor</h4>
  <GraficoValor />

  
</section>

  
</article>
  );
}
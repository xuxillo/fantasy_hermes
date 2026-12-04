import styles from "./GraficoRendimiento.module.css";

type Jornada = {
  jornada: string;
  puntos: number;
  goles: number;
  asistencias: number;
};

const jornadas: Jornada[] = [
  {
    jornada: "J1",
    puntos: -2,
    goles: 0,
    asistencias: 0,
  },
  {
    jornada: "J2",
    puntos: 0,
    goles: 0,
    asistencias: 0,
  },
  {
    jornada: "J3",
    puntos: 3,
    goles: 1,
    asistencias: 0,
  },
  {
    jornada: "J4",
    puntos: 6,
    goles: 0,
    asistencias: 2,
  },
  {
    jornada: "J5",
    puntos: 8,
    goles: 1,
    asistencias: 1,
  },
  {
    jornada: "J6",
    puntos: 10,
    goles: 2,
    asistencias: 0,
  },
  {
    jornada: "J7",
    puntos: 14,
    goles: 2,
    asistencias: 1,
  },
  {
    jornada: "J8",
    puntos: 5,
    goles: 0,
    asistencias: 0,
  },
  {
    jornada: "J9",
    puntos: 7,
    goles: 1,
    asistencias: 0,
  },
  {
    jornada: "J10",
    puntos: 26,
    goles: 4  ,
    asistencias: 4,
  },
  {
    jornada: "J11",
    puntos: -1,
    goles: 0,
    asistencias: 0,
  },
  {
    jornada: "J12",
    puntos: 4,
    goles: 0,
    asistencias: 1,
  },
  {
    jornada: "J13",
    puntos: 9,
    goles: 1,
    asistencias: 1,
  },
  {
    jornada: "J14",
    puntos: 15,
    goles: 3,
    asistencias: 1,
  },
  {
    jornada: "J15",
    puntos: 2,
    goles: 0,
    asistencias: 0,
  },
  {
    jornada: "J16",
    puntos: 6,
    goles: 1,
    asistencias: 0,
  },
  {
    jornada: "J17",
    puntos: 11,
    goles: 1,
    asistencias: 1,
  },
  {
  jornada: "JX",
  puntos: 1,
  goles: 0,
  asistencias: 0,
},
];
function getColor(puntos: number) {
  if (puntos < 0) return styles.negative;
  if (puntos <= 3) return styles.low;
  if (puntos <= 6) return styles.medium;
  if (puntos <= 10) return styles.high;

  return styles.gold;
}

export default function GraficoRendimiento() {
    const maxPuntos = Math.max(
    ...jornadas.map((jornada) => Math.max(jornada.puntos, 0))
  );
  const alturaPositiva = Math.max(maxPuntos * 8 + 20, 150);
  const escala = Math.min(1, 150 / (maxPuntos * 8 + 20));
  const golesTotales = jornadas.reduce(
    (total, jornada) => total + jornada.goles,
    0
  );

  const asistenciasTotales = jornadas.reduce(
    (total, jornada) => total + jornada.asistencias,
    0
  );

  return (
    <section className={styles.performance}>
      <h4>Rendimiento</h4>

      <div className={styles.summary}>
        <div className={styles.summaryItem}>
  <span>⚽ {golesTotales}</span>
  <small>Goles</small>
</div>
        <div className={styles.summaryItem}>
  <span>🎯 {asistenciasTotales}</span>
  <small>Asistencias</small>
</div>
        <div className={styles.summaryItem}>
  <span>⭐ 2/3</span>
  <small>Titular</small>
</div>
      </div>

      <div className={styles.chart}>
        {jornadas.map((jornada) => (
          <div key={jornada.jornada} className={styles.columnWrapper}>


  <div className={styles.barArea}>

  <div
  className={styles.positiveZone}
  style={{
  height: `${alturaPositiva}px`,
}}
>

  {jornada.puntos > 0 && (
    <div
      className={`${styles.column} ${getColor(jornada.puntos)}`}
      style={{
        height: `${jornada.puntos * 8 * escala}px`,
      }}
    >

      <div className={styles.events}>
        {jornada.goles > 0 && (
          <div className={styles.goals}>
            {jornada.goles <= 2
              ? Array.from({ length: jornada.goles }).map((_, i) => (
                  <span key={`gol-${i}`}>⚽</span>
                ))
              : (
                  <span>{jornada.goles}⚽</span>
                )}
          </div>
        )}

        {jornada.asistencias > 0 && (
          <div className={styles.assists}>
            {jornada.asistencias <= 2
              ? Array.from({ length: jornada.asistencias }).map((_, i) => (
                  <span key={`asis-${i}`}>🎯</span>
                ))
              : (
                  <span>{jornada.asistencias}🎯</span>
                )}
          </div>
        )}
      </div>

      <strong
  className={`${styles.pointsNumber} ${
    jornada.puntos === 1 ? styles.smallPositive : ""
  }`}
  style={{
    transform: `scale(${escala})`,
  }}
>
  {jornada.puntos}
</strong>

    </div>
  )}

</div>


  <div className={styles.zeroLine}>
    {Number(jornada.puntos) === 0 && (
  <strong
  className={`${styles.pointsNumber} ${styles.zeroPoint}`}
  style={{
    transform: `scale(${escala})`,
  }}
>
  0
</strong>
)}
  </div>


  <div className={styles.negativeZone}>
    {jornada.puntos < 0 && (
      <div
        className={`${styles.column} ${styles.negative}`}
        style={{
          height: `${Math.abs(jornada.puntos) * 8 * escala}px`,
        }}
      >
        <strong
  className={`${styles.pointsNumber} ${
    jornada.puntos === -1 ? styles.smallNegative : ""
  }`}
  style={{
    transform: `scale(${escala})`,
  }}
>
  {jornada.puntos}
</strong>
      </div>
    )}
  </div>

</div>

  <span>{jornada.jornada}</span>

</div>
        ))}
      </div>
    </section>
  );
}
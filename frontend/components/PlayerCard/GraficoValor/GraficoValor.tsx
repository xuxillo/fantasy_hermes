import styles from "./GraficoValor.module.css";

type ValorDia = {
  fecha: string;
  valor: number;
};

const valores: ValorDia[] = [
  { fecha: "25 jul", valor: 7_850_000 },
  { fecha: "26 jul", valor: 7_920_000 },
  { fecha: "27 jul", valor: 7_780_000 },
  { fecha: "28 jul", valor: 8_050_000 },
  { fecha: "29 jul", valor: 8_120_000 },
  { fecha: "30 jul", valor: 8_000_000 },
  { fecha: "31 jul", valor: 8_180_000 },
  { fecha: "1 ago", valor: 8_260_000 },
  { fecha: "2 ago", valor: 8_190_000 },
  { fecha: "3 ago", valor: 8_340_000 },
  { fecha: "4 ago", valor: 8_280_000 },
  { fecha: "5 ago", valor: 8_420_000 },
  { fecha: "6 ago", valor: 8_350_000 },
  { fecha: "7 ago", valor: 8_500_000 },
  { fecha: "8 ago", valor: 8_650_000 },
];

const formatearValor = (valor: number) =>
  `${(valor / 1_000_000).toFixed(2).replace(".", ",")} M€`;

const formatearCambio = (cambio: number) => {
  const signo = cambio > 0 ? "+" : "";
  return `${signo}${(cambio / 1_000).toFixed(0)}k`;
};

export default function GraficoValor() {
  const valoresNumericos = valores.map((item) => item.valor);

  const maxValor = Math.max(...valoresNumericos);
  const minValor = Math.min(...valoresNumericos);

  const margenVertical = (maxValor - minValor) * 0.12 || 1;

  const escalaMin = minValor - margenVertical;
  const escalaMax = maxValor + margenVertical;

  const rango = escalaMax - escalaMin || 1;
  const obtenerY = (valor: number) => {
  const porcentaje = (valor - escalaMin) / rango;
  return porcentaje;
};

  const alturaGrafica = 200;

  const coordenadas = valores.map((item, index) => {
    const anterior = valores[index - 1];

    const cambio = anterior
      ? item.valor - anterior.valor
      : 0;

    const x = index;

    const y = obtenerY(item.valor);

    return {
      ...item,
      index,
      x,
      y,
      cambio,
    };
  });

  const puntosLinea = coordenadas
  .map((punto) => {
    const x = punto.x;
    const y = (1 - punto.y) * alturaGrafica;

    return `${x},${y}`;
  })
  .join(" ");

  return (
    <div className={styles.container}>
      <div className={styles.chart}>
        <div className={styles.chartInner}>
          <svg
            className={styles.lineChart}
            viewBox={`0 0 ${Math.max(
              valores.length - 1,
              1
            )} ${alturaGrafica}`}
            preserveAspectRatio="none"
          >
            <polyline
              points={puntosLinea}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div className={styles.points}>
            {coordenadas.map((punto) => (
              <div
                key={punto.fecha}
                className={styles.pointWrapper}
              >
                <div className={styles.valueLabel}>
                  {formatearValor(punto.valor)}
                </div>

                {punto.cambio !== 0 && (
                  <div
                    className={`${styles.change} ${
                      punto.cambio > 0
                        ? styles.increase
                        : styles.decrease
                    }`}
                  >
                    {formatearCambio(punto.cambio)}
                  </div>
                )}

                <div
                  className={styles.graphArea}
                >
                  <div
                    className={styles.point}
                    style={{
  bottom: `${obtenerY(punto.valor) * 100}%`,
}}
                  />
                </div>

                <span className={styles.date}>
                  {punto.fecha}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
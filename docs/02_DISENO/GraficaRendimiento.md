# GraficoRendimiento

## Objetivo

Componente encargado de mostrar visualmente el rendimiento de un jugador a lo largo de las jornadas dentro de la ficha `PlayerCard`.

Permite consultar de forma rápida la evolución de los puntos obtenidos y relacionarlos con los goles y asistencias realizados en cada jornada.

---

## Uso

Utilizado desde:

- PlayerCard.

El componente pertenece al bloque **Rendimiento por jornadas** de `PlayerCard`.

---

## Estructura

La gráfica está organizada en varios elementos:

### Resumen superior

Muestra tres indicadores generales del jugador:

- ⚽ Goles totales.
- 🎯 Asistencias totales.
- ⭐ Titularidad.

### Gráfica por jornadas

Cada jornada se representa mediante una columna independiente:

- Número de jornada.
- Puntos obtenidos.
- Barra positiva para puntuaciones mayores que 0.
- Barra negativa para puntuaciones menores que 0.
- Línea común de 0.
- Número de puntos sobre la barra.
- Iconos de goles.
- Iconos de asistencias.

### Goles y asistencias

Los eventos de cada jornada aparecen encima de su barra correspondiente:

- Hasta 2 goles se muestran mediante iconos individuales.
- A partir de 3 goles se muestra el número junto al icono.
- Hasta 2 asistencias se muestran mediante iconos individuales.
- A partir de 3 asistencias se muestra el número junto al icono.

Los eventos permanecen asociados a su propia jornada y no pasan a la columna siguiente.

---

## Escala de la gráfica

La gráfica utiliza una escala automática para adaptarse al espacio disponible.

- Mientras la puntuación máxima cabe en el espacio disponible, se utiliza la escala normal (100%).
- Cuando una puntuación alta no cabe, se reduce proporcionalmente toda la gráfica.
- La misma escala se aplica a las barras positivas y negativas.
- Los números de puntos también se adaptan a la escala.
- El punto 0 mantiene una referencia común para todas las jornadas.

De esta forma, una puntuación excepcionalmente alta no provoca que la gráfica se corte ni desplaza las demás jornadas.

---

## Decisiones de diseño

- Las jornadas se mantienen alineadas mediante una referencia común de 0.
- Los goles y asistencias permanecen dentro del espacio de su jornada.
- Las puntuaciones positivas y negativas utilizan la misma escala.
- La gráfica se adapta automáticamente a puntuaciones altas sin necesidad de ajustes manuales.
- El resumen superior mantiene la misma jerarquía visual que el resto de la ficha.
- El componente está preparado para recibir datos reales posteriormente.

---

## Relación con PlayerCard

`GraficoRendimiento` forma parte del bloque:

**PlayerCard → Rendimiento por jornadas**

La responsabilidad de `PlayerCard` es mostrar la ficha del jugador, mientras que `GraficoRendimiento` se encarga específicamente de la representación visual del rendimiento por jornadas.

---

## Estado

Primera versión funcional de la gráfica creada.

Actualmente incluye:

- Resumen de goles.
- Resumen de asistencias.
- Indicador de titularidad.
- Puntos positivos y negativos.
- Línea común de 0.
- Eventos por jornada.
- Escala automática.
- Adaptación de números a la escala.

---

## Pendiente

- Conectar con datos reales.
- Validar la gráfica con jornadas y puntuaciones reales.
- Ajustar detalles visuales finales si fueran necesarios.
- Integrar completamente el componente en la versión definitiva de `PlayerCard`.
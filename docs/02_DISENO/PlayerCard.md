# PlayerCard

## Objetivo

Componente encargado de mostrar la ficha completa de un jugador mediante una vista emergente reutilizable.

Permite consultar la información del jugador sin abandonar la pantalla actual desde la que se ha abierto.

---

## Uso

Utilizado desde:

- Equipo.
- Mercado.

La ficha se muestra como una ventana superpuesta sobre la pantalla actual y puede cerrarse para regresar al punto donde se encontraba el usuario.

---

## Estructura

La ficha está organizada en varios bloques:

### Cabecera

Información principal del jugador:

- Foto.
- Escudo del club.
- Nombre.
- Posición.
- Valor actual.
- Puntos acumulados.

### Situación

Información relacionada con mercado y propiedad:

- Propietario.
- Estado del jugador en mercado.
- Contrato restante.
- Acciones disponibles.

### Información del jugador

Estados y características especiales:

- Posible titular.
- Posible suplente.
- Posible no convocado.
- Lanzador de penaltis.
- Lanzador de faltas.
- Lanzador de córners.
- Lesiones.
- Sanciones.

### Rendimiento por jornadas

Bloque encargado de mostrar la evolución del rendimiento del jugador a lo largo de las jornadas.

Incluye:

- Jornada.
- Puntos obtenidos.
- Titularidad.
- Goles.
- Asistencias.
- Escala común de 0.
- Adaptación automática de la escala.
- Indicadores visuales de goles y asistencias.

La representación visual se realiza mediante el componente reutilizable:

`GraficoRendimiento`

### Resumen de rendimiento

La parte superior del bloque de rendimiento muestra tres indicadores generales:

- ⚽ Goles totales.
- 🎯 Asistencias totales.
- ⭐ Titularidad.

Estos indicadores utilizan la misma estructura visual de la ficha.

### Evolución del valor

Bloque encargado de mostrar la evolución diaria del valor del jugador.

Incluye:

- Fecha.
- Valor del jugador.
- Variación respecto a la fecha anterior.
- Puntos de evolución.
- Línea de evolución.
- Escala vertical automática.
- Scroll horizontal cuando el número de fechas supera el espacio disponible.

La representación visual se realiza mediante el componente reutilizable:

`GraficoValor`

---

## Gráficas

### GraficoRendimiento

Representa el rendimiento del jugador por jornadas.

Características principales:

- Puntos positivos y negativos.
- Línea común de 0.
- Escala automática.
- Adaptación de la gráfica cuando aparece una puntuación excepcionalmente alta.
- Valores asociados a cada jornada.
- Goles y asistencias asociados a su propia jornada.
- Indicador de titularidad.

### GraficoValor

Representa la evolución del valor del jugador por fechas.

Características principales:

- Escala vertical automática.
- Adaptación al valor mínimo y máximo.
- Margen vertical para mejorar la lectura.
- Scroll horizontal.
- Valores expresados en millones de euros.
- Variaciones respecto al día anterior.
- Línea de evolución.

La gráfica está preparada para adaptarse automáticamente cuando aparecen valores significativamente superiores al resto.

---

## Escala de las gráficas

Las gráficas utilizan escalas adaptativas para aprovechar el espacio disponible.

### Rendimiento

La escala se adapta a las puntuaciones positivas y negativas manteniendo una referencia común de 0.

Cuando aparece una puntuación excepcionalmente alta, toda la gráfica puede reducirse proporcionalmente para mantener todas las jornadas visibles.

### Evolución del valor

La escala vertical se calcula a partir del valor mínimo y máximo de las fechas disponibles.

Se añade un margen vertical para evitar que los puntos queden pegados a los extremos.

El número de fechas no provoca una reducción de la escala horizontal.

Cuando el contenido supera el espacio disponible se utiliza scroll horizontal.

---

## Decisiones de diseño

- La cabecera contiene la información más relevante del jugador.
- Los bloques secundarios utilizan una jerarquía visual común.
- La ficha mantiene una estructura reutilizable tanto en Equipo como en Mercado.
- Las jornadas permanecen alineadas mediante una referencia común.
- Los eventos de cada jornada permanecen asociados a su propia columna.
- Las gráficas utilizan escalas automáticas.
- La gráfica de valor utiliza scroll horizontal para mantener la legibilidad cuando aumenta el número de fechas.
- Los componentes de gráfica se mantienen separados de `PlayerCard` para facilitar su mantenimiento.
- La información se prepara para recibir datos reales posteriormente.

---

## Relación con otros componentes

`PlayerCard` utiliza componentes reutilizables para representar bloques específicos de información.

Actualmente relacionados:

- `GraficoRendimiento`
- `GraficoValor`
- `MainNavigation`

`PlayerCard` se abre desde las pantallas:

- Equipo.
- Mercado.

---

## Estado

Componente visual terminado.

Actualmente incluye:

- Cabecera completa.
- Información de situación.
- Información del jugador.
- Resumen de rendimiento.
- Rendimiento por jornadas.
- Gráfica de rendimiento.
- Evolución del valor.
- Gráfica de evolución del valor.
- Escalas adaptativas.
- Scroll horizontal en la gráfica de valor.
- Estructura preparada para datos reales.

---

## Pendiente

- Conectar con datos reales.
- Añadir estados dinámicos reales.
- Integrar acciones de mercado reales.
- Validar las gráficas con datos reales.
- Ajustar detalles visuales finales si fueran necesarios.

---

## Integración

`PlayerCard` funciona como una ficha secundaria compartida.

La navegación hacia la ficha se realiza desde:

**Equipo → Jugador → PlayerCard**

**Mercado → Jugador → PlayerCard**

Al cerrar la ficha, el usuario regresa a la pantalla desde la que la abrió.
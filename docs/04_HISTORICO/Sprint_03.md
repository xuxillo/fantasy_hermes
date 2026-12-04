# Sprint 03 - Componentes reutilizables

## Objetivo

Crear los primeros componentes reutilizables de Gurutze Fantasy y sustituir estructuras repetidas por elementos comunes de la aplicación.

---

## Desarrollo realizado

### MainNavigation

Creado el componente reutilizable de navegación principal.

Objetivo:

Centralizar la navegación entre las pantallas principales de la aplicación.

Estado:

✔ Componente creado e integrado.

---

### PlayerCard

Creado el componente reutilizable de ficha de jugador.

Objetivo:

Crear una ficha emergente compartida para mostrar la información completa de un jugador.

Utilizado desde:

- Equipo.
- Mercado.

La ficha incluye actualmente:

- Cabecera del jugador.
- Situación de mercado y propiedad.
- Información y estados del jugador.
- Rendimiento por jornadas.
- Evolución del valor.
- Gráfica de rendimiento.
- Gráfica de evolución del valor.

Estado:

✔ Componente visual terminado.

---

### GraficoRendimiento

Creado el componente reutilizable para representar visualmente el rendimiento de un jugador por jornadas.

Incluye:

- Puntos positivos y negativos.
- Referencia común de 0.
- Escala automática.
- Adaptación a puntuaciones altas.
- Goles.
- Asistencias.
- Titularidad.

Utilizado dentro de:

- PlayerCard.

Estado:

✔ Componente visual terminado.

---

### GraficoValor

Creado el componente reutilizable para representar visualmente la evolución del valor de un jugador.

Incluye:

- Valores por fecha.
- Variaciones respecto al día anterior.
- Escala vertical automática.
- Adaptación a valores altos.
- Scroll horizontal.
- Línea de evolución.

Utilizado dentro de:

- PlayerCard.

Estado:

✔ Componente visual terminado.

---

## Estado

Sprint 03 completado a nivel de componentes visuales reutilizables.

Los componentes principales desarrollados durante el sprint quedan integrados y preparados para futuras ampliaciones.

La conexión definitiva con datos reales queda pendiente de fases posteriores.

---

## Documentación creada

Documentación creada para los componentes:

- PlayerCard.
- GraficoRendimiento.
- GraficoValor.
- MainNavigation.

---

## Pendiente

- Conectar los componentes con datos reales.
- Sustituir los datos de ejemplo.
- Implementar estados dinámicos reales.
- Implementar acciones de mercado reales.
- Validar los componentes con datos reales.
# GraficoValor

## Objetivo

Componente encargado de mostrar visualmente la evolución del valor de un jugador a lo largo de diferentes fechas dentro de la ficha `PlayerCard`.

Permite consultar de forma rápida cómo ha evolucionado el valor del jugador, mostrando tanto el valor de cada fecha como la variación respecto al día anterior.

---

## Uso

Utilizado desde:

- PlayerCard.

El componente pertenece al bloque **Evolución del valor** de `PlayerCard`.

---

## Estructura

La gráfica está organizada en varios elementos:

### Gráfica de evolución

Cada fecha se representa mediante un punto independiente:

- Fecha correspondiente.
- Valor del jugador.
- Variación respecto a la fecha anterior.
- Punto situado según el valor dentro de la escala vertical.
- Línea que representa visualmente la evolución entre los diferentes valores.

### Valores

El valor de cada fecha se muestra encima de su punto.

Los valores se representan en millones de euros para facilitar su lectura.

### Variaciones

Cada fecha muestra la diferencia respecto al valor de la fecha anterior:

- Las subidas se muestran con signo positivo.
- Las bajadas se muestran con signo negativo.
- Las subidas utilizan el estilo visual correspondiente a valores positivos.
- Las bajadas utilizan el estilo visual correspondiente a valores negativos.

La primera fecha no tiene variación respecto a una fecha anterior.

---

## Escala de la gráfica

La gráfica utiliza una escala vertical automática para adaptarse a los valores disponibles.

- Se obtiene el valor mínimo de todas las fechas.
- Se obtiene el valor máximo de todas las fechas.
- Se añade un margen vertical para evitar que los puntos queden pegados a los extremos.
- La posición vertical de cada punto se calcula a partir de esta escala.
- La escala se recalcula automáticamente cuando cambian los valores.

De esta forma, si aparece una subida excepcionalmente alta del valor del jugador, la gráfica adapta su escala vertical para que todos los puntos continúen siendo visibles.

La escala horizontal no se reduce para intentar encajar todas las fechas.

Las fechas se mantienen distribuidas horizontalmente y, cuando el contenido supera el espacio disponible, se utiliza scroll horizontal.

---

## Línea de evolución

La gráfica incorpora una línea que conecta los diferentes puntos de valor.

La línea utiliza la misma escala de valores que los puntos para representar correctamente el patrón general de evolución.

Permite visualizar de forma más clara:

- Subidas de valor.
- Bajadas de valor.
- Cambios pequeños.
- Tendencias generales de evolución.

Actualmente la línea sigue el patrón y la escala de los puntos, aunque presenta un pequeño desfase vertical respecto a ellos.

Este detalle queda registrado como mejora futura y no bloquea el funcionamiento actual de la gráfica.

---

## Decisiones de diseño

- Los puntos se posicionan automáticamente según los valores reales de las fechas.
- La escala vertical se adapta automáticamente al mínimo y máximo.
- Se añade margen vertical para mejorar la lectura.
- Las fechas no se comprimen para intentar que entren todas en pantalla.
- Cuando hay muchas fechas se utiliza scroll horizontal.
- Los valores y variaciones permanecen asociados a su propia fecha.
- La línea utiliza la misma escala que los puntos.
- La línea se muestra en negro para diferenciar claramente la evolución.
- El valor mínimo y máximo no requieren ajustes manuales.
- El componente está preparado para recibir datos reales posteriormente.

---

## Relación con PlayerCard

`GraficoValor` forma parte del bloque:

**PlayerCard → Evolución del valor**

La responsabilidad de `PlayerCard` es mostrar la ficha del jugador, mientras que `GraficoValor` se encarga específicamente de la representación visual de la evolución de su valor.

---

## Estado

Componente visual terminado.

Actualmente incluye:

- Evolución del valor por fechas.
- Puntos de valor.
- Valores expresados en millones de euros.
- Variación respecto a la fecha anterior.
- Indicadores visuales de subida y bajada.
- Escala vertical automática.
- Margen vertical automático.
- Scroll horizontal.
- Línea de evolución.
- Adaptación a valores excepcionalmente altos.
- Línea visual en color negro.

---

## Pendiente

- Conectar con datos reales.
- Validar la gráfica con valores y fechas reales.
- Corregir el pequeño desfase vertical existente entre la línea y los puntos.
- Ajustar detalles visuales finales si fueran necesarios.
- Integrar completamente el componente en la versión definitiva de `PlayerCard`.
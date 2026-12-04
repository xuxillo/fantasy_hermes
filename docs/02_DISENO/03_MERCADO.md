# Pantalla 03 · Mercado

## Objetivo

Pantalla destinada a la compra y venta de jugadores.

El usuario podrá consultar el mercado disponible, realizar ofertas, gestionar sus pujas y revisar su actividad.

---

# Estructura

La pantalla se compone de:

1. Cabecera.
2. Navegación superior.
3. Resumen económico.
4. Buscador.
5. Filtros.
6. Avisos.
7. Lista de jugadores del mercado.
8. Ofertas entre usuarios.
9. Mi actividad.

---

# Resumen económico

En la parte superior aparecerán tres indicadores.

## Saldo actual

Dinero real disponible.

Color:

🟢 Verde.

Este valor únicamente cambia cuando una compra o venta se hace efectiva.

---

## Pufo permitido

Cantidad máxima permitida en negativo.

Color:

🔴 Rojo.

Es un valor fijo definido por la liga.

---

## Disponible para pujas

Cantidad que todavía puede comprometer el usuario en nuevas ofertas.

Se representa mediante:

🟢 Dinero real restante.

🔴 Pufo restante.

Ejemplo:

🟢 12,5 M + 🔴 8 M = 20,5 M

Cada nueva oferta irá descontando primero del dinero verde.

Una vez agotado, comenzará a descontar del dinero rojo.

Cuando el usuario ya esté utilizando el pufo, el indicador principal pasará a mostrarse en rojo.

---

# Estado actual

Primera versión visual implementada.

Pendiente:

- Mejorar el bloque económico.
- Unificar buscador y filtros.
- Crear componente MarketRow.
- Crear componente SearchBar.
- Crear componente OfferBox.
- Añadir lógica de ofertas.
- Añadir ficha del jugador.
---

# Estado actual de implementación

## Primera versión visual completada

Se ha implementado la primera versión de la pantalla Mercado.

La distribución general queda aprobada.

Actualmente incluye:

- Cabecera.
- Navegación superior.
- Resumen económico.
- Buscador.
- Filtros.
- Avisos.
- Lista de jugadores.
- Ofertas entre usuarios.
- Mi actividad.

---

# Decisiones tomadas

## Resumen económico

El bloque superior estará formado por:

- Saldo actual.
- Pufo permitido.
- Disponible para pujas.

El saldo y el pufo nunca cambian mientras existan ofertas abiertas.

El único dato dinámico será el dinero disponible para seguir pujando.

Las nuevas ofertas descontarán primero del saldo positivo y posteriormente del pufo permitido.

Cuando el usuario ya esté utilizando el pufo, el indicador principal cambiará automáticamente a color rojo.

---

## Buscador

El buscador y los filtros forman un único bloque.

Filtros:

- Posición.
- Club.
- Situación.

---

# Mejoras pendientes

- Crear componente MarketRow.
- Reducir la altura de las filas del mercado para visualizar un mayor número de jugadores.
- Mejorar visualmente el bloque económico.
- Crear SearchBar reutilizable.
- Crear filtros reutilizables.
- Añadir la lógica real de ofertas y pujas.
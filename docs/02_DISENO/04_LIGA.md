# Pantalla 04 · Liga

## Objetivo

Pantalla destinada a consultar la evolución de la competición.

Permite revisar la clasificación general, la clasificación de cualquier jornada y las hazañas históricas de la liga.

---

# Estructura

La pantalla se divide en tres bloques principales.

## Clasificación General

Muestra la clasificación acumulada.

Información de cada usuario:

- Foto.
- Nombre.
- Puntos totales.
- Valor de la plantilla.

No se muestra el dinero de los rivales.

Puede consultarse cualquier jornada para ver cómo era la clasificación en ese momento de la temporada.

---

## Clasificación por Jornada

Muestra la clasificación de una jornada concreta.

Información:

- Foto.
- Nombre.
- Puntos obtenidos.
- Valor del once de esa jornada.

Debe permitir consultar cualquier jornada de la temporada.

---

## Hazañas

Bloque dedicado a estadísticas curiosas e hitos históricos de la liga.

Ejemplos:

- Mejor racha.
- Mejor rendimiento económico.
- Once más barato.
- Once más caro.
- Mayor puntuación.
- Más goles.
- Más MVP.
- Más expulsados.

---

## Control de jornada (dueño)

Bloque de acción visible **solo para el dueño de la liga**.

Muestra el botón **⚽ Cerrar jornada N** (siendo N la jornada actual). Al pulsar:

- Se ejecuta el scoring de la jornada con las cifras reales de SofaScore.
- Puntúa a todos los equipos y guarda los resultados.
- Avanza la `current_matchday` a la siguiente (idempotente: re-puntuar una
  jornada ya cerrada no vuelve a avanzar).
- Recarga clasificación, hazañas y sesión (equipo/perfil ven la nueva jornada).

Esto cierra el loop de la competición: cada jornada que termina en la vida real
se "cierra" aquí para actualizar clasificación, evolución (pantalla Datos) y
hazañas. El resto de usuarios solo ve los resultados actualizados.

> El panel **⚙️ Herramientas del creador** (reiniciar liga, dar/quitar dinero,
> tamaño del mercado, cancelar fichajes y estado de SofaScore) vive ahora en la
> pantalla **Perfil** (ver `06_PERFIL.md`), junto a la Configuración: gestiona
> la liga/cuenta, no el resultado de la jornada. En Liga solo queda el botón
> de cierre de jornada.

### Cierre automático

Además del cierre manual, el servidor ejecuta un **loop de fondo** que cierra
cada jornada **automáticamente**:

- Revisa cada N segundos (por defecto 120 s, `GURUTZE_AUTO_CLOSE_SECONDS`) si la
  BD de SofaScore ya tiene resultados de la jornada actual.
- Solo cierra cuando hay datos suficientes (umbral `GURUTZE_AUTO_CLOSE_MIN_STATS`,
  por defecto 300) para no puntuar una jornada a medias.
- Puntúa a todos los equipos y avanza la jornada, igual que el cierre manual.

Se puede forzar un cierre ahora con `POST /leagues/{id}/maintenance/auto-close`
(solo el dueño). Desactivable con `GURUTZE_DISABLE_AUTO_CLOSE=1`.

**Lo que ves en la app**:

- En la **barra de navegación** (todas las pantallas) hay un **indicador de
  jornada** (`JN`): neutro en curso y **animado** cuando ya hay resultados y el
  cierre automático está en marcha.
- La **pantalla Liga** muestra además una barra de estado ("vigilando
  resultados…" / "cierre automático en marcha").
- Al cerrar una jornada (sola o manual) aparece un **aviso global** arriba y, al
  refrescar la sesión, **Equipo / Datos / Liga** muestran la nueva jornada sin
  recargar.
- El aviso llega en **tiempo casi real** (stream **SSE** del backend) en vez de
  esperar el sondeo de 30 s; si SSE no está disponible, el polling lo cubre.

---

# Decisiones tomadas

## Navegación interna

La pantalla utiliza dos pestañas:

- Clasificación General.
- Jornada.

Cada pestaña dispone de un selector de jornada independiente.

Así el usuario puede consultar tanto la clasificación acumulada como la clasificación de cualquier jornada de la temporada.

---

## Hazañas

Se sustituye el nombre "Rankings" por "Hazañas".

Se busca un tono más propio de Gurutze Fantasy y menos serio.

---

# Estado actual

- Pestañas de clasificación (general / por jornada) con datos reales.
- Hazañas con estadísticas de la liga.
- **Control de jornada para el dueño**: botón "Cerrar jornada N" que ejecuta el
  scoring real (cifras de SofaScore), puntúa a todos y avanza la jornada
  (endpoint `POST /leagues/{id}/matchday/{md}/score`).
- **Herramientas del creador**: panel movido a la pantalla **Perfil** (solo el
  dueño): reset, dinero, tamaño de mercado, cancelación de fichajes y datos de
  SofaScore.
- **Cierre automático (cron de fondo)**: loop que revisa cada N segundos si hay
  resultados de SofaScore y cierra la jornada sola; forzado vía
  `POST /leagues/{id}/maintenance/auto-close`.

Pendiente:

- WebSockets para notificar en tiempo real cuando se cierra una jornada.
- Componentes reutilizables (LeagueRow, Tabs, AchievementCard).
---

## Relaciones con otras partes de la aplicación

Liga recibe información de:

### Equipo

- Puntos obtenidos.
- Usuarios participantes.

### Jornadas

- Resultados.
- Clasificaciones.

### Hazañas

- Logros generados por la competición.

### Rankings curiosos

- Estadísticas comparativas entre usuarios.

Consulta principalmente información del sistema de competición. La única acción de
modificación es el cierre de jornada, reservado al dueño de la liga.

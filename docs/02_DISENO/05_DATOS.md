# Pantalla 05 · Datos

## Objetivo

Pantalla destinada a consultar toda la información estadística del usuario durante la temporada.

No permite realizar acciones, únicamente consultar información.

---

# Estructura

La pantalla se divide en cuatro pestañas.

## Resumen

Información general de la temporada.

Incluye:

- Puntos.
- Posición.
- Valor de plantilla.
- Dinero ganado.
- Compras.
- Ventas.
- Beneficio.

---

## Estadísticas

Información detallada del rendimiento del usuario.

Incluye:

- Goles.
- Asistencias.
- MVP.
- Porterías a cero.
- Tarjetas amarillas.
- Tarjetas rojas.
- Lesiones.
- Jugadores utilizados.
- Puntos por posición.

---

## Gráficos

Visualización de la evolución durante la temporada.

Incluye:

- Evolución del valor de la plantilla.
- Evolución de puntos.
- Evolución de la posición en la liga.

---

## Récords

Mejores registros personales.

Incluye:

- Mayor puntuación.
- Mejor jornada.
- Mejor compra.
- Mejor venta.
- Mayor beneficio.
- Peor jornada.

---

# Decisiones tomadas

## Navegación interna

La pantalla se organiza mediante cuatro pestañas:

- Resumen.
- Estadísticas.
- Gráficos.
- Récords.

Cada pestaña mostrará únicamente su contenido correspondiente para evitar pantallas demasiado largas.

---

# Estado actual

Implementado:

- Pestañas funcionales (Resumen, Estadísticas, Gráficos, Récords). Cada pestaña muestra únicamente su contenido para evitar pantallas largas.
- **Resumen** con datos reales del usuario: puntos, posición, valor de plantilla, saldo, disponible y comprometido en pujas (desde standings y presupuesto) + economía real (dinero recibido, beneficio neto y nº de compras/ventas, desde transacciones).
- **Estadísticas** de tu equipo con datos reales: goles, asistencias, porterías a cero, jugadores MVP y jornadas puntuadas (desde `matchday_results`) + jugadores en plantilla, pujas activas y jornada actual.
- **Gráficos** reales por jornada (SVG, sin dependencias externas): evolución de puntos (acumulados), evolución de la posición en la liga y goles/asistencias por jornada. Se calcula a partir de `matchday_results`; si hay menos de 2 jornadas jugadas, muestra un placeholder.
- **Récords** personales reales (mejor/peor jornada, mejor goleada, mejor racha y mejor compra) + récords de la liga (logros), destacando los conseguidos por el propio usuario.

Nuevos endpoints de la API (backend):

- `GET /leagues/{id}/me/season` → `totals`, `economic` y `records` personales (puntos/goles/asistencias/porterías a cero/MVP, posición, nº de equipos, dinero invertido/recibido/beneficio, nº de compras/ventas y récords).
- `GET /leagues/{id}/me/evolution` → serie por jornada con puntos, goles, asistencias, porterías a cero, puntos acumulados y posición en la liga al final de cada jornada.

Ambos se calculan sobre las tablas reales (`matchday_results`, `transactions`, `squad_players`) y devuelven 0/`null`/vacio cuando aún no hay datos, sin inventar cifras.

Pendiente:

- Tarjetas y lesiones del usuario: el backend aún no expone esa métrica por jugador/usuario.
- Evolución del valor de la plantilla por jornada: los valores de mercado se actualizan en vivo y no se guarda su histórico por jornada, por lo que el gráfico de "goles y asistencias" sustituye a esa tercera serie.

## Simulación de temporada (datos de prueba)

Para que la pantalla muestre datos con rivalidad real, se puede poblar la liga con
equipos contrincantes (bots) y cerrar jornadas con el motor de scoring (stats reales
de SofaScore). El script histórico `pruebas_sofascore/simulate_season.py` lo hacía de forma
reutilizable:

```
python simulate_season.py --league 423 --teams 6 --matchdays 6
```

- Añade equipos bot (con plantilla equilibrada, Canon §1/§2) hasta llegar a `--teams`.
- Cierra hasta `--matchdays` ejecutando `run_matchday_scoring` (alineaciones por defecto).
- Avanza `current_matchday` de la liga.

Con esto la liga tiene 6 equipos y 6 jornadas cerradas: clasificación, posición
evolutiva, rachas y récords de la app muestran rivalidad real. Reversible restaurando
`data_fantasy/fantasy.db.bak`.

> Nota: las rutas anteriores pertenecen al prototipo histórico. En `fantasy final` no se tomarán como rutas de ejecución ni como fuente de datos; deberán sustituirse por endpoints del backend y Supabase cuando se implemente esta parte.
---

## Relaciones con otras partes de la aplicación

Datos recibe información de:

### Equipo

- Estadísticas de la plantilla.

### Liga

- Clasificaciones.
- Históricos.

### Mercado

- Evolución del mercado.

### Usuario

- Estadísticas personales.
- Historial.

Datos no modifica información.

Solo consulta información estadística del juego.

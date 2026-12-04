# Pantalla 06 · Perfil

## Objetivo

Pantalla destinada a mostrar la identidad del usuario dentro de Gurutze Fantasy.

Debe ser una pantalla ligera y visual donde consultar el perfil, logros y récords personales.

No debe convertirse en una pantalla pesada de gestión.

---

# Estructura

La pantalla se divide en tres bloques principales.

## Perfil

Información básica del usuario.

Incluye:

- Foto de perfil.
- Nombre de usuario.
- Liga a la que pertenece.
- Temporadas jugadas.
- Fecha de entrada.

---

## Logros

Apartado visual con los logros desbloqueados.

Los logros se muestran como medallas o insignias.

Ejemplos:

- Campeón de liga.
- Mejor racha.
- Hitos de puntuación.
- Logros relacionados con mercado o competición.

---

## Récords personales

Historial de mejores registros del usuario.

Ejemplos:

- Mayor puntuación.
- Mejor clasificación.
- Mayor beneficio.
- Más jornadas líder.

---

## Herramientas del creador (dueño de la liga)

Panel visible **solo si el usuario es el dueño** de su liga, situado justo bajo
la Configuración (es la pantalla de gestión). Incluye:

- **🔄 Reiniciar la liga**: 0 puntos y plantillas nuevas desde la jornada
  elegida, o desde la jornada real en curso si se deja vacío.
  (`POST /leagues/{id}/reset`)
- **💰 Dar / quitar dinero** a un equipo (cantidad negativa = quitar).
  (`POST /leagues/{id}/admin/budget`)
- **🛒 Jugadores del mercado**: nº de jugadores publicados por jornada, 5–60.
  (`POST /leagues/{id}/admin/market`)
- **⚽ Datos de SofaScore (auto)**: estado de la descarga automática y botón
  "Actualizar ahora". (`GET /leagues/{id}/admin/sofa-status`,
  `POST /leagues/{id}/admin/sofa-refresh`)
- **🧾 Fichajes recientes (cancelables)**: deshace pujas ganadas u ofertas
  aceptadas; jugador y dinero vuelven al equipo de origen.
  (`GET /leagues/{id}/admin/transfers`,
  `POST /leagues/{id}/admin/transfers/cancel`)

El botón **⚽ Cerrar jornada** se queda en la pantalla Liga: controla el
resultado de la competición, mientras que este panel gestiona la cuenta/liga.

---

# Configuración

La gestión de cuenta no forma parte del Perfil.

Se añade un botón de acceso a una pantalla secundaria de Configuración.

Esta pantalla será la encargada de gestionar:

- Correo electrónico.
- Cambio de contraseña.
- Recuperación de contraseña.
- Cierre de sesión.
- Información de la aplicación.
- Aspectos legales.

---

# Decisiones tomadas

## Diseño

Perfil será una pantalla sencilla y visual.

No tendrá pestañas internas.

La información aparecerá en bloques:

- Perfil.
- Logros.
- Récords personales.
- Configuración.

---

# Estado actual

Primera versión visual completada.

Pendiente:

- Crear componente ProfileCard.
- Crear componente AchievementCard.
- Crear componente RecordCard.
- Crear pantalla secundaria Configuración.
- Implementar datos reales del usuario.
- Implementar sistema real de logros.
---

## Relaciones con otras partes de la aplicación

Perfil recibe información de:

### Usuario

- Información personal.
- Avatar.

### Cuenta

- Configuración.
- Cambio de contraseña.

### Aplicación

- Información legal.
- Ayuda.

### Sesión

- Cierre de sesión.

Perfil no interviene en el funcionamiento de la competición: Únicamente gestiona
la cuenta del usuario y, para el dueño de la liga, las **Herramientas del
creador** (gestión de su liga: reset, dinero, mercado, fichajes y datos de
SofaScore). El cierre de jornada sigue en la pantalla Liga.
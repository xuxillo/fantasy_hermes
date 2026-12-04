# Pantalla Equipo

## Objetivo

La pantalla Equipo será la zona principal para gestionar la plantilla del usuario.

Debe permitir ver de forma visual el equipo titular, hacer cambios y consultar la información de todos los jugadores.

La idea principal es que sea una experiencia tipo entrenador/manager fantasy, donde el usuario sienta que está gestionando su propio equipo.

---

# Estructura general

La pantalla se divide en tres grandes zonas:

1. Zona estadio y gestión rápida.
2. Zona banquillo y grada.
3. Lista completa de jugadores con acceso a ficha.

---

# Zona estadio

## Diseño

El elemento principal de la pantalla será un estadio visual.

No debe parecer un simple rectángulo verde, sino un campo reconocible.

Características:

- Campo en formato horizontal.
- Césped con líneas de campo.
- Sensación de estadio real.
- Jugadores colocados dentro del campo.
- Distribución según la formación elegida.

---

# Jugadores titulares

Dentro del campo aparecerán los 11 jugadores titulares.

Cada jugador estará representado mediante una tarjeta de jugador.

Inicialmente se usará una tarjeta provisional para definir tamaños y distribución.

La tarjeta definitiva será un componente independiente.

---

# Formación

La pantalla tendrá un selector de formación.

Ejemplos:

- 4-3-3
- 4-4-2
- 3-5-2

Al cambiar la formación cambiará la posición de los jugadores dentro del campo.

---

# Capitán

El usuario podrá seleccionar el capitán del equipo.

La selección aparecerá destacada visualmente.

---

# Banquillo

Debajo del campo aparecerá la zona de banquillo.

Aquí estarán los jugadores suplentes.

Características:

- Zona diferenciada del campo.
- Jugadores más pequeños que los titulares.
- Acceso rápido para realizar cambios.

---

# Grada

A la derecha del campo aparecerá la zona de grada.

Aquí estarán los jugadores restantes de la plantilla.

La grada representa los jugadores disponibles que no forman parte del once inicial ni del banquillo.

---

# Cambios de jugadores

La gestión del equipo será visual.

Al seleccionar un jugador titular:

- Se abrirá la posibilidad de cambiarlo.
- Se iluminarán los jugadores compatibles por posición.
- Solo aparecerán como opciones válidas jugadores de esa posición.

Ejemplo:

Seleccionar delantero:

- Se iluminan delanteros disponibles.
- No se muestran defensas o porteros.

---

# Lista completa de jugadores

Debajo de la zona visual del estadio aparecerá la plantilla completa.

Esta lista tendrá información resumida:

- Escudo del club.
- Nombre del jugador.
- Posición.
- Valor.
- Puntos acumulados.
- Estado del jugador.

La lista será una vista rápida para consultar la plantilla.

---

# Ficha del jugador

Al pulsar un jugador desde la lista o desde el campo se abrirá su ficha completa.

La ficha será un componente independiente.

Información prevista:

- Foto del jugador.
- Nombre.
- Club.
- Posición.
- Valor.
- Puntos.
- Estadísticas.
- Evolución.
- Historial.
- Estado del jugador.
- Información adicional del jugador.

---

# Componentes futuros relacionados

Esta pantalla dará lugar a varios componentes:

- FootballPitch (estadio/campo).
- PlayerCard (jugador dentro del campo).
- BenchPlayer (jugador suplente).
- StandPlayer (jugador en grada).
- PlayerList.
- PlayerRow.
- PlayerModal / PlayerProfile.
- FormationSelector.
- CaptainSelector.

---

# Decisiones de diseño

- El estadio será el elemento protagonista de la pantalla.
- La parte superior será para gestionar el equipo.
- La información detallada estará en la lista inferior.
- La ficha completa no estará siempre visible, solo aparecerá al seleccionar un jugador.
- Los componentes se crearán después de validar la pantalla completa.
---

# Estado actual de implementación

## Primera versión visual completada

Se ha implementado una primera versión funcional de la pantalla Equipo.

El objetivo de esta versión es validar la distribución general de todos los elementos antes de comenzar el desarrollo de componentes reutilizables.

Actualmente la pantalla incluye:

- Cabecera.
- Navegación superior.
- Selector de formación.
- Selector de capitán.
- Estadio horizontal.
- Once titular distribuido sobre el campo.
- Zona de gradas.
- Zona de banquillo.
- Lista completa de la plantilla agrupada por posiciones.

---

# Mejoras pendientes

La estructura general queda aprobada.

Las siguientes mejoras se realizarán durante el desarrollo de componentes:

## Estadio

- Césped con textura.
- Porterías.
- Áreas de portería.
- Línea central.
- Círculo central mejorado.
- Gradas con aspecto de estadio fantasy.
- Banquillos integrados visualmente.

## Jugadores del campo

Los "+" actuales serán sustituidos por el componente PlayerCard.

## Banquillo

Se sustituirá por tarjetas de jugador.

## Grada

Los jugadores tendrán un formato más pequeño para permitir mostrar un mayor número de jugadores.

## Plantilla

La lista actual será sustituida por el componente PlayerRow con toda la información definida en el Canon.

---

# Cambios entre once, banquillo y grada (implementado)

La gestión de la convocatoria es visual y por selección (el arrastre sigue
disponible para recolocar posiciones dentro del campo):

- Al pulsar un jugador del once, del banquillo o de la grada queda seleccionado y se
  iluminan sus destinos válidos; al pulsar un jugador iluminado se realiza el cambio y
  se guarda. Los demás jugadores se atenúan (no son opciones válidas).
- Al once solo entra un jugador de la misma posición general que el hueco: al elegir
  un titular se iluminan los sustitutos de su posición, tanto del banquillo como de la
  grada ("un delantero de grada solo puede entrar por delanteros del once"). [M343]
- Banquillo <-> grada sin restricción de posición: cada uno decide cómo monta su
  banquillo.
- La convocatoria sigue siendo 18: el jugador saliente se va a la zona del entrante
  (intercambio directo entre zonas).
- Si el capitán sale del once por un cambio, el primer titular pasa a ser capitán
  (el motor exige capitán titular).
- La lista de plantilla inferior sigue abriendo la ficha al pulsar (no realiza
  cambios).
- Durante el partido (tras el cierre de convocatoria) solo pueden entrar al once
  jugadores del banquillo: 3 cambios por jornada, posición por posición; eso lo
  aplica el motor, no esta pantalla de preparación. [M119, M351, M353]

---

# Estado

Distribución general aprobada.

A partir de este punto las mejoras serán principalmente visuales y mediante componentes reutilizables.
---

## Relaciones con otras partes de la aplicación

Equipo recibe información de:

### Perfil del usuario

- Plantilla.
- Titulares.
- Banquillo.
- No convocados.

### Mercado

- Valor actual de los jugadores.
- Estado de mercado.

### Liga

- Formación válida.
- Jornada actual.

### Datos

- Estadísticas individuales.
- Puntos.

### Ficha de jugador

Al pulsar cualquier jugador se abrirá la ficha detallada.

Equipo modifica información.

Permite modificar:

- Formación.
- Once titular.
- Banquillo.
- No convocados.
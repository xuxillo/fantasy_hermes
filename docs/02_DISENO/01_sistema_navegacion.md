# Sistema de Navegación

## Objetivo

El Sistema de Navegación es el encargado de controlar el movimiento del usuario entre las distintas pantallas de Gurutze Fantasy.

Su objetivo es proporcionar una navegación rápida, sencilla y consistente en toda la aplicación.

No contiene lógica del juego. Únicamente gestiona la navegación entre pantallas.

---

# Pantallas principales

El sistema conecta las seis pantallas principales de la aplicación:

- Home
- Equipo
- Mercado
- Liga
- Datos
- Perfil

Todas ellas deben ser accesibles entre sí mediante la navegación principal.

---

# Navegación principal

## Componente

MainNavigation (Navegación principal)

## Función

Permitir cambiar entre las seis pantallas principales.

## Características

- Visible en todas las pantallas principales.
- Indica la pantalla activa.
- Permite acceder directamente a cualquier pantalla principal.
- Mantiene el estado de navegación.

---

# Navegación secundaria

Algunas pantallas permiten acceder a vistas secundarias.

Actualmente detectadas:

## Equipo

↓

Ficha de jugador.

## Mercado

↓

Ficha de jugador.

## Perfil

↓

Configuración.

↓

Cambiar contraseña.

↓

Ayuda.

↓

Política de privacidad.

↓

Términos y condiciones.

Las pantallas secundarias no aparecen en la navegación principal.

---

# Funcionamiento

## Cambio entre pantallas principales

Cuando el usuario selecciona una opción de la navegación principal:

- Se abre la pantalla correspondiente.
- Se marca la pestaña activa.
- Se mantiene el estado general de la aplicación.

## Apertura de pantallas secundarias

Cuando una pantalla abre una vista secundaria:

- La pantalla secundaria se muestra sobre la pantalla principal.
- Al volver, el usuario regresa exactamente al punto donde estaba.

---

# Componentes implicados

- MainNavigation (Navegación principal)
- PlayerCard (Ficha emergente de jugador)
- ProfileOptionCard (Tarjeta de perfil)
- GraficoRendimiento (Gráfica de rendimiento)
- GraficoValor (Gráfica de evolución del valor)

---

# Relaciones

El Sistema de Navegación conecta:

- Home
- Equipo
- Mercado
- Liga
- Datos
- Perfil

y todas las futuras pantallas secundarias.

---

# Reglas

- Existe una única navegación principal para toda la aplicación.
- Todas las pantallas principales son accesibles entre sí.
- Las pantallas secundarias nunca forman parte de la navegación principal.
- La Ficha de jugador es una pantalla compartida por Equipo y Mercado.
- Al regresar desde una pantalla secundaria se conserva el estado de la pantalla anterior.

---

# Futuras ampliaciones

Este sistema crecerá cuando se implementen:

- Navegación mediante notificaciones.
- Enlaces desde recordatorios.
- Enlaces desde el Supertablón.
- Navegación hacia futuras pantallas secundarias.

## Decisiones de implementación

### Ubicación de la navegación

La navegación principal de la aplicación no se implementa como elemento global dentro del layout general.

El componente `MainNavigation` se integra dentro de cada pantalla, formando parte de su estructura visual.

Estructura definida:

Header
↓
MainNavigation
↓
Contenido de la pantalla

### Componente MainNavigation

`MainNavigation` es un componente reutilizable encargado de mostrar las pestañas principales:

- Home
- Equipo
- Mercado
- Liga
- Datos
- Perfil

Características:

- Los botones ocupan el ancho disponible mediante distribución flexible.
- La pestaña activa se muestra en color verde.
- Mantiene el mismo diseño visual en todas las pantallas.

### Homogeneidad entre pantallas

Todas las pantallas deben mantener una estructura visual común para evitar movimientos o saltos al cambiar entre secciones.

Los elementos superiores deben respetar:

- Misma altura de cabecera.
- Mismos márgenes verticales.
- Misma posición de `MainNavigation`.

Esto permite que la navegación permanezca siempre en la misma ubicación independientemente de la pantalla seleccionada.

## Migración a MainNavigation

Todas las pantallas principales de la aplicación utilizan el componente común `MainNavigation`.

Pantallas migradas:

- Home
- Equipo
- Mercado
- Liga
- Datos
- Perfil

Durante la migración se eliminaron las navegaciones individuales de cada pantalla y se sustituyeron por un único componente reutilizable.

Beneficios:

- Un único punto de mantenimiento.
- Diseño consistente entre pantallas.
- Navegación sincronizada.
- Evita duplicación de código.

## Estructura visual común

Todas las páginas principales comparten la misma estructura:

- Contenedor `.page` con padding común.
- Cabecera común.
- Componente reutilizable `MainNavigation`.

Esto evita desplazamientos visuales entre pantallas y mantiene una experiencia consistente.


## Ficha emergente de jugador

La ficha de jugador (`PlayerCard`) es una vista secundaria compartida utilizada desde:

- Equipo.
- Mercado.

### Equipo

En la pantalla Equipo:

- La zona superior se utiliza para gestionar la convocatoria y el estado de los jugadores: once, banquillo y grada/no convocados.
- La sección Plantilla contiene el detalle completo de los jugadores.
- Cada jugador de Plantilla es pulsable.
- Al pulsar un jugador se abre una ficha emergente (`PlayerCard`).
- La ficha se muestra como una ventana superpuesta y puede cerrarse.
- Al cerrar la ficha, el usuario regresa al punto desde el que la abrió.

### Mercado

En la pantalla Mercado:

- Los jugadores disponibles pueden abrir su ficha correspondiente.
- Al pulsar un jugador se abre la misma ficha reutilizable (`PlayerCard`).
- La ficha se muestra como una ventana superpuesta.
- Al cerrar la ficha, el usuario regresa al punto desde el que la abrió.

### Contenido actual de PlayerCard

La ficha contiene actualmente:

- Cabecera del jugador.
- Situación de mercado y propiedad.
- Información y estados del jugador.
- Rendimiento por jornadas.
- Resumen de goles.
- Resumen de asistencias.
- Indicador de titularidad.
- Gráfica de rendimiento (`GraficoRendimiento`).
- Evolución del valor.
- Gráfica de evolución del valor (`GraficoValor`).

### Gráfica de rendimiento

`GraficoRendimiento` representa el rendimiento del jugador por jornadas.

Incluye:

- Puntos positivos y negativos.
- Referencia común de 0.
- Escala automática.
- Goles.
- Asistencias.
- Titularidad.

### Gráfica de evolución del valor

`GraficoValor` representa la evolución diaria del valor del jugador.

Incluye:

- Valores por fecha.
- Variaciones respecto a la fecha anterior.
- Escala vertical automática.
- Scroll horizontal.
- Línea de evolución.

Ambas gráficas forman parte de `PlayerCard` y se mantienen como componentes reutilizables independientes.

### Estado de la implementación

La estructura visual de `PlayerCard` y sus gráficas está terminada.

Actualmente utiliza datos de ejemplo para validar la estructura y el comportamiento visual.

La conexión definitiva con datos reales se realizará posteriormente siguiendo el Canon consolidado.

# Arquitectura de Gurutze Fantasy

## 1. Flujo general de la aplicación

Home
 ↓
Equipo
 ↓
Mercado
 ↓
Liga
 ↓
Datos
 ↓
Perfil

## 2. Datos globales del usuario

- Nombre
- Equipo
- Dinero
- Puntos
- Posición
- Logros

## 3. Relaciones entre pantallas

Home necesita:

- Equipo
- Mercado
- Liga

Equipo necesita:

- Plantilla
- Puntos
- Mercado

Mercado necesita:

- Jugadores
- Dinero
- Ofertas

## 4. Componentes globales

- Navegación
- Tarjeta jugador
- Botones
- Tabs
- Modales

## 5. Lógica pendiente

- Fichajes
- Ventas
- Ofertas
- Puntuaciones
- Clasificaciones
---

# Estado actual

La estructura visual de las pantallas principales está creada:

- Home.
- Equipo.
- Mercado.
- Liga.
- Datos.
- Perfil.

Pendiente de desarrollo:

- Conectar navegación entre pantallas.
- Crear componentes reutilizables.
- Definir flujo de datos entre pantallas.
- Implementar lógica de mercado.
- Implementar lógica de equipo.
- Implementar puntuaciones y clasificaciones.
- Implementar usuarios y ligas.
## Relaciones Home

Home es una pantalla de resumen y acción rápida.

Recibe información de:

### Mercado
- Ofertas recibidas.
- Resultados de pujas.

### Equipo
- Lesiones/sanciones.
- Huecos de convocatoria.

### Contratos
- Próximos vencimientos.

### Logros
- Nuevos logros desbloqueados.

### Supertablón
- Noticias generadas a partir de hechos reales del juego.

Home no contiene lógica propia.
Muestra información generada por otros sistemas.
---

## RecordatorioCard

### Función

Mostrar avisos importantes para el usuario.

### Información que puede mostrar

- Ofertas recibidas.
- Resultados de pujas.
- Lesiones.
- Sanciones.
- Contratos próximos a finalizar.
- Huecos de convocatoria.
- Logros desbloqueados.

### Comportamiento

- Los recordatorios son de una sola lectura.
- Al consultar un recordatorio desaparece.


---

## SupertablónCard

### Función

Mostrar las noticias narrativas de la liga.

### Características

- No es un tablón neutro.
- Genera conversación entre usuarios.
- Utiliza hechos reales del juego.
- Tiene tono divertido.
- Puede incluir pullitas sanas.

### Visualización

- Aproximadamente 5 entradas visibles.
- Scroll para consultar más entradas.


---

## MainNavigation

### Función

Permitir cambiar entre las pantallas principales.

### Pantallas disponibles

- Home.
- Equipo.
- Mercado.
- Liga.
- Datos.
- Perfil.


### Características

- Debe indicar la pantalla activa.
- Será un componente compartido por toda la aplicación.
---

## Relaciones Equipo

Equipo es la pantalla principal de gestión deportiva del usuario.

Recibe información de:

### Perfil del usuario

- Plantilla completa.
- Once titular.
- Banquillo.
- No convocados.

### Mercado

- Valor actual de los jugadores.
- Estado de mercado.

### Liga

- Jornada actual.
- Formación válida.

### Datos

- Estadísticas individuales.
- Puntos de cada jugador.

### Ficha de jugador

Al pulsar cualquier jugador se abre la ficha detallada.

Equipo modifica información.

Puede modificar:

- Formación.
- Titulares.
- Banquillo.
- No convocados.


---

## Relaciones Mercado

Mercado es la pantalla principal de gestión económica.

Recibe información de:

### Perfil del usuario

- Saldo actual.
- Pufo permitido.
- Dinero disponible para pujas.

### Equipo

- Jugadores que pertenecen al usuario.

### Liga

- Estado del mercado.
- Propietario de los jugadores.

### Ficha de jugador

Al pulsar cualquier jugador se abre la ficha detallada.

Mercado modifica información.

Puede modificar:

- Ofertas.
- Compras.
- Ventas.
- Saldo disponible.
---

## Relaciones Liga

Liga es la pantalla principal de consulta de la competición.

Recibe información de:

### Equipo

- Puntos de los usuarios.
- Plantillas participantes.

### Jornadas

- Resultados.
- Clasificaciones por jornada.

### Clasificación general

- Posición de los usuarios.
- Evolución de la competición.

### Hazañas

- Logros curiosos de la liga.

### Rankings curiosos

- Clasificaciones alternativas del juego.

Liga no modifica información.

Únicamente consulta información generada por el sistema de competición.
---

## Relaciones Datos

Datos es la pantalla principal de consulta estadística.

Recibe información de:

### Equipo

- Estadísticas de la plantilla.
- Rendimiento de los jugadores.

### Liga

- Clasificaciones.
- Históricos.

### Mercado

- Evolución del valor de mercado.

### Usuario

- Estadísticas personales.
- Historial.
- Logros.

Datos no modifica información.

Únicamente consulta información estadística del juego.
---

## Relaciones Perfil

Perfil es la pantalla principal de gestión de la cuenta del usuario.

Recibe información de:

### Usuario

- Información personal.
- Avatar.
- Correo.

### Cuenta

- Configuración.
- Cambio de contraseña.

### Aplicación

- Ayuda.
- Política de privacidad.
- Términos y condiciones.

### Sesión

- Cerrar sesión.

Perfil únicamente modifica información relacionada con la cuenta del usuario.

No modifica información del juego.
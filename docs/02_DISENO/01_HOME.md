# Pantalla 01 - Home

## Objetivo

La Home es la portada de Gurutze Fantasy.

Debe mostrar únicamente la información importante y accionable para el usuario.

Es la primera pantalla que verá al abrir la aplicación.

---

## Estructura

1. Cabecera.
2. Navegación superior.
3. Presupuesto.
4. Recordatorios.
5. Supertablón.

---

## Elementos

### Cabecera

- Nombre de la aplicación.
- Subtítulo.

---

### Navegación superior

Pestañas:

- Home
- Equipo
- Mercado
- Liga
- Datos
- Perfil

La pestaña activa aparece resaltada.

En el futuro podrán mostrar notificaciones cuando existan avisos relacionados con esa pantalla.

---

### Presupuesto

Se muestra siempre.

Debe ser visible pero no competir visualmente con el Supertablón.

---

### Recordatorios

Solo aparecen cuando existen.

Ejemplos:

- Ofertas recibidas.
- Contratos próximos a expirar.
- Pujas pendientes.
- Lesiones.
- Sanciones.
- Logros.

Una vez leídos desaparecerán.

---

### Supertablón

Elemento principal de la Home.

Es el protagonista visual de la pantalla.

No funciona como un tablón de noticias convencional.

Debe transmitir la actualidad de la liga con personalidad propia.

Tipos de publicaciones:

- Mercado.
- Jornada.
- Clasificación.
- Goles.
- Salseo.
- Récords.
- Economía.
- Otros acontecimientos relevantes.

En Home deben mostrarse aproximadamente cinco publicaciones antes de comenzar el scroll.

---

## Estado

✅ Estructura aprobada.

Los futuros cambios únicamente consistirán en sustituir los bloques actuales por componentes reutilizables.

No se prevén cambios importantes de distribución.
---

## Relaciones con otras partes de la aplicación

Home recibe información de:

### Mercado
- Ofertas recibidas.
- Resultados de pujas.

### Equipo
- Lesiones.
- Sanciones.
- Huecos de convocatoria.

### Contratos
- Próximos vencimientos.

### Logros
- Nuevos logros desbloqueados.

### Supertablón
- Noticias generadas a partir de hechos reales del juego.

Home no modifica información.
Solo muestra información generada por otros sistemas.
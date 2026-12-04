# Gurutze Fantasy — Canon consolidado

**Estado:** extracción de decisiones cerradas del historial completo (930 mensajes).  
**Uso:** referencia de implementación. No añade reglas nuevas.  
**Trazabilidad:** `M###` identifica el mensaje del historial normalizado en `work/messages.md`.

## 0. Acta y principio rector

Gurutze Fantasy es un fantasy privado para amigos, basado en la experiencia de Comunio pero implementado desde cero y personalizado. Debe ser sencillo, visual, futbolero y con “salseo” sano; no una aplicación corporativa ni un Football Manager. La diversión y que todos sigan teniendo opciones tienen prioridad sobre un realismo económico estricto. [M041, M081, M268, M479]

Regla de producto: las acciones frecuentes requieren el menor número posible de pulsaciones. Las reglas ya cerradas no se sustituyen por reglas de otros juegos sin una decisión expresa. [M393, M419]

La fase de diseño se declaró terminada el 14 de julio de 2026. El trabajo posterior es implementación, simulación y calibración, no rediseño funcional. [M513]

## 1. Liga, acceso y modelo básico

- Liga privada: el creador envía un enlace de invitación; cada participante entra con usuario y contraseña. [M025]
- Un futbolista solo puede pertenecer a un usuario de la liga a la vez. [M013]
- La competición usa la temporada real y acumula puntos por jornada. Gana quien suma más puntos. [M013]
- Los datos deportivos parten de un proveedor tipo SofaScore; antes de producir hay que comparar proveedores y comprobar qué métricas están disponibles. [M180, M182, M206]
- Se emplean nombres, clubes, escudos y fotos reales solo para el uso privado previsto; si el proyecto se publica, habrá que revisar licencias. [M021]

## 2. Inicio de liga y plantilla

- Cada usuario recibe una plantilla inicial aleatoria, pero equilibrada por posiciones: mismo número de porteros, defensas, medios y delanteros para todos. [M099, M101]
- Los grandes cracks no pueden aparecer en la plantilla inicial: el corte se decidió como **top 20** por valor, sujeto a cargar el ranking real al iniciar la liga. Deben obtenerse mediante pujas. [M103]
- Plantilla máxima: **25 jugadores**. Convocatoria por jornada: **18 jugadores**. [M137]
- Las cuatro posiciones de juego visibles son: portero (POR), defensa (DEF), medio (MED) y delantero (DEL). Para puntuación se usan roles: portero; central; lateral; medio defensivo; medio ofensivo; extremo; delantero centro. Los extremos son delanteros incluso si una fuente los clasifica como medios. [M166, M168]

## 3. Jornada, convocatoria y alineación

- El usuario elige formación; al comenzar una nueva jornada se conserva automáticamente la alineación anterior. [M135]
- La convocatoria y el once se cierran al empezar el primer partido de la jornada. [M119]
- Se permiten **3 cambios por jornada**. Puede salir incluso un jugador que ya ha puntuado mal; el sustituto debe no haber jugado aún. El cambio es posición por posición. [M119, M351, M353]
- Al cambiar de formación, la aplicación ajusta el once automáticamente: conserva los jugadores aplicables con más puntos y manda al banquillo al excedente; el usuario puede retocarlo. [M347, M349]
- Capitán: añade **+2 puntos**. [M145]
- Las puntuaciones durante los partidos son provisionales y deben identificarse visualmente (por ejemplo, parpadeando) hasta quedar definitivas. [M115, M359]
- Deben mostrarse alineaciones confirmadas por partido cuando estén disponibles. [M143]

## 4. Puntuación

### 4.1 Base y transparencia

- La nota base es la de un proveedor tipo SofaScore, no las puntuaciones editoriales de Marca o AS. El desglose debe explicar de dónde sale cada punto. [M157, M159]
- Los bonus y penalizaciones adicionales se adaptan a posición/rol para que, por ejemplo, centrales y medios defensivos tengan valor y los extremos no sean castigados injustamente por pérdidas. [M178, M186, M216]

### 4.2 Eventos universales cerrados

| Evento | Puntos |
|---|---:|
| Gol de delantero / medio / defensa / portero | +4 / +5 / +6 / +7 |
| Asistencia de delantero / medio / defensa / portero | +3 / +4 / +5 / +6 |
| Penalti marcado | +3 |
| Penalti fallado | -2 |
| Penalti cometido | -2 |
| Amarilla | -2 |
| Doble amarilla | -4 |
| Roja directa | -6 |

La expulsión desde el banquillo se penaliza igual; una roja sin haber disputado minutos deja -6. Autogol y error que acaba en gol reciben la misma penalización; su valor exacto quedó pendiente de fijar en calibración. [M198, M200]

### 4.3 Reglas por rol

- **Portero:** penalti parado +4; portería a cero +2. Se estudiará la métrica del proveedor para “goles evitados”/paradas y sus bloques antes de fijar el bonus adicional. [M204, M206]
- **Centrales y laterales:** portería a cero +2; valorar duelos ganados, pérdidas de balón y despejes. Referencia propuesta: -1 cada 5 pérdidas y +1 cada 5 despejes, pendiente de simulación con datos reales. [M210, M214]
- **Medios defensivos:** deben poder sumar mediante acciones defensivas con bloques más bajos, para hacer viables perfiles como Zubimendi. [M216, M218]
- **Medios ofensivos:** los pases clave tienen mucho peso (referencia propuesta: +1 cada 2); pueden contar tiros a puerta. No se penalizan pérdidas en estos roles. [M222, M224, M226]
- **Extremos:** cuentan regates completados, centros precisos, pases clave y tiros a puerta; no se penalizan pérdidas de balón. [M188, M230, M232]
- **Delanteros:** se premian, entre otras acciones, duelos aéreos ganados; pases clave y tiros a puerta también forman parte de su evaluación. [M230, M236]

Los tamaños de bloque y pesos no explícitamente numéricos son parámetros de simulación, no reglas inventadas. [M214]

## 5. Mercado diario

- Hay **20 jugadores** en el mercado cada día. Las subastas duran **24 horas**, se resuelven y renuevan a las **05:00**. [M129, M131]
- Todos los jugadores del mercado se sustituyen en la actualización; ninguno se repite de un día a otro. [M107]
- Las pujas al mercado son secretas hasta la resolución; después se pueden mostrar resultados/actividad sin revelar una puja en curso. [M061, M109]
- El ordenador no compra a mitad de día: sus operaciones se resuelven en el cambio de mercado. Las ofertas entre usuarios son inmediatas. [M105, M109]
- No hay límite de jugadores que un usuario pueda poner en venta. Si está en negativo y se le pasó poner jugadores a la venta, debe existir una venta directa de emergencia al ordenador. [M131]

### 5.1 Puja desde la lista

- Mercado es una única pantalla con scroll, no pestañas internas. Orden: buscador y filtros; avisos solo si existen; lista de jugadores; ofertas entre usuarios; actividad personal. [M393, M395]
- Cada fila contiene: nombre, escudo, posición general (POR/DEF/MED/DEL), valor de mercado y una casilla de oferta. Pulsar la tarjeta abre la ficha; la casilla permite pujar sin salir de la lista. [M401, M405]
- Casilla vacía = sin puja; cifra visible = puja existente y editable. Al activarla aparecen accesos rápidos para subir/bajar (+100k, +1M, +5M u otros) y para borrar la puja. [M401, M407]
- La aplicación muestra **saldo actual**, capacidad negativa permitida y el importe aún disponible para pujas. Debe impedir ofertas por debajo del valor del jugador o por encima de la capacidad disponible. [M409, M411, M415]
- El descubierto aceptado parte de la referencia de hasta el 20 % del valor de plantilla; un tope absoluto solo se añadirá si las simulaciones muestran desequilibrio. [M433, M435]
- Estar en negativo no impide operar ni puntuar de inmediato: impide puntuar si al empezar la jornada el usuario sigue en negativo. [M417]

## 6. Ofertas privadas e intercambios

- Puede hacerse una oferta a cualquier jugador que tenga propietario. El receptor puede aceptar, rechazar o mandar una contraoferta. [M057, M423]
- La oferta puede combinar dinero y jugadores. Debe mostrar con claridad lo ofrecido antes de enviarla. [M423, M425]
- Para ser válida, la suma de dinero y valor de los jugadores entregados debe alcanzar como mínimo el valor de mercado del jugador pretendido; pagar de más sí está permitido. [M427, M429]
- Si un jugador cambia de propietario por oferta/intercambio, su contrato se reinicia con 10 jornadas. [M511]

## 7. Contratos y valor de mercado

- Todo fichaje llega con un contrato de **10 jornadas**. No existe renovación. [M250, M365, M511]
- El contrato termina al final de una jornada, nunca por días. Cerca de su vencimiento se avisa al propietario; cuando expira, el jugador vuelve a subasta. [M252, M363, M511]
- Objetivo: evitar que una estrella fichada al inicio permanezca hasta la jornada 38, sin convertirla en un objeto que rote cada semana. [M254]
- La compensación al terminar contrato se vincula al valor de mercado/rendimiento, no al precio de compra. Debe premiar un acierto y penalizar una sobrepuja extrema; el porcentaje definitivo se calibrará en simulación. [M254, M256, M258]
- Se busca baja volatilidad de valor para evitar especulación de compraventa. La oferta del ordenador por un jugador es exactamente su valor de mercado actual. [M286, M288, M290]

## 8. Economía y premios

- El sistema económico debe mover el mercado sin permitir que los primeros clasificados acumulen una ventaja irreversible. [M246, M264]
- El juego abona ingresos por puntos; la referencia histórica indicada es 50.000 por punto. También hay premio por aparecer en el once de la jornada, MVP de jornada, MVP de partido y goles. [M272, M276, M278]
- Se añade una compensación por clasificación de jornada que favorece al último frente al primero. Ejemplo de 5 jugadores: 1,0 M / 0,8 M / 0,6 M / 0,4 M / 0,2 M de último a primero. Importes finales: simulación. [M266, M270]
- Las asistencias y porterías a cero no generan premio económico adicional. Una roja puede generar una pequeña penalización económica, además de sus puntos, sin arruinar al equipo. [M276, M280, M282]

## 9. Navegación y pantallas

Navegación principal: **Home**, **Equipo**, **Mercado**, **Liga**, **Datos** y **Perfil**. El Supertablón vive en Home. [M457, M461, M471]

### Home

- Muestra solo lo importante y accionable del juego; presupuesto en Home y Mercado, no en Equipo. [M320, M341]
- Recordatorios de una sola lectura: ofertas recibidas, contratos próximos a expirar, resultados de pujas, lesiones/sanciones, huecos de convocatoria o logros. Tras consultarlos desaparecen. No se avisa de que hay mercado nuevo cada día. [M320, M326, M328, M330]

### Equipo

- La zona superior no exige scroll para gestionar convocatoria: estadio/campo horizontal, once y banquillo; la grada contiene el resto de convocados. El estadio debe ser reconocible, no un rectángulo verde genérico. [M337, M339, M343, M345]
- Desde un jugador en el once se iluminan sustitutos posibles de su posición; un delantero de grada solo puede entrar por delanteros del once. [M343]
- Formación mediante desplegable. La ficha emergente del jugador se abre al pulsarlo. [M347]
- Estado breve visible: titular posible/suplente, titular confirmado o no convocado. Lesión, sanción o decisión técnica se explican al consultar el no convocado; el detalle de gravedad/partidos aparece en la ficha inferior de plantilla. [M355, M357]

### Liga

- Pantalla principal de clasificación y “salseo” competitivo. La clasificación general muestra foto, usuario, puntos y valor total de plantilla; el dinero de un rival es privado. [M441, M443]
- Vista de jornada: foto, usuario, puntos de la jornada y valor del once; se puede elegir una jornada previa. [M443, M445]
- Rankings/hazañas de managers, entre otros: racha, rendimiento económico, equipo más barato que más puntos obtuvo, once más caro, puntuación máxima, once más barato, once con más goles, once con más MVP y más expulsados en un once. [M447, M449, M451]

### Datos

- Agrupa la información del fútbol real: buscador de jugadores, ficha resumida de clubes, estadísticas de clubes, clasificación real y partidos de la jornada. [M457, M459, M461]

### Perfil

- Espacio ligero y visual para cotillear: perfil, logros y récords personales. No debe convertirse en una pantalla pesada. [M467, M469]

## 10. Buscador y ficha de jugador

- El buscador está arriba del Mercado y permite buscar por nombre y filtrar por posición, club y situación: todos, libres, con propietario y, dentro de propietarios, por usuario. No se filtra por lesiones/sanciones. [M369, M453]
- La ficha muestra situación de mercado primero: propietario y contrato restante con botón de oferta; libre sin acción; en mercado con botón para ir al mercado. [M375, M377]
- Debe indicar si el jugador es posible lanzador de penaltis. [M455]
- La evolución/rendimiento se muestra en una sola gráfica por jornadas: puntos, goles, asistencias y si fue titular, suplente o no jugó. No se fuerza una separación artificial entre “últimas jornadas” y temporada. [M379, M381, M383]
- La ficha de plantilla incluye una gráfica sencilla de evolución del valor. [M367]

## 11. Supertablón e IA

- El Supertablón es el narrador de la liga, no un tablón de noticias neutro. Solo publica entradas que hagan sonreír, sorprendan o den conversación. [M479]
- Cada frase se basa en un hecho real del juego; no se publican frases de relleno. [M485]
- Cubre usuarios, mercado y competición. Las pullitas son sanas y compartibles; deben variar la forma de decir sucesos repetidos y reconocer tradiciones/patrones de la liga cuando existan. [M481, M483, M487]
- Las frases se generan con IA a partir de los datos y una personalidad/documento de tono del narrador. La simulación servirá para detectar nuevos tipos de noticia o exceso de contenido. [M491, M495, M501]
- En Home pueden verse aproximadamente cinco entradas y el resto mediante scroll; el número final depende del espacio real de pantalla. [M511]

## 12. Pendiente de simulación, no de diseño

- Proveedor final de datos y disponibilidad real de cada estadística.
- Pesos/bloques de extras por rol, incluidos paradas/goles evitados, pérdidas, despejes y valor de autogol/error en gol.
- Porcentaje exacto de compensación al finalizar contrato.
- Importes finales de ingresos, premios y penalización económica por roja.
- Topes de descubierto/endeudamiento si la simulación revela desequilibrios.
- Densidad visual final de tarjetas, noticias y fichas; solo se ajusta con prototipo jugable.

Estos puntos se mantienen abiertos porque el historial los dejó explícitamente para contraste con datos reales o simulación. [M206, M214, M258, M270, M435, M501]

## 13. Fuente y trazabilidad

La fuente íntegra es el archivo exportado `fantasy_completo_extraido.txt` (930 mensajes). La normalización local asigna `M001` a `M930` en orden cronológico. Los identificadores de este Canon permiten recuperar el mensaje exacto sin depender de memoria ni de resúmenes.

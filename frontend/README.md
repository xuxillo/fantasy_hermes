# Frontend

Aplicación web que se desplegará en Vercel.

Durante la reorganización inicial se conservará la interfaz existente y solo se adaptarán las llamadas cuando el contrato del backend esté definido.
# Frontend del juego final

Esta carpeta contiene la copia de trabajo del frontend actual de `frontend/`.

Se han trasladado únicamente:

- páginas y estilos de `app/`;
- componentes reutilizables;
- utilidades de `lib/`;
- tipos de TypeScript;
- recursos públicos;
- configuración y dependencias declaradas.

No se han copiado `node_modules/`, `.next/`, `.vercel/` ni `.env.local`. El archivo `.env.example` sí se conserva como referencia de configuración, sin secretos.

En esta fase no se ha cambiado la lógica del frontend. La prioridad es mantenerlo como referencia funcional mientras el backend nuevo se convierte en el responsable de la lógica y Supabase en la única fuente de datos.

## Revisión de esta carpeta

- Copia realizada desde el frontend oficial de la raíz.
- No contiene una base de datos local.
- No contiene credenciales privadas.
- Los tests existentes se han trasladado junto con las páginas y componentes.
- La conexión con el backend se revisará después de estabilizar el backend nuevo.

## Incidencias encontradas al revisar la copia

- `app/equipo/mockTeam.ts` es todavía un equipo de prueba; no debe considerarse una fuente real de datos.
- `components/PaginaEquipo/11_Titular/JugadorOnce/JugadorOnce.tsx` y su hoja de estilos están vacíos.
- `components/PaginaEquipo/11_Titular/Portero/Portero.tsx` y su hoja de estilos están vacíos.
- `lib/league-live.tsx` envía el token también en la URL de eventos; queda pendiente corregirlo cuando se unifique la autenticación del backend.

Estos puntos se anotan, pero no se resuelven todavía para mantener el frontend sin cambios funcionales durante la reorganización.

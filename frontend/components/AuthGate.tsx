"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";

/**
 * Portero de la aplicación.
 *
 * Si el usuario no ha iniciado sesión, lo manda a `/login`.
 * La página de login es la única pública.
 */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isPublic = pathname === "/login";

  useEffect(() => {
    if (!loading && !user && !isPublic) {
      router.replace("/login");
    }
  }, [loading, user, isPublic, router]);

  // Páginas públicas (login): se muestran siempre
  if (isPublic) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          fontSize: "1.25rem",
          color: "#2e7d32",
        }}
      >
        Cargando…
      </div>
    );
  }

  // Sin sesión: mientras redirige, no se pinta la pantalla privada
  if (!user) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          fontSize: "1.25rem",
          color: "#2e7d32",
        }}
      >
        Redirigiendo al inicio de sesión…
      </div>
    );
  }

  return <>{children}</>;
}

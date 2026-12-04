"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLeagueLive } from "@/lib/league-live";
import styles from "./MainNavigation.module.css";

const navigationItems = [
  {
    name: "Home",
    path: "/",
  },
  {
    name: "Equipo",
    path: "/equipo",
  },
  {
    name: "Mercado",
    path: "/mercado",
  },
  {
    name: "Liga",
    path: "/liga",
  },
  {
    name: "Datos",
    path: "/datos",
  },
  {
    name: "Perfil",
    path: "/perfil",
  },
];

export default function MainNavigation() {
  const pathname = usePathname();
  const { currentMatchday, resultsAvailable } = useLeagueLive();

  return (
    <nav className={styles.navigation}>
      {navigationItems.map((item) => {
        const active = pathname === item.path;

        return (
          <Link
            key={item.path}
            href={item.path}
            className={`${styles.link} ${
              active ? styles.active : ""
            }`}
          >
            {item.name}
          </Link>
        );
      })}

      {currentMatchday != null && (
        <span
          className={`${styles.matchdayPill} ${
            resultsAvailable ? styles.matchdayReady : ""
          }`}
          title={
            resultsAvailable
              ? `Jornada ${currentMatchday}: ya hay resultados, cierre automático en marcha`
              : `Jornada ${currentMatchday} en curso`
          }
        >
          <span className={styles.matchdayDot} aria-hidden="true" />
          J{currentMatchday}
        </span>
      )}
    </nav>
  );
}
"use client";

import { AuthProvider } from "@/lib/auth";
import { LeagueLiveProvider } from "@/lib/league-live";
import { ReactNode } from "react";

export default function AuthWrapper({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <LeagueLiveProvider>{children}</LeagueLiveProvider>
    </AuthProvider>
  );
}
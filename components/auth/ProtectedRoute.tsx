"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
  redirectTo?: string;
}

export function ProtectedRoute({
  children,
  redirectTo = "/auth",
}: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isAuthenticated, isLoading, redirectTo, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div
        style={{
          minHeight: "calc(100vh - 56px)",
          display: "grid",
          placeItems: "center",
          color: "var(--text-faint)",
          fontSize: 12,
          letterSpacing: "0.1em",
        }}
      >
        <span>verifying session…</span>
      </div>
    );
  }

  return <>{children}</>;
}

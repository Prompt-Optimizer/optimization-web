"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/contexts/AuthContext";

import { ThemeToggle } from "./ThemeToggle";

type NavRight =
  | { cta?: false; ghost?: { label: string; href: string } }
  | {
      cta: { label: string; href: string };
      ghost?: { label: string; href: string };
    };

interface Props {
  right?: NavRight;
}

const LINKS = [
  { label: "overview", href: "/" },
  { label: "algorithms", href: "/algorithms" },
  { label: "optimizer", href: "/app" },
  { label: "runs", href: "/dashboard" },
] as const;

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [imgError, setImgError] = useState(false);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    router.replace("/");
  };

  const showImage = !!user.picture && !imgError;

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <span
        title={user.email}
        aria-label={user.name || user.email}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          fontSize: 12,
          color: "var(--text-dim)",
        }}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.picture}
            alt={user.name || user.email}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              objectFit: "cover",
              border: "1px solid var(--border)",
            }}
          />
        ) : (
          <span
            aria-hidden
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              display: "inline-grid",
              placeItems: "center",
              background: "var(--surface-2)",
              border: "1px solid var(--border)",
              fontSize: 10,
              fontWeight: 500,
              color: "var(--text)",
              letterSpacing: 0,
            }}
          >
            {initialsFor(user.name || user.email)}
          </span>
        )}
        <span style={{ color: "var(--text)" }}>
          {user.name || user.email.split("@")[0]}
        </span>
      </span>
      <button
        type="button"
        onClick={handleLogout}
        className="po-nav__ghost"
        style={{ cursor: "pointer", background: "transparent" }}
      >
        sign out
      </button>
    </div>
  );
}

export function Nav({
  right = { cta: { label: "→ new run", href: "/app" }, ghost: { label: "sign in", href: "/auth" } },
}: Props) {
  const path = usePathname();
  const { isAuthenticated, isLoading } = useAuth();
  const isActive = (href: string) =>
    href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

  return (
    <nav className="po-nav">
      <div className="po-nav__inner">
        <Link className="po-brand" href="/">
          <span className="po-brand__mark" aria-hidden />
          <span className="po-brand__name">
            prompt-optimizer<span>.dev</span>
          </span>
        </Link>
        <div className="po-nav__links">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`po-nav__link${isActive(l.href) ? " is-active" : ""}`}
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="po-nav__spacer" />
        <ThemeToggle />
        {isAuthenticated ? (
          <UserMenu />
        ) : isLoading ? null : (
          <>
            {right?.ghost && (
              <Link className="po-nav__ghost" href={right.ghost.href}>
                {right.ghost.label}
              </Link>
            )}
          </>
        )}
        {"cta" in right && right.cta && (
          <Link className="po-nav__cta" href={right.cta.href}>
            {right.cta.label}
          </Link>
        )}
      </div>
    </nav>
  );
}

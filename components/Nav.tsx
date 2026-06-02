"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

export function Nav({
  right = { cta: { label: "→ new run", href: "/app" }, ghost: { label: "sign in", href: "/auth" } },
}: Props) {
  const path = usePathname();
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
        {right?.ghost && (
          <Link className="po-nav__ghost" href={right.ghost.href}>
            {right.ghost.label}
          </Link>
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

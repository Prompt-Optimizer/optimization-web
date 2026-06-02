import Link from "next/link";

interface FooterLink {
  label: string;
  href: string;
}

interface Props {
  links?: FooterLink[];
}

const DEFAULT_LINKS: FooterLink[] = [
  { label: "overview", href: "/" },
  { label: "docs", href: "/algorithms" },
  { label: "runs", href: "/dashboard" },
  { label: "sign in", href: "/auth" },
];

export function Footer({ links = DEFAULT_LINKS }: Props) {
  return (
    <footer className="po-foot">
      <div className="po-foot__inner">
        <div>© 2026 prompt-optimizer · MIT</div>
        <div className="po-foot__links">
          {links.map((l) => (
            <Link key={l.label} href={l.href}>
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}

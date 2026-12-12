import Link from "next/link";

/** Cream page header with breadcrumb, used by inner pages. */
export function PageHeader({
  title,
  crumbs = [],
  text,
  children,
}: {
  title: string;
  crumbs?: { href?: string; label: string }[];
  text?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="border-b border-line bg-cream">
      <div className="container-x py-10">
        <nav className="text-xs text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink">
            Home
          </Link>
          {crumbs.map((c) => (
            <span key={c.label}>
              {" / "}
              {c.href ? (
                <Link href={c.href} className="hover:text-ink">
                  {c.label}
                </Link>
              ) : (
                <span className="text-ink">{c.label}</span>
              )}
            </span>
          ))}
        </nav>
        <h1 className="mt-3 font-serif text-3xl sm:text-4xl">{title}</h1>
        {text && <p className="mt-3 max-w-2xl text-muted">{text}</p>}
        {children}
      </div>
    </div>
  );
}

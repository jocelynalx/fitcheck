import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-ivory">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted">
              See it on you before you buy. AI-powered virtual try-on for a
              smarter way to shop online.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <FooterCol
              title="Product"
              links={[
                { href: "#how", label: "How it works" },
                { href: "#features", label: "Features" },
                { href: "#why", label: "Why FitCheck" },
              ]}
            />
            <FooterCol
              title="Account"
              links={[
                { href: "/login", label: "Log in" },
                { href: "/signup", label: "Sign up" },
                { href: "/dashboard", label: "Dashboard" },
              ]}
            />
            <FooterCol
              title="Company"
              links={[
                { href: "#", label: "About" },
                { href: "#", label: "Privacy" },
                { href: "#", label: "Contact" },
              ]}
            />
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} FitCheck. All rights reserved.</p>
          <p className="font-display italic">Dress with certainty.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink">
        {title}
      </h4>
      <ul className="mt-4 space-y-3">
        {links.map((link) => (
          <li key={link.label}>
            <Link
              href={link.href}
              className="text-sm text-muted transition-colors hover:text-clay"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

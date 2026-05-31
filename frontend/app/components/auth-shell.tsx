import Link from "next/link";
import { Logo } from "./logo";

/**
 * Split-screen editorial layout shared by the login and signup pages: a clay
 * brand panel on the left (desktop only) and the form on warm ivory.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-clay/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-clay/20 blur-3xl" />

        <div className="relative">
          <Logo tone="light" />
        </div>

        <div className="relative max-w-md">
          <p className="font-display text-4xl leading-tight text-ivory">
            “The fitting room,{" "}
            <span className="italic text-clay-soft">reimagined.</span>”
          </p>
          <p className="mt-6 text-sm leading-relaxed text-ivory/70">
            Upload a photo, drop in any clothing item, and let AI show you how it
            looks — before it ever ships. Shop with certainty, not guesswork.
          </p>
        </div>

        <div className="relative flex items-center gap-6 text-xs uppercase tracking-[0.18em] text-ivory/50">
          <span>Virtual try-on</span>
          <span className="h-px w-8 bg-ivory/30" />
          <span>Fewer returns</span>
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 flex-col">
        <div className="px-6 pt-8 lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <div className="px-6 pb-8 text-center text-xs text-muted">
          <Link href="/" className="transition-colors hover:text-ink">
            ← Back to home
          </Link>
        </div>
      </main>
    </div>
  );
}

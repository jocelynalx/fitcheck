import Link from "next/link";

export function Logo({
  href = "/",
  className = "",
  tone = "dark",
}: {
  href?: string;
  className?: string;
  /** "dark" = ink mark for light backgrounds; "light" = ivory mark for dark backgrounds. */
  tone?: "dark" | "light";
}) {
  const mark =
    tone === "light"
      ? "bg-ivory text-ink group-hover:bg-clay group-hover:text-ivory"
      : "bg-ink text-ivory group-hover:bg-clay";
  const word = tone === "light" ? "text-ivory" : "text-ink";

  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2.5 ${className}`}
    >
      <span
        aria-hidden
        className={`grid h-8 w-8 place-items-center rounded-[10px] transition-colors ${mark}`}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M3 8.6 6.2 12 13 4.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={`font-display text-[1.35rem] leading-none tracking-tight ${word}`}
      >
        Fit<span className="italic">Check</span>
      </span>
    </Link>
  );
}

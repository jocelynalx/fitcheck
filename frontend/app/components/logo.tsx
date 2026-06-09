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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          {/* hook */}
          <path
            d="M12 8.3V5.8a2 2 0 1 0-1.5.85"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* hanger shoulders */}
          <path
            d="M4.8 15.2 12 8.3l7.2 6.9"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* check */}
          <path
            d="M8 13.6 11 16.6 15.8 11"
            stroke="currentColor"
            strokeWidth="1.7"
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

"use client";

import { useState, type ReactNode } from "react";

export type CardMenuItem = {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  variant?: "default" | "danger";
};

/** Three-dot overflow menu used on card grids/feeds (outfits, feed posts). */
export function CardMenu({ items }: { items: CardMenuItem[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="absolute left-2 top-2" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Options"
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid h-8 w-8 place-items-center rounded-full bg-ink/55 text-ivory opacity-80 backdrop-blur transition-opacity hover:bg-ink/70 hover:opacity-100"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="12" cy="5" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="12" cy="19" r="1.6" />
        </svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className="absolute left-0 top-9 z-20 w-36 overflow-hidden rounded-xl border border-line bg-paper py-1 shadow-[0_16px_40px_-24px_rgba(27,26,23,0.6)]"
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium hover:bg-ivory ${
                  item.variant === "danger" ? "text-clay-dark hover:bg-clay-soft" : "text-ink"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

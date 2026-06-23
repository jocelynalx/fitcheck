"use client";

import { useEffect, useState } from "react";

/**
 * Shared "images per row" control used by the wardrobe and try-on grids.
 * Toggles between a roomy (3) and a dense (5) layout. The chosen value maps to
 * the Tailwind column classes via `gridColsClass` so every grid stays in step.
 */

export type GridDensity = 3 | 5;

// Mobile stays one step lighter than the desktop choice so thumbnails never get
// too cramped on a phone, while tablet/desktop honour the literal 3 / 5 choice.
const GRID_COLS: Record<GridDensity, string> = {
  3: "grid-cols-2 sm:grid-cols-3",
  5: "grid-cols-3 sm:grid-cols-5",
};

export function gridColsClass(density: GridDensity): string {
  return GRID_COLS[density];
}

const STORAGE_PREFIX = "fitcheck:grid-density:";

function readStored(key: string, fallback: GridDensity): GridDensity {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    const n = raw === null ? NaN : Number(raw);
    return n === 3 || n === 5 ? n : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Grid-density state that survives a refresh. Each `key` persists independently
 * in localStorage. The lazy initializer reads storage at mount; this is safe
 * because the dashboard shell only renders its children client-side (after
 * auth), so there is no server-rendered value to cause a hydration mismatch.
 */
export function useGridDensity(
  key: string,
  fallback: GridDensity = 3,
): [GridDensity, (v: GridDensity) => void] {
  const [density, setDensity] = useState<GridDensity>(() =>
    readStored(key, fallback),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PREFIX + key, String(density));
    } catch {
      /* localStorage unavailable (private mode, etc.) — just won't persist */
    }
  }, [key, density]);

  return [density, setDensity];
}

export function GridDensityToggle({
  value,
  onChange,
  className = "",
}: {
  value: GridDensity;
  onChange: (v: GridDensity) => void;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center rounded-full border border-line bg-paper p-0.5 ${className}`}
    >
      {([3, 5] as const).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`${n} per row`}
          aria-pressed={value === n}
          className={`grid h-8 w-8 place-items-center rounded-full transition-colors ${
            value === n ? "bg-ink text-ivory" : "text-muted hover:text-ink"
          }`}
        >
          {n === 3 ? <IconCols3 /> : <IconCols5 />}
        </button>
      ))}
    </div>
  );
}

// Three columns — the roomy layout.
function IconCols3() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="3" y="4" width="4.5" height="16" rx="1.2" />
      <rect x="9.75" y="4" width="4.5" height="16" rx="1.2" />
      <rect x="16.5" y="4" width="4.5" height="16" rx="1.2" />
    </svg>
  );
}

// Five columns — the dense layout.
function IconCols5() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="3" y="4" width="2.4" height="16" rx="0.8" />
      <rect x="6.9" y="4" width="2.4" height="16" rx="0.8" />
      <rect x="10.8" y="4" width="2.4" height="16" rx="0.8" />
      <rect x="14.7" y="4" width="2.4" height="16" rx="0.8" />
      <rect x="18.6" y="4" width="2.4" height="16" rx="0.8" />
    </svg>
  );
}

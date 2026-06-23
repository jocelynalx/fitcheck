"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteItem,
  fetchItem,
  safeColor,
  updateItem,
  type WardrobeItem,
} from "@/lib/wardrobe";

export function ItemDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [item, setItem] = useState<WardrobeItem | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "notfound" | "error">(
    "loading",
  );
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { item: row } = await fetchItem(id);
        if (active) {
          setItem(row);
          setState("ready");
        }
      } catch (err) {
        const e = err as Error & { status?: number };
        if (active) setState(e.status === 404 ? "notfound" : "error");
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  async function patch(changes: Record<string, unknown>) {
    if (!item) return;
    setBusy(true);
    try {
      const { item: updated } = await updateItem(item.id, changes);
      setItem(updated);
    } finally {
      setBusy(false);
    }
  }

  async function saveName() {
    const trimmed = draftName.trim();
    if (item && trimmed && trimmed !== item.name) await patch({ name: trimmed });
    setEditing(false);
  }

  async function remove() {
    if (!item) return;
    setBusy(true);
    try {
      await deleteItem(item.id);
      router.push("/dashboard/wardrobe");
      router.refresh();
    } catch {
      setBusy(false);
    }
  }

  if (state === "loading") {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
      </div>
    );
  }

  if (state === "notfound" || state === "error" || !item) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-16 text-center">
        <h1 className="font-display text-2xl text-ink">
          {state === "notfound" ? "Item not found" : "Couldn't load this item"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          It may have been deleted or the link is wrong.
        </p>
        <Link
          href="/dashboard/wardrobe"
          className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay"
        >
          Back to wardrobe
        </Link>
      </div>
    );
  }

  const color = safeColor(item.primary_color);
  const attrs = scalarAttributes(item);
  const tagGroups = arrayAttributes(item);
  const hasDetails = attrs.length > 0 || tagGroups.length > 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      <Link
        href="/dashboard/wardrobe"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M15 6l-6 6 6 6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Back to your wardrobe
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[0.9fr_1fr] lg:gap-12">
        {/* Image */}
        <div className="self-start overflow-hidden rounded-3xl border border-line bg-paper">
          <div className="relative aspect-square bg-ivory">
            {item.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.image_url}
                alt={item.name}
                className="h-full w-full object-contain p-6"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <span
                  className="grid h-24 w-24 place-items-center rounded-3xl text-clay"
                  style={
                    color
                      ? { backgroundColor: `${color}22`, color }
                      : { backgroundColor: "var(--color-clay-soft)" }
                  }
                >
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path
                      d="M9 3l3 2 3-2 5 4-3 3-1-1v9H8v-9l-1 1-3-3 5-4Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-clay-soft px-3 py-1 text-xs font-medium uppercase tracking-wider text-clay">
              {item.category}
            </span>
            {item.source === "ai" && (
              <span className="rounded-full border border-line px-3 py-1 text-xs font-medium uppercase tracking-wider text-muted">
                AI added
              </span>
            )}
          </div>

          {editing ? (
            <div className="mt-3 flex items-center gap-2">
              <input
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveName();
                  if (e.key === "Escape") setEditing(false);
                }}
                className="w-full rounded-xl border border-line bg-paper px-4 py-2 font-display text-2xl text-ink outline-none focus:border-clay"
              />
              <button
                type="button"
                onClick={saveName}
                disabled={busy}
                className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-ivory hover:bg-clay disabled:opacity-40"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="mt-3 flex items-start gap-3">
              <h1 className="font-display text-3xl leading-tight text-ink sm:text-4xl">
                {item.name}
              </h1>
              <button
                type="button"
                aria-label="Rename"
                onClick={() => {
                  setDraftName(item.name);
                  setEditing(true);
                }}
                className="mt-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path
                    d="M4 20h4l10-10-4-4L4 16v4ZM13.5 6.5l4 4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            {item.subcategory && <span>{item.subcategory}</span>}
            {color && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-black/10"
                  style={{ backgroundColor: color }}
                />
                {item.primary_color}
              </span>
            )}
            <span>Worn {item.worn_count}×</span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => patch({ worn_count: item.worn_count + 1 })}
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-50"
            >
              Mark as worn
            </button>
            {!confirming ? (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-clay transition-colors hover:border-clay/40 hover:bg-clay-soft/50"
              >
                Delete
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-clay/30 bg-clay-soft/40 px-2 py-1">
                <span className="px-2 text-sm text-clay-dark">Delete?</span>
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-full px-3 py-1.5 text-sm font-medium text-ink hover:bg-paper"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={remove}
                  className="rounded-full bg-clay px-4 py-1.5 text-sm font-medium text-ivory hover:bg-clay-dark disabled:opacity-50"
                >
                  {busy ? "Deleting…" : "Delete"}
                </button>
              </span>
            )}
          </div>

          {/* Attributes */}
          <div className="mt-8 border-t border-line pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              Details
            </h2>
            {hasDetails ? (
              <>
                {attrs.length > 0 && (
                  <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                    {attrs.map(({ label, value }) => (
                      <div key={label}>
                        <dt className="text-xs text-muted">{label}</dt>
                        <dd className="mt-0.5 text-sm text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {tagGroups.map(({ label, values }) => (
                  <div key={label} className="mt-5">
                    <p className="text-xs text-muted">{label}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {values.map((v) => (
                        <span
                          key={v}
                          className="rounded-full border border-line bg-paper px-3 py-1 text-xs text-ink"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">
                No extra details yet. Adding items with a photo (AI) auto-tags
                fabric, fit, pattern, occasions and more.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ");
}

function scalarAttributes(item: WardrobeItem) {
  const fields: [string, string | null][] = [
    ["Department", item.department],
    ["Pattern", item.pattern],
    ["Fabric", item.fabric],
    ["Formality", item.formality],
    ["Fit", item.fit],
    ["Silhouette", item.silhouette],
    ["Sleeve length", item.sleeve_length],
    ["Neckline", item.neckline],
    ["Length", item.item_length],
    ["Secondary colour", item.secondary_color],
  ];
  return fields
    .filter(([, v]) => v != null && v !== "")
    .map(([label, v]) => ({ label, value: titleCase(String(v)) }));
}

function arrayAttributes(item: WardrobeItem) {
  const groups: [string, string[]][] = [
    ["Palette", item.palette ?? []],
    ["Occasions", item.occasions ?? []],
    ["Weather", item.weather_tags ?? []],
  ];
  return groups
    .filter(([, vs]) => vs && vs.length > 0)
    .map(([label, vs]) => ({ label, values: vs.map((v) => titleCase(v)) }));
}

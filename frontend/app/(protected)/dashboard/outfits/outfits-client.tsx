"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  deleteOutfit,
  fetchOutfits,
  generateOutfit,
  renameOutfit,
  type Outfit,
} from "@/lib/outfits";
<<<<<<< Updated upstream
import { shareOutfitToFeed } from "@/lib/feed";
import { ImageLightbox } from "@/app/components/image-lightbox";
import { CardMenu } from "@/app/components/card-menu";
import { DeleteConfirm } from "@/app/components/delete-confirm";
=======
import { ImageLightbox } from "@/app/components/image-lightbox";
>>>>>>> Stashed changes

export function OutfitsClient() {
  const [outfits, setOutfits] = useState<Outfit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Outfit | null>(null);

  useEffect(() => {
    let active = true;
    fetchOutfits()
      .then((looks) => active && setOutfits(looks))
      .catch(() => active && setOutfits([]));
    return () => {
      active = false;
    };
  }, []);

  const processing = outfits?.some((o) => o.status === "processing") ?? false;

  const refresh = useCallback(async () => {
    try {
      setOutfits(await fetchOutfits());
    } catch {
      /* keep what we have */
    }
  }, []);

  // Poll while anything is still rendering so finished looks land on their own.
  useEffect(() => {
    if (!processing) return;
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [processing, refresh]);

  async function retry(outfit: Outfit) {
    try {
      const next = await generateOutfit(outfit.item_ids, outfit.note ?? "");
      setOutfits((prev) => [next, ...(prev ?? []).filter((o) => o.id !== outfit.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't retry this look.");
    }
  }

  async function rename(outfit: Outfit, name: string) {
    const trimmed = name.trim();
    if (!trimmed || trimmed === outfit.name) return;
    setError(null);
    // Optimistic — patch the name in place, roll back if the request fails.
    setOutfits((prev) =>
      (prev ?? []).map((o) => (o.id === outfit.id ? { ...o, name: trimmed } : o)),
    );
    try {
      const updated = await renameOutfit(outfit.id, trimmed);
      setOutfits((prev) =>
        (prev ?? []).map((o) => (o.id === outfit.id ? updated : o)),
      );
    } catch (err) {
      setOutfits((prev) =>
        (prev ?? []).map((o) => (o.id === outfit.id ? outfit : o)),
      );
      setError(err instanceof Error ? err.message : "Couldn't rename this look.");
    }
  }

  async function remove(outfit: Outfit) {
    setError(null);
    if (viewing?.id === outfit.id) setViewing(null);
    const snapshot = outfits;
    // Optimistic removal, restored on failure.
    setOutfits((prev) => (prev ?? []).filter((o) => o.id !== outfit.id));
    try {
      await deleteOutfit(outfit.id);
    } catch (err) {
      setOutfits(snapshot);
      setError(err instanceof Error ? err.message : "Couldn't delete this look.");
    }
  }

  const readyCount = useMemo(
    () => (outfits ?? []).filter((o) => o.status === "ready").length,
    [outfits],
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">Your looks</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">Outfits.</h1>
          <p className="mt-3 text-muted">
<<<<<<< Updated upstream
            Find every look you&apos;ve styled here.
=======
            Every look you&apos;ve styled, rendered on your fit model.
>>>>>>> Stashed changes
            {readyCount > 0 ? ` ${readyCount} ready.` : ""}
          </p>
        </div>
        <Link
          href="/dashboard/try-on"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Style a new look
        </Link>
      </div>

      {error && <p className="mt-6 text-sm text-clay-dark">{error}</p>}

      {processing && (
        <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-xs text-muted">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-clay" />
<<<<<<< Updated upstream
          Your look is still rendering. It&apos;ll appear here automatically.
=======
          A look is still rendering — it&apos;ll appear here automatically.
>>>>>>> Stashed changes
        </p>
      )}

      {outfits === null ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-line/40" />
          ))}
        </div>
      ) : outfits.length === 0 ? (
        <EmptyOutfits />
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {outfits.map((outfit) => (
            <OutfitCard
              key={outfit.id}
              outfit={outfit}
              onOpen={() => setViewing(outfit)}
              onRetry={() => retry(outfit)}
              onRename={(name) => rename(outfit, name)}
              onDelete={() => remove(outfit)}
            />
          ))}
        </div>
      )}

      <ImageLightbox
        open={Boolean(viewing)}
        src={viewing?.image_url ?? null}
        alt={viewing?.name ?? "Outfit"}
        downloadName={
          viewing ? `${viewing.name.replace(/\s+/g, "-").toLowerCase()}.png` : undefined
        }
        onClose={() => setViewing(null)}
      />
    </div>
  );
}

/* -------------------------------------------------------------- Outfit card */

function OutfitCard({
  outfit,
  onOpen,
  onRetry,
  onRename,
  onDelete,
}: {
  outfit: Outfit;
  onOpen: () => void;
  onRetry: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}) {
<<<<<<< Updated upstream
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(outfit.name);
  const [confirming, setConfirming] = useState(false);
  const [sharing, setSharing] = useState(false);

  function startRename() {
=======
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(outfit.name);
  const [confirming, setConfirming] = useState(false);

  function startRename() {
    setMenuOpen(false);
>>>>>>> Stashed changes
    setDraft(outfit.name);
    setEditing(true);
  }
  function commitRename() {
    setEditing(false);
    onRename(draft);
  }

  if (outfit.status === "ready" && outfit.image_url) {
    return (
      <div className="group relative overflow-hidden rounded-3xl border border-line bg-paper">
        <button
          type="button"
          onClick={onOpen}
          className="relative block aspect-[3/4] w-full bg-ivory"
          aria-label={`View ${outfit.name} larger`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outfit.image_url} alt={outfit.name} className="h-full w-full object-cover" />
          <span className="absolute inset-0 bg-ink/0 transition-colors group-hover:bg-ink/5" />
          <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-ink/70 text-ivory opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" />
              <path d="M11 8v6M8 11h6M20 20l-4.4-4.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </span>
        </button>

        <CardMenu
<<<<<<< Updated upstream
          items={[
            {
              label: "Rename",
              onClick: startRename,
              icon: (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M4 20h4l10-10-4-4L4 16v4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                  <path d="M13.5 6.5l4 4" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              ),
            },
            {
              label: "Share to feed",
              onClick: () => setSharing(true),
              icon: (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <circle cx="6" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="17" cy="6" r="2.2" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="17" cy="18" r="2.2" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M8 11l7-4M8 13l7 4" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              ),
            },
            {
              label: "Delete",
              onClick: () => setConfirming(true),
              variant: "danger",
              icon: (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M5 7h14M10 7V5h4v2M6 7l1 13h10l1-13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ),
            },
          ]}
        />

        {confirming && (
          <DeleteConfirm
            title="Delete this look?"
            onConfirm={onDelete}
            onCancel={() => setConfirming(false)}
          />
        )}

        {sharing && (
          <ShareToFeedModal
            outfit={outfit}
            onClose={() => setSharing(false)}
          />
=======
          open={menuOpen}
          onToggle={() => setMenuOpen((v) => !v)}
          onClose={() => setMenuOpen(false)}
          onRename={startRename}
          onDelete={() => {
            setMenuOpen(false);
            setConfirming(true);
          }}
        />

        {confirming && (
          <DeleteConfirm onConfirm={onDelete} onCancel={() => setConfirming(false)} />
>>>>>>> Stashed changes
        )}

        <div className="px-3 py-2.5">
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitRename();
              }}
              className="flex items-center gap-1"
            >
              <input
                autoFocus
                value={draft}
                maxLength={60}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
                className="min-w-0 flex-1 rounded-lg border border-line bg-ivory px-2 py-1 text-sm text-ink outline-none focus:border-clay"
                aria-label="Outfit name"
              />
              <button type="submit" aria-label="Save name" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-clay hover:bg-clay-soft">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button type="button" aria-label="Cancel" onClick={() => setEditing(false)} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted hover:bg-ivory">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </form>
          ) : (
            <>
              <p className="truncate text-sm font-medium text-ink">{outfit.name}</p>
              <p className="text-xs text-muted">
                {outfit.item_ids.length} piece{outfit.item_ids.length === 1 ? "" : "s"}
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (outfit.status === "failed") {
    return (
      <div className="relative flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-3xl border border-clay/30 bg-clay-soft/30 p-4 text-center">
        {confirming ? (
<<<<<<< Updated upstream
          <DeleteConfirm
            title="Delete this look?"
            onConfirm={onDelete}
            onCancel={() => setConfirming(false)}
          />
=======
          <DeleteConfirm onConfirm={onDelete} onCancel={() => setConfirming(false)} />
>>>>>>> Stashed changes
        ) : (
          <>
            <p className="text-xs text-clay-dark">{outfit.error ?? "This look didn't render."}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-clay"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="rounded-full border border-line bg-paper px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-clay/40 hover:text-clay-dark"
              >
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // processing
  return (
    <div className="relative flex aspect-[3/4] flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border border-line bg-paper text-center">
      <span className="absolute inset-x-0 top-0 h-full -translate-x-full animate-[shimmer_1.6s_infinite] bg-gradient-to-r from-transparent via-clay/5 to-transparent" />
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-clay" />
      <p className="px-4 text-xs text-muted">Styling your look…</p>
    </div>
  );
}

<<<<<<< Updated upstream
/* ------------------------------------------------------------ Share modal */

function ShareToFeedModal({
  outfit,
  onClose,
}: {
  outfit: Outfit;
  onClose: () => void;
}) {
  const [caption, setCaption] = useState(outfit.name);
  const [linkUrl, setLinkUrl] = useState("");
  const [status, setStatus] = useState<"idle" | "sharing" | "shared">("idle");
  const [error, setError] = useState<string | null>(null);

  async function share() {
    setStatus("sharing");
    setError(null);
    try {
      await shareOutfitToFeed(outfit.id, caption, linkUrl);
      setStatus("shared");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Couldn't share this look.");
    }
  }

=======
/* --------------------------------------------------------- Card menu/confirm */

function CardMenu({
  open,
  onToggle,
  onClose,
  onRename,
  onDelete,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="absolute left-2 top-2" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={onToggle}
        aria-label="Outfit options"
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
          <div className="fixed inset-0 z-10" onClick={onClose} />
          <div
            role="menu"
            className="absolute left-0 top-9 z-20 w-32 overflow-hidden rounded-xl border border-line bg-paper py-1 shadow-[0_16px_40px_-24px_rgba(27,26,23,0.6)]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={onRename}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-ink hover:bg-ivory"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 20h4l10-10-4-4L4 16v4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M13.5 6.5l4 4" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              Rename
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={onDelete}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-clay-dark hover:bg-clay-soft"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M5 7h14M10 7V5h4v2M6 7l1 13h10l1-13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function DeleteConfirm({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
>>>>>>> Stashed changes
  return (
    <div
      className="absolute inset-0 z-30 grid place-items-center bg-paper/95 p-4 text-center backdrop-blur-sm"
      onClick={(e) => e.stopPropagation()}
    >
<<<<<<< Updated upstream
      {status === "shared" ? (
        <div>
          <p className="text-sm font-medium text-ink">Shared to the feed!</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <Link
              href="/dashboard/feed"
              className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-clay"
            >
              View feed
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-line bg-paper px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-ivory"
            >
              Close
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full">
          <p className="text-sm font-medium text-ink">Share to the community feed?</p>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Add a caption…"
            className="mt-2 w-full resize-none rounded-lg border border-line bg-ivory px-2 py-1.5 text-xs text-ink outline-none focus:border-clay"
          />
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="Shop link (optional)"
            className="mt-2 w-full rounded-lg border border-line bg-ivory px-2 py-1.5 text-xs text-ink outline-none focus:border-clay"
          />
          {error && <p className="mt-1 text-xs text-clay-dark">{error}</p>}
          <div className="mt-3 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={share}
              disabled={status === "sharing"}
              className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-60"
            >
              {status === "sharing" ? "Sharing…" : "Share"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-line bg-paper px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-ivory"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
=======
      <div>
        <p className="text-sm font-medium text-ink">Delete this look?</p>
        <p className="mt-1 text-xs text-muted">This can&apos;t be undone.</p>
        <div className="mt-3 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-clay px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-clay-dark"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-line bg-paper px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-ivory"
          >
            Cancel
          </button>
        </div>
      </div>
>>>>>>> Stashed changes
    </div>
  );
}

/* ------------------------------------------------------------ Empty outfits */

function EmptyOutfits() {
  return (
    <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-20 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-clay-soft text-clay">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M12 4 3 9l9 5 9-5-9-5ZM3 15l9 5 9-5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </span>
      <p className="mt-4 max-w-xs text-sm text-muted">
<<<<<<< Updated upstream
        You do not have any looks yet. 
        Style a look to see it appear here.
=======
        No looks yet. Head to the virtual try-on, pick a few pieces, and your styled
        outfits will collect here.
>>>>>>> Stashed changes
      </p>
      <Link
        href="/dashboard/try-on"
        className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
      >
        Style a look
      </Link>
    </div>
  );
}

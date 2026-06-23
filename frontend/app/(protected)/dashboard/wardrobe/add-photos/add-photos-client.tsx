"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  addImageFromUrl,
  CATEGORIES,
  guessCategory,
  processBatch,
  uploadImage,
} from "@/lib/wardrobe";
import { CameraCapture } from "./camera-capture";

const MAX_BATCH = 10;
const ACCEPT = "image/png,image/jpeg,image/webp";

type TileStatus = "working" | "ready" | "error";
type Tile = {
  id: string;
  previewUrl: string;
  isObjectUrl: boolean;
  originalUrl: string | null;
  category: string | null;
  status: TileStatus;
  error?: string;
};

export function AddPhotosClient() {
  const router = useRouter();
  const source = useSearchParams().get("source");

  const galleryRef = useRef<HTMLInputElement>(null);
  const triggered = useRef(false);

  const [tiles, setTiles] = useState<Tile[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [queueing, setQueueing] = useState(false);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const tilesRef = useRef<Tile[]>([]);
  tilesRef.current = tiles;

  // How many more we can add in this batch (a per-upload guard, not a cap).
  const capacityLeft = Math.max(0, MAX_BATCH - tiles.length);

  const updateTile = useCallback((id: string, patch: Partial<Tile>) => {
    setTiles((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  // Auto-open the picker the user chose from the add menu (best effort).
  useEffect(() => {
    if (triggered.current) return;
    triggered.current = true;
    const t = setTimeout(() => {
      if (source === "camera") setShowCamera(true);
      else if (source === "url") setShowUrl(true);
      else if (source === "gallery") galleryRef.current?.click();
    }, 150);
    return () => clearTimeout(t);
  }, [source]);

  // Revoke object URLs on unmount.
  useEffect(() => {
    return () => {
      tilesRef.current.forEach((t) => t.isObjectUrl && URL.revokeObjectURL(t.previewUrl));
    };
  }, []);

  async function processFileTile(id: string, file: File) {
    try {
      const [url, category] = await Promise.all([
        uploadImage(file),
        guessCategory(file).catch(() => null),
      ]);
      updateTile(id, { originalUrl: url, category, status: "ready" });
    } catch (err) {
      updateTile(id, {
        status: "error",
        error: err instanceof Error ? err.message : "Upload failed.",
      });
    }
  }

  function addFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (list.length === 0) return;
    const accepted = list.slice(0, capacityLeft);
    if (accepted.length < list.length) {
      setNotice(
        `Added ${accepted.length} of ${list.length} — that's all the space you have left.`,
      );
    } else {
      setNotice(null);
    }
    for (const file of accepted) {
      const id = crypto.randomUUID();
      const tile: Tile = {
        id,
        previewUrl: URL.createObjectURL(file),
        isObjectUrl: true,
        originalUrl: null,
        category: null,
        status: "working",
      };
      setTiles((prev) => [...prev, tile]);
      void processFileTile(id, file);
    }
  }

  async function addUrl() {
    const url = urlValue.trim();
    if (!url || capacityLeft <= 0) return;
    setUrlValue("");
    const id = crypto.randomUUID();
    setTiles((prev) => [
      ...prev,
      {
        id,
        previewUrl: url,
        isObjectUrl: false,
        originalUrl: null,
        category: null,
        status: "working",
      },
    ]);
    try {
      const { url: stored, category } = await addImageFromUrl(url);
      updateTile(id, { originalUrl: stored, category, status: "ready" });
    } catch (err) {
      updateTile(id, {
        status: "error",
        error: err instanceof Error ? err.message : "Couldn't load that URL.",
      });
    }
  }

  function removeTile(id: string) {
    const tile = tiles.find((t) => t.id === id);
    if (tile?.isObjectUrl) URL.revokeObjectURL(tile.previewUrl);
    setTiles((prev) => prev.filter((t) => t.id !== id));
  }

  const working = tiles.some((t) => t.status === "working");
  const readyTiles = tiles.filter((t) => t.status === "ready" && t.category);
  const allReadyHaveCategory = tiles
    .filter((t) => t.status === "ready")
    .every((t) => !!t.category);
  const canQueue =
    !queueing && !working && readyTiles.length > 0 && allReadyHaveCategory;

  async function queue() {
    if (!canQueue) return;
    setQueueing(true);
    setQueueError(null);
    try {
      const { queued } = await processBatch(
        readyTiles.map((t) => ({
          original_image_url: t.originalUrl as string,
          category: t.category as string,
        })),
      );
      router.push(`/dashboard/wardrobe?queued=${queued}`);
    } catch (err) {
      const e = err as Error & { status?: number };
      setQueueError(e.message || "Couldn't queue your items. Please try again.");
      setQueueing(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-8 pb-28 sm:px-8 sm:py-10">
      <Link
        href="/dashboard/wardrobe"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Back to wardrobe
      </Link>

      <h1 className="mt-5 font-display text-3xl leading-tight text-ink sm:text-4xl">
        Add items
      </h1>
      <p className="mt-1 text-sm text-muted">
        Add one or more photos — we&apos;ll detect each item&apos;s category as you
        go. Confirm or change it, then queue them to extract and tag.
      </p>

      {/* Hidden gallery input */}
      <input
        ref={galleryRef}
        type="file"
        accept={ACCEPT}
        multiple
        className="sr-only"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Add controls */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              disabled={capacityLeft <= 0}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IconImage />
              Choose photos
            </button>
            <button
              type="button"
              onClick={() => setShowCamera(true)}
              disabled={capacityLeft <= 0}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IconCamera />
              Camera
            </button>
            <button
              type="button"
              onClick={() => setShowUrl((s) => !s)}
              disabled={capacityLeft <= 0}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <IconLink />
              Add by URL
            </button>
          </div>

          {showUrl && (
            <div className="mt-3 flex gap-2">
              <input
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addUrl()}
                placeholder="https://…/item.jpg"
                className="flex-1 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-clay focus:ring-2 focus:ring-clay/20"
              />
              <button
                type="button"
                onClick={addUrl}
                disabled={!urlValue.trim() || capacityLeft <= 0}
                className="rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-40"
              >
                Add
              </button>
            </div>
          )}

          <p className="mt-3 text-xs text-muted">
            {capacityLeft > 0
              ? `You can add up to ${capacityLeft} more ${
                  capacityLeft === 1 ? "item" : "items"
                } (max ${MAX_BATCH} per batch).`
              : "That's the most you can add right now."}
          </p>
          {notice && <p className="mt-1 text-xs text-clay-dark">{notice}</p>}

          {/* Tiles */}
          {tiles.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-16 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-clay-soft text-clay">
                <IconImage />
              </span>
              <p className="mt-4 text-sm text-muted">
                No photos yet — choose some to get started.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {tiles.map((tile) => (
                <TileCard
                  key={tile.id}
                  tile={tile}
                  onRemove={() => removeTile(tile.id)}
                  onCategory={(c) => updateTile(tile.id, { category: c })}
                />
              ))}
            </div>
          )}

      {/* Sticky queue bar */}
      {tiles.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-5 py-4 backdrop-blur-md lg:pl-64">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
            <span className="text-sm text-muted">
              {working
                ? "Detecting categories…"
                : `${readyTiles.length} ready to queue`}
              {queueError && (
                <span className="ml-2 text-clay-dark">{queueError}</span>
              )}
            </span>
            <button
              type="button"
              onClick={queue}
              disabled={!canQueue}
              className="rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40"
            >
              {queueing
                ? "Queueing…"
                : `Queue ${readyTiles.length || ""} ${
                    readyTiles.length === 1 ? "item" : "items"
                  }`.trim()}
            </button>
          </div>
        </div>
      )}

      {showCamera && (
        <CameraCapture
          capacityLeft={capacityLeft}
          tiles={tiles}
          onCapture={(file) => addFiles([file])}
          onClose={() => setShowCamera(false)}
        />
      )}
    </div>
  );
}

function TileCard({
  tile,
  onRemove,
  onCategory,
}: {
  tile: Tile;
  onRemove: () => void;
  onCategory: (c: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-paper">
      <div className="relative aspect-square bg-ivory">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={tile.previewUrl}
          alt="Selected item"
          className="h-full w-full object-cover"
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove"
          className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ink/75 text-ivory backdrop-blur transition-colors hover:bg-ink"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        {tile.status === "working" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ivory/70 backdrop-blur-[1px]">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
            <span className="text-xs font-medium text-clay-dark">Detecting…</span>
          </div>
        )}
        {tile.status === "error" && (
          <div className="absolute inset-0 flex items-center justify-center bg-clay-soft/80 px-3 text-center">
            <span className="text-xs text-clay-dark">
              {tile.error ?? "Couldn't add this image"}
            </span>
          </div>
        )}
      </div>

      <div className="p-2.5">
        {tile.status === "error" ? (
          <button
            type="button"
            onClick={onRemove}
            className="w-full rounded-lg border border-line py-1.5 text-xs font-medium text-muted hover:text-ink"
          >
            Remove
          </button>
        ) : (
          <select
            value={tile.category ?? ""}
            disabled={tile.status === "working"}
            onChange={(e) => onCategory(e.target.value)}
            className="w-full rounded-lg border border-line bg-paper px-2.5 py-2 text-sm text-ink outline-none transition focus:border-clay disabled:opacity-50"
          >
            <option value="" disabled>
              {tile.status === "working" ? "Detecting…" : "Select category"}
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

function IconImage() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="9" cy="10" r="1.6" fill="currentColor" />
      <path d="m5 17 4.5-4 3 2.5L16 12l3 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconCamera() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
function IconLink() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 7M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7L12.5 17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

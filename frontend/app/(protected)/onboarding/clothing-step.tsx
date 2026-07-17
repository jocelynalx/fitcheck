"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  addImageFromUrl,
  CATEGORIES,
  guessCategory,
  processBatch,
  uploadImage,
  useStarterPieces,
} from "@/lib/wardrobe";
import { CameraCapture } from "@/app/(protected)/dashboard/wardrobe/add-photos/camera-capture";

const MAX_BATCH = 10;
const ACCEPT = "image/png,image/jpeg,image/webp";

const TIPS = [
  "Lay each item flat and fill the frame",
<<<<<<< Updated upstream
  "Good and even lighting. Avoid no harsh shadows",
=======
  "Good, even lighting — no harsh shadows",
>>>>>>> Stashed changes
  "One garment per photo",
  "Screenshots from online shops work too",
];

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

export function ClothingStep({
  onContinue,
  onBack,
}: {
  onContinue: () => void;
  onBack: () => void;
}) {
  const galleryRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"choose" | "upload">("choose");
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addedCount, setAddedCount] = useState(0);

  const tilesRef = useRef<Tile[]>([]);
  tilesRef.current = tiles;
  useEffect(
    () => () => tilesRef.current.forEach((t) => t.isObjectUrl && URL.revokeObjectURL(t.previewUrl)),
    [],
  );

  const capacityLeft = Math.max(0, MAX_BATCH - tiles.length);

  const updateTile = useCallback((id: string, patch: Partial<Tile>) => {
    setTiles((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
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
    const list = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, capacityLeft);
    for (const file of list) {
      const id = crypto.randomUUID();
      setTiles((prev) => [
        ...prev,
        { id, previewUrl: URL.createObjectURL(file), isObjectUrl: true, originalUrl: null, category: null, status: "working" },
      ]);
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
      { id, previewUrl: url, isObjectUrl: false, originalUrl: null, category: null, status: "working" },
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
  const readyTiles = tiles.filter((t) => t.status === "ready" && t.category && t.originalUrl);
  const canQueue = !busy && !working && readyTiles.length > 0;

  async function queue() {
    if (!canQueue) return;
    setBusy(true);
    setError(null);
    try {
      const { queued } = await processBatch(
        readyTiles.map((t) => ({ original_image_url: t.originalUrl as string, category: t.category as string })),
      );
      tiles.forEach((t) => t.isObjectUrl && URL.revokeObjectURL(t.previewUrl));
      setTiles([]);
      setMode("choose");
      setAddedCount((n) => n + queued);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add your items.");
    } finally {
      setBusy(false);
    }
  }

  async function addExamples() {
    setBusy(true);
    setError(null);
    try {
      const { queued } = await useStarterPieces();
      setAddedCount((n) => n + queued);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add example pieces.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-2xl">
      <p className="text-center text-xs font-medium uppercase tracking-[0.22em] text-clay">
        Build your closet
      </p>
      <h1 className="mt-4 text-center font-display text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
        Add a few clothes
      </h1>
      <p className="mx-auto mt-3 max-w-md text-center text-muted">
<<<<<<< Updated upstream
        Snap or screenshot a few pieces to try on, or start with a ready-made
=======
        Snap or screenshot a few pieces to try on — or start with a ready-made
>>>>>>> Stashed changes
        capsule for your style. You can always add more later.
      </p>

      {addedCount > 0 && (
        <div className="mx-auto mt-6 flex max-w-md items-center gap-3 rounded-2xl border border-clay/30 bg-clay-soft/50 px-4 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-clay text-ivory">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M5 12.5 10 17.5 19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <p className="text-sm text-ink">
            <span className="font-semibold">{addedCount} piece{addedCount === 1 ? "" : "s"} added</span>{" "}
            to your wardrobe.
          </p>
        </div>
      )}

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

      {mode === "choose" ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {/* Your own clothes */}
          <div className="flex flex-col rounded-3xl border border-line bg-paper p-6">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-clay-soft text-clay">
              <IconCamera />
            </span>
            <h2 className="mt-4 font-display text-xl text-ink">Add your own</h2>
            <p className="mt-1 text-sm text-muted">Snap, upload, or paste a link to clothes you own.</p>
            <ul className="mt-4 space-y-1.5">
              {TIPS.map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-xs text-muted">
                  <span className="mt-0.5 text-clay">•</span>
                  {tip}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setMode("upload")}
              className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
            >
              Add my clothes
            </button>
          </div>

          {/* Example capsule */}
          <div className="flex flex-col rounded-3xl border border-line bg-paper p-6">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-clay-soft text-clay">
              <IconSparkle />
            </span>
            <h2 className="mt-4 font-display text-xl text-ink">Use example pieces</h2>
            <p className="mt-1 text-sm text-muted">
<<<<<<< Updated upstream
              We&apos;ll add a starter capsule tailored to the style you picked. 
=======
              We&apos;ll add a starter capsule tailored to the style you picked — no
              photos needed.
>>>>>>> Stashed changes
            </p>
            <div className="flex-1" />
            <button
              type="button"
              onClick={addExamples}
              disabled={busy}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:opacity-50"
            >
              {busy ? "Adding…" : "Add a starter capsule"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => galleryRef.current?.click()} disabled={capacityLeft <= 0} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-40">
              <IconImage /> Choose photos
            </button>
            <button type="button" onClick={() => setShowCamera(true)} disabled={capacityLeft <= 0} className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:opacity-40">
              <IconCamera /> Camera
            </button>
            <button type="button" onClick={() => setShowUrl((s) => !s)} disabled={capacityLeft <= 0} className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:opacity-40">
              <IconLink /> Add by URL
            </button>
            <button type="button" onClick={() => setMode("choose")} className="ml-auto text-sm font-medium text-muted transition-colors hover:text-ink">
              Cancel
            </button>
          </div>

          {showUrl && (
            <div className="mt-3 flex gap-2">
              <input
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addUrl()}
                placeholder="https://…/item.jpg"
                className="flex-1 rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-clay"
              />
              <button type="button" onClick={addUrl} disabled={!urlValue.trim()} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-40">
                Add
              </button>
            </div>
          )}

          {tiles.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {tiles.map((tile) => (
                <div key={tile.id} className="overflow-hidden rounded-2xl border border-line bg-paper">
                  <div className="relative aspect-square bg-ivory">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tile.previewUrl} alt="Selected item" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => removeTile(tile.id)} aria-label="Remove" className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-ink/75 text-ivory backdrop-blur transition-colors hover:bg-ink">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                    {tile.status === "working" && (
                      <div className="absolute inset-0 grid place-items-center bg-ivory/70">
                        <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
                      </div>
                    )}
                    {tile.status === "error" && (
                      <div className="absolute inset-0 grid place-items-center bg-clay-soft/80 px-3 text-center text-xs text-clay-dark">
                        {tile.error ?? "Couldn't add"}
                      </div>
                    )}
                  </div>
                  <div className="p-2">
                    <select
                      value={tile.category ?? ""}
                      disabled={tile.status !== "ready"}
                      onChange={(e) => updateTile(tile.id, { category: e.target.value })}
                      className="w-full rounded-lg border border-line bg-paper px-2 py-1.5 text-sm text-ink outline-none focus:border-clay disabled:opacity-50"
                    >
                      <option value="" disabled>{tile.status === "working" ? "Detecting…" : "Category"}</option>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}

          {readyTiles.length > 0 && (
            <button
              type="button"
              onClick={queue}
              disabled={!canQueue}
              className="mt-5 w-full rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-40"
            >
              {busy ? "Adding…" : working ? "Detecting…" : `Add ${readyTiles.length} item${readyTiles.length === 1 ? "" : "s"}`}
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-5 text-center text-sm text-clay-dark">{error}</p>}

      <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3">
        <button type="button" onClick={onContinue} className="w-full rounded-xl bg-ink px-4 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay">
          {addedCount > 0 ? "Continue" : "Skip for now"}
        </button>
        <button type="button" onClick={onBack} className="w-full text-center text-sm font-medium text-muted transition-colors hover:text-ink">
          Back
        </button>
      </div>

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
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
function IconLink() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 7M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7L12.5 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconSparkle() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9 12 3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

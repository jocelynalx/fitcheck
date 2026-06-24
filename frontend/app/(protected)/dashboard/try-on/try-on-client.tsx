"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  GridDensityToggle,
  gridColsClass,
  useGridDensity,
} from "@/app/components/grid-density-toggle";
import { CATEGORIES, fetchItems, type WardrobeItem } from "@/lib/wardrobe";
import {
  type BodyModel,
  createMannequin,
  fetchBodyModel,
  generateBodyModel,
} from "@/lib/body-model";
import { canSelect, generateOutfit, validateOutfit } from "@/lib/outfits";

const FILTERS = ["All", ...CATEGORIES] as const;
type Filter = (typeof FILTERS)[number];

export function TryOnClient() {
  const [items, setItems] = useState<WardrobeItem[] | null>(null);
  const [bodyModel, setBodyModel] = useState<BodyModel | null>(null);

  const [selected, setSelected] = useState<WardrobeItem[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [columns, setColumns] = useGridDensity("try-on");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [queued, setQueued] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial load.
  useEffect(() => {
    let active = true;
    (async () => {
      const [itemsRes, model] = await Promise.all([
        fetchItems().catch(() => ({ items: [] as WardrobeItem[] })),
        fetchBodyModel().catch(() => null),
      ]);
      if (!active) return;
      setItems(itemsRes.items);
      setBodyModel(model);
    })();
    return () => {
      active = false;
    };
  }, []);

  const modelProcessing = bodyModel?.status === "processing";

  // Quiet refresh used by polling — never blanks the UI on a transient error.
  const refresh = useCallback(async () => {
    try {
      setBodyModel(await fetchBodyModel());
    } catch {
      /* keep what we have */
    }
  }, []);

  // Poll while the fit model is still being generated so it lands on its own.
  useEffect(() => {
    if (!modelProcessing) return;
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [modelProcessing, refresh]);

  const readyItems = useMemo(
    () => (items ?? []).filter((i) => i.status === "ready" && i.image_url),
    [items],
  );
  const shown = useMemo(
    () => (filter === "All" ? readyItems : readyItems.filter((i) => i.category === filter)),
    [readyItems, filter],
  );

  const selectedIds = useMemo(() => new Set(selected.map((i) => i.id)), [selected]);
  const validation = useMemo(() => validateOutfit(selected), [selected]);
  const modelReady = bodyModel?.status === "ready" && bodyModel.generated_image_url;
  const canGenerate = validation.ok && Boolean(modelReady) && !generating;

  function toggle(item: WardrobeItem) {
    setError(null);
    setQueued(false);
    if (selectedIds.has(item.id)) {
      setNotice(null);
      setSelected((prev) => prev.filter((i) => i.id !== item.id));
      return;
    }
    const { allowed, reason } = canSelect(selected, item);
    if (!allowed) {
      setNotice(reason ?? "That doesn't work with your current selection.");
      return;
    }
    setNotice(null);
    setSelected((prev) => [...prev, item]);
  }

  async function generate() {
    if (!canGenerate) return;
    setGenerating(true);
    setError(null);
    setQueued(false);
    try {
      await generateOutfit(selected.map((i) => i.id), note.trim());
      setSelected([]);
      setNote("");
      setNotice(null);
      setQueued(true); // confirmation banner — the look renders on the Outfits page
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start this look.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14">
      <div className="max-w-xl">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">Virtual try on</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">Style a look.</h1>
        <p className="mt-3 text-muted">
          Pick pieces from your wardrobe. We&apos;ll dress your fit model and name the
          look for you. It renders in the background and saves to your{" "}
          <Link href="/dashboard/outfits" className="font-medium text-clay underline-offset-2 hover:underline">
            Outfits
          </Link>{" "}
          page, so you can keep browsing.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_22rem] lg:gap-10">
        {/* Closet */}
        <section>
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    filter === f
                      ? "border-clay bg-clay-soft text-clay-dark"
                      : "border-line bg-paper text-muted hover:border-ink/30 hover:text-ink"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <GridDensityToggle
              value={columns}
              onChange={setColumns}
              className="shrink-0"
            />
          </div>

          {items === null ? (
            <div className={`mt-6 grid gap-3 ${gridColsClass(columns)}`}>
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-square animate-pulse rounded-2xl bg-line/40" />
              ))}
            </div>
          ) : readyItems.length === 0 ? (
            <EmptyCloset />
          ) : (
            <div className={`mt-6 grid gap-3 ${gridColsClass(columns)}`}>
              {shown.map((item) => {
                const order = selected.findIndex((s) => s.id === item.id);
                const isSelected = order >= 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggle(item)}
                    className={`group relative overflow-hidden rounded-2xl border bg-paper text-left transition-all ${
                      isSelected ? "border-clay ring-2 ring-clay/40" : "border-line hover:border-ink/20"
                    }`}
                  >
                    <div className="aspect-square bg-ivory">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image_url as string} alt={item.name} className="h-full w-full object-contain p-2" />
                    </div>
                    <span
                      className={`absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full text-xs font-semibold transition-colors ${
                        isSelected ? "bg-clay text-ivory" : "bg-ink/0 text-transparent group-hover:bg-ink/10"
                      }`}
                    >
                      {isSelected ? order + 1 : ""}
                    </span>
                    <span className="block truncate px-2.5 pb-2.5 text-xs font-medium text-ink">{item.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Look builder */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-line bg-paper p-5">
            <BodyModelPanel
              model={bodyModel}
              onModel={setBodyModel}
              onError={setError}
            />

            <div className="mt-5 border-t border-line pt-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-ink">Your look</h2>
                {selected.length > 0 && (
                  <button type="button" onClick={() => setSelected([])} className="text-xs font-medium text-muted hover:text-ink">
                    Clear
                  </button>
                )}
              </div>

              {selected.length === 0 ? (
                <p className="mt-2 text-xs text-muted">Tap pieces in your wardrobe to build a look.</p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {selected.map((item) => (
                    <span key={item.id} className="flex items-center gap-1.5 rounded-full border border-line bg-ivory py-1 pl-1 pr-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.image_url as string} alt="" className="h-6 w-6 rounded-full object-cover" />
                      <span className="text-xs font-medium text-ink">{item.category}</span>
                      <button type="button" onClick={() => toggle(item)} aria-label={`Remove ${item.name}`} className="text-muted hover:text-clay">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
                          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {notice && <p className="mt-3 text-xs text-clay-dark">{notice}</p>}
              {selected.length > 0 && !validation.ok && (
                <p className="mt-3 text-xs text-clay-dark">{validation.errors[0]}</p>
              )}

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={300}
                placeholder="Styling notes (optional) — e.g. tuck the shirt in"
                className="mt-3 w-full resize-none rounded-2xl border border-line bg-paper px-3 py-2.5 text-xs text-ink outline-none transition placeholder:text-muted/70 focus:border-clay"
              />

              <button
                type="button"
                onClick={generate}
                disabled={!canGenerate}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:bg-ink/40"
              >
                {generating ? "Starting…" : "Generate look"}
              </button>
              {!modelReady && (
                <p className="mt-2 text-center text-xs text-muted">Set up your fit model above to generate.</p>
              )}
              {error && <p className="mt-2 text-center text-xs text-clay-dark">{error}</p>}

              {queued && (
                <div className="mt-3 rounded-2xl border border-clay/30 bg-clay-soft/40 p-3.5 text-center">
                  <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-clay-dark">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Look queued. We&apos;re styling it now.
                  </p>
                  <p className="mt-1 text-[0.7rem] leading-relaxed text-muted">
                    It renders in the background and saves to your Outfits.
                  </p>
                  <Link
                    href="/dashboard/outfits"
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-clay"
                  >
                    View on Outfits
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path d="M5 12h14m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </div>
              )}
            </div>

              <button
                type="button"
                onClick={generate}
                disabled={!canGenerate}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:bg-ink/40"
              >
                {generating ? "Starting…" : "Generate look"}
              </button>
              {!modelReady && (
                <p className="mt-2 text-center text-xs text-muted">Set up your fit model above to generate.</p>
              )}
              {error && <p className="mt-2 text-center text-xs text-clay-dark">{error}</p>}

              {queued && (
                <div className="mt-3 rounded-2xl border border-clay/30 bg-clay-soft/40 p-3.5 text-center">
                  <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-clay-dark">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Look queued — we&apos;re styling it now.
                  </p>
                  <p className="mt-1 text-[0.7rem] leading-relaxed text-muted">
                    It renders in the background and saves to your Outfits.
                  </p>
                  <Link
                    href="/dashboard/outfits"
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-medium text-ivory transition-colors hover:bg-clay"
                  >
                    View on Outfits
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path d="M5 12h14m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* --------------------------------------------------------- Body model panel */

function BodyModelPanel({
  model,
  onModel,
  onError,
}: {
  model: BodyModel | null;
  onModel: (m: BodyModel) => void;
  onError: (msg: string | null) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function upload(file: File | undefined) {
    if (!file || busy) return;
    onError(null);
    setBusy(true);
    try {
      onModel(await generateBodyModel(file, model?.height_cm ?? 170, model?.gender ?? "neutral"));
    } catch (err) {
      onError(err instanceof Error ? err.message : "Couldn't start your model.");
    } finally {
      setBusy(false);
    }
  }

  async function mannequin() {
    if (busy) return;
    onError(null);
    setBusy(true);
    try {
      onModel(await createMannequin(model?.gender ?? "neutral", model?.height_cm ?? 170));
    } catch (err) {
      onError(err instanceof Error ? err.message : "Couldn't set up a mannequin.");
    } finally {
      setBusy(false);
    }
  }

  const ready = model?.status === "ready" && model.generated_image_url;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">Fit model</h2>
        {ready && (
          <button type="button" onClick={() => fileRef.current?.click()} className="text-xs font-medium text-muted hover:text-ink">
            Change
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />

      <div className="mt-3 flex items-center gap-3">
        <div className="h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-xl border border-line bg-ivory">
          {ready ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={model.generated_image_url as string} alt="Your fit model" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full w-full place-items-center">
              {model?.status === "processing" ? (
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-line border-t-clay" />
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-muted/50" aria-hidden>
                  <circle cx="12" cy="7" r="3" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M5 21a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              )}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          {ready ? (
            <p className="text-xs text-muted">
              {model.is_mannequin ? "Using a mannequin." : "Your styling double is ready."}
            </p>
          ) : model?.status === "processing" ? (
            <p className="text-xs text-muted">Creating your fit model…</p>
          ) : model?.status === "failed" ? (
            <p className="text-xs text-clay-dark">{model.error ?? "Couldn't create your model."}</p>
          ) : (
            <p className="text-xs text-muted">Add a fit model so we can dress it.</p>
          )}
          {!ready && model?.status !== "processing" && (
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-50">
                Upload photo
              </button>
              <button type="button" onClick={mannequin} disabled={busy} className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/30 disabled:opacity-50">
                Use mannequin
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- Empty closet */

function EmptyCloset() {
  return (
    <div className="mt-6 flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-16 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-clay-soft text-clay">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M12 7a2 2 0 1 1 1.2-3.6M12 7v1.5l8 4.6c.6.4.3 1.4-.4 1.4H4.4c-.7 0-1-1-.4-1.4L12 8.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </span>
      <p className="mt-4 max-w-xs text-sm text-muted">
        No ready pieces yet. Add some clothes to your wardrobe, then come back to style a look.
      </p>
      <Link href="/dashboard/wardrobe/add-photos" className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay">
        Add clothes
      </Link>
    </div>
  );
}

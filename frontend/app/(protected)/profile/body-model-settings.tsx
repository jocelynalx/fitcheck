"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BODY_GENDERS,
  type BodyModel,
  createMannequin,
  fetchBodyModel,
  generateBodyModel,
  updateBodyModelDetails,
} from "@/lib/body-model";
import { ImageLightbox } from "@/app/components/image-lightbox";
import { StatusFeed, type FeedEvent } from "@/app/(protected)/onboarding/status-feed";

const ACCEPT = "image/png,image/jpeg,image/webp";
const MAX_MB = 15;
const MIN_H = 100;
const MAX_H = 250;
const POLL_MS = 2500;

const PHOTO_TIPS = [
  "Stand head-to-toe, facing the camera",
  "Plain background, good lighting",
  "Fitted clothes show your shape best",
  "Arms slightly away from your body",
];

type Mode = "view" | "photo" | "mannequin";

function clampHeight(h: number) {
  return Math.min(MAX_H, Math.max(MIN_H, Math.round(h)));
}

function genderLabel(value: string | null) {
  return BODY_GENDERS.find((g) => g.value === value)?.label ?? "—";
}

/**
 * Body model management for the profile page. Shows the model currently in use
 * and lets the user replace it with a fresh photo, regenerate, or switch to a
 * ready-made mannequin. Each action creates a new `body_models` row, which the
 * backend returns as the latest model. While a fit model generates, progress is
 * shown inline (the backend runs one opaque image call, so we surface the real
 * upload -> generate -> ready stages with a live, polling-driven feed).
 */
export function BodyModelSettings({
  initialHeight,
  initialGender,
}: {
  initialHeight: number;
  initialGender: string;
}) {
  const takeRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const [model, setModel] = useState<BodyModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("view");

  const [height, setHeight] = useState(initialHeight);
  const [gender, setGender] = useState(initialGender);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState(false);

  // Inline "edit measurements" within the view (height / body type, no regen).
  const [editingDetails, setEditingDetails] = useState(false);
  const [detailsBusy, setDetailsBusy] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  // Load the current model once.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const existing = await fetchBodyModel();
        if (active) setModel(existing);
      } catch {
        /* leave empty — the user can still set one up */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Poll while a model is generating, then settle the view in place.
  useEffect(() => {
    if (model?.status !== "processing") return;
    const id = setInterval(async () => {
      try {
        const next = await fetchBodyModel();
        if (!next) return;
        setModel(next);
        if (next.status === "ready" || next.status === "failed") {
          setMode("view");
          // The generation settled — drop the local preview we were showing.
          if (photo) {
            URL.revokeObjectURL(photo.url);
            setPhoto(null);
          }
          if (next.status === "failed") {
            setError(next.error ?? "We couldn't create your model.");
          }
        }
      } catch {
        /* keep polling */
      }
    }, POLL_MS);
    return () => clearInterval(id);
  }, [model?.status, photo]);

  function selectPhoto(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Image must be under ${MAX_MB} MB.`);
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto({ file, url: URL.createObjectURL(file) });
  }

  function openEditor(next: Mode) {
    setError(null);
    setMode(next);
  }

  function cancelEdit() {
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto(null);
    setError(null);
    setMode("view");
  }

  async function generate() {
    if (!photo || busy) return;
    const h = clampHeight(height);
    setHeight(h);
    setBusy(true);
    setError(null);
    try {
      const created = await generateBodyModel(photo.file, h, gender);
      setModel(created); // status: processing — render switches to the live panel
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start your model.");
    } finally {
      setBusy(false);
    }
  }

  function openDetails() {
    if (!model) return;
    setHeight(model.height_cm ?? initialHeight);
    setGender(model.gender ?? initialGender);
    setDetailsError(null);
    setEditingDetails(true);
  }

  async function saveDetails() {
    if (detailsBusy) return;
    setDetailsBusy(true);
    setDetailsError(null);
    try {
      const updated = await updateBodyModelDetails(clampHeight(height), gender);
      setModel(updated);
      setEditingDetails(false);
    } catch (err) {
      setDetailsError(
        err instanceof Error ? err.message : "Couldn't save your changes.",
      );
    } finally {
      setDetailsBusy(false);
    }
  }

  async function useMannequin() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const created = await createMannequin(gender, clampHeight(height));
      setModel(created);
      setMode("view");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't set up a mannequin.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <Section>
        <div className="grid place-items-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
        </div>
      </Section>
    );
  }

  const isProcessing = model?.status === "processing";
  const previewUrl = model?.generated_image_url ?? model?.original_image_url ?? null;

  return (
    <Section>
      {isProcessing ? (
        <GeneratingPanel model={model} localPhotoUrl={photo?.url ?? null} />
      ) : mode === "view" ? (
        <>
          {model ? (
            <div className="flex flex-col gap-5 sm:flex-row">
              {/* Current model image */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => previewUrl && model.status === "ready" && setLightbox(true)}
                  disabled={!previewUrl || model.status !== "ready"}
                  className="group relative block h-56 w-40 overflow-hidden rounded-2xl border border-line bg-ivory disabled:cursor-default"
                >
                  {previewUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Your body model"
                        className="h-full w-full object-cover transition-transform duration-300 group-enabled:group-hover:scale-105"
                      />
                      {model.status === "ready" && (
                        <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/60 to-transparent p-2 text-center text-[0.65rem] font-medium uppercase tracking-wider text-ivory opacity-0 transition-opacity group-hover:opacity-100">
                          View full size
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="grid h-full place-items-center px-3 text-center text-xs text-muted">
                      No preview available
                    </span>
                  )}
                </button>
              </div>

              {/* Details */}
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-clay-soft px-3 py-1 text-xs font-medium text-clay-dark">
                    {model.is_mannequin ? "Mannequin" : "Personal fit model"}
                  </span>
                  <StatusBadge status={model.status} />
                </div>

                {editingDetails ? (
                  <div className="mt-4">
                    <MeasurementFields
                      idPrefix="edit"
                      height={height}
                      gender={gender}
                      onHeight={setHeight}
                      onGender={setGender}
                    />
                    {!model.is_mannequin && (
                      <p className="mt-3 text-xs text-muted">
                        These update your saved measurements. Your fit model image
                        keeps its current look — replace your photo to rebuild it.
                      </p>
                    )}
                    {detailsError && (
                      <p className="mt-3 text-sm text-clay-dark">{detailsError}</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={saveDetails}
                        disabled={detailsBusy}
                        className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-50"
                      >
                        {detailsBusy ? "Saving…" : "Save"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingDetails(false)}
                        disabled={detailsBusy}
                        className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-4 flex items-start justify-between gap-3">
                      <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 text-sm">
                        <div>
                          <dt className="text-muted">Height</dt>
                          <dd className="mt-0.5 font-medium text-ink">
                            {model.height_cm ? `${model.height_cm} cm` : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Body type</dt>
                          <dd className="mt-0.5 font-medium text-ink">
                            {genderLabel(model.gender)}
                          </dd>
                        </div>
                      </dl>
                      <button
                        type="button"
                        onClick={openDetails}
                        className="shrink-0 text-sm font-medium text-clay transition-colors hover:text-clay-dark"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="mt-auto flex flex-wrap gap-2 pt-5">
                      <button
                        type="button"
                        onClick={() => openEditor("photo")}
                        className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
                      >
                        {model.is_mannequin ? "Use my own photo" : "Replace with a new photo"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditor("mannequin")}
                        className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
                      >
                        Switch to a mannequin
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-ivory px-6 py-10 text-center">
              <p className="font-medium text-ink">No body model yet</p>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">
                Add a full-body photo for a personal fit model, or start with a
                mannequin — try-ons need one to dress.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => openEditor("photo")}
                  className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
                >
                  Upload a photo
                </button>
                <button
                  type="button"
                  onClick={() => openEditor("mannequin")}
                  className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
                >
                  Use a mannequin
                </button>
              </div>
            </div>
          )}

          {error && <p className="mt-4 text-sm text-clay-dark">{error}</p>}
        </>
      ) : (
        <div>
          {/* Body details — shared by both editors */}
          <MeasurementFields
            idPrefix="bm"
            height={height}
            gender={gender}
            onHeight={setHeight}
            onGender={setGender}
          />

          {mode === "photo" && (
            <div className="mt-5 rounded-2xl border border-line bg-ivory p-5">
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {PHOTO_TIPS.map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-xs text-muted">
                    <span className="mt-0.5 text-clay">•</span>
                    {tip}
                  </li>
                ))}
              </ul>

              <input
                ref={takeRef}
                type="file"
                accept={ACCEPT}
                capture="user"
                className="sr-only"
                onChange={(e) => {
                  selectPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <input
                ref={galleryRef}
                type="file"
                accept={ACCEPT}
                className="sr-only"
                onChange={(e) => {
                  selectPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              {photo ? (
                <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row">
                  <div className="h-44 w-32 shrink-0 overflow-hidden rounded-2xl border border-line bg-paper">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt="Your photo" className="h-full w-full object-cover" />
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <button
                      type="button"
                      onClick={generate}
                      disabled={busy}
                      className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-50"
                    >
                      {busy ? "Starting…" : "Create my fit model"}
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryRef.current?.click()}
                      className="rounded-full border border-line bg-paper px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
                    >
                      Choose a different photo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => takeRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
                  >
                    Take photo
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30"
                  >
                    Upload from gallery
                  </button>
                </div>
              )}
            </div>
          )}

          {mode === "mannequin" && (
            <div className="mt-5 rounded-2xl border border-line bg-ivory p-5">
              <p className="text-sm text-muted">
                Skip the photo and dress a ready-made {genderLabel(gender).toLowerCase()}{" "}
                mannequin. You can switch to a personal fit model any time.
              </p>
              <button
                type="button"
                onClick={useMannequin}
                disabled={busy}
                className="mt-4 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-50"
              >
                {busy ? "Setting up…" : "Use this mannequin"}
              </button>
            </div>
          )}

          {error && <p className="mt-4 text-sm text-clay-dark">{error}</p>}

          <button
            type="button"
            onClick={cancelEdit}
            disabled={busy}
            className="mt-5 text-sm font-medium text-muted transition-colors hover:text-ink disabled:opacity-40"
          >
            Cancel
          </button>
        </div>
      )}

      <ImageLightbox
        open={lightbox}
        src={previewUrl}
        alt="Your body model"
        downloadName="fitcheck-body-model.png"
        onClose={() => setLightbox(false)}
      />
    </Section>
  );
}

/**
 * Live, in-place progress while a fit model generates. Elapsed time is anchored
 * to the row's `created_at` so it stays accurate across reloads, and the stage
 * label advances as the generation runs.
 */
function GeneratingPanel({
  model,
  localPhotoUrl,
}: {
  model: BodyModel;
  localPhotoUrl: string | null;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const startedAt = model.created_at ? Date.parse(model.created_at) : now;
  const elapsedMs = Math.max(0, now - startedAt);
  const preview = localPhotoUrl ?? model.original_image_url;

  return (
    <div className="flex flex-col gap-5 sm:flex-row">
      <div className="relative h-56 w-40 shrink-0 overflow-hidden rounded-2xl border border-line bg-ivory">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Your photo" className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full place-items-center px-3 text-center text-xs text-muted">
            Working…
          </span>
        )}
        {/* Sheen sweeping over the source photo while we work. */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-ivory/40 to-transparent"
          animate={{ x: ["-100%", "100%"] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-3">
          <p className="font-medium text-ink">Creating your styling double…</p>
          <span className="shrink-0 text-sm tabular-nums text-muted">
            {formatElapsed(elapsedMs)}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted">
          This usually takes under a minute. Progress updates live — you can keep
          this tab open.
        </p>

        {/* Indeterminate progress bar — the image call returns one final result,
            so this conveys ongoing activity rather than a precise percentage. */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-line">
          <motion.div
            className="h-full w-1/3 rounded-full bg-clay"
            animate={{ x: ["-100%", "320%"] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <div className="mt-5">
          <StatusFeed events={generatingEvents(elapsedMs)} />
        </div>
      </div>
    </div>
  );
}

function formatElapsed(ms: number) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function generatingEvents(ms: number): FeedEvent[] {
  const seconds = ms / 1000;
  return [
    { id: "upload", label: "Uploaded your photo", state: "done" },
    {
      id: "gen",
      label:
        seconds < 30
          ? "Generating your styling double…"
          : "Adding the finishing touches…",
      state: "active",
    },
  ];
}

function MeasurementFields({
  idPrefix,
  height,
  gender,
  onHeight,
  onGender,
}: {
  idPrefix: string;
  height: number;
  gender: string;
  onHeight: (value: number) => void;
  onGender: (value: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${idPrefix}-height`} className="text-sm font-medium text-ink">
          Height
        </label>
        <div className="mt-2 flex items-center gap-2">
          <input
            id={`${idPrefix}-height`}
            type="number"
            min={MIN_H}
            max={MAX_H}
            value={height}
            onChange={(e) => onHeight(Number(e.target.value))}
            className="w-24 rounded-xl border border-line bg-paper px-3 py-2.5 text-sm text-ink outline-none transition focus:border-clay"
          />
          <span className="text-sm text-muted">cm</span>
        </div>
      </div>
      <div>
        <span className="text-sm font-medium text-ink">Body type</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {BODY_GENDERS.map((g) => (
            <button
              key={g.value}
              type="button"
              onClick={() => onGender(g.value)}
              aria-pressed={gender === g.value}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                gender === g.value
                  ? "border-clay bg-clay-soft text-clay-dark"
                  : "border-line bg-paper text-ink hover:border-ink/30"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-paper p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="font-display text-xl text-ink">Body model</h2>
        <p className="mt-1 text-sm text-muted">
          The figure your try-ons are dressed on. Use a photo of yourself for the
          most accurate fit, or a neutral mannequin.
        </p>
      </div>
      {children}
    </section>
  );
}

function StatusBadge({ status }: { status: BodyModel["status"] }) {
  const map = {
    ready: { label: "Ready", cls: "bg-clay text-ivory" },
    processing: { label: "Generating…", cls: "bg-clay-soft text-clay-dark" },
    failed: { label: "Failed", cls: "bg-clay-soft text-clay-dark" },
  } as const;
  const s = map[status];
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-medium ${s.cls}`}>
      {s.label}
    </span>
  );
}

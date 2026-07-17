"use client";

import { useEffect, useRef, useState } from "react";
<<<<<<< Updated upstream
import { motion } from "framer-motion";
=======
>>>>>>> Stashed changes
import {
  BODY_GENDERS,
  type BodyModel,
  createMannequin,
  fetchBodyModel,
  generateBodyModel,
} from "@/lib/body-model";
<<<<<<< Updated upstream
=======
import { StatusFeed, type FeedEvent } from "./status-feed";
>>>>>>> Stashed changes

const ACCEPT = "image/png,image/jpeg,image/webp";
const MAX_MB = 15;

const PHOTO_TIPS = [
  "Stand head-to-toe, facing the camera",
  "Plain background, good lighting",
<<<<<<< Updated upstream
  "Fitted clothes show your body shape better",
  "Place arms slightly away from your body",
];

// Rotating, honest phases shown while the model renders — they map loosely to
// what the image model is actually doing, so the wait feels like progress.
const PHASES = [
  "Reading your proportions…",
  "Shaping your fit model…",
  "Matching your real build…",
  "Adding the finishing touches…",
=======
  "Fitted clothes show your shape best",
  "Arms slightly away from your body",
>>>>>>> Stashed changes
];

export function BodyModelStep({
  defaultGender,
  onContinue,
}: {
  defaultGender: string;
  onContinue: () => void;
}) {
  const takeRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const [height, setHeight] = useState(170);
  const [gender, setGender] = useState(defaultGender || "neutral");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [model, setModel] = useState<BodyModel | null>(null);
<<<<<<< Updated upstream
  const [imageLoaded, setImageLoaded] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState(0);
=======
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [imageLoaded, setImageLoaded] = useState(false);
>>>>>>> Stashed changes
  const [busy, setBusy] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Resume an in-flight model if the user navigated back into onboarding.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const existing = await fetchBodyModel();
        if (active && existing && !existing.is_mannequin) {
          setModel(existing);
<<<<<<< Updated upstream
=======
          if (existing.status === "processing") setEvents(processingEvents());
          if (existing.status === "ready") setEvents(readyEvents());
>>>>>>> Stashed changes
        }
      } catch {
        /* fresh start */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Poll while the model is processing.
  useEffect(() => {
    if (model?.status !== "processing") return;
    const id = setInterval(async () => {
      try {
        const next = await fetchBodyModel();
        if (!next) return;
        setModel(next);
<<<<<<< Updated upstream
        if (next.status === "failed") {
=======
        if (next.status === "ready") setEvents(readyEvents());
        else if (next.status === "failed") {
          setEvents(failedEvents(next.error));
>>>>>>> Stashed changes
          setError(next.error ?? "We couldn't create your model.");
        }
      } catch {
        /* keep polling */
      }
    }, 3000);
    return () => clearInterval(id);
  }, [model?.status]);

<<<<<<< Updated upstream
  const isReady = model?.status === "ready" && model.generated_image_url;
  const isProcessing = model?.status === "processing";

  // A trickling progress bar: ramp toward ~92% with an ease-out so it slows as
  // it nears the top, then snap to 100% the moment the model is actually ready.
  // This reads as steady progress without ever lying about being "done".
  useEffect(() => {
    if (!isProcessing) return;
    const id = setInterval(() => {
      setProgress((p) => {
        const base = Math.max(8, p); // seed to 8% on the first tick
        return base >= 92 ? base : Math.min(92, base + Math.max(0.4, (92 - base) * 0.045));
      });
    }, 700);
    return () => clearInterval(id);
  }, [isProcessing]);

  // Cycle the phase copy every ~13s while processing.
  useEffect(() => {
    if (!isProcessing) return;
    const id = setInterval(
      () => setPhase((i) => Math.min(PHASES.length - 1, i + 1)),
      13000,
    );
    return () => clearInterval(id);
  }, [isProcessing]);

=======
>>>>>>> Stashed changes
  function selectPhoto(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Image must be under ${MAX_MB} MB.`);
    if (photo) URL.revokeObjectURL(photo.url);
    setPhoto({ file, url: URL.createObjectURL(file) });
  }

  async function generate() {
    if (!photo || busy) return;
    const clamped = Math.min(250, Math.max(100, Math.round(height)));
    setHeight(clamped);
    setBusy(true);
    setError(null);
    setImageLoaded(false);
<<<<<<< Updated upstream
    setProgress(8);
    setPhase(0);
=======
    setEvents(processingEvents());
>>>>>>> Stashed changes
    try {
      const created = await generateBodyModel(photo.file, clamped, gender);
      setModel(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start your model.");
<<<<<<< Updated upstream
=======
      setEvents([]);
>>>>>>> Stashed changes
    } finally {
      setBusy(false);
    }
  }

  async function useMannequin() {
    if (skipping) return;
    setSkipping(true);
    setError(null);
    try {
      await createMannequin(gender, Math.min(250, Math.max(100, Math.round(height))));
    } catch {
      /* the try-on page can still fall back; don't trap the user here */
    }
    onContinue();
  }

<<<<<<< Updated upstream
=======
  const isReady = model?.status === "ready" && model.generated_image_url;
  const isProcessing = model?.status === "processing";

>>>>>>> Stashed changes
  return (
    <div className="w-full max-w-2xl">
      <p className="text-center text-xs font-medium uppercase tracking-[0.22em] text-clay">
        Your fit model
      </p>
      <h1 className="mt-4 text-center font-display text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
        Meet your styling double
      </h1>
      <p className="mx-auto mt-3 max-w-md text-center text-muted">
<<<<<<< Updated upstream
        Add a full-body photo of yourself and we&apos;ll build a personal fit model, so try-ons
        match your proportions.
=======
        Add a full-body photo and we&apos;ll build a personal fit model, so try-ons
        match your proportions — not a generic mannequin.
>>>>>>> Stashed changes
      </p>

      {!isReady && !isProcessing && (
        <>
          {/* Body details */}
          <div className="mt-8 grid gap-4 rounded-3xl border border-line bg-paper p-6 sm:grid-cols-2">
            <div>
              <label htmlFor="height" className="text-sm font-medium text-ink">Height</label>
              <div className="mt-2 flex items-center gap-2">
                <input
                  id="height"
                  type="number"
                  min={100}
                  max={250}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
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
                    onClick={() => setGender(g.value)}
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

          {/* Photo tips + picker */}
          <div className="mt-4 rounded-3xl border border-line bg-paper p-6">
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {PHOTO_TIPS.map((tip) => (
                <li key={tip} className="flex items-start gap-2 text-xs text-muted">
                  <span className="mt-0.5 text-clay">•</span>
                  {tip}
                </li>
              ))}
            </ul>

            <input ref={takeRef} type="file" accept={ACCEPT} capture="user" className="sr-only" onChange={(e) => { selectPhoto(e.target.files?.[0]); e.target.value = ""; }} />
            <input ref={galleryRef} type="file" accept={ACCEPT} className="sr-only" onChange={(e) => { selectPhoto(e.target.files?.[0]); e.target.value = ""; }} />

            {photo ? (
              <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row">
                <div className="h-44 w-32 shrink-0 overflow-hidden rounded-2xl border border-line bg-ivory">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} alt="Your photo" className="h-full w-full object-cover" />
                </div>
                <div className="flex flex-1 flex-col gap-2">
                  <button type="button" onClick={generate} disabled={busy} className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-50">
                    {busy ? "Starting…" : "Create my fit model"}
                  </button>
                  <button type="button" onClick={() => galleryRef.current?.click()} className="rounded-full border border-line bg-paper px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30">
                    Choose a different photo
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" onClick={() => takeRef.current?.click()} className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay">
                  Take photo
                </button>
                <button type="button" onClick={() => galleryRef.current?.click()} className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/30">
                  Upload from gallery
                </button>
              </div>
            )}
          </div>
        </>
      )}

<<<<<<< Updated upstream
      {/* Processing — a live, non-blocking wait the user can walk away from. */}
      {isProcessing && (
        <div className="mt-8 flex flex-col items-center rounded-3xl border border-line bg-paper p-6 sm:p-8">
          <ScanningPreview photoUrl={photo?.url ?? null} />

          <div className="mt-6 w-full max-w-sm">
            <div className="flex items-baseline justify-between gap-3">
              <motion.span
                key={phase}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="text-sm font-medium text-ink"
              >
                {PHASES[phase]}
              </motion.span>
              <span className="text-xs font-medium tabular-nums text-muted">
                {Math.round(progress)}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
              <motion.div
                className="h-full rounded-full bg-clay"
                animate={{ width: `${progress}%` }}
                transition={{ ease: "easeOut", duration: 0.6 }}
              />
            </div>
            <p className="mt-3 text-center text-xs text-muted">
              This usually takes a minute or two. No need to wait here — continue and
              we&apos;ll finish your model in the background.
            </p>
=======
      {/* Processing */}
      {isProcessing && (
        <div className="mt-8 rounded-3xl border border-line bg-paper p-6">
          <p className="text-sm font-medium text-ink">Building your styling double…</p>
          <p className="mt-1 text-xs text-muted">This usually takes under a minute. You can keep this tab open.</p>
          <div className="mt-5">
            <StatusFeed events={events} />
>>>>>>> Stashed changes
          </div>
        </div>
      )}

      {/* Result */}
      {isReady && (
        <div className="mt-8 flex flex-col items-center">
<<<<<<< Updated upstream
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: [0.21, 0.65, 0.36, 1] }}
            className="overflow-hidden rounded-3xl border border-line bg-paper shadow-[0_30px_70px_-50px_rgba(27,26,23,0.6)]"
            style={{ width: 220 }}
          >
=======
          <div className="overflow-hidden rounded-3xl border border-line bg-paper shadow-[0_30px_70px_-50px_rgba(27,26,23,0.6)]" style={{ width: 220 }}>
>>>>>>> Stashed changes
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={model.generated_image_url as string}
              alt="Your styling double"
              onLoad={() => setImageLoaded(true)}
              className="block"
              style={{ width: 220, height: 320, objectFit: "cover" }}
            />
<<<<<<< Updated upstream
          </motion.div>
          <button type="button" onClick={() => { setModel(null); setProgress(0); }} className="mt-3 text-xs font-medium text-muted underline-offset-2 transition-colors hover:text-ink hover:underline">
=======
          </div>
          <button type="button" onClick={() => setModel(null)} className="mt-3 text-xs font-medium text-muted underline-offset-2 transition-colors hover:text-ink hover:underline">
>>>>>>> Stashed changes
            Report AI output / redo
          </button>
        </div>
      )}

      {error && <p className="mt-5 text-center text-sm text-clay-dark">{error}</p>}

      <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3">
<<<<<<< Updated upstream
        {isProcessing ? (
          <button
            type="button"
            onClick={onContinue}
            className="w-full rounded-xl bg-ink px-4 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
          >
            Continue — finish in the background
          </button>
        ) : (
          <button
            type="button"
            onClick={onContinue}
            disabled={!isReady || !imageLoaded}
            className="w-full rounded-xl bg-ink px-4 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40"
          >
            Continue
          </button>
        )}
        {!isReady && !isProcessing && (
          <button type="button" onClick={useMannequin} disabled={skipping} className="w-full text-center text-sm font-medium text-muted transition-colors hover:text-ink disabled:opacity-40">
            {skipping ? "Setting up a mannequin…" : "I'll do this later. Use a mannequin instead."}
=======
        <button
          type="button"
          onClick={onContinue}
          disabled={!isReady || !imageLoaded}
          className="w-full rounded-xl bg-ink px-4 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40"
        >
          Continue
        </button>
        {!isReady && (
          <button type="button" onClick={useMannequin} disabled={skipping} className="w-full text-center text-sm font-medium text-muted transition-colors hover:text-ink disabled:opacity-40">
            {skipping ? "Setting up a mannequin…" : "I'll do this later — use a mannequin"}
>>>>>>> Stashed changes
          </button>
        )}
      </div>
    </div>
  );
}

<<<<<<< Updated upstream
/**
 * The user's own photo with a sweeping scan-line while their model renders —
 * personal and clearly "working on you", not a generic spinner. Falls back to a
 * pulsing silhouette when we don't have the photo (e.g. resumed onboarding).
 */
function ScanningPreview({ photoUrl }: { photoUrl: string | null }) {
  return (
    <div className="relative h-72 w-52 overflow-hidden rounded-3xl border border-line bg-ivory">
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="Your photo" className="h-full w-full object-cover brightness-95" />
      ) : (
        <Silhouette />
      )}
      {/* Sweeping scan band */}
      <motion.div
        aria-hidden
        className="absolute inset-x-0 h-20 bg-gradient-to-b from-transparent via-clay/35 to-transparent"
        initial={{ y: -80 }}
        animate={{ y: 288 }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
      />
      <div className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-clay/15" />
    </div>
  );
}

function Silhouette() {
  return (
    <div className="grid h-full w-full place-items-center">
      <motion.svg
        width="86" height="150" viewBox="0 0 86 150" fill="none"
        aria-hidden
        animate={{ opacity: [0.4, 0.75, 0.4] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
      >
        <circle cx="43" cy="24" r="18" fill="var(--color-line)" />
        <path
          d="M43 46c-15 0-26 9-28 26l-3 28h11l3 50h34l3-50h11l-3-28c-2-17-13-26-28-26Z"
          fill="var(--color-line)"
        />
      </motion.svg>
    </div>
  );
=======
function processingEvents(): FeedEvent[] {
  return [
    { id: "upload", label: "Uploaded your photo", state: "done" },
    { id: "gen", label: "Generating your styling double…", state: "active" },
  ];
}
function readyEvents(): FeedEvent[] {
  return [
    { id: "upload", label: "Uploaded your photo", state: "done" },
    { id: "gen", label: "Generated your styling double", state: "done" },
    { id: "done", label: "Your fit model is ready", state: "done" },
  ];
}
function failedEvents(message?: string | null): FeedEvent[] {
  return [
    { id: "upload", label: "Uploaded your photo", state: "done" },
    { id: "gen", label: message ?? "We couldn't create your model", state: "error" },
  ];
>>>>>>> Stashed changes
}

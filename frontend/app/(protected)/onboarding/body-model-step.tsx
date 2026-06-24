"use client";

import { useEffect, useRef, useState } from "react";
import {
  BODY_GENDERS,
  type BodyModel,
  createMannequin,
  fetchBodyModel,
  generateBodyModel,
} from "@/lib/body-model";
import { StatusFeed, type FeedEvent } from "./status-feed";

const ACCEPT = "image/png,image/jpeg,image/webp";
const MAX_MB = 15;

const PHOTO_TIPS = [
  "Stand head-to-toe, facing the camera",
  "Plain background, good lighting",
  "Fitted clothes show your body shape better",
  "Place arms slightly away from your body",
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
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [imageLoaded, setImageLoaded] = useState(false);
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
          if (existing.status === "processing") setEvents(processingEvents());
          if (existing.status === "ready") setEvents(readyEvents());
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
        if (next.status === "ready") setEvents(readyEvents());
        else if (next.status === "failed") {
          setEvents(failedEvents(next.error));
          setError(next.error ?? "We couldn't create your model.");
        }
      } catch {
        /* keep polling */
      }
    }, 3000);
    return () => clearInterval(id);
  }, [model?.status]);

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
    setEvents(processingEvents());
    try {
      const created = await generateBodyModel(photo.file, clamped, gender);
      setModel(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't start your model.");
      setEvents([]);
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

  const isReady = model?.status === "ready" && model.generated_image_url;
  const isProcessing = model?.status === "processing";

  return (
    <div className="w-full max-w-2xl">
      <p className="text-center text-xs font-medium uppercase tracking-[0.22em] text-clay">
        Your fit model
      </p>
      <h1 className="mt-4 text-center font-display text-[2rem] leading-tight text-ink sm:text-[2.5rem]">
        Meet your styling double
      </h1>
      <p className="mx-auto mt-3 max-w-md text-center text-muted">
        Add a full-body photo of yourself and we&apos;ll build a personal fit model, so try-ons
        match your proportions.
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

      {/* Processing */}
      {isProcessing && (
        <div className="mt-8 rounded-3xl border border-line bg-paper p-6">
          <p className="text-sm font-medium text-ink">Building your styling double…</p>
          <p className="mt-1 text-xs text-muted">This usually takes less than a minute. You can keep this tab open.</p>
          <div className="mt-5">
            <StatusFeed events={events} />
          </div>
        </div>
      )}

      {/* Result */}
      {isReady && (
        <div className="mt-8 flex flex-col items-center">
          <div className="overflow-hidden rounded-3xl border border-line bg-paper shadow-[0_30px_70px_-50px_rgba(27,26,23,0.6)]" style={{ width: 220 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={model.generated_image_url as string}
              alt="Your styling double"
              onLoad={() => setImageLoaded(true)}
              className="block"
              style={{ width: 220, height: 320, objectFit: "cover" }}
            />
          </div>
          <button type="button" onClick={() => setModel(null)} className="mt-3 text-xs font-medium text-muted underline-offset-2 transition-colors hover:text-ink hover:underline">
            Report AI output / redo
          </button>
        </div>
      )}

      {error && <p className="mt-5 text-center text-sm text-clay-dark">{error}</p>}

      <div className="mx-auto mt-9 flex max-w-sm flex-col gap-3">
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
            {skipping ? "Setting up a mannequin…" : "I'll do this later. Use a mannequin instead."}
          </button>
        )}
      </div>
    </div>
  );
}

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
}

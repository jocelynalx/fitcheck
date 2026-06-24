"use client";

import { useCallback, useRef, useState } from "react";
import { API_URL } from "@/lib/api";

const MAX_MB = 12;
const ACCEPT = "image/png,image/jpeg,image/webp";

type Slot = {
  file: File;
  url: string;
};

type Status = "idle" | "loading" | "done" | "error";

export function TryOnClient() {
  const [person, setPerson] = useState<Slot | null>(null);
  const [garment, setGarment] = useState<Slot | null>(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Replace a slot, cleaning up the previous object URL to avoid leaks.
  const replaceSlot =
    (setter: React.Dispatch<React.SetStateAction<Slot | null>>) =>
    (next: Slot | null) =>
      setter((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return next;
      });

  const setPersonSlot = replaceSlot(setPerson);
  const setGarmentSlot = replaceSlot(setGarment);

  const canGenerate = Boolean(person && garment) && status !== "loading";

  async function handleGenerate() {
    if (!person || !garment) return;
    setStatus("loading");
    setError(null);
    setResult(null);

    try {
      const body = new FormData();
      body.append("person", person.file);
      body.append("garment", garment.file);
      if (note.trim()) body.append("note", note.trim());

      const res = await fetch(`${API_URL}/tryon/generate`, {
        method: "POST",
        credentials: "include",
        body,
      });

      if (!res.ok) {
        let message = "Something went wrong generating your look. Please try again.";
        try {
          const data = await res.json();
          if (data?.detail) message = String(data.detail);
        } catch {
          /* keep the default message */
        }
        if (res.status === 401) {
          message = "Your session expired. Please sign in again.";
        }
        throw new Error(message);
      }

      const data = await res.json();
      setResult(data.image as string);
      setStatus("done");
    } catch (err) {
      // A TypeError from fetch means the request never reached the server.
      const message =
        err instanceof TypeError
          ? "Could not reach the server. Please check your connection and try again."
          : err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.";
      setError(message);
      setStatus("error");
    }
  }

  function startOver() {
    setResult(null);
    setError(null);
    setStatus("idle");
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
            Virtual try on
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
            See it on you.
          </h1>
          <p className="mt-3 text-muted">
            Upload a photo of yourself from the waist up and an image of the
            clothing you want to try. We will generate a preview of the outfit
            on you in seconds.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_0.95fr] lg:gap-12">
          {/* Inputs */}
          <section>
            <div className="grid gap-5 sm:grid-cols-2">
              <UploadField
                id="person"
                label="Your photo"
                hint="Waist up, facing forward"
                icon={<IconPerson />}
                slot={person}
                onChange={setPersonSlot}
              />
              <UploadField
                id="garment"
                label="Clothing item"
                hint="On its own or on a model"
                icon={<IconShirt />}
                slot={garment}
                onChange={setGarmentSlot}
              />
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

            <div className="mt-6">
              <label
                htmlFor="note"
                className="text-sm font-medium text-ink"
              >
                Styling notes{" "}
                <span className="font-normal text-muted">(optional)</span>
              </label>
              <textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={400}
                placeholder="e.g. tuck it in, sleeves rolled up, worn open"
                className="mt-2 w-full resize-none rounded-2xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-clay"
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
              onClick={handleGenerate}
              disabled={!canGenerate}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:bg-ink/40 sm:w-auto"
            >
              {status === "loading" ? (
                <>
                  <Spinner />
                  Generating your look
                </>
              ) : (
                <>
                  <IconSparkle />
                  Generate try on
                </>
              )}
            </button>
            {!person || !garment ? (
              <p className="mt-3 text-xs text-muted">
                Add both images to generate your look.
              </p>
            ) : null}
          </section>

          {/* Result */}
          <section className="lg:sticky lg:top-24 lg:self-start">
            <ResultPanel
              status={status}
              result={result}
              error={error}
              onStartOver={startOver}
              onRetry={handleGenerate}
            />
          </section>
        </div>
    </div>
  );
}

/* ------------------------------------------------------------ Upload field */

function UploadField({
  id,
  label,
  hint,
  icon,
  slot,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  slot: Slot | null;
  onChange: (slot: Slot | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const accept = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      setErr(null);
      if (!file.type.startsWith("image/")) {
        setErr("Please choose an image file.");
        return;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        setErr(`Image must be under ${MAX_MB} MB.`);
        return;
      }
      onChange({ file, url: URL.createObjectURL(file) });
    },
    [onChange],
  );

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="text-xs text-muted">{hint}</span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          accept(e.dataTransfer.files?.[0]);
        }}
        className={`group relative mt-2 aspect-[4/5] overflow-hidden rounded-2xl border transition-colors ${
          dragging
            ? "border-clay bg-clay-soft/60"
            : slot
              ? "border-line bg-paper"
              : "border-dashed border-line bg-paper hover:border-clay/60 hover:bg-clay-soft/30"
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => accept(e.target.files?.[0])}
        />

        {slot ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={slot.url}
              alt={`${label} preview`}
              className="h-full w-full object-cover"
            />
            <div className="absolute right-2 top-2 flex gap-1.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-full bg-ink/80 px-3 py-1 text-xs font-medium text-ivory backdrop-blur transition-colors hover:bg-ink"
              >
                Replace
              </button>
              <button
                type="button"
                aria-label={`Remove ${label}`}
                onClick={() => {
                  setErr(null);
                  onChange(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
                className="grid h-7 w-7 place-items-center rounded-full bg-ink/80 text-ivory backdrop-blur transition-colors hover:bg-ink"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center"
          >
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-clay-soft text-clay transition-colors group-hover:bg-clay group-hover:text-ivory">
              {icon}
            </span>
            <span className="text-sm font-medium text-ink">
              Drop an image or browse
            </span>
            <span className="text-xs text-muted">PNG, JPG or WebP, up to {MAX_MB} MB</span>
          </button>
        )}
      </div>

      {err ? <p className="mt-2 text-xs text-clay">{err}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------ Result panel */

function ResultPanel({
  status,
  result,
  error,
  onStartOver,
  onRetry,
}: {
  status: Status;
  result: string | null;
  error: string | null;
  onStartOver: () => void;
  onRetry: () => void;
}) {
  if (status === "done" && result) {
    return (
      <div>
        <div className="overflow-hidden rounded-3xl border border-line bg-paper shadow-[0_30px_70px_-50px_rgba(27,26,23,0.6)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={result}
            alt="Your generated try on"
            className="aspect-[4/5] w-full object-cover"
          />
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <a
            href={result}
            download="fitcheck-look.png"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Download
          </a>
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex flex-1 items-center justify-center rounded-full border border-line bg-paper px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-ink/30"
          >
            Start over
          </button>
        </div>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <Frame>
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="relative grid h-14 w-14 place-items-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-clay/20" />
            <span className="grid h-14 w-14 place-items-center rounded-full bg-clay text-ivory">
              <IconSparkle />
            </span>
          </span>
          <div>
            <p className="text-sm font-medium text-ink">Styling your look</p>
            <p className="mt-1 text-xs text-muted">
              This can take up to a minute. Please keep this tab open.
            </p>
          </div>
        </div>
      </Frame>
    );
  }

  if (status === "error") {
    return (
      <Frame tone="error">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-clay-soft text-clay">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 8v5m0 3h.01M12 3l9 16H3L12 3Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <p className="max-w-xs text-sm text-ink">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
          >
            Try again
          </button>
        </div>
      </Frame>
    );
  }

  return (
    <Frame>
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-clay-soft text-clay">
          <IconSparkle />
        </span>
        <p className="text-sm font-medium text-ink">
          Your generated look appears here
        </p>
        <p className="max-w-xs text-xs text-muted">
          Add your photo and a clothing item, then generate to see the outfit on
          you.
        </p>
      </div>
    </Frame>
  );
}

function Frame({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "error";
}) {
  return (
    <div
      className={`grid aspect-[4/5] w-full place-items-center rounded-3xl border p-6 ${
        tone === "error"
          ? "border-clay/40 bg-clay-soft/30"
          : "border-dashed border-line bg-paper"
      }`}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------- Icons */

function Spinner() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      className="animate-spin"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.4" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconSparkle() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9 12 3Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconPerson() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5 20a7 7 0 0 1 14 0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconShirt() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 3l3 2 3-2 5 4-3 3-1-1v9H8v-9l-1 1-3-3 5-4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

type CameraTile = { id: string; previewUrl: string; status: string };

/**
 * Full-screen in-app camera. Snap several garments in a row — each capture is
 * handed back via onCapture (which uploads + guesses in the parent), and shows
 * up in the thumbnail strip. "Done" returns to the review screen.
 */
export function CameraCapture({
  capacityLeft,
  tiles,
  onCapture,
  onClose,
}: {
  capacityLeft: number;
  tiles: CameraTile[];
  onCapture: (file: File) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      setReady(false);
      setError(null);
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("unsupported");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setReady(true);
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof DOMException ? err.name : "";
        setError(
          name === "NotAllowedError" || name === "SecurityError"
            ? "Camera access is blocked. Allow it in your browser settings, or use “Choose photos”."
            : "No camera is available here. Use “Choose photos” instead.",
        );
      }
    }

    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [facing]);

  function snap() {
    const video = videoRef.current;
    if (!video || capacityLeft <= 0) return;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, w, h);

    setFlash(true);
    window.setTimeout(() => setFlash(false), 160);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          onCapture(
            new File([blob], `photo-${Date.now()}.jpg`, { type: "image/jpeg" }),
          );
        }
      },
      "image/jpeg",
      0.92,
    );
  }

  const captured = tiles.length;
  const canShoot = ready && !error && capacityLeft > 0;

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-ink text-ivory">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-5 pb-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera"
          className="grid h-10 w-10 place-items-center rounded-full bg-ivory/10 transition-colors hover:bg-ivory/20"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
        </button>
        <span className="text-sm font-medium text-ivory/80">
          {captured > 0 ? `${captured} added` : "Snap your items"}
        </span>
        <button
          type="button"
          onClick={() => setFacing((f) => (f === "environment" ? "user" : "environment"))}
          aria-label="Switch camera"
          className="grid h-10 w-10 place-items-center rounded-full bg-ivory/10 transition-colors hover:bg-ivory/20"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M4 7h3l1.5-2h7L17 7h3v12H4V7Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M9.5 13a2.5 2.5 0 0 1 4.2-1.8M14.5 13a2.5 2.5 0 0 1-4.2 1.8M13.5 10.5h1.2V11.7M10.5 15.5H9.3V14.3"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      {/* Viewfinder */}
      <div className="relative flex-1 overflow-hidden">
        {error ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-ivory/10">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 7h3l1.5-2h7L17 7h3v12H4V7Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </span>
            <p className="max-w-xs text-sm text-ivory/80">{error}</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-ivory px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-clay hover:text-ivory"
            >
              Back to options
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            {!ready && (
              <div className="absolute inset-0 grid place-items-center bg-ink">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-ivory/30 border-t-ivory" />
              </div>
            )}
            {flash && <div className="absolute inset-0 bg-white" />}
            {capacityLeft <= 0 && ready && (
              <div className="absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-ink/80 px-4 py-2 text-xs text-ivory backdrop-blur">
                That&apos;s the most you can add right now.
              </div>
            )}
          </>
        )}
      </div>

      {/* Thumbnail strip */}
      {captured > 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 py-3">
          {tiles.map((t) => (
            <div
              key={t.id}
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-ivory/20 bg-ink"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.previewUrl} alt="" className="h-full w-full object-cover" />
              {t.status === "working" && (
                <div className="absolute inset-0 grid place-items-center bg-ink/50">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-ivory/40 border-t-ivory" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Controls */}
      <div className="grid grid-cols-3 items-center px-6 pb-8 pt-2">
        <div />
        <div className="flex justify-center">
          <button
            type="button"
            onClick={snap}
            disabled={!canShoot}
            aria-label="Take photo"
            className="grid h-18 w-18 place-items-center rounded-full ring-4 ring-ivory/80 transition disabled:opacity-40"
          >
            <span className="h-14 w-14 rounded-full bg-ivory transition-transform active:scale-90" />
          </button>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-ivory px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-clay hover:text-ivory"
          >
            Done{captured > 0 ? ` (${captured})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}

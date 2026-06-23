"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const STEP = 0.5;

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

/**
 * Full-screen image viewer with zoom (buttons + scroll wheel), drag-to-pan when
 * zoomed in, reset, download and close (Escape or backdrop). Render it
 * conditionally — it manages its own enter/exit animation via `open`. The
 * zoom-bearing stage is only mounted while open, so it starts fresh each time.
 */
export function ImageLightbox({
  open,
  src,
  alt = "",
  downloadName,
  onClose,
}: {
  open: boolean;
  src: string | null;
  alt?: string;
  downloadName?: string;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && src && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
        >
          <LightboxStage
            src={src}
            alt={alt}
            downloadName={downloadName}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function LightboxStage({
  src,
  alt,
  downloadName,
  onClose,
}: {
  src: string;
  alt: string;
  downloadName?: string;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const reset = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const zoomBy = useCallback((delta: number) => {
    setScale((prev) => {
      const next = clamp(Math.round((prev + delta) * 100) / 100, MIN_SCALE, MAX_SCALE);
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  // Lock body scroll while open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Keyboard shortcuts.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") zoomBy(STEP);
      else if (e.key === "-" || e.key === "_") zoomBy(-STEP);
      else if (e.key === "0") reset();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, zoomBy, reset]);

  // Non-passive wheel listener so we can preventDefault and zoom over the image.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? STEP : -STEP);
    }
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  function onPointerDown(e: React.PointerEvent) {
    if (scale <= 1) return;
    drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    setOffset({
      x: drag.current.ox + (e.clientX - drag.current.x),
      y: drag.current.oy + (e.clientY - drag.current.y),
    });
  }
  function onPointerUp() {
    drag.current = null;
    setDragging(false);
  }

  const zoomed = scale > 1;
  const cursor = zoomed ? (dragging ? "grabbing" : "grab") : "zoom-in";

  return (
    <>
      {/* Controls */}
      <div
        className="absolute right-4 top-4 z-10 flex items-center gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <CtrlButton label="Zoom out" onClick={() => zoomBy(-STEP)} disabled={scale <= MIN_SCALE}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="M8 11h6M20 20l-4.4-4.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </CtrlButton>
        <span className="min-w-[3.2rem] select-none text-center text-xs font-medium tabular-nums text-ivory/90">
          {Math.round(scale * 100)}%
        </span>
        <CtrlButton label="Zoom in" onClick={() => zoomBy(STEP)} disabled={scale >= MAX_SCALE}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="M11 8v6M8 11h6M20 20l-4.4-4.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </CtrlButton>
        <CtrlButton
          label="Reset zoom"
          onClick={reset}
          disabled={scale === 1 && offset.x === 0 && offset.y === 0}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 9a8 8 0 1 1-.5 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            <path d="M4 4v5h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </CtrlButton>
        {downloadName && (
          <a
            href={src}
            download={downloadName}
            aria-label="Download image"
            className="grid h-9 w-9 place-items-center rounded-full bg-ivory/10 text-ivory transition-colors hover:bg-ivory/20"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        )}
        <CtrlButton label="Close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </CtrlButton>
      </div>

      {/* Stage */}
      <div
        ref={stageRef}
        className="flex h-full w-full items-center justify-center overflow-hidden p-6 sm:p-12"
        onClick={(e) => e.stopPropagation()}
      >
        <motion.img
          src={src}
          alt={alt}
          draggable={false}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={() => (zoomed ? reset() : zoomBy(STEP * 2))}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
          // Drive zoom/pan through motion's own transform values (x/y/scale)
          // rather than a `transform` string — otherwise framer-motion owns the
          // transform property and silently ignores the inline string, so the
          // image never actually scales.
          style={{
            x: offset.x,
            y: offset.y,
            scale,
            cursor,
            touchAction: "none",
          }}
          className="max-h-full max-w-full select-none rounded-lg object-contain shadow-2xl"
        />
      </div>

      <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs text-ivory/55">
        Scroll or use +/− to zoom · double-click to toggle · Esc to close
      </p>
    </>
  );
}

function CtrlButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-9 w-9 place-items-center rounded-full bg-ivory/10 text-ivory transition-colors hover:bg-ivory/20 disabled:cursor-not-allowed disabled:opacity-35"
    >
      {children}
    </button>
  );
}

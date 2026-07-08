"use client";

/** Inline delete-confirmation overlay used on card grids/feeds. */
export function DeleteConfirm({
  onConfirm,
  onCancel,
  title = "Delete this?",
  message = "This can't be undone.",
}: {
  onConfirm: () => void;
  onCancel: () => void;
  title?: string;
  message?: string;
}) {
  return (
    <div
      className="absolute inset-0 z-30 grid place-items-center bg-paper/95 p-4 text-center backdrop-blur-sm"
      onClick={(e) => e.stopPropagation()}
    >
      <div>
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-1 text-xs text-muted">{message}</p>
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
    </div>
  );
}

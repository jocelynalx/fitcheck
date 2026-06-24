"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  bulkDeleteItems,
  CATEGORIES,
  deleteItem,
  fetchItems,
  resumeProcessing,
  retryItem,
  safeColor,
  sortItems,
  SORT_OPTIONS,
  updateItem,
  type SortMode,
  type WardrobeItem,
} from "@/lib/wardrobe";

type Columns = 2 | 3;

export function WardrobeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<WardrobeItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [queuedNote, setQueuedNote] = useState<number | null>(null);

  const [columns, setColumns] = useState<Columns>(3);
  const [category, setCategory] = useState<string>("All");
  const [sort, setSort] = useState<SortMode>("newest");

  const [selectionMode, setSelectionMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [addOpen, setAddOpen] = useState(false);
  const [menuItemId, setMenuItemId] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<WardrobeItem | null>(null);
  const [confirm, setConfirm] = useState<{ ids: string[]; label: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const { items: rows } = await fetchItems();
      setItems(rows);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't load wardrobe.");
      setItems([]);
    }
  }, []);

  // Quiet refresh used by polling — never wipes the grid on a transient error.
  const refresh = useCallback(async () => {
    try {
      const { items: rows } = await fetchItems();
      setItems(rows);
    } catch {
      /* keep showing what we have */
    }
  }, []);

  useEffect(() => {
    load();
    // Pick up anything left mid-processing (e.g. after a server restart).
    resumeProcessing().catch(() => {});
  }, [load]);

  // Show a one-time confirmation when returning from the add flow.
  useEffect(() => {
    const queued = searchParams.get("queued");
    if (queued) {
      setQueuedNote(Number(queued) || 0);
      router.replace("/dashboard/wardrobe");
    }
  }, [searchParams, router]);

  const total = items?.length ?? 0;
  const processing = items?.filter((i) => i.status === "processing").length ?? 0;

  // Poll while anything is still processing so finished items appear on their own.
  useEffect(() => {
    if (processing === 0) return;
    const id = setInterval(refresh, 4000);
    return () => clearInterval(id);
  }, [processing, refresh]);

  const visible = useMemo(() => {
    if (!items) return [];
    const byCat =
      category === "All" ? items : items.filter((i) => i.category === category);
    return sortItems(byCat, sort);
  }, [items, category, sort]);

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitSelection() {
    setSelectionMode(false);
    setSelected(new Set());
  }

  function handleCardActivate(item: WardrobeItem) {
    if (selectionMode) {
      toggleSelect(item.id);
      return;
    }
    // Processing/failed items have no detail page yet — act via the quick menu.
    if (item.status !== "ready") return;
    router.push(`/dashboard/wardrobe/${item.id}`);
  }

  async function runDelete(ids: string[]) {
    setBusy(true);
    try {
      if (ids.length === 1) await deleteItem(ids[0]);
      else await bulkDeleteItems(ids);
      setItems((prev) => (prev ? prev.filter((i) => !ids.includes(i.id)) : prev));
      setConfirm(null);
      exitSelection();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't delete.");
    } finally {
      setBusy(false);
    }
  }

  async function runRename(item: WardrobeItem, name: string) {
    const trimmed = name.trim();
    if (!trimmed || trimmed === item.name) {
      setRenameTarget(null);
      return;
    }
    setBusy(true);
    try {
      const { item: updated } = await updateItem(item.id, { name: trimmed });
      setItems((prev) =>
        prev ? prev.map((i) => (i.id === item.id ? updated : i)) : prev,
      );
      setRenameTarget(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't rename.");
    } finally {
      setBusy(false);
    }
  }

  async function runRetry(item: WardrobeItem) {
    setMenuItemId(null);
    try {
      const { item: updated } = await retryItem(item.id);
      setItems((prev) =>
        prev ? prev.map((i) => (i.id === item.id ? updated ?? i : i)) : prev,
      );
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't retry.");
    }
  }

  function handleFab() {
    setMenuItemId(null);
    setAddOpen(true);
  }

  function handlePick(srcSource: "camera" | "gallery" | "url") {
    setAddOpen(false);
    router.push(`/dashboard/wardrobe/add-photos?source=${srcSource}`);
  }

  return (
    <div className="relative min-h-full px-5 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-6xl">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
              Your closet
            </p>
            <h1 className="mt-2 font-display text-3xl leading-tight text-ink sm:text-4xl">
              Wardrobe
            </h1>
            <p className="mt-1 text-sm text-muted">
              {total === 0
                ? "Nothing here yet"
                : `${total} item${total === 1 ? "" : "s"}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {total > 0 && (
              <button
                type="button"
                onClick={() =>
                  selectionMode ? exitSelection() : setSelectionMode(true)
                }
                className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30"
              >
                {selectionMode ? "Cancel" : "Select"}
              </button>
            )}
            <SortMenu value={sort} onChange={setSort} />
            <LayoutToggle value={columns} onChange={setColumns} />
          </div>
        </div>

        {/* Queued confirmation (one-time, from the add flow) */}
        {queuedNote !== null && queuedNote > 0 && (
          <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl border border-clay/30 bg-clay-soft/50 px-4 py-3">
            <p className="text-sm text-ink">
              {queuedNote} item{queuedNote === 1 ? " " : "s"}  queued. They&apos;ll
              appear here when they finish.
            </p>
            <button
              type="button"
              onClick={() => setQueuedNote(null)}
              aria-label="Dismiss"
              className="text-muted transition-colors hover:text-ink"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        {/* Queue banner */}
        {processing > 0 && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-clay/30 bg-clay-soft/50 px-4 py-3">
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-clay/40 border-t-clay" />
            <p className="text-sm text-ink">
              {processing} photo{processing === 1 ? "" : "s"} still processing —
              new items will appear here automatically.
            </p>
          </div>
        )}

        {loadError && (
          <p className="mt-6 rounded-2xl border border-clay/30 bg-clay-soft/40 px-4 py-3 text-sm text-clay-dark">
            {loadError}
          </p>
        )}

        {/* Category chips */}
        {total > 0 && (
          <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
            {["All", ...CATEGORIES].map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-ink bg-ink text-ivory"
                      : "border-line bg-paper text-ink hover:border-ink/30"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Grid / states */}
        <div className="mt-6 pb-28">
          {items === null ? (
            <GridSkeleton columns={columns} />
          ) : total === 0 ? (
            <EmptyState onAdd={handleFab} />
          ) : visible.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">
              No items in {category}.
            </p>
          ) : (
            <div
              className={`grid gap-3 sm:gap-4 ${
                columns === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"
              }`}
            >
              {visible.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  selectionMode={selectionMode}
                  selected={selected.has(item.id)}
                  menuOpen={menuItemId === item.id}
                  onActivate={() => handleCardActivate(item)}
                  onOpenMenu={() => setMenuItemId(item.id)}
                  onCloseMenu={() => setMenuItemId(null)}
                  onRename={() => {
                    setMenuItemId(null);
                    setRenameTarget(item);
                  }}
                  onDelete={() => {
                    setMenuItemId(null);
                    setConfirm({ ids: [item.id], label: item.name });
                  }}
                  onRetry={() => runRetry(item)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Floating add button */}
      {!selectionMode && items !== null && (
        <button
          type="button"
          onClick={handleFab}
          aria-label="Add item"
          className="fixed bottom-6 right-6 z-30 grid h-14 w-14 place-items-center rounded-full bg-ink text-ivory shadow-[0_12px_30px_-8px_rgba(27,26,23,0.6)] transition-colors hover:bg-clay"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M12 5v14M5 12h14"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}

      {/* Add menu (dims the screen) */}
      <AddMenu
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onPick={handlePick}
        onManual={() => {
          setAddOpen(false);
          router.push("/dashboard/wardrobe/add");
        }}
      />

      {/* Selection action bar */}
      <AnimatePresence>
        {selectionMode && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-5 py-4 backdrop-blur-md lg:pl-64"
          >
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
              <span className="text-sm font-medium text-ink">
                {selected.size} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exitSelection}
                  className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={selected.size === 0}
                  onClick={() =>
                    setConfirm({
                      ids: [...selected],
                      label: `${selected.size} item${selected.size === 1 ? "" : "s"}`,
                    })
                  }
                  className="rounded-full bg-clay px-5 py-2 text-sm font-medium text-ivory transition-colors hover:bg-clay-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Delete
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rename dialog */}
      <RenameDialog
        item={renameTarget}
        busy={busy}
        onClose={() => setRenameTarget(null)}
        onSave={(name) => renameTarget && runRename(renameTarget, name)}
      />

      {/* Delete confirm dialog */}
      <ConfirmDialog
        open={confirm !== null}
        busy={busy}
        title={`Delete ${confirm?.label ?? "item"}?`}
        body="This permanently removes it from your wardrobe."
        confirmLabel="Delete"
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && runDelete(confirm.ids)}
      />
    </div>
  );
}

/* --------------------------------------------------------------- Item card */

function ItemCard({
  item,
  selectionMode,
  selected,
  menuOpen,
  onActivate,
  onOpenMenu,
  onCloseMenu,
  onRename,
  onDelete,
  onRetry,
}: {
  item: WardrobeItem;
  selectionMode: boolean;
  selected: boolean;
  menuOpen: boolean;
  onActivate: () => void;
  onOpenMenu: () => void;
  onCloseMenu: () => void;
  onRename: () => void;
  onDelete: () => void;
  onRetry: () => void;
}) {
  // Long-press opens the quick menu on touch devices.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };
  const startPress = () => {
    if (selectionMode || item.status === "processing") return;
    clear();
    timer.current = setTimeout(() => onOpenMenu(), 500);
  };

  const color = safeColor(item.primary_color);
  const failed = item.status === "failed";

  return (
    <div className="group relative">
      <button
        type="button"
        onClick={onActivate}
        onPointerDown={startPress}
        onPointerUp={clear}
        onPointerLeave={clear}
        onPointerMove={clear}
        className={`block w-full overflow-hidden rounded-2xl border bg-paper text-left transition-all ${
          selected
            ? "border-clay ring-2 ring-clay/30"
            : item.status === "processing"
              ? "border-clay/30"
              : "border-line hover:border-ink/20 hover:shadow-[0_12px_30px_-24px_rgba(27,26,23,0.5)]"
        }`}
      >
        {item.status === "processing" ? (
          <>
            {/* Loading skeleton: pulsing tint + a shimmer sweep + a spinner. */}
            <div className="relative aspect-square overflow-hidden bg-ivory">
              <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-clay-soft/70 via-line/40 to-clay-soft/50" />
              <div className="absolute inset-0 animate-[shimmer_1.8s_infinite] bg-gradient-to-r from-transparent via-paper/70 to-transparent" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-clay/30 border-t-clay" />
                <span className="text-[0.65rem] font-medium uppercase tracking-[0.12em] text-clay-dark">
                  Processing
                </span>
              </div>
            </div>
            <div className="space-y-2 p-3">
              <div className="h-3 w-3/4 animate-pulse rounded-full bg-line" />
              <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-line" />
            </div>
          </>
        ) : (
          <>
            <div className="relative aspect-square bg-ivory">
              {item.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="h-full w-full object-contain p-3"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <span
                    className="grid h-14 w-14 place-items-center rounded-2xl text-clay"
                    style={
                      color
                        ? { backgroundColor: `${color}22`, color }
                        : { backgroundColor: "var(--color-clay-soft)" }
                    }
                  >
                    <IconGarment />
                  </span>
                </div>
              )}
              {failed && (
                <span className="absolute left-2 top-2 rounded-full bg-clay px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-wider text-ivory">
                  Failed
                </span>
              )}
            </div>
            <div className="p-3">
              <div className="flex items-center gap-2">
                <ColorDot color={color} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                  {item.name}
                </span>
              </div>
              <span className="mt-0.5 block text-xs text-muted">
                {item.subcategory ?? item.category}
              </span>
            </div>
          </>
        )}
      </button>

      {/* Selection checkbox */}
      {selectionMode && (
        <span
          aria-hidden
          className={`pointer-events-none absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full border-2 transition-colors ${
            selected
              ? "border-clay bg-clay text-ivory"
              : "border-ivory bg-ink/20 text-transparent"
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 12.5 10 17.5 19 7"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}

      {/* Quick actions */}
      {!selectionMode && item.status !== "processing" && (
        <div className="absolute right-2 top-2">
          <button
            type="button"
            aria-label="Item actions"
            onClick={(e) => {
              e.stopPropagation();
              if (menuOpen) onCloseMenu();
              else onOpenMenu();
            }}
            className="grid h-8 w-8 place-items-center rounded-full bg-paper/90 text-ink opacity-0 shadow-sm backdrop-blur transition-opacity hover:bg-paper group-hover:opacity-100 aria-expanded:opacity-100"
            aria-expanded={menuOpen}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="12" cy="19" r="1.6" />
            </svg>
          </button>

          {menuOpen && (
            <button
              type="button"
              aria-hidden
              tabIndex={-1}
              className="fixed inset-0 z-10 cursor-default"
              onClick={(e) => {
                e.stopPropagation();
                onCloseMenu();
              }}
            />
          )}
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                key="quick-menu"
                initial={{ opacity: 0, scale: 0.95, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute right-0 top-9 z-20 w-36 overflow-hidden rounded-xl border border-line bg-paper py-1 shadow-[0_16px_40px_-20px_rgba(27,26,23,0.5)]"
              >
                {failed ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRetry();
                    }}
                    className="block w-full px-4 py-2 text-left text-sm text-ink transition-colors hover:bg-ivory"
                  >
                    Retry
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRename();
                    }}
                    className="block w-full px-4 py-2 text-left text-sm text-ink transition-colors hover:bg-ivory"
                  >
                    Rename
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete();
                  }}
                  className="block w-full px-4 py-2 text-left text-sm text-clay transition-colors hover:bg-clay-soft/60"
                >
                  Delete
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- Add menu */

function AddMenu({
  open,
  onClose,
  onManual,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onManual: () => void;
  onPick: (source: "camera" | "gallery" | "url") => void;
}) {
  const aiOptions: {
    label: string;
    hint: string;
    icon: React.ReactNode;
    source: "camera" | "gallery" | "url";
  }[] = [
    { label: "Take a photo", hint: "Use your camera", icon: <IconCamera />, source: "camera" },
    { label: "Upload from gallery", hint: "Choose images", icon: <IconImage />, source: "gallery" },
    { label: "Paste image URL", hint: "From the web", icon: <IconLink />, source: "url" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="add-backdrop"
          className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />
      )}
      {open && (
        <motion.div
          key="add-menu"
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ duration: 0.18 }}
          className="fixed bottom-24 right-6 z-50 w-72 overflow-hidden rounded-2xl border border-line bg-paper p-2 shadow-[0_24px_60px_-24px_rgba(27,26,23,0.6)]"
        >
          <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-[0.16em] text-muted">
            Add an item
          </p>

          {aiOptions.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => onPick(opt.source)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-ivory"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-ivory text-clay">
                {opt.icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">
                  {opt.label}
                </span>
                <span className="block text-xs text-muted">{opt.hint}</span>
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={onManual}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-ivory"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-clay-soft text-clay">
              <IconPencil />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-ink">
                Add manually
              </span>
              <span className="block text-xs text-muted">
                Enter the details yourself
              </span>
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------ Small pieces */

function ColorDot({ color }: { color: string | null }) {
  if (!color) {
    return (
      <span className="h-3 w-3 shrink-0 rounded-full border border-line bg-ivory" />
    );
  }
  return (
    <span
      className="h-3 w-3 shrink-0 rounded-full ring-1 ring-inset ring-black/10"
      style={{ backgroundColor: color }}
    />
  );
}

function SortMenu({
  value,
  onChange,
}: {
  value: SortMode;
  onChange: (v: SortMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = SORT_OPTIONS.find((o) => o.value === value)?.label;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30"
        aria-expanded={open}
      >
        <IconSort />
        <span className="hidden sm:inline">{current}</span>
      </button>
      {open && (
        <button
          type="button"
          aria-hidden
          tabIndex={-1}
          className="fixed inset-0 z-10 cursor-default"
          onClick={() => setOpen(false)}
        />
      )}
      <AnimatePresence>
        {open && (
          <motion.div
            key="sort-menu"
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-11 z-20 w-44 overflow-hidden rounded-xl border border-line bg-paper py-1 shadow-[0_16px_40px_-20px_rgba(27,26,23,0.5)]"
          >
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`block w-full px-4 py-2 text-left text-sm transition-colors hover:bg-ivory ${
                  opt.value === value ? "font-medium text-clay" : "text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LayoutToggle({
  value,
  onChange,
}: {
  value: Columns;
  onChange: (v: Columns) => void;
}) {
  return (
    <div className="flex items-center rounded-full border border-line bg-paper p-0.5">
      {([2, 3] as const).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`${n} columns`}
          aria-pressed={value === n}
          className={`grid h-8 w-8 place-items-center rounded-full transition-colors ${
            value === n ? "bg-ink text-ivory" : "text-muted hover:text-ink"
          }`}
        >
          {n === 2 ? <IconGrid2 /> : <IconGrid3 />}
        </button>
      ))}
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-20 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-2xl bg-clay-soft text-clay">
        <IconGarment />
      </span>
      <h2 className="mt-5 font-display text-2xl text-ink">
        Your wardrobe is empty
      </h2>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Add your first piece to start building your closet. Snap a photo or enter
        the details yourself.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 5v14M5 12h14"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        Add your first item
      </button>
    </div>
  );
}

function GridSkeleton({ columns }: { columns: Columns }) {
  return (
    <div
      className={`grid gap-3 sm:gap-4 ${
        columns === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"
      }`}
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-line bg-paper"
        >
          <div className="aspect-square animate-pulse bg-line/60" />
          <div className="space-y-2 p-3">
            <div className="h-3 w-3/4 animate-pulse rounded bg-line" />
            <div className="h-2.5 w-1/2 animate-pulse rounded bg-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------- Dialogs */

function RenameDialog({
  item,
  busy,
  onClose,
  onSave,
}: {
  item: WardrobeItem | null;
  busy: boolean;
  onClose: () => void;
  onSave: (name: string) => void;
}) {
  const [name, setName] = useState("");
  useEffect(() => {
    if (item) setName(item.name);
  }, [item]);

  if (!item) return null;
  return (
    <Overlay onClose={onClose}>
          <h2 className="font-display text-xl text-ink">Rename item</h2>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSave(name)}
            className="mt-4 w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/20"
          />
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !name.trim()}
              onClick={() => onSave(name)}
              className="rounded-full bg-ink px-5 py-2 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-40"
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
    </Overlay>
  );
}

function ConfirmDialog({
  open,
  busy,
  title,
  body,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <Overlay onClose={onCancel}>
          <h2 className="font-display text-xl text-ink">{title}</h2>
          <p className="mt-2 text-sm text-muted">{body}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className="rounded-full bg-clay px-5 py-2 text-sm font-medium text-ivory transition-colors hover:bg-clay-dark disabled:opacity-40"
            >
              {busy ? "Deleting…" : confirmLabel}
            </button>
          </div>
    </Overlay>
  );
}

function Overlay({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <>
      <motion.div
        className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 grid place-items-center p-5">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-2xl border border-line bg-ivory p-6 shadow-[0_30px_70px_-30px_rgba(27,26,23,0.6)]"
        >
          {children}
        </motion.div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------- Icons */

function IconGarment() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 3l3 2 3-2 5 4-3 3-1-1v9H8v-9l-1 1-3-3 5-4Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconSort() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7h10M4 12h7M4 17h4M17 5v14m0 0 3-3m-3 3-3-3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconGrid2() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="4" y="4" width="7" height="7" rx="1.5" fill="currentColor" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" fill="currentColor" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" fill="currentColor" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" fill="currentColor" />
    </svg>
  );
}
function IconGrid3() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="3" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="9.5" y="3" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="16" y="3" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="3" y="9.5" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="16" y="9.5" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="3" y="16" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="9.5" y="16" width="5" height="5" rx="1" fill="currentColor" />
      <rect x="16" y="16" width="5" height="5" rx="1" fill="currentColor" />
    </svg>
  );
}
function IconCamera() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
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
function IconPencil() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 20h4l10-10-4-4L4 16v4ZM13.5 6.5l4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

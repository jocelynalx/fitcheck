"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";
import {
  CATEGORIES,
  createItem,
  SUBCATEGORIES,
  uploadImage,
  type Category,
} from "@/lib/wardrobe";

const MAX_MB = 12;

const PRESET_COLORS = [
  { name: "Black", hex: "#1B1A17" },
  { name: "White", hex: "#F5F3EC" },
  { name: "Grey", hex: "#9A958C" },
  { name: "Navy", hex: "#27364B" },
  { name: "Blue", hex: "#3B6BA5" },
  { name: "Green", hex: "#4B6B4F" },
  { name: "Beige", hex: "#D8C7A8" },
  { name: "Brown", hex: "#6B4B33" },
  { name: "Red", hex: "#9E3B36" },
  { name: "Pink", hex: "#D08A9B" },
  { name: "Yellow", hex: "#D8B14B" },
  { name: "Purple", hex: "#6B4B7A" },
];

export function AddItemClient() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [subcategory, setSubcategory] = useState("");
  const [color, setColor] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);

  const [hideDresses, setHideDresses] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Respect the onboarding gender preference: Menswear hides the Dress category.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/preferences`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return;
        const body = await res.json().catch(() => null);
        if (active && body?.preferences?.gender_preference === "menswear") {
          setHideDresses(true);
        }
      } catch {
        /* ignore — show all categories */
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => CATEGORIES.filter((c) => !(hideDresses && c === "Dresses")),
    [hideDresses],
  );
  const subOptions = category ? SUBCATEGORIES[category] : [];
  const canSave = name.trim().length > 0 && category !== "" && !saving;

  function choosePhoto(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`Image must be under ${MAX_MB} MB.`);
      return;
    }
    setPhoto((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return { file, url: URL.createObjectURL(file) };
    });
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      let imageUrl: string | undefined;
      if (photo) imageUrl = await uploadImage(photo.file);

      await createItem({
        name: name.trim(),
        category,
        subcategory: subcategory || null,
        primary_color: color,
        image_url: imageUrl ?? null,
        source: "manual",
      });
      router.push("/dashboard/wardrobe");
      router.refresh();
    } catch (err) {
      const e = err as Error;
      setError(e.message || "Couldn't save the item. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-8 sm:px-8 sm:py-10">
      <Link
        href="/dashboard/wardrobe"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M15 6l-6 6 6 6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Back to wardrobe
      </Link>

      <h1 className="mt-5 font-display text-3xl leading-tight text-ink sm:text-4xl">
        Add an item
      </h1>
      <p className="mt-1 text-sm text-muted">
        Enter the details yourself. You can add a photo too — it&apos;s optional.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        {/* Photo */}
        <div>
          <label className="block text-sm font-medium text-ink">
            Photo <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => choosePhoto(e.target.files?.[0])}
          />
          <div className="mt-2 flex items-center gap-4">
            <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-paper">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photo.url}
                  alt="Item preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-muted">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <rect x="4" y="5" width="16" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="9" cy="10" r="1.6" fill="currentColor" />
                    <path d="m5 17 4.5-4 3 2.5L16 12l3 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30"
              >
                {photo ? "Replace" : "Choose photo"}
              </button>
              {photo && (
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(photo.url);
                    setPhoto(null);
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-muted transition-colors hover:text-ink"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Name */}
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-ink">
            Name
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. White linen shirt"
            maxLength={80}
            className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-clay focus:ring-2 focus:ring-clay/20"
          />
        </div>

        {/* Category */}
        <div>
          <span className="block text-sm font-medium text-ink">Category</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setSubcategory("");
                }}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                  category === cat
                    ? "border-ink bg-ink text-ivory"
                    : "border-line bg-paper text-ink hover:border-ink/30"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Type */}
        {category && (
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-ink">
              Type <span className="font-normal text-muted">(optional)</span>
            </label>
            <select
              id="type"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              className="mt-2 w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/20"
            >
              <option value="">Select a type…</option>
              {subOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Colour */}
        <div>
          <span className="block text-sm font-medium text-ink">
            Main colour <span className="font-normal text-muted">(optional)</span>
          </span>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                aria-label={c.name}
                onClick={() => setColor((prev) => (prev === c.hex ? null : c.hex))}
                className={`h-8 w-8 rounded-full ring-1 ring-inset ring-black/10 transition-transform hover:scale-110 ${
                  color === c.hex ? "ring-2 ring-clay ring-offset-2 ring-offset-ivory" : ""
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
            <label className="ml-1 grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-dashed border-line text-muted hover:border-ink/40">
              <input
                type="color"
                className="sr-only"
                onChange={(e) => setColor(e.target.value)}
              />
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </label>
            {color && (
              <button
                type="button"
                onClick={() => setColor(null)}
                className="ml-1 text-xs font-medium text-muted underline-offset-2 hover:text-ink hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-clay/30 bg-clay-soft/40 px-4 py-3 text-sm text-clay-dark">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={!canSave}
            className="inline-flex items-center justify-center rounded-full bg-ink px-7 py-3 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? "Saving…" : "Add to wardrobe"}
          </button>
          <Link
            href="/dashboard/wardrobe"
            className="text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

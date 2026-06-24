import { API_URL } from "@/lib/api";

/** A single garment, mirroring the `wardrobe_items` table (see backend SQL). */
export type WardrobeItem = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  subcategory: string | null;
  image_url: string | null;
  original_image_url: string | null;
  department: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  palette: string[];
  pattern: string | null;
  fabric: string | null;
  formality: string | null;
  fit: string | null;
  silhouette: string | null;
  sleeve_length: string | null;
  neckline: string | null;
  item_length: string | null;
  occasions: string[];
  weather_tags: string[];
  source: "manual" | "ai";
  status: "processing" | "ready" | "failed";
  worn_count: number;
  created_at: string;
  updated_at: string;
};

export const CATEGORIES = [
  "Tops",
  "Bottoms",
  "Outerwear",
  "Dresses",
  "Footwear",
  "Accessories",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Type suggestions per category, used to populate the manual-add picker. */
export const SUBCATEGORIES: Record<Category, string[]> = {
  Tops: ["T-Shirt", "Shirt", "Blouse", "Sweater", "Hoodie", "Tank Top", "Polo"],
  Bottoms: ["Jeans", "Trousers", "Shorts", "Skirt", "Leggings", "Joggers"],
  Outerwear: ["Jacket", "Coat", "Blazer", "Cardigan", "Vest"],
  Dresses: ["Dress", "Jumpsuit", "Romper"],
  Footwear: ["Sneakers", "Boots", "Heels", "Flats", "Sandals", "Loafers"],
  Accessories: ["Bag", "Hat", "Scarf", "Belt", "Sunglasses", "Jewellery", "Watch"],
};

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "most_worn", label: "Most worn" },
  { value: "name", label: "Name (A–Z)" },
] as const;
export type SortMode = (typeof SORT_OPTIONS)[number]["value"];

export function sortItems(items: WardrobeItem[], mode: SortMode): WardrobeItem[] {
  const copy = [...items];
  switch (mode) {
    case "oldest":
      return copy.sort((a, b) => a.created_at.localeCompare(b.created_at));
    case "most_worn":
      return copy.sort(
        (a, b) =>
          b.worn_count - a.worn_count || b.created_at.localeCompare(a.created_at),
      );
    case "name":
      return copy.sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
      );
    case "newest":
    default:
      return copy.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
}

/** A valid CSS hex colour, or null when we should fall back to a neutral swatch. */
export function safeColor(value: string | null | undefined): string | null {
  if (!value) return null;
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim()) ? value.trim() : null;
}

// ------------------------------------------------------------------ API ---

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const error = new Error(body?.detail ?? "Something went wrong.") as Error & {
      status?: number;
    };
    error.status = res.status;
    throw error;
  }
  return res.json() as Promise<T>;
}

export async function fetchItems(): Promise<{ items: WardrobeItem[] }> {
  return request("/wardrobe/items");
}

export async function fetchItem(id: string): Promise<{ item: WardrobeItem }> {
  return request(`/wardrobe/items/${id}`);
}

export async function createItem(
  payload: Record<string, unknown>,
): Promise<{ item: WardrobeItem }> {
  return request("/wardrobe/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function updateItem(
  id: string,
  patch: Record<string, unknown>,
): Promise<{ item: WardrobeItem }> {
  return request(`/wardrobe/items/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
}

export async function deleteItem(id: string): Promise<void> {
  await request(`/wardrobe/items/${id}`, { method: "DELETE" });
}

export async function bulkDeleteItems(ids: string[]): Promise<void> {
  await request("/wardrobe/items/bulk-delete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
}

export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const { url } = await request<{ url: string }>("/wardrobe/image", {
    method: "POST",
    body,
  });
  return url;
}

// ---------------------------------------------------------- AI add flow ---

/** Quick category guess for a freshly selected photo. Null if unsure. */
export async function guessCategory(file: File): Promise<string | null> {
  const body = new FormData();
  body.append("file", file);
  const { category } = await request<{ category: string | null }>(
    "/wardrobe/guess-category",
    { method: "POST", body },
  );
  return category;
}

/** Download a pasted image URL into storage and guess its category. */
export async function addImageFromUrl(
  url: string,
): Promise<{ url: string; category: string | null }> {
  return request("/wardrobe/image-from-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
}

/** Queue a confirmed batch; returns the created (processing) items. */
export async function processBatch(
  items: { original_image_url: string; category: string }[],
): Promise<{ items: WardrobeItem[]; queued: number }> {
  return request("/wardrobe/process", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }),
  });
}

/** Re-queue items left stuck in 'processing' (e.g. after a restart). */
export async function resumeProcessing(): Promise<{ resumed: number }> {
  return request("/wardrobe/resume", { method: "POST" });
}

/** Re-run the pipeline on a failed item. */
export async function retryItem(id: string): Promise<{ item: WardrobeItem }> {
  return request(`/wardrobe/items/${id}/retry`, { method: "POST" });
}

/** Seed the wardrobe with a starter capsule for the user's style + gender. */
export async function useStarterPieces(): Promise<{
  items: WardrobeItem[];
  queued: number;
}> {
  return request("/wardrobe/starter", { method: "POST" });
}

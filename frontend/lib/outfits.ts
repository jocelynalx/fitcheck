import { apiRequest } from "@/lib/api";
import type { WardrobeItem } from "@/lib/wardrobe";

/** A saved virtual try-on look, mirroring the `outfits` table. */
export type Outfit = {
  id: string;
  user_id: string;
  name: string;
  status: "processing" | "ready" | "failed";
  image_url: string | null;
  item_ids: string[];
  body_model_id: string | null;
  note: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
};

// ------------------------------------------------------- combo validation ---
// Keep in sync with `validate_combo` in backend/outfits.py — these stop a user
// rendering an unrealistic look (two pairs of trousers, eight shirts, etc.).

export const OUTFIT_LIMITS: Record<string, number> = {
  Bottoms: 1,
  Dresses: 1,
  Outerwear: 2,
  Tops: 2,
  Footwear: 1,
  Accessories: 3,
};
export const MAX_OUTFIT_ITEMS = 6;
const MAIN = ["Tops", "Dresses", "Bottoms", "Outerwear"];

function countByCategory(items: { category: string }[]): Record<string, number> {
  return items.reduce<Record<string, number>>((acc, it) => {
    acc[it.category] = (acc[it.category] ?? 0) + 1;
    return acc;
  }, {});
}

/** Validate a whole selection. Returns the first-priority error messages. */
export function validateOutfit(items: { category: string }[]): {
  ok: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (items.length === 0) return { ok: false, errors: ["Pick at least one item to try on."] };
  if (items.length > MAX_OUTFIT_ITEMS) {
    errors.push(`Keep a look to ${MAX_OUTFIT_ITEMS} pieces or fewer.`);
  }

  const counts = countByCategory(items);
  for (const [cat, limit] of Object.entries(OUTFIT_LIMITS)) {
    if ((counts[cat] ?? 0) > limit) {
      errors.push(
        `Only ${limit} ${cat.toLowerCase()} piece${limit > 1 ? "s" : ""} per look.`,
      );
    }
  }
  if ((counts.Dresses ?? 0) && ((counts.Tops ?? 0) || (counts.Bottoms ?? 0))) {
    errors.push("A dress is a full look — drop the separate top or bottoms.");
  }
  if (!MAIN.some((cat) => counts[cat])) {
    errors.push("Add a main piece (a top, bottoms, dress or jacket).");
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Can `candidate` be added to the current selection? Used to block the tap up
 * front (with a reason) so the user never builds an impossible look. Items
 * already selected are always allowed (the tap is a deselect).
 */
export function canSelect(
  selected: WardrobeItem[],
  candidate: WardrobeItem,
): { allowed: boolean; reason?: string } {
  if (selected.some((it) => it.id === candidate.id)) return { allowed: true };

  if (selected.length >= MAX_OUTFIT_ITEMS) {
    return { allowed: false, reason: `A look maxes out at ${MAX_OUTFIT_ITEMS} pieces.` };
  }
  const counts = countByCategory(selected);
  const cat = candidate.category;
  const limit = OUTFIT_LIMITS[cat];
  if (limit !== undefined && (counts[cat] ?? 0) >= limit) {
    return {
      allowed: false,
      reason: `You already have ${limit} ${cat.toLowerCase()} piece${
        limit > 1 ? "s" : ""
      }.`,
    };
  }
  if (cat === "Dresses" && ((counts.Tops ?? 0) || (counts.Bottoms ?? 0))) {
    return { allowed: false, reason: "Remove the top or bottoms to wear a dress." };
  }
  if ((cat === "Tops" || cat === "Bottoms") && counts.Dresses) {
    return { allowed: false, reason: "You're already wearing a dress." };
  }
  return { allowed: true };
}

// --------------------------------------------------------------------- API ---

export async function fetchOutfits(): Promise<Outfit[]> {
  const { outfits } = await apiRequest<{ outfits: Outfit[] }>("/outfits");
  return outfits;
}

export async function fetchOutfit(id: string): Promise<Outfit> {
  const { outfit } = await apiRequest<{ outfit: Outfit }>(`/outfits/${id}`);
  return outfit;
}

/** Queue a new look from the selected item ids; returns the processing row. */
export async function generateOutfit(
  itemIds: string[],
  note = "",
): Promise<Outfit> {
  const { outfit } = await apiRequest<{ outfit: Outfit }>("/outfits/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item_ids: itemIds, note }),
  });
  return outfit;
}

/** Rename a look; returns the updated row. */
export async function renameOutfit(id: string, name: string): Promise<Outfit> {
  const { outfit } = await apiRequest<{ outfit: Outfit }>(`/outfits/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  return outfit;
}

/** Permanently delete a look. */
export async function deleteOutfit(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/outfits/${id}`, { method: "DELETE" });
}

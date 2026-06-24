import { apiRequest } from "@/lib/api";

/** The user's onboarding/style preferences, as stored on `user_preferences`. */
export type Preferences = {
  aesthetic: string | null;
  gender_preference: string | null;
  climate: string | null;
  height_cm: number | null;
  body_gender: string | null;
  onboarding_completed: boolean;
};

/** A field the profile page lets the user edit. */
export type PreferencesPatch = Partial<
  Pick<
    Preferences,
    "aesthetic" | "gender_preference" | "climate" | "height_cm" | "body_gender"
  >
>;

export type StyleOption = { value: string; label: string; hint?: string };

// Mirrors the onboarding quiz (see onboarding/quiz-step.tsx). Kept here so the
// profile page and the wizard agree on the allowed values the backend expects.
export const AESTHETIC_OPTIONS: StyleOption[] = [
  { value: "casual", label: "Casual & Relaxed", hint: "Easy, everyday comfort" },
  { value: "minimalist", label: "Minimalist & Clean", hint: "Simple lines, neutral tones" },
  { value: "bold", label: "Bold & Expressive", hint: "Colour, print, statement pieces" },
  { value: "streetwear", label: "Streetwear", hint: "Sneakers, layers, attitude" },
  { value: "smart_casual", label: "Smart Casual", hint: "Polished but effortless" },
  { value: "formal", label: "Formal", hint: "Tailored and elevated" },
];

export const GENDER_PREFERENCE_OPTIONS: StyleOption[] = [
  { value: "womenswear", label: "Womenswear" },
  { value: "menswear", label: "Menswear" },
  { value: "both", label: "Both" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

export const CLIMATE_OPTIONS: StyleOption[] = [
  { value: "tropical", label: "Tropical / Hot", hint: "Warm most of the year" },
  { value: "temperate", label: "Mild / Temperate", hint: "Comfortable and moderate" },
  { value: "cold", label: "Cold / Layering season", hint: "Coats and layers" },
  { value: "mixed", label: "Mixed seasons", hint: "A bit of everything" },
];

/** Human-readable label for a stored preference value (falls back to the raw value). */
export function labelFor(options: StyleOption[], value: string | null): string {
  if (!value) return "Not set";
  return options.find((o) => o.value === value)?.label ?? value;
}

/** The user's saved preferences, or null if they have none yet. */
export async function fetchPreferences(): Promise<Preferences | null> {
  const { preferences } = await apiRequest<{ preferences: Preferences | null }>(
    "/preferences",
  );
  return preferences;
}

/** Merge a partial update into the saved preferences and return the new row. */
export async function savePreferences(patch: PreferencesPatch): Promise<Preferences> {
  const { preferences } = await apiRequest<{ preferences: Preferences }>(
    "/preferences",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    },
  );
  return preferences;
}

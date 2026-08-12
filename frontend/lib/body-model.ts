import { apiRequest } from "@/lib/api";
import { compressForUpload } from "@/lib/image-compress";

/** A generated body model (the user's "styling double") or a mannequin. */
export type BodyModel = {
  id: string;
  user_id: string;
  status: "processing" | "ready" | "failed";
  original_image_url: string | null;
  generated_image_url: string | null;
  height_cm: number | null;
  gender: string | null;
  is_mannequin: boolean;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export const BODY_GENDERS = [
  { value: "female", label: "Woman" },
  { value: "male", label: "Man" },
  { value: "neutral", label: "Prefer not to say" },
] as const;

/** The user's current body model, or null if they don't have one yet. */
export async function fetchBodyModel(): Promise<BodyModel | null> {
  const { model } = await apiRequest<{ model: BodyModel | null }>("/body-model");
  return model;
}

/** Upload a full-body photo and start fit-model generation (returns processing). */
export async function generateBodyModel(
  file: File,
  heightCm: number,
  gender: string,
): Promise<BodyModel> {
  const upload = await compressForUpload(file);
  const body = new FormData();
  body.append("photo", upload);
  body.append("height_cm", String(heightCm));
  body.append("gender", gender);
  const { model } = await apiRequest<{ model: BodyModel }>("/body-model/generate", {
    method: "POST",
    body,
  });
  return model;
}

/**
 * Edit the current model's height / body type in place (no regeneration). For a
 * mannequin, changing the body type also swaps to that gender's mannequin image.
 */
export async function updateBodyModelDetails(
  heightCm: number,
  gender: string,
): Promise<BodyModel> {
  const { model } = await apiRequest<{ model: BodyModel }>("/body-model", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ height_cm: heightCm, gender }),
  });
  return model;
}

/** Use a gender mannequin instead of a personal photo. */
export async function createMannequin(
  gender: string,
  heightCm: number,
): Promise<BodyModel> {
  const { model } = await apiRequest<{ model: BodyModel }>("/body-model/mannequin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gender, height_cm: heightCm }),
  });
  return model;
}

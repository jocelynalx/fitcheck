import { cookies } from "next/headers";

// Must match the cookie names set by the FastAPI backend (see backend/config.py).
export const ACCESS_COOKIE = "fc_access";
export const REFRESH_COOKIE = "fc_refresh";

/**
 * Cheap server-side gate: is there a session cookie at all? The backend remains
 * the source of truth (it validates/refreshes tokens), but this lets pages
 * redirect obvious logged-out visitors without a network round-trip.
 */
export async function hasSession(): Promise<boolean> {
  const store = await cookies();
  return Boolean(store.get(ACCESS_COOKIE) ?? store.get(REFRESH_COOKIE));
}

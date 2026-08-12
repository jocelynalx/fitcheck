import { cookies } from "next/headers";

// Must match the cookie names set by the FastAPI backend (see backend/config.py).
export const ACCESS_COOKIE = "fc_access";
export const REFRESH_COOKIE = "fc_refresh";

export async function hasSession(): Promise<boolean> {
  const store = await cookies();
  return Boolean(store.get(ACCESS_COOKIE) ?? store.get(REFRESH_COOKIE));
}

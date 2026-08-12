/**
 * Base URL of the FastAPI backend. All auth and data requests go here.
 * Public so it can be used from the browser; the backend holds every secret.
 */
export const API_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

/**
 * Thin fetch wrapper for the backend: always sends the session cookie, never
 * caches, and turns a non-2xx into an Error carrying the backend `detail` and
 * the HTTP `status`. Shared by the lib helpers.
 */
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    cache: "no-store",
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    // A missing `detail` means the response never reached our API code (e.g. a
    // hosting platform rejecting an oversized request). 413 is worth calling
    // out specifically since "something went wrong" reads as a generic bug.
    const fallback =
      res.status === 413
        ? "That file is too large. Please try a smaller one."
        : "Something went wrong.";
    const error = new Error(body?.detail ?? fallback) as Error & {
      status?: number;
    };
    error.status = res.status;
    throw error;
  }
  return res.json() as Promise<T>;
}

/**
 * Base URL of the FastAPI backend. All auth and data requests go here.
 * Public so it can be used from the browser; the backend holds every secret.
 */
export const API_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000"
).replace(/\/$/, "");

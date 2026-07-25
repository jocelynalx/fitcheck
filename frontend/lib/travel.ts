import { apiRequest } from "@/lib/api";
import type { WardrobeItem } from "@/lib/wardrobe";

export type TravelDestination = {
  name: string;
  country: string | null;
  admin1: string | null;
};

export type DayWeather = {
  summary: string;
  high_c: number | null;
  low_c: number | null;
  rain_chance: number;
  tags: string[];
};

/** A piece the advisor suggests packing/buying because the wardrobe had
 * nothing suitable for that slot — not a real owned item. */
export type SuggestedItem = {
  category: string;
  name: string;
  description: string;
  suggested: true;
};

export type OutfitItem = WardrobeItem | SuggestedItem;

export function isSuggested(item: OutfitItem): item is SuggestedItem {
  return "suggested" in item && item.suggested === true;
}

export type TravelDay = {
  date: string;
  weekday: string;
  weather: DayWeather;
  outfit: { items: OutfitItem[] };
};

export type TravelAdvice = {
  destination: TravelDestination;
  trip: { start_date: string; end_date: string; days: number };
  weather: { summary: string; tags: string[] };
  recommended_items: Record<string, WardrobeItem[]>;
  days: TravelDay[];
};

/** Today, from local date parts — not `toISOString()`, which converts to
 * UTC first and can shift the date back a day near local midnight. */
function localToday(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export async function fetchTravelAdvice(
  destination: string,
  startDate: string,
  endDate: string,
): Promise<TravelAdvice> {
  const params = new URLSearchParams({
    destination,
    start_date: startDate,
    end_date: endDate,
    // The backend may run in a different timezone (e.g. UTC on Vercel) than
    // the browser — send our own notion of "today" so "how many days
    // ahead" is judged from the user's calendar day, not the server's.
    client_today: localToday(),
  });
  return apiRequest<TravelAdvice>(`/travel/advisor?${params.toString()}`);
}

// ------------------------------------------------------------ saved trips ---

/** A trip saved from a planned advisor result, mirroring the
 * `travel_plans` table. Stores the full computed plan (not just the
 * destination/dates) so it stays viewable even after the wardrobe or
 * forecast changes. */
export type SavedTrip = {
  id: string;
  user_id: string;
  destination_name: string;
  destination_country: string | null;
  destination_admin1: string | null;
  start_date: string;
  end_date: string;
  weather_summary: string | null;
  weather_tags: string[];
  days: TravelDay[];
  created_at: string;
};

/** The shape both a fresh search result and a saved trip render as. */
export type TripView = {
  destination: TravelDestination;
  weatherSummary: string;
  weatherTags: string[];
  days: TravelDay[];
};

export function tripViewFromAdvice(advice: TravelAdvice): TripView {
  return {
    destination: advice.destination,
    weatherSummary: advice.weather.summary,
    weatherTags: advice.weather.tags,
    days: advice.days,
  };
}

export function tripViewFromSaved(trip: SavedTrip): TripView {
  return {
    destination: {
      name: trip.destination_name,
      country: trip.destination_country,
      admin1: trip.destination_admin1,
    },
    weatherSummary: trip.weather_summary ?? "",
    weatherTags: trip.weather_tags,
    days: trip.days,
  };
}

export async function saveTrip(advice: TravelAdvice): Promise<SavedTrip> {
  const { trip } = await apiRequest<{ trip: SavedTrip }>("/travel/trips", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      destination: advice.destination,
      trip: advice.trip,
      weather: advice.weather,
      days: advice.days,
    }),
  });
  return trip;
}

export async function fetchSavedTrips(): Promise<SavedTrip[]> {
  const { trips } = await apiRequest<{ trips: SavedTrip[] }>("/travel/trips");
  return trips;
}

export async function deleteSavedTrip(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/travel/trips/${id}`, { method: "DELETE" });
}

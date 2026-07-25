"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  deleteSavedTrip,
  fetchSavedTrips,
  fetchTravelAdvice,
  isSuggested,
  saveTrip,
  tripViewFromAdvice,
  tripViewFromSaved,
  type OutfitItem,
  type SavedTrip,
  type TravelDay,
  type TripView,
} from "@/lib/travel";

const MAX_TRIP_DAYS = 14;
// Keep in sync with backend/weather.py's MAX_DAYS_AHEAD.
const MAX_DAYS_AHEAD = 13;

function toISODate(d: Date): string {
  // Format from local date parts, not toISOString() — that converts to UTC
  // first, which silently shifts the date back a day for timezones behind
  // UTC (e.g. right after local midnight).
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}
function minISODate(a: string, b: string): string {
  return a < b ? a : b;
}

// Computed fresh on every call rather than cached at module load — a tab
// left open across a day boundary would otherwise keep validating against
// yesterday's "today" while the backend (which checks live) correctly moves
// on, rejecting dates the stale frontend still thought were in range.
function getToday(): string {
  return toISODate(new Date());
}
function getMaxForecastDate(): string {
  return addDays(getToday(), MAX_DAYS_AHEAD);
}
// The latest an end date can be for a given start: whichever is sooner, the
// trip-length cap or the forecast horizon (a trip can start in range and
// still run past it).
function maxEndDate(start: string): string {
  return minISODate(addDays(start, MAX_TRIP_DAYS - 1), getMaxForecastDate());
}

export function TravelClient() {
  const [today, setToday] = useState(getToday);
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState(() => addDays(getToday(), 7));
  const [endDate, setEndDate] = useState(() => addDays(addDays(getToday(), 7), 3));
  const [view, setView] = useState<TripView | null>(null);
  const [viewingTripId, setViewingTripId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [savedTrips, setSavedTrips] = useState<SavedTrip[] | null>(null);

  useEffect(() => {
    let active = true;
    fetchSavedTrips()
      .then((trips) => active && setSavedTrips(trips))
      .catch(() => active && setSavedTrips([]));
    return () => {
      active = false;
    };
  }, []);

  // Re-sync "today" whenever the tab regains focus, so a page left open
  // overnight doesn't keep showing yesterday's date bounds.
  useEffect(() => {
    function refresh() {
      if (document.visibilityState === "visible") setToday(getToday());
    }
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  function handleStartChange(value: string) {
    setStartDate(value);
    // Keep the end date valid (after start, within the trip length cap and
    // the forecast horizon).
    const cap = maxEndDate(value);
    if (endDate < value) {
      setEndDate(minISODate(addDays(value, 3), cap));
    } else if (endDate > cap) {
      setEndDate(cap);
    }
  }

  function handleEndChange(value: string) {
    // Clamp on change rather than relying only on the input's `max` — an
    // out-of-range value left in the field makes the browser silently block
    // form submission (no loading state, no error, just nothing happens).
    setEndDate(minISODate(value, maxEndDate(startDate)));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = destination.trim();
    if (!trimmed) return;

    // Defensive clamp in case stale state (e.g. from before a horizon
    // change) ever slips past the input handlers above.
    const cap = maxEndDate(startDate);
    const safeEnd = minISODate(endDate, cap);
    if (safeEnd !== endDate) setEndDate(safeEnd);

    setLoading(true);
    setError(null);
    setSaveNote(null);
    try {
      const advice = await fetchTravelAdvice(trimmed, startDate, safeEnd);
      setView(tripViewFromAdvice(advice));
      setViewingTripId(null);

      // Every planned trip is saved automatically so it can be revisited
      // later — a failed save shouldn't block showing the plan itself.
      try {
        const saved = await saveTrip(advice);
        setSavedTrips((prev) => [saved, ...(prev ?? [])]);
        setViewingTripId(saved.id);
      } catch {
        setSaveNote("We couldn't save this trip, but here's your plan.");
      }
    } catch (err) {
      setView(null);
      setError(
        err instanceof Error ? err.message : "Couldn't get recommendations. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function viewSavedTrip(trip: SavedTrip) {
    setError(null);
    setSaveNote(null);
    setView(tripViewFromSaved(trip));
    setViewingTripId(trip.id);
  }

  async function removeSavedTrip(trip: SavedTrip) {
    const snapshot = savedTrips;
    setSavedTrips((list) => (list ?? []).filter((t) => t.id !== trip.id));
    try {
      await deleteSavedTrip(trip.id);
    } catch {
      setSavedTrips(snapshot);
      return;
    }
    if (viewingTripId === trip.id) {
      setView(null);
      setViewingTripId(null);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10 lg:py-14">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
        Travel outfit advisor
      </p>
      <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
        Where are you headed?
      </h1>
      <p className="mt-3 max-w-xl text-muted">
        Tell us your destination and travel dates, and we&apos;ll plan an
        outfit from your wardrobe for each day, matched to the weather. Every
        trip you plan is saved here for later.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-3">
        <input
          type="text"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
          placeholder="City or destination, e.g. Tokyo"
          className="w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-clay focus:ring-2 focus:ring-clay/20"
        />
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex-1 text-sm text-muted">
            Start date
            <input
              type="date"
              value={startDate}
              min={today}
              max={getMaxForecastDate()}
              onChange={(event) => handleStartChange(event.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/20"
            />
          </label>
          <label className="flex-1 text-sm text-muted">
            End date
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={maxEndDate(startDate)}
              onChange={(event) => handleEndChange(event.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-paper px-4 py-3 text-sm text-ink outline-none transition focus:border-clay focus:ring-2 focus:ring-clay/20"
            />
          </label>
          <button
            type="submit"
            disabled={loading || !destination.trim()}
            className="shrink-0 self-end rounded-full bg-ink px-6 py-3 text-sm font-medium text-ivory transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {loading ? "Planning your trip…" : "Plan my trip"}
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {savedTrips && savedTrips.length > 0 && (
        <SavedTripsList
          trips={savedTrips}
          activeId={viewingTripId}
          onView={viewSavedTrip}
          onRemove={removeSavedTrip}
        />
      )}

      {view && (
        <>
          {saveNote && (
            <p className="mt-8 text-sm text-muted">{saveNote}</p>
          )}
          <Results view={view} />
        </>
      )}
    </div>
  );
}

function SavedTripsList({
  trips,
  activeId,
  onView,
  onRemove,
}: {
  trips: SavedTrip[];
  activeId: string | null;
  onView: (trip: SavedTrip) => void;
  onRemove: (trip: SavedTrip) => void;
}) {
  return (
    <div className="mt-8">
      <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
        Your saved trips
      </h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {trips.map((trip) => {
          const place = [trip.destination_name, trip.destination_country]
            .filter(Boolean)
            .join(", ");
          const active = trip.id === activeId;
          return (
            <div
              key={trip.id}
              className={`group flex items-center gap-2 rounded-full border py-1.5 pl-4 pr-1.5 text-sm transition-colors ${
                active
                  ? "border-clay bg-clay-soft/50 text-clay-dark"
                  : "border-line bg-paper text-ink hover:border-ink/20"
              }`}
            >
              <button type="button" onClick={() => onView(trip)} className="text-left">
                <span className="font-medium">{place}</span>
                <span className="ml-1.5 text-muted">
                  {formatDate(trip.start_date)}–{formatDate(trip.end_date)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onRemove(trip)}
                aria-label={`Remove saved trip to ${place}`}
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-ivory hover:text-ink"
              >
                <IconClose />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Results({ view }: { view: TripView }) {
  const { destination, weatherSummary, weatherTags, days } = view;
  const place = [destination.name, destination.admin1, destination.country]
    .filter(Boolean)
    .join(", ");
  const hasOutfits = days.some((day) => day.outfit.items.length > 0);
  const hasSuggestions = days.some((day) => day.outfit.items.some(isSuggested));

  return (
    <div className="mt-6 space-y-8">
      <div className="rounded-3xl border border-line bg-paper p-6 sm:p-8">
        <h2 className="font-display text-2xl text-ink">{place}</h2>
        <p className="mt-2 text-muted">{weatherSummary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {weatherTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-line bg-ivory px-3 py-1 text-xs font-medium uppercase tracking-wider text-clay-dark"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {!hasOutfits ? (
        <EmptyState />
      ) : (
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            Day-by-day plan
          </h3>
          {hasSuggestions && (
            <p className="mt-2 text-sm text-muted">
              Pieces marked{" "}
              <span className="rounded-full bg-clay-soft/40 px-1.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-clay-dark">
                Suggested
              </span>{" "}
              aren&apos;t in your wardrobe yet — pack or shop for something
              similar.
            </p>
          )}
          <div className="mt-4 space-y-4">
            {days.map((day) => (
              <DayCard key={day.date} day={day} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function DayCard({ day }: { day: TravelDay }) {
  return (
    <div className="rounded-2xl border border-line bg-paper p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4 className="font-display text-lg text-ink">
          {day.weekday}, {formatDate(day.date)}
        </h4>
        <p className="text-sm text-muted">{day.weather.summary}</p>
      </div>

      {day.outfit.items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          Nothing in your wardrobe suits this day yet.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          {day.outfit.items.map((item, index) => (
            <ItemThumb
              key={isSuggested(item) ? `suggested-${item.category}-${index}` : item.id}
              item={item}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ItemThumb({ item }: { item: OutfitItem }) {
  if (isSuggested(item)) {
    return (
      <div className="w-24 shrink-0" title={item.description}>
        <div className="grid aspect-square place-items-center overflow-hidden rounded-xl border border-dashed border-clay/50 bg-clay-soft/40 p-2 text-center">
          <span className="rounded-full bg-paper px-1.5 py-0.5 text-[0.55rem] font-medium uppercase tracking-wider text-clay-dark">
            Suggested
          </span>
          <span className="mt-1 text-[0.65rem] text-clay-dark">{item.category}</span>
        </div>
        <p className="mt-1.5 truncate text-xs text-ink" title={item.name}>
          {item.name}
        </p>
      </div>
    );
  }

  return (
    <div className="w-24 shrink-0">
      <div className="aspect-square overflow-hidden rounded-xl bg-ivory">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt={item.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-center text-[0.65rem] text-muted">
            {item.category}
          </div>
        )}
      </div>
      <p className="mt-1.5 truncate text-xs text-muted">{item.name}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-paper p-8 text-center">
      <p className="text-ink">No matching pieces yet.</p>
      <p className="mt-2 text-sm text-muted">
        Add a few items to your wardrobe and we&apos;ll plan outfits for your
        next trip.
      </p>
      <Link
        href="/dashboard/wardrobe"
        className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-opacity hover:opacity-90"
      >
        Go to wardrobe
      </Link>
    </div>
  );
}

function IconClose() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M6 6l12 12M18 6 6 18"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

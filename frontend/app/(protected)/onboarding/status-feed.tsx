"use client";

import { AnimatePresence, motion } from "framer-motion";

export type FeedEvent = {
  id: string;
  label: string;
  state: "active" | "done" | "error";
};

/** A live stream of processing events — used while the body model generates. */
export function StatusFeed({ events }: { events: FeedEvent[] }) {
  if (events.length === 0) return null;
  return (
    <ul className="space-y-2.5">
      <AnimatePresence initial={false}>
        {events.map((event) => (
          <motion.li
            key={event.id}
            layout
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-3 text-sm"
          >
            <Indicator state={event.state} />
            <span
              className={
                event.state === "error"
                  ? "text-clay-dark"
                  : event.state === "done"
                    ? "text-muted"
                    : "text-ink"
              }
            >
              {event.label}
            </span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

function Indicator({ state }: { state: FeedEvent["state"] }) {
  if (state === "active") {
    return (
      <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-clay" />
    );
  }
  if (state === "error") {
    return (
      <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-clay-soft text-clay">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-clay text-ivory">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M5 12.5 10 17.5 19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

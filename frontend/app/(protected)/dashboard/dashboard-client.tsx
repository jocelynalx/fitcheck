"use client";

import Link from "next/link";
import { useAppUser } from "@/app/components/app-shell";

export function DashboardHome() {
  const { user } = useAppUser();
  const fullName =
    user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  const displayName =
    fullName?.split(" ")[0] ?? user?.email?.split("@")[0] ?? "there";

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-12">
      <section>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
          Your studio
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
          Welcome back, {displayName}.
        </h1>
        <p className="mt-3 max-w-xl text-muted">
          This is your FitCheck dashboard. Build out your wardrobe, then try
          looks on before you buy.
        </p>
      </section>

      <section className="mt-10 grid gap-5 sm:grid-cols-2">
        <Link
          href="/dashboard/wardrobe"
          className="group relative overflow-hidden rounded-3xl border border-line bg-ink p-8 text-ivory transition-shadow hover:shadow-[0_24px_60px_-40px_rgba(27,26,23,0.8)]"
        >
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-clay/30 blur-3xl" />
          <div className="relative">
            <span className="inline-flex items-center rounded-full bg-ivory/10 px-3 py-1 text-xs uppercase tracking-[0.16em] text-ivory/80">
              Your closet
            </span>
            <h2 className="mt-4 font-display text-2xl leading-snug">
              Open your wardrobe
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-ivory/70">
              Every item in one place — add pieces, organise by category, and
              keep your closet ready for styling.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ivory">
              Go to wardrobe
              <IconArrow />
            </span>
          </div>
        </Link>

        <Link
          href="/dashboard/try-on"
          className="group relative overflow-hidden rounded-3xl border border-line bg-paper p-8 transition-shadow hover:shadow-[0_24px_60px_-44px_rgba(27,26,23,0.5)]"
        >
          <div className="relative">
            <span className="inline-flex items-center rounded-full bg-clay-soft px-3 py-1 text-xs uppercase tracking-[0.16em] text-clay">
              Ready
            </span>
            <h2 className="mt-4 font-display text-2xl leading-snug text-ink">
              Create a virtual try-on
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Upload a photo of yourself and a clothing item, and see the outfit
              on you in seconds.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
              Start a try-on
              <IconArrow />
            </span>
          </div>
        </Link>
      </section>

      <section className="mt-12">
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          Coming to FitCheck
        </h3>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col rounded-2xl border border-line bg-paper p-6"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-clay-soft text-clay">
                  {feature.icon}
                </span>
                <span className="rounded-full border border-line px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-wider text-muted">
                  {feature.status}
                </span>
              </div>
              <h4 className="mt-5 font-display text-lg text-ink">
                {feature.title}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

type Feature = {
  title: string;
  description: string;
  status: string;
  icon: React.ReactNode;
};

const FEATURES: Feature[] = [
  {
    title: "Travel Outfit Advisor",
    description:
      "Get outfit recommendations tailored to your destination and the weather.",
    status: "Coming soon",
    icon: <IconCompass />,
  },
  {
    title: "Community Feed",
    description:
      "Discover outfits shared by others and gather inspiration for your next look.",
    status: "Coming soon",
    icon: <IconUsers />,
  },
  {
    title: "Outfit Planner",
    description: "Plan and organise outfits for the days and occasions ahead.",
    status: "Coming soon",
    icon: <IconCalendar />,
  },
];

function IconArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12h14m0 0-5-5m5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconCompass() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="m15.5 8.5-2 5-5 2 2-5 5-2Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconUsers() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6.2a3 3 0 0 1 0 5.6M16.5 14.2A5.5 5.5 0 0 1 20.5 19"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="4"
        y="5"
        width="16"
        height="15"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M4 9h16M8 3v4M16 3v4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAppUser } from "@/app/components/app-shell";
import { fetchBodyModel } from "@/lib/body-model";

export function DashboardHome() {
  const { user } = useAppUser();
  const fullName =
    user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  const displayName =
    fullName?.split(" ")[0] ?? user?.email?.split("@")[0] ?? "there";

  const [needsBodyModel, setNeedsBodyModel] = useState(false);

  useEffect(() => {
    let active = true;
    fetchBodyModel()
      .then((model) => {
        if (active) setNeedsBodyModel(model === null);
      })
      .catch(() => {
        /* if the check fails, just skip the prompt */
      });
    return () => {
      active = false;
    };
  }, []);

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
          This is your FitCheck dashboard.
        </p>
      </section>

      {needsBodyModel && (
        <Link
          href="/profile"
          className="group mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-clay/30 bg-clay-soft/40 p-6 transition-colors hover:border-clay/50"
        >
          <div className="flex items-center gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-clay-soft text-clay">
              <IconPerson />
            </span>
            <div>
              <h2 className="font-display text-lg text-ink">
                Set up your body model
              </h2>
              <p className="mt-1 text-sm text-muted">
                Looks like you skipped this during onboarding. Add a photo or
                pick a mannequin so you can start trying things on.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-clay">
            Set up now
            <IconArrow />
          </span>
        </Link>
      )}

      <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/dashboard/wardrobe"
          className="group relative overflow-hidden rounded-3xl border border-line bg-ink p-8 text-ivory transition-shadow hover:shadow-[0_24px_60px_-40px_rgba(27,26,23,0.8)]"
        >
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-clay/30 blur-3xl" />
          <div className="relative">
            
            <h2 className="mt-4 font-display text-2xl leading-snug">
              Open your wardrobe
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-ivory/70">
              Every item in one place. Add new pieces and organise by category.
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
            
            <h2 className="mt-4 font-display text-2xl leading-snug text-ink">
              Virtual try-on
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

        <Link
          href="/dashboard/feed"
          className="group relative overflow-hidden rounded-3xl border border-line bg-paper p-8 transition-shadow hover:shadow-[0_24px_60px_-44px_rgba(27,26,23,0.5)]"
        >
          <div className="relative">
            
            <h2 className="mt-4 font-display text-2xl leading-snug text-ink">
              Browse the feed
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              See what everyone else is styling, and share your own looks and
              finds.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
              Go to feed
              <IconArrow />
            </span>
          </div>
        </Link>

        <Link
          href="/dashboard/travel"
          className="group relative overflow-hidden rounded-3xl border border-line bg-paper p-8 transition-shadow hover:shadow-[0_24px_60px_-44px_rgba(27,26,23,0.5)]"
        >
          <div className="relative">
            <h2 className="mt-4 font-display text-2xl leading-snug text-ink">
              Plan a trip
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
              Get outfit recommendations tailored to your destination and the
              weather there.
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink">
              Travel advisor
              <IconArrow />
            </span>
          </div>
        </Link>
      </section>
    </div>
  );
}

function IconPerson() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M5 20c0-3.87 3.13-7 7-7s7 3.13 7 7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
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

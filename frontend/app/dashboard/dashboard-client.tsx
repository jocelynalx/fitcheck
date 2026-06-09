"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { API_URL } from "@/lib/api";
import { Logo } from "@/app/components/logo";

type SupabaseUser = {
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    avatar_url?: string;
  };
};

export function DashboardClient() {
  const router = useRouter();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/me`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) throw new Error("unauthenticated");
        const body = await res.json();
        if (active) {
          setUser(body.user ?? null);
          setLoading(false);
        }
      } catch {
        router.replace("/login?next=/dashboard");
      }
    })();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignOut() {
    try {
      await fetch(`${API_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      router.replace("/");
      router.refresh();
    }
  }

  if (loading || !user) {
    return <DashboardSkeleton />;
  }

  const fullName = user.user_metadata?.full_name ?? user.user_metadata?.name;
  const displayName =
    fullName?.split(" ")[0] ?? user.email?.split("@")[0] ?? "there";
  const initial = (fullName ?? user.email ?? "?").charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-line bg-ivory/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">
              {user.email}
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-clay-soft text-sm font-semibold text-clay">
              {initial}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-full border border-line px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink/30 hover:bg-paper"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <section>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
            Your studio
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
            Welcome back, {displayName}.
          </h1>
          <p className="mt-3 max-w-xl text-muted">
            This is your FitCheck dashboard. New tools land here as we build them
            — start by setting up your profile photo so you’re ready to try on.
          </p>
        </section>

        <section className="mt-10 overflow-hidden rounded-3xl border border-line bg-ink text-ivory">
          <div className="relative flex flex-col gap-6 p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-clay/30 blur-3xl" />
            <div className="relative max-w-md">
              <span className="inline-flex items-center rounded-full bg-ivory/10 px-3 py-1 text-xs uppercase tracking-[0.16em] text-ivory/80">
                Ready
              </span>
              <h2 className="mt-4 font-display text-2xl leading-snug">
                Create your first virtual try on
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ivory/70">
                Upload a photo of yourself and a clothing item, and we will
                generate a preview of the outfit on you in seconds.
              </p>
            </div>
            <Link
              href="/dashboard/try-on"
              className="relative inline-flex w-full items-center justify-center rounded-full bg-ivory px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-clay hover:text-ivory sm:w-auto"
            >
              Start a try on
            </Link>
          </div>
        </section>

        <section className="mt-12">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
            Everything coming to FitCheck
          </h3>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <article
                key={feature.title}
                className="group flex flex-col rounded-2xl border border-line bg-paper p-6 transition-shadow hover:shadow-[0_12px_40px_-24px_rgba(27,26,23,0.4)]"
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
      </main>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo href="/dashboard" />
          <div className="h-9 w-24 animate-pulse rounded-full bg-line" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <div className="h-4 w-28 animate-pulse rounded bg-line" />
        <div className="mt-4 h-12 w-80 max-w-full animate-pulse rounded bg-line" />
        <div className="mt-10 h-44 animate-pulse rounded-3xl bg-line" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-line" />
          ))}
        </div>
      </main>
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
    title: "Virtual Try On",
    description:
      "Upload a photo of yourself and any clothing item to see how it looks on you, instantly.",
    status: "Live",
    icon: <IconSparkle />,
  },
  {
    title: "My Wardrobe",
    description:
      "Save photos of yourself and build a closet of clothing items you want to try.",
    status: "Coming soon",
    icon: <IconHanger />,
  },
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
  {
    title: "Saved Looks",
    description: "Favourite the combinations you love and revisit them anytime.",
    status: "Coming soon",
    icon: <IconHeart />,
  },
];

function IconSparkle() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9 12 3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 14.5l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconHanger() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 7a2 2 0 1 1 1.2-3.6M12 7v1.5l8 4.6c.6.4.3 1.4-.4 1.4H4.4c-.7 0-1-1-.4-1.4L12 8.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconCompass() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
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
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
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
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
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
function IconHeart() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 20s-7-4.3-7-9.3A3.7 3.7 0 0 1 12 7.8 3.7 3.7 0 0 1 19 10.7c0 5-7 9.3-7 9.3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

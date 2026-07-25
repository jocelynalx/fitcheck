"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { API_URL } from "@/lib/api";
import { Logo } from "@/app/components/logo";

type AppUser = {
  email?: string;
  user_metadata?: { full_name?: string; name?: string; avatar_url?: string };
};

type AppContextValue = { user: AppUser | null; signOut: () => void };
const AppContext = createContext<AppContextValue | null>(null);

/** Read the signed-in user from anywhere inside the dashboard shell. */
export function useAppUser(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppUser must be used inside <AppShell>");
  return ctx;
}

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  exact?: boolean;
  soon?: boolean;
};

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <IconHome />, exact: true },
  { href: "/dashboard/wardrobe", label: "Wardrobe", icon: <IconHanger /> },
  { href: "/dashboard/try-on", label: "Virtual Try-On", icon: <IconSparkle /> },
  { href: "/dashboard/outfits", label: "Outfits", icon: <IconLayers /> },
  { href: "/dashboard/feed", label: "Community", icon: <IconUsers /> },
  { href: "/dashboard/travel", label: "Travel", icon: <IconCompass /> },
];

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AppUser | null>(null);
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Confirm the session, gate on onboarding, and load the user once for the
  // whole dashboard. Child pages can assume an authenticated, onboarded user.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meRes, prefRes] = await Promise.all([
          fetch(`${API_URL}/auth/me`, { credentials: "include", cache: "no-store" }),
          fetch(`${API_URL}/preferences`, {
            credentials: "include",
            cache: "no-store",
          }),
        ]);
        if (!meRes.ok) throw new Error("unauthenticated");

        const prefs = prefRes.ok
          ? (await prefRes.json().catch(() => null))?.preferences
          : null;
        if (active && !prefs?.onboarding_completed) {
          router.replace("/onboarding");
          return;
        }

        const body = await meRes.json();
        if (active) {
          setUser(body.user ?? null);
          setStatus("ready");
        }
      } catch {
        router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      }
    })();
    return () => {
      active = false;
    };
  }, [router, pathname]);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  async function signOut() {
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

  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-clay" />
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ user, signOut }}>
      <div className="flex min-h-screen bg-ivory">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-paper lg:flex">
          <SidebarBody user={user} pathname={pathname} onSignOut={signOut} />
        </aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              key="drawer-backdrop"
              className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
          )}
          {drawerOpen && (
            <motion.aside
              key="drawer-panel"
              className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-paper lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.25, ease: [0.21, 0.65, 0.36, 1] }}
            >
              <SidebarBody
                user={user}
                pathname={pathname}
                onSignOut={signOut}
                onNavigate={() => setDrawerOpen(false)}
              />
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main column */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-64">
          {/* Mobile top bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-ivory/85 px-4 backdrop-blur-md lg:hidden">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-xl text-ink transition-colors hover:bg-paper"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <Logo href="/dashboard" />
            <span className="grid h-9 w-9 place-items-center rounded-full bg-clay-soft text-sm font-semibold text-clay">
              {initialOf(user)}
            </span>
          </header>

          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </AppContext.Provider>
  );
}

function SidebarBody({
  user,
  pathname,
  onSignOut,
  onNavigate,
}: {
  user: AppUser | null;
  pathname: string;
  onSignOut: () => void;
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex h-16 items-center px-6">
        <Logo href="/dashboard" />
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          if (item.soon) {
            return (
              <span
                key={item.href}
                className="flex cursor-default items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted/60"
              >
                <span className="text-muted/50">{item.icon}</span>
                {item.label}
                <span className="ml-auto rounded-full border border-line px-2 py-0.5 text-[0.6rem] uppercase tracking-wider text-muted/70">
                  Soon
                </span>
              </span>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-clay-soft text-clay-dark"
                  : "text-ink hover:bg-ivory"
              }`}
            >
              <span className={active ? "text-clay" : "text-muted"}>
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <Link
          href="/profile"
          onClick={onNavigate}
          aria-current={pathname.startsWith("/profile") ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2 transition-colors ${
            pathname.startsWith("/profile") ? "bg-clay-soft" : "hover:bg-ivory"
          }`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-clay-soft text-sm font-semibold text-clay">
            {initialOf(user)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">
              {displayName(user)}
            </span>
            <span className="block truncate text-xs text-muted">
              {user?.email}
            </span>
          </span>
          <IconGear />
        </Link>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-ivory hover:text-ink"
        >
          <IconLogout />
          Sign out
        </button>
      </div>
    </>
  );
}

function displayName(user: AppUser | null) {
  const full = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  return full ?? user?.email?.split("@")[0] ?? "Your account";
}
function initialOf(user: AppUser | null) {
  const full = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  return (full ?? user?.email ?? "?").charAt(0).toUpperCase();
}

/* ------------------------------------------------------------------- Icons */

function IconHome() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 11l8-6 8 6M6 10v9h12v-9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconHanger() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 7a2 2 0 1 1 1.2-3.6M12 7v1.5l8 4.6c.6.4.3 1.4-.4 1.4H4.4c-.7 0-1-1-.4-1.4L12 8.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconSparkle() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9 12 3Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconLayers() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 4 3 9l9 5 9-5-9-5ZM3 15l9 5 9-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconUsers() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6.2a3 3 0 0 1 0 5.6M16.5 14.2A5.5 5.5 0 0 1 20.5 19"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
function IconCompass() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="m15.2 8.8-2 5.4-5.4 2 2-5.4 5.4-2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconGear() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className="shrink-0 text-muted"
    >
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M19.4 13a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.3 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function IconLogout() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M15 12H6m0 0 3-3m-3 3 3 3M13 5h5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

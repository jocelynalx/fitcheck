"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import { GoogleButton } from "@/app/components/google-button";
import { Field, AuthBanner, OrDivider, SubmitButton } from "@/app/components/auth-ui";

export function SignupForm({ next }: { next: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const loginHref =
    next !== "/dashboard" ? `/login?next=${encodeURIComponent(next)}` : "/login";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    try {
      const res = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });

      const body = await res.json().catch(() => null);

      if (!res.ok) {
        setError(body?.detail ?? "We couldn't create your account.");
        setPending(false);
        return;
      }

      if (body?.authenticated) {
        router.push(next);
        router.refresh();
        return;
      }

      // Email confirmation required.
      setSent(true);
      setPending(false);
    } catch {
      setError("We couldn't reach the server. Please try again.");
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-clay-soft text-clay">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
            <path
              d="M3 7.5 12 13l9-5.5M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h1 className="mt-5 font-display text-[1.75rem] leading-tight text-ink">
          Check your inbox
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          We sent you a confirmation link. Click it to activate your account,
          then come back to log in.
        </p>
        <Link
          href={loginHref}
          className="mt-8 inline-block text-sm font-medium text-ink transition-colors hover:text-clay"
        >
          Back to log in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
          Get started
        </p>
        <h1 className="mt-3 font-display text-[2rem] leading-tight text-ink">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-muted">
          Start trying on outfits in seconds. It’s free.
        </p>
      </header>

      <div className="mt-8 space-y-5">
        <GoogleButton />
        <OrDivider />

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            id="email"
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
          <Field
            id="password"
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            required
            minLength={8}
            hint="Use 8 or more characters."
          />
          {error && <AuthBanner tone="error">{error}</AuthBanner>}
          <SubmitButton pending={pending} pendingLabel="Creating account…">
            Create account
          </SubmitButton>
        </form>

        <p className="text-center text-xs leading-relaxed text-muted">
          By creating an account you agree to our Terms and acknowledge our
          Privacy Policy.
        </p>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-medium text-ink transition-colors hover:text-clay"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}

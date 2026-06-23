"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "@/lib/api";
import { GoogleButton } from "@/app/components/google-button";
import { Field, AuthBanner, OrDivider, SubmitButton } from "@/app/components/auth-ui";

export function LoginForm({
  next,
  urlError,
  confirmed,
}: {
  next: string;
  urlError?: string;
  confirmed?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | undefined>(urlError);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(
          body?.detail ??
            "We couldn't log you in. Check your details and try again.",
        );
        setPending(false);
        return;
      }

      // Session cookie is now set by the backend; head to the app.
      router.push(next);
      router.refresh();
    } catch {
      setError("We couldn't reach the server. Please try again.");
      setPending(false);
    }
  }

  const signupHref =
    next !== "/dashboard"
      ? `/signup?next=${encodeURIComponent(next)}`
      : "/signup";

  return (
    <div>
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">
          Welcome back
        </p>
        <h1 className="mt-3 font-display text-[2rem] leading-tight text-ink">
          Log in to FitCheck
        </h1>
        <p className="mt-2 text-sm text-muted">
          Pick up right where you left off.
        </p>
      </header>

      <div className="mt-8 space-y-5">
        {confirmed && (
          <AuthBanner tone="success">
            Email confirmed — you can log in now.
          </AuthBanner>
        )}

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
            autoComplete="current-password"
            placeholder="••••••••"
            required
          />
          {error && <AuthBanner tone="error">{error}</AuthBanner>}
          <SubmitButton pending={pending} pendingLabel="Logging in…">
            Log in
          </SubmitButton>
        </form>
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        New to FitCheck?{" "}
        <Link
          href={signupHref}
          className="font-medium text-ink transition-colors hover:text-clay"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

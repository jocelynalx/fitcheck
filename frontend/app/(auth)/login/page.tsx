import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/app/components/auth-shell";
import { hasSession } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your FitCheck account.",
};

function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/dashboard";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; confirmed?: string }>;
}) {
  const { next, error, confirmed } = await searchParams;

  if (await hasSession()) {
    redirect(safeNext(next));
  }

  return (
    <AuthShell>
      <LoginForm
        next={safeNext(next)}
        urlError={error}
        confirmed={confirmed === "1"}
      />
    </AuthShell>
  );
}

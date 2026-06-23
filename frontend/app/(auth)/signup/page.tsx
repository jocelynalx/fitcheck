import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/app/components/auth-shell";
import { hasSession } from "@/lib/auth";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create your free FitCheck account.",
};

function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/dashboard";
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  if (await hasSession()) {
    redirect(safeNext(next));
  }

  return (
    <AuthShell>
      <SignupForm next={safeNext(next)} />
    </AuthShell>
  );
}

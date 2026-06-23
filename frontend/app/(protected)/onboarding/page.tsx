import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { OnboardingClient } from "./onboarding-client";

export const metadata: Metadata = {
  title: "Welcome",
  description: "Tell us about your style so FitCheck can tailor your suggestions.",
};

export default async function OnboardingPage() {
  // Fast gate for logged-out visitors. The client below confirms the session
  // and skips ahead to the dashboard if onboarding is already done.
  if (!(await hasSession())) {
    redirect("/login?next=/onboarding");
  }

  return <OnboardingClient />;
}

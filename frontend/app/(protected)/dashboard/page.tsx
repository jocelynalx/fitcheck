import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { DashboardHome } from "./dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  // Fast gate for obvious logged-out visitors. The shell confirms the session
  // and gates on onboarding before rendering this content.
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard");
  }

  return <DashboardHome />;
}

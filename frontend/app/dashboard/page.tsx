import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { DashboardClient } from "./dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  // Fast gate for obvious logged-out visitors. The backend is the real
  // authority — the client below confirms the session and refreshes it.
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard");
  }

  return <DashboardClient />;
}

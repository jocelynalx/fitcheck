import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { TryOnClient } from "./try-on-client";

export const metadata: Metadata = {
  title: "Virtual try on",
};

export default async function TryOnPage() {
  // Same fast gate as the dashboard; the backend confirms the session when the
  // client posts the images.
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard/try-on");
  }

  return <TryOnClient />;
}

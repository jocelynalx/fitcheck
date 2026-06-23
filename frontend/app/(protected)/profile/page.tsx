import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { ProfileClient } from "./profile-client";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  // Fast gate for obvious logged-out visitors. The shell confirms the session
  // and gates on onboarding before rendering this content.
  if (!(await hasSession())) {
    redirect("/login?next=/profile");
  }

  return <ProfileClient />;
}

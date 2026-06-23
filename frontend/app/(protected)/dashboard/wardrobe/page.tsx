import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { WardrobeClient } from "./wardrobe-client";

export const metadata: Metadata = {
  title: "Wardrobe",
  description: "Your entire closet in one place.",
};

export default async function WardrobePage() {
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard/wardrobe");
  }
  return <WardrobeClient />;
}

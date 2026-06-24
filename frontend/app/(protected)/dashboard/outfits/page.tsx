import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { OutfitsClient } from "./outfits-client";

export const metadata: Metadata = {
  title: "Outfits",
};

export default async function OutfitsPage() {
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard/outfits");
  }

  return <OutfitsClient />;
}

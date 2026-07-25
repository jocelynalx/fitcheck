import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { TravelClient } from "./travel-client";

export const metadata: Metadata = {
  title: "Travel outfit advisor",
  description: "Outfit recommendations tailored to your destination and the weather.",
};

export default async function TravelPage() {
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard/travel");
  }
  return <TravelClient />;
}

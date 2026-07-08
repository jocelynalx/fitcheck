import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasSession } from "@/lib/auth";
import { FeedClient } from "./feed-client";

export const metadata: Metadata = {
  title: "Community",
};

export default async function FeedPage() {
  if (!(await hasSession())) {
    redirect("/login?next=/dashboard/feed");
  }

  return <FeedClient />;
}
